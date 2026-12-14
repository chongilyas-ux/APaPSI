// Handler API server untuk penilaian Tugas 3. Tidak mengubah CPMK 1 / CPMK 2:
// semua query ke tabel assessments_tugas3 yang terpisah; mahasiswa dipakai
// ulang dari tabel students yang sama.
import type { Ctx } from "../api.server";
import { HttpError, writeLogs, type LogRow } from "../api.server";
import {
  calculateTugas3,
  emptyTugas3Data,
  pickTugas3Data,
  validateTugas3,
  TUGAS3_LABEL,
  TUGAS3_GROUPS,
  TUGAS3_ASPECTS,
  TUGAS3_VIOLATIONS,
  TUGAS3_WEEKS,
  TUGAS3_SLOTS,
  allTugas3Slots,
  type Tugas3Data,
  type Tugas3Result,
} from "./domain";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function must<T>(result: { data: T; error: { message: string; code?: string } | null }): T {
  if (result.error) {
    console.error("[tugas3] database error", result.error);
    throw new HttpError("Operasi database gagal. Tidak ada perubahan parsial yang disimpan.", 500);
  }
  return result.data;
}

export type Tugas3Student = {
  id: string;
  npm: string;
  name: string;
  rombel_id: number;
  study_case: string;
  active: boolean;
  assessment: {
    id: string;
    data: Tugas3Data;
    state: "draft" | "verified";
    revision: number;
  } | null;
  result: Tugas3Result;
};

export async function tugas3StudentList(db: Ctx["db"]): Promise<Tugas3Student[]> {
  const [students, assessments] = await Promise.all([
    db.from("students").select("*").eq("active", true).order("rombel_id").order("npm"),
    db.from("assessments_tugas3").select("*"),
  ]);
  const assessmentRows = must(assessments) as Array<{ id: string; student_id: string; data: any; state: "draft" | "verified"; revision: number; updated_at: string; updated_by: string | null }>;
  const byStudent = new Map<string, typeof assessmentRows[0]>(assessmentRows.map((a) => [a.student_id, a]));
  return (must(students) as Array<{ id: string; npm: string; name: string; rombel_id: number; study_case: string; active: boolean }>).map((row) => {
    const a = byStudent.get(row.id);
    if (!a) {
      const data = emptyTugas3Data();
      const result = calculateTugas3(data);
      return {
        id: row.id,
        npm: row.npm,
        name: row.name,
        rombel_id: row.rombel_id,
        study_case: row.study_case,
        active: row.active,
        assessment: null,
        result,
      };
    }
    const data = pickTugas3Data(a.data);
    const result = calculateTugas3(data);
    return {
      id: row.id,
      npm: row.npm,
      name: row.name,
      rombel_id: row.rombel_id,
      study_case: row.study_case,
      active: row.active,
      assessment: { id: a.id, data, state: a.state as "draft" | "verified", revision: a.revision },
      result,
    };
  });
}

function tugas3Logs(before: Tugas3Data | null, after: Tugas3Data, studentId: string, reason: string): LogRow[] {
  const rows: LogRow[] = [];
  const aBefore = before?.a ?? {};
  const aAfter = after.a;
  for (const key of Object.keys(aAfter)) {
    const [week, slot] = key.split("-");
    if (JSON.stringify(aBefore[key]) !== JSON.stringify(aAfter[key]))
      rows.push({ student: studentId, component: `Tugas 3 · Pengumpulan ${week} ${slot === "rumah" ? "tugas di rumah" : "lab"}`, before: aBefore[key] ?? null, after: aAfter[key], reason });
  }
  const bBefore = before?.b ?? {};
  for (const code of Object.keys(after.b)) {
    if (JSON.stringify(bBefore[code]) !== JSON.stringify(after.b[code]))
      rows.push({ student: studentId, component: `Tugas 3 · Skor ${code}`, before: bBefore[code] ?? null, after: after.b[code], reason });
  }
  const d1Before = before?.d1 ?? {};
  for (const key of Object.keys(after.d1)) {
    const [week, slot] = key.split("-");
    if (JSON.stringify(d1Before[key]) !== JSON.stringify(after.d1[key]))
      rows.push({ student: studentId, component: `Tugas 3 · Kehadiran ${week} ${slot === "rumah" ? "tugas di rumah" : "lab"}`, before: d1Before[key] ?? null, after: after.d1[key], reason });
  }
  if (JSON.stringify(before?.d2 ?? []) !== JSON.stringify(after.d2))
    rows.push({ student: studentId, component: "Tugas 3 · Catatan pelanggaran", before: before?.d2?.length ?? 0, after: after.d2.length, reason });
  if (before?.d2Reviewed !== after.d2Reviewed)
    rows.push({ student: studentId, component: "Tugas 3 · D2 diperiksa", before: before?.d2Reviewed ?? false, after: after.d2Reviewed, reason });
  return rows;
}

export async function tugas3SaveAssessment(
  ctx: Ctx,
  studentId: string,
  payload: { data: Tugas3Data; revision: number; verify: boolean; reason?: string },
) {
  const student = must(
    await ctx.db.from("students").select("*").eq("id", studentId).eq("active", true).maybeSingle(),
  );
  if (!student) throw new HttpError("Mahasiswa tidak ditemukan.", 404);
  const before = must(await ctx.db.from("assessments_tugas3").select("*").eq("student_id", student.id).maybeSingle());
  if (typeof payload?.verify !== "boolean" || !Number.isInteger(payload.revision) || payload.revision < 0)
    throw new HttpError("Status pengesahan atau revisi tidak valid.");
  if ((before?.revision ?? 0) !== payload.revision)
    throw new HttpError("Penilaian telah berubah di sesi lain. Input Anda tetap tersedia; buka ulang data terbaru sebelum menyimpan.", 409);
  const data = pickTugas3Data(payload.data);
  validateTugas3(data);
  const calculation = calculateTugas3(data);
  if (payload.verify && !calculation.complete)
    throw new HttpError(calculation.manualReview ? "D1 masih perlu tinjauan manual; tuntaskan terlebih dahulu sebelum mengesahkan." : "Penilaian belum lengkap.");
  const state = payload.verify ? "verified" : "draft";
  const revision = (before?.revision ?? 0) + 1;
  let row;
  if (before) {
    const updated = must(
      await ctx.db
        .from("assessments_tugas3")
        .update({ data: data as never, state, revision, updated_by: ctx.userId })
        .eq("id", before.id)
        .eq("revision", before.revision)
        .select("*"),
    ) as Array<{ id: string; [key: string]: any }>;
    if (!updated.length)
      throw new HttpError("Penilaian telah berubah di sesi lain. Input Anda tetap tersedia; buka ulang data terbaru sebelum menyimpan.", 409);
    row = updated[0];
  } else {
    const inserted = await ctx.db
      .from("assessments_tugas3")
      .insert({ student_id: student.id, data: data as never, state, revision, updated_by: ctx.userId })
      .select("*")
      .single();
    if (inserted.error?.code === "23505") throw new HttpError("Penilaian telah berubah di sesi lain. Input tetap tersedia. Muat ulang halaman.", 409);
    row = must(inserted);
    if (!row) throw new HttpError("Gagal menyimpan penilaian.", 500);
  }
  const reason = typeof payload.reason === "string" ? payload.reason.slice(0, 1000) : "";
  const logs = tugas3Logs(before ? pickTugas3Data(before.data) : null, data, student.id, reason);
  if (before && before.state !== state)
    logs.push({ student: student.id, component: "Tugas 3 · Status penilaian", before: before.state, after: state });
  await writeLogs(ctx, logs);
  return { ...row, data, result: calculation };
}

// dipanggil dari handleApi
export async function handleTugas3(ctx: Ctx, method: string, path: string, body: Record<string, any>, url: URL): Promise<Response | undefined> {
  if (path !== "/tugas3/students" && !path.startsWith("/tugas3/students/") && path !== "/tugas3/export" && path !== "/tugas3/rubrik")
    return undefined;
  if (path === "/tugas3/export" && method === "GET") return await tugas3Export(ctx, url);
  if (path === "/tugas3/rubrik" && method === "GET") return json(tugas3RubricInfo());
  const studentsMatch = path.match(/^\/tugas3\/students\/([0-9a-f-]{36})\/assessment$/);
  if (path === "/tugas3/students" && method === "GET") return json(await tugas3StudentList(ctx.db));
  if (studentsMatch && method === "PUT" && studentsMatch[1]) return json(await tugas3SaveAssessment(ctx, studentsMatch[1], body as { data: Tugas3Data; revision: number; verify: boolean; reason?: string }));
  throw new HttpError("Endpoint tidak ditemukan.", 404);
}

export function tugas3RubricInfo() {
  return {
    label: TUGAS3_LABEL,
    weeks: TUGAS3_WEEKS,
    slots: TUGAS3_SLOTS,
    slotKeys: allTugas3Slots().map((item) => item.key),
    groups: TUGAS3_GROUPS,
    aspects: TUGAS3_ASPECTS,
    violations: TUGAS3_VIOLATIONS,
  };
}

async function tugas3Export(ctx: Ctx, url: URL): Promise<Response> {
  const rombelFilter = url.searchParams.get("rombel");
  const students = (await tugas3StudentList(ctx.db)).filter((s) => !rombelFilter || s.rombel_id === Number(rombelFilter));
  const codes = ["A1", "A2", "B1", "B2", "B3", "B4", "B5", "C", "D1", "D2"] as const;
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Nilai Tugas 3");
  sheet.addRow([TUGAS3_LABEL]);
  sheet.addRow(["NPM", "Nama", "Rombel", ...codes, "Total", "Status"]);
  students.forEach((s) =>
    sheet.addRow([
      s.npm,
      s.name,
      `Rombel ${s.rombel_id}`,
      ...codes.map((code) => (s.result.scores[code] == null ? null : s.result.scores[code])),
      s.result.status === "complete" ? s.result.total : null,
      s.result.status,
    ]),
  );
  sheet.views = [{ state: "frozen", ySplit: 2 }];
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(2).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF203B52" } };
  sheet.columns.forEach((c) => {
    c.width = 16;
  });
  sheet.getColumn(2).width = 30;
  const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const buffer = await book.xlsx.writeBuffer();
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: { "Content-Type": xlsx, 'Content-Disposition': 'attachment; filename="APaPSI-Nilai-Tugas3.xlsx"' },
  });
}
