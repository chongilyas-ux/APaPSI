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
  TUGAS3_WEEKS,
  TUGAS3_ASPECTS,
  TUGAS3_VIOLATIONS,
  type Tugas3Data,
} from "./domain";

function filledData(overrides: Partial<Tugas3Data> = {}): Tugas3Data {
  return {
    a: {
      "10": { time: "on-time", content: "suitable" },
      "11": { time: "on-time", content: "suitable" },
    },
    b: {
      B1: { level: "Sangat Baik", score: 5, note: "" },
      B2: { level: "Sangat Baik", score: 15, note: "" },
      B3: { level: "Sangat Baik", score: 15, note: "" },
      B4: { level: "Sangat Baik", score: 10, note: "" },
      B5: { level: "Sangat Baik", score: 10, note: "" },
      C: { level: "Sangat Baik", score: 5, note: "" },
    },
    d1: {
      "10": { status: "hadir", score: 9 },
      "11": { status: "hadir", score: 8 },
    },
    d2: [],
    d2Reviewed: true,
    ...overrides,
  };
}

describe("Tugas 3 calculation", () => {
  it("total maksimal 100 dengan nilai sempurna", () => {
    const data = filledData({ d1: { "10": { status: "hadir", score: 10 }, "11": { status: "hadir", score: 10 } } });
    const result = calculateTugas3(data);
    expect(result.total).toBe(100);
    expect(result.complete).toBe(true);
    expect(result.status).toBe("complete");
    expect(result.required).toBe(10);
    expect(result.completed).toBe(10);
  });

  it("A1: 0 terlambat = 10, 1 terlambat = 8, 2 terlambat = 6", () => {
    expect(calcA1(filledData())).toBe(10);
    expect(calcA1(filledData({ a: { "10": { time: "late", content: "suitable" }, "11": { time: "on-time", content: "suitable" } } }))).toBe(8);
    expect(calcA1(filledData({ a: { "10": { time: "late", content: "suitable" }, "11": { time: "late", content: "suitable" } } }))).toBe(6);
  });

  it("A1: 'Tidak mengumpulkan' dihitung sebagai terlambat", () => {
    expect(calcA1(filledData({ a: { "10": { time: "missing", content: "missing" }, "11": { time: "on-time", content: "suitable" } } }))).toBe(8);
  });

  it("A2: 0 kurang = 10, 1 kurang = 8, 2 kurang = 6", () => {
    expect(calcA2(filledData())).toBe(10);
    expect(calcA2(filledData({ a: { "10": { time: "on-time", content: "lacking" }, "11": { time: "on-time", content: "suitable" } } }))).toBe(8);
    expect(calcA2(filledData({ a: { "10": { time: "on-time", content: "unreadable" }, "11": { time: "on-time", content: "missing" } } }))).toBe(6);
  });

  it("D1: rata-rata dua pertemuan dengan desimal", () => {
    expect(calcD1(filledData()).score).toBe(8.5);
    expect(calcD1(filledData({ d1: { "10": { status: "hadir", score: 9 }, "11": { status: "izin", score: null } } })).score).toBe(9);
  });

  it("D1: manual review bila tidak ada pertemuan diikuti", () => {
    const result = calcD1(filledData({ d1: { "10": { status: "izin", score: null }, "11": { status: "izin", score: null } } }));
    expect(result.manualReview).toBe(true);
    expect(result.score).toBeNull();
  });

  it("D2: mulai 10, dikurangi penalti, minimum 0", () => {
    expect(calcD2(filledData())).toBe(10);
    expect(calcD2(filledData({ d2: [{ week: "10", code: "P1", note: "" }, { week: "11", code: "P1", note: "" }] }))).toBe(8);
    expect(calcD2(filledData({ d2: [{ week: "10", code: "P3", note: "" }, { week: "11", code: "P7", note: "" }, { week: "10", code: "P8", note: "" }] }))).toBe(4);
    expect(calcD2(filledData({ d2: [{ week: "10", code: "P3", note: "" }, { week: "11", code: "P7", note: "" }, { week: "10", code: "P8", note: "" }, { week: "11", code: "P8", note: "" }, { week: "10", code: "P3", note: "" }] }))).toBe(0);
    expect(calcD2(filledData({ d2Reviewed: false }))).toBeNull();
  });

  it("deductionByCode mengelompokkan penalti per kode", () => {
    expect(deductionByCode(filledData({ d2: [{ week: "10", code: "P1", note: "" }, { week: "11", code: "P1", note: "" }, { week: "10", code: "P3", note: "" }] }))).toEqual({ P1: 2, P3: 2 });
  });

  it("contoh simulasi: nilai akhir 87,5", () => {
    const data = filledData({
      a: { "10": { time: "late", content: "suitable" }, "11": { time: "on-time", content: "suitable" } },
      b: {
        B1: { level: "Sangat Baik", score: 5, note: "" },
        B2: { level: "Sangat Baik", score: 14, note: "" },
        B3: { level: "Sangat Baik", score: 13, note: "" },
        B4: { level: "Sangat Baik", score: 9, note: "" },
        B5: { level: "Baik", score: 8, note: "" },
        C: { level: "Sangat Baik", score: 5, note: "" },
      },
      d1: { "10": { status: "hadir", score: 9 }, "11": { status: "hadir", score: 8 } },
      d2: [{ week: "10", code: "P1", note: "" }, { week: "11", code: "P1", note: "" }, { week: "10", code: "P2", note: "" }],
      d2Reviewed: true,
    });
    const result = calculateTugas3(data);
    expect(result.scores.A1).toBe(8);
    expect(result.scores.A2).toBe(10);
    expect(result.scores.D1).toBe(8.5);
    expect(result.scores.D2).toBe(7);
    expect(result.total).toBe(87.5);
  });
});

describe("Tugas 3 validation", () => {
  it("menerima data lengkap", () => {
    expect(() => validateTugas3(filledData())).not.toThrow();
  });

  it("menolak skor di luar rentang kategori", () => {
    expect(() => validateTugas3(filledData({ b: { ...filledData().b, B2: { level: "Sangat Baik", score: 16, note: "" } } }))).toThrow();
    expect(() => validateTugas3(filledData({ b: { ...filledData().b, B1: { level: "Baik", score: 5, note: "" } } }))).toThrow();
  });

  it("menolak skor D1 di luar 0-10", () => {
    expect(() => validateTugas3(filledData({ d1: { "10": { status: "hadir", score: 11 }, "11": { status: "hadir", score: 8 } } }))).toThrow();
  });

  it("menolak status izin yang memiliki skor", () => {
    expect(() => validateTugas3(filledData({ d1: { "10": { status: "izin", score: 9 }, "11": { status: "hadir", score: 8 } } }))).toThrow();
  });

  it("menolak kode pelanggaran yang tidak dikenal", () => {
    expect(() => validateTugas3(filledData({ d2: [{ week: "10", code: "P9" as any, note: "" }] }))).toThrow();
  });
});

describe("Tugas 3 rubric", () => {
  it("memiliki 10 aspek dengan total bobot 100", () => {
    expect(TUGAS3_ASPECTS).toHaveLength(10);
    expect(TUGAS3_ASPECTS.reduce((sum, a) => sum + a.max, 0)).toBe(100);
  });

  it("memiliki 8 jenis pelanggaran", () => {
    expect(TUGAS3_VIOLATIONS).toHaveLength(8);
  });

  it("data kosong menghasilkan status empty", () => {
    const result = calculateTugas3(emptyTugas3Data());
    expect(result.status).toBe("empty");
    expect(result.total).toBe(0);
  });
});
