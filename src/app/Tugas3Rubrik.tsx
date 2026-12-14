// @ts-nocheck -- mengikuti konvensi halaman lain di proyek ini.
import { useMemo, useState } from "react";
import { Link, useLoaderData } from "@/lib/rr";
import { ArrowLeft, ChevronDown, ChevronUp, Download } from "lucide-react";
import { toast } from "sonner";
import { download } from "./api";
import { Button, Card, Empty, PageHeading, Spinner } from "./components";
import { TUGAS3_GROUPS, TUGAS3_ASPECTS, TUGAS3_VIOLATIONS, TUGAS3_LABEL, formatTugas3Score } from "@/lib/tugas3/domain";

export default function Tugas3Rubrik() {
  const data = useLoaderData() as { label: string; groups: typeof TUGAS3_GROUPS; aspects: typeof TUGAS3_ASPECTS; violations: typeof TUGAS3_VIOLATIONS };
  const [activeGroup, setActiveGroup] = useState<string | null>("A");
  const [busy, setBusy] = useState(false);

  async function exportRubrik() {
    setBusy(true);
    try {
      await download("/tugas3/export", "APaPSI-Rubrik-Tugas3.xlsx");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Link
        to="/tugas3"
        className="mb-5 inline-flex items-center gap-2 text-[11px] font-medium text-slate-500 hover:text-teal-700"
      >
        <ArrowLeft size={13} />
        Kembali ke penilaian Tugas 3
      </Link>
      <PageHeading
        title="Rubrik Penilaian Tugas 3"
        description="Tugas 3 - Perancangan antarmuka pengguna (UI/UX). Pedoman penilaian dosen & asisten praktikum."
        action={
          <Button variant="secondary" onClick={exportRubrik} disabled={busy}>
            {busy ? <Spinner /> : <Download size={14} />}Unduh Excel Rekap Nilai
          </Button>
        }
      />
      <Card className="mb-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">{data.label}</p>
            <p className="mt-1 text-xs text-slate-500">
              Mata Kuliah: Praktikum Analisis dan Perancangan Sistem Informasi (TIN403) · 1 SKS
            </p>
            <p className="text-xs text-slate-500">Program Studi: S1 Teknik Industri · Fakultas Teknik · Universitas Tidar</p>
            <p className="text-xs text-slate-500">Dosen Pengampu: Ir. Her Tafga Arfanindita, S.T., M.T.</p>
            <p className="text-xs text-slate-500">Cakupan: pertemuan 10-13, dua tugas per pertemuan (lab dan tugas di rumah) untuk A1, A2, D1, dan D2. B dan C berasal dari Laporan Final minggu ke-13.</p>
          </div>
          <div className="flex gap-2">
            {data.groups.map((group) => (
              <button
                key={group.code}
                onClick={() => setActiveGroup(activeGroup === group.code ? null : group.code)}
                className={`rounded-lg border px-3 py-2 text-[11px] font-medium transition ${
                  activeGroup === group.code
                    ? "bg-primary text-white border-primary"
                    : "text-slate-500 border-border hover:bg-slate-50"
                }`}
              >
                {group.code}. {group.name} ({group.max} poin)
              </button>
            ))}
          </div>
        </div>
      </Card>

      {data.groups.map((group) => {
        const groupAspects = group.aspects;
        return (
          <Card key={group.code} className="mb-6 overflow-hidden">
            <div
              className={`flex items-center justify-between gap-4 p-4 cursor-pointer transition ${
                activeGroup === group.code ? "bg-slate-50" : "hover:bg-slate-50/50"
              }`}
              onClick={() => setActiveGroup(activeGroup === group.code ? null : group.code)}
            >
              <div className="flex items-center gap-3">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                  activeGroup === group.code ? "bg-primary text-white" : "bg-slate-100 text-slate-500"
                }`}>
                  {group.code}
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{group.name}</h3>
                  <p className="text-[10px] text-slate-500">Bobot maksimal: {group.max} poin</p>
                  {group.source && <p className="text-[10px] text-slate-500">Sumber: {group.source}</p>}
                </div>
              </div>
              <span className={`shrink-0 text-[10px] font-medium ${activeGroup === group.code ? "text-primary" : "text-slate-400"}`}>
                {activeGroup === group.code ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </span>
            </div>
            {activeGroup === group.code && (
              <div className="border-t border-border divide-y divide-border">
                {groupAspects.map((aspect) => (
                  <div key={aspect.code} className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-primary">
                          {aspect.code}
                        </span>
                        <div>
                          <h4 className="text-sm font-semibold">{aspect.name}</h4>
                          <p className="text-[10px] text-slate-500">Maksimum {aspect.max} poin</p>
                          {aspect.source && <p className="text-[10px] text-slate-500">Sumber: {aspect.source}</p>}
                        </div>
                      </div>
                    </div>
                    {aspect.rule && (
                      <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3">
                        <p className="text-[10px] leading-relaxed text-amber-800">{aspect.rule}</p>
                      </div>
                    )}
                    {aspect.criteria && aspect.criteria.length > 0 && (
                      <div className="mt-4">
                        <p className="text-[10px] font-medium text-slate-500">Kriteria penilaian:</p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                          {aspect.criteria.map((criterion) => (
                            <div
                              key={criterion.level}
                              className="rounded-lg border border-border bg-white p-3"
                            >
                              <p className="text-[10px] font-semibold text-slate-700">{criterion.level}</p>
                              <p className="mt-1 text-[10px] font-mono tabular-nums text-teal-700">
                                {criterion.min === criterion.max ? criterion.max : `${criterion.min}–${criterion.max}`} poin
                              </p>
                              <p className="mt-2 text-[10px] leading-relaxed text-slate-600">{criterion.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {group.code === "D" && (
                  <div className="p-5">
                    <h4 className="text-sm font-semibold mb-3">Daftar Pelanggaran (P1–P8)</h4>
                    <p className="text-[10px] text-slate-500 mb-3">
                      Nilai awal D2 = 10. Setiap kejadian mengurangi sesuai bobot. Nilai minimum 0.
                      Izin sah tidak dikenai P8. Pengulangan pelanggaran dicatat sebagai kejadian baru.
                    </p>
                    <div className="space-y-2">
                      {TUGAS3_VIOLATIONS.map((violation) => (
                        <div key={violation.code} className="flex items-start gap-2 rounded-lg border border-border p-3">
                          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">
                            {violation.code}
                          </span>
                          <div className="flex-1">
                            <p className="text-[10px] leading-relaxed text-slate-600">{violation.name}</p>
                            <p className="mt-1 text-[9px] text-slate-400">−{violation.penalty} poin</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 rounded-lg bg-slate-50 p-3">
                      <p className="text-[10px] text-slate-600">
                        <strong>Rumus D2:</strong> MAX(0, 10 − total pengurangan).
                        <br />
                        <strong>Ketentuan khusus:</strong> Mahasiswa yang tidak hadir dengan keterangan sah (sakit/izin resmi) tidak dikenai P8.
                        Skor D1 pada pertemuan tersebut diisi menggunakan skor D1 dari pertemuan lain yang diikuti.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        );
      })}

      <Card className="mb-6 p-5 bg-slate-50 border-slate-200">
        <h3 className="text-sm font-semibold">Ringkasan Perhitungan Nilai Akhir</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5 text-[10px]">
          {data.groups.map((group) => (
            <div key={group.code} className="rounded-lg bg-white p-3 text-center">
              <p className="font-semibold text-slate-700">{group.code}. {group.name}</p>
              <p className="mt-1 text-2xl font-display tabular-nums text-teal-700">{group.max}</p>
              <p className="text-slate-400">poin</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-lg bg-white p-3">
          <span className="text-sm font-semibold text-slate-700">Total Maksimal</span>
          <span className="text-2xl font-display tabular-nums text-teal-700">100</span>
          <span className="text-slate-400">poin</span>
        </div>
      </Card>

      <div className="text-center text-[10px] text-slate-400 py-6">
        <p>Rubrik ini digunakan untuk penilaian Tugas 3 (UI/UX) mata kuliah Praktikum APSI.</p>
        <p className="mt-1">Mahasiswa dapat melihat rubrik ini sebagai pedoman. Penilaian individual dilakukan oleh dosen/asisten.</p>
      </div>
    </>
  );
}
