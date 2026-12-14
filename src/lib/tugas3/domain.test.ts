import { describe, expect, it } from "vitest";
import {
  calculateTugas3,
  validateTugas3,
  emptyTugas3Data,
  calcA1,
  calcA2,
  calcD1,
  calcD2,
  deductionByCode,
  allTugas3Slots,
  tugas3SlotKey,
  getTugas3SlotEntry,
  pickTugas3Data,
  TUGAS3_SLOT_PENALTY,
  TUGAS3_ASPECTS,
  TUGAS3_VIOLATIONS,
  type Tugas3Data,
} from "./domain";

function slotMap(value: { time: string; content: string }) {
  return Object.fromEntries(allTugas3Slots().map(({ key }) => [key, { time: value.time as any, content: value.content as any }]));
}

function d1Map(scores: number[] = []) {
  return Object.fromEntries(
    allTugas3Slots().map(({ key }, index) => [
      key,
      scores.length ? { status: "hadir" as const, score: (scores[index % scores.length] as number) ?? 10 } : { status: "hadir" as const, score: 10 },
    ]),
  );
}

function filledData(overrides: Partial<Tugas3Data> = {}): Tugas3Data {
  return {
    a: slotMap({ time: "on-time", content: "suitable" }),
    b: {
      B1: { level: "Sangat Baik", score: 5, note: "" },
      B2: { level: "Sangat Baik", score: 15, note: "" },
      B3: { level: "Sangat Baik", score: 15, note: "" },
      B4: { level: "Sangat Baik", score: 10, note: "" },
      B5: { level: "Sangat Baik", score: 10, note: "" },
      C: { level: "Sangat Baik", score: 5, note: "" },
    },
    d1: d1Map(),
    d2: [],
    d2Reviewed: true,
    ...overrides,
  };
}

describe("Tugas 3 rubrik revisi", () => {
  it("memiliki delapan slot dari pertemuan 10-13, dua tugas per pertemuan", () => {
    expect(allTugas3Slots()).toHaveLength(8);
    expect(allTugas3Slots().map((s) => s.key)).toContain("10-lab");
    expect(allTugas3Slots().map((s) => s.key)).toContain("10-rumah");
    expect(allTugas3Slots().map((s) => s.key)).toContain("13-lab");
    expect(allTugas3Slots().map((s) => s.key)).toContain("13-rumah");
    expect(TUGAS3_SLOT_PENALTY).toBe(1.25);
  });
});

describe("Tugas 3 calculation", () => {
  it("total maksimal 100 dengan nilai sempurna", () => {
    const result = calculateTugas3(filledData());
    expect(result.total).toBe(100);
    expect(result.complete).toBe(true);
    expect(result.status).toBe("complete");
    expect(result.completed).toBe(10);
  });

  it("A1 membagi 10 poin secara rata ke delapan slot", () => {
    expect(calcA1(filledData())).toBe(10);
    const oneLate = filledData();
    oneLate.a["10-lab"] = { time: "late", content: "suitable" };
    expect(calcA1(oneLate)).toBe(8.75);
    const twoLate = filledData();
    twoLate.a["10-lab"] = { time: "late", content: "suitable" };
    twoLate.a["13-rumah"] = { time: "late", content: "suitable" };
    expect(calcA1(twoLate)).toBe(7.5);
    const allLate = filledData({ a: slotMap({ time: "late", content: "suitable" }) });
    expect(calcA1(allLate)).toBe(0);
  });

  it("A1: tidak mengumpulkan dihitung terlambat", () => {
    const data = filledData();
    data.a["11-rumah"] = { time: "missing", content: "missing" };
    expect(calcA1(data)).toBe(8.75);
    expect(calcA2(data)).toBe(8.75);
  });

  it("A2: setiap slot kurang mengurangi 1,25", () => {
    const data = filledData();
    data.a["12-lab"] = { time: "on-time", content: "lacking" };
    expect(calcA2(data)).toBe(8.75);
    const unreadable = filledData({ a: slotMap({ time: "on-time", content: "unreadable" }) });
    expect(calcA2(unreadable)).toBe(0);
  });

  it("A1/A2 batal dihitung bila ada slot kosong", () => {
    const data = filledData();
    delete data.a[tugas3SlotKey("12", "rumah")];
    expect(calcA1(data)).toBeNull();
    expect(calcA2(data)).toBeNull();
  });

  it("D1 adalah rata-rata delapan slot yang dihadiri", () => {
    expect(calcD1(filledData()).score).toBe(10);
    const mixed = filledData();
    mixed.d1["10-lab"] = { status: "hadir", score: 9 };
    mixed.d1["10-rumah"] = { status: "hadir", score: 8 };
    expect(calcD1(mixed).score).toBe(9.63);
    const izin = filledData();
    izin.d1["10-lab"] = { status: "izin", score: null };
    expect(calcD1(izin).score).toBe(10);
  });

  it("D1 manual review bila tidak ada slot dihadiri", () => {
    const data = filledData();
    for (const { key } of allTugas3Slots()) data.d1[key] = { status: "izin", score: null };
    const result = calcD1(data);
    expect(result.manualReview).toBe(true);
    expect(result.score).toBeNull();
  });

  it("D2 mulai 10, dikurangi penalti, minimum 0", () => {
    expect(calcD2(filledData())).toBe(10);
    expect(calcD2(filledData({ d2: [{ week: "10", slot: "lab", code: "P1", note: "" }, { week: "11", slot: "rumah", code: "P1", note: "" }] }))).toBe(8);
    expect(calcD2(filledData({ d2Reviewed: false }))).toBeNull();
    const max = Array.from({ length: 6 }, (_, i) => ({ week: "10", slot: "lab" as const, code: "P3" as const, note: "" }));
    expect(calcD2(filledData({ d2: max }))).toBe(0);
  });

  it("deductionByCode mengelompokkan penalti per kode", () => {
    const data = filledData({
      d2: [
        { week: "10", slot: "lab", code: "P1", note: "" },
        { week: "11", slot: "rumah", code: "P1", note: "" },
        { week: "12", slot: "lab", code: "P3", note: "" },
      ],
    });
    expect(deductionByCode(data)).toEqual({ P1: 2, P3: 2 });
  });

  it("contoh simulasi revisi menghasilkan 89,38", () => {
    const data = filledData({
      a: {
        ...slotMap({ time: "on-time", content: "suitable" }),
        "10-lab": { time: "late", content: "suitable" },
      },
      b: {
        B1: { level: "Sangat Baik", score: 5, note: "" },
        B2: { level: "Sangat Baik", score: 14, note: "" },
        B3: { level: "Sangat Baik", score: 13, note: "" },
        B4: { level: "Sangat Baik", score: 9, note: "" },
        B5: { level: "Baik", score: 8, note: "" },
        C: { level: "Sangat Baik", score: 5, note: "" },
      },
      d1: { ...d1Map(), "10-lab": { status: "hadir", score: 9 }, "10-rumah": { status: "hadir", score: 8 } },
      d2: [
        { week: "10", slot: "lab", code: "P1", note: "" },
        { week: "11", slot: "rumah", code: "P1", note: "" },
        { week: "12", slot: "lab", code: "P2", note: "" },
      ],
      d2Reviewed: true,
    });
    const result = calculateTugas3(data);
    expect(result.scores.A1).toBe(8.75);
    expect(result.scores.A2).toBe(10);
    expect(result.scores.D1).toBe(9.63);
    expect(result.scores.D2).toBe(7);
    expect(result.total).toBe(89.38);
  });

  it("normalisasi data lama memindahkan kunci minggu ke slot lab", () => {
    const data = pickTugas3Data({ a: { "10": { time: "on-time", content: "suitable" } } });
    expect(getTugas3SlotEntry(data, "10", "lab").time).toBe("on-time");
    expect(getTugas3SlotEntry(data, "10", "rumah").time).toBe("");
  });
});

describe("Tugas 3 validation", () => {
  it("menerima data lengkap", () => {
    expect(() => validateTugas3(filledData())).not.toThrow();
  });

  it("menolak kunci slot yang tidak dikenal", () => {
    const data = filledData();
    data.a["14-lab"] = { time: "on-time", content: "suitable" };
    expect(() => validateTugas3(data)).toThrow();
  });

  it("menolak skor di luar rentang kategori", () => {
    expect(() => validateTugas3(filledData({ b: { ...filledData().b, B2: { level: "Sangat Baik", score: 16, note: "" } } }))).toThrow();
    expect(() => validateTugas3(filledData({ b: { ...filledData().b, B1: { level: "Baik", score: 5, note: "" } } }))).toThrow();
  });

  it("menolak skor D1 di luar 0-10 dan izin yang memiliki skor", () => {
    const bad = filledData();
    bad.d1["10-lab"] = { status: "hadir", score: 11 };
    expect(() => validateTugas3(bad)).toThrow();
    const izin = filledData();
    izin.d1["10-lab"] = { status: "izin", score: 9 };
    expect(() => validateTugas3(izin)).toThrow();
  });

  it("menolak pelanggaran tanpa slot yang valid", () => {
    expect(() => validateTugas3(filledData({ d2: [{ week: "10", slot: "rumah", code: "P9" as any, note: "" }] }))).toThrow();
  });
});

describe("Tugas 3 rubric", () => {
  it("sepuluh aspek dengan total bobot 100", () => {
    expect(TUGAS3_ASPECTS).toHaveLength(10);
    expect(TUGAS3_ASPECTS.reduce((sum, a) => sum + a.max, 0)).toBe(100);
  });

  it("delapan jenis pelanggaran", () => {
    expect(TUGAS3_VIOLATIONS).toHaveLength(8);
  });

  it("B dan C berasal dari Laporan Final minggu ke-13", () => {
    for (const code of ["B1", "B2", "B3", "B4", "B5", "C"]) {
      expect(TUGAS3_ASPECTS.find((a) => a.code === code)?.source).toContain("Laporan Final minggu ke-13");
    }
  });

  it("data kosong menghasilkan status empty", () => {
    const result = calculateTugas3(emptyTugas3Data());
    expect(result.status).toBe("empty");
    expect(result.total).toBe(0);
  });
});
