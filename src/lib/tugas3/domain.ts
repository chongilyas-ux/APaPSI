// Engine penilaian Tugas 3 (Tahap III - Perancangan Antarmuka Pengguna/UI/UX).
// Sumber: instruksi Tugas 3 (Rubrik Penilaian ui ux.pdf).
// Fungsi murni & terpusat - komponen UI TIDAK memuat rumus.
// Struktur paralel dengan src/lib/cpmk2/domain.ts (CPMK 2) agar polanya konsisten.

export const TUGAS3_WEEKS = ["10", "11"] as const;
export type Tugas3Week = (typeof TUGAS3_WEEKS)[number];

export type TimeStatus = "" | "on-time" | "late" | "missing";
export type ContentStatus = "" | "suitable" | "lacking" | "unreadable" | "missing";
export type AttendanceStatus = "" | "hadir" | "izin" | "alpa";
export type ViolationCode = "P1" | "P2" | "P3" | "P4" | "P5" | "P6" | "P7" | "P8";

export type SlotEntry = { time: TimeStatus; content: ContentStatus };
export type Criterion = { level: string; min: number; max: number; description: string };
export type Violation = { code: ViolationCode; name: string; penalty: number };

export type Tugas3Data = {
  /** A1/A2: per minggu (10, 11) -> {time, content}. */
  a: Record<string, SlotEntry>;
  /** B1-B5 dan C: { level, score, note }. */
  b: Record<string, { level: string; score: number | null; note: string }>;
  /** D1: per minggu -> {status, score}. */
  d1: Record<string, { status: AttendanceStatus; score: number | null }>;
  /** D2: catatan pelanggaran satu-per-satu. */
  d2: Array<{ week: string; code: ViolationCode; note: string }>;
  /** Pernyataan asisten bahwa catatan pelanggaran sudah diperiksa (termasuk nihil). */
  d2Reviewed: boolean;
};

export type Tugas3Result = {
  scores: {
    A1: number | null;
    A2: number | null;
    B1: number | null;
    B2: number | null;
    B3: number | null;
    B4: number | null;
    B5: number | null;
    C: number | null;
    D1: number | null;
    D2: number | null;
  };
  completed: number;
  required: number;
  complete: boolean;
  total: number;
  /** D1 tidak bisa dihitung: tidak ada pertemuan yang diikuti (izin/alpa semua). */
  manualReview: boolean;
  status: "empty" | "partial" | "complete" | "manual-review";
};

export type RubricAspect = { code: string; name: string; max: number; group: string; criteria?: Criterion[]; rule?: string };
export type RubricGroup = { code: string; name: string; max: number; aspects: RubricAspect[] };

const LEVELS = ["Sangat Baik", "Baik", "Cukup", "Kurang"];

function criteria(ranges: Array<[number, number]>, descriptions: string[]): Criterion[] {
  return ranges.map(([min, max], index) => ({
    level: LEVELS[index] as string,
    min,
    max,
    description: descriptions[index] as string,
  }));
}

// ---------------------------------------------------------------------------
// Rubrik: aspek, kriteria, bobot, dan kelompok utama.
// ---------------------------------------------------------------------------

type AspectRow = [code: string, name: string, max: number, ranges: Array<[number, number]>, descriptions: string[]];

const criterionRows: AspectRow[] = [
  [
    "B1",
    "Tinjauan pustaka dan prinsip desain UI/UX",
    5,
    [[5, 5], [4, 4], [2, 3], [0, 1]],
    [
      "Membahas konsep UI/UX dan prinsip desain, meliputi tata letak, tipografi, warna, dan navigasi. Disertai analisis singkat website atau aplikasi pembanding yang mirip dengan studi kasus. Menggunakan minimal dua sumber referensi dan disitasi.",
      "Konsep cukup lengkap, tetapi analisis pembanding belum ada atau referensi hanya satu sumber.",
      "Konsep kurang lengkap atau tanpa sitasi.",
      "Tidak relevan atau tidak ada.",
    ],
  ],
  [
    "B2",
    "Wireframe (low-fidelity)",
    15,
    [[13, 15], [10, 12], [6, 9], [0, 5]],
    [
      "Wireframe dibuat di Figma untuk seluruh halaman utama sistem, misalnya login, beranda, form input, dan daftar data. Tata letak dan navigasi jelas serta setiap wireframe disertai penjelasan singkat.",
      "Wireframe seluruh halaman utama sudah ada, tetapi tata letak atau navigasi kurang jelas pada beberapa halaman.",
      "Wireframe hanya tersedia untuk sebagian halaman utama.",
      "Wireframe tidak sesuai dengan studi kasus atau tidak ada.",
    ],
  ],
  [
    "B3",
    "Desain UI (high-fidelity)",
    15,
    [[13, 15], [10, 12], [6, 9], [0, 5]],
    [
      "Desain high-fidelity dibuat untuk seluruh halaman pada wireframe. Warna, tipografi, dan ikon konsisten antarhalaman. Teks dan tombol mudah dibaca serta dikenali.",
      "Seluruh halaman sudah didesain, tetapi terdapat ketidakkonsistensi kecil pada warna, huruf, atau ukuran elemen.",
      "Desain hanya untuk sebagian halaman atau tampilan sulit dibaca.",
      "Desain tidak sesuai dengan wireframe atau studi kasus, atau tidak ada.",
    ],
  ],
  [
    "B4",
    "User flow dan prototipe interaktif",
    10,
    [[9, 10], [7, 8], [4, 6], [0, 3]],
    [
      "User flow digambarkan untuk proses utama setiap aktor dan sesuai dengan use case. Halaman-halaman dihubungkan pada mode Prototype di Figma sehingga alur utama dapat dijalankan.",
      "User flow dan prototipe sudah ada, tetapi sebagian alur belum terhubung atau belum sesuai dengan use case.",
      "Hanya terdapat user flow tanpa prototipe interaktif, atau sebaliknya.",
      "Tidak ada user flow maupun prototipe interaktif.",
    ],
  ],
  [
    "B5",
    "Kesesuaian desain dengan kebutuhan pengguna dan basis data",
    10,
    [[9, 10], [7, 8], [4, 6], [0, 3]],
    [
      "Fitur pada desain mencakup kebutuhan pengguna dan use case dari tahap I. Field pada form input/output sesuai dengan kolom tabel basis data tahap II.",
      "Sebagian besar sudah sesuai, tetapi ada beberapa fitur atau field yang belum sesuai.",
      "Banyak fitur atau field yang tidak sesuai dengan kebutuhan atau basis data.",
      "Desain tidak berkaitan dengan kebutuhan dan basis data studi kasus.",
    ],
  ],
  [
    "C",
    "Tata tulis dan format",
    5,
    [[5, 5], [4, 4], [2, 3], [0, 1]],
    [
      "Sistematika sesuai template; gambar wireframe, desain, dan user flow bernomor, berjudul, dan terbaca; tautan Figma dicantumkan; bahasa baku.",
      "Terdapat kesalahan kecil pada penomoran atau bahasa.",
      "Sistematika kurang runtut atau beberapa gambar sulit dibaca.",
      "Tidak mengikuti template.",
    ],
  ],
];

const D1_RANGES: Array<[number, number]> = [[9, 10], [7, 8], [4, 6], [0, 3]];
const D1_DESCRIPTIONS = [
  "Mengerjakan tugas praktikum dengan sungguh-sungguh selama sesi dan target tugas sesi tercapai.",
  "Mengerjakan tugas dengan sungguh-sungguh, tetapi target tugas sesi belum sepenuhnya tercapai.",
  "Mengerjakan tugas, tetapi sering tidak fokus dan perlu diingatkan lebih dari satu kali.",
  "Hampir tidak mengerjakan tugas praktikum selama sesi atau tidak hadir tanpa keterangan.",
];

function byRow(row: AspectRow, group: string): RubricAspect {
  const [code, name, max, ranges, descriptions] = row;
  return { code, name, max, group, criteria: criteria(ranges, descriptions) };
}

/** Aspek B1-B5 dan C (berbeda melalui grup). */
export const TUGAS3_CRITERION_ASPECTS: RubricAspect[] = criterionRows.map((row) => byRow(row, row[0] === "C" ? "Tata Tulis" : "Substansi"));

/** D1 (sama rentang kriteria dengan B4/B5). */
export const TUGAS3_D1_ASPECT: RubricAspect = {
  code: "D1",
  name: "Kesungguhan dan keaktifan",
  max: 10,
  group: "Sikap",
  criteria: criteria(D1_RANGES, D1_DESCRIPTIONS),
};

export const TUGAS3_ASPECTS: RubricAspect[] = [
  {
    code: "A1",
    name: "Ketepatan waktu pengumpulan",
    max: 10,
    group: "Administrasi",
    rule: "A1 = 10 - 2 x jumlah status terlambat. Status 'Tidak mengumpulkan' dihitung sebagai satu terlambat.",
  },
  {
    code: "A2",
    name: "Kondisi isi saat pengumpulan",
    max: 10,
    group: "Administrasi",
    rule: "A2 = 10 - 2 x jumlah status kurang. Status 'Masih kurang', 'Tidak bisa dibuka', dan 'Tidak mengumpulkan' dihitung sebagai satu kurang.",
  },
  ...TUGAS3_CRITERION_ASPECTS,
  TUGAS3_D1_ASPECT,
  {
    code: "D2",
    name: "Kepatuhan tata tertib praktikum",
    max: 10,
    group: "Sikap",
    rule: "D2 = MAX(0, 10 - total pengurangan pelanggaran). Nilai awal 10; setiap kejadian pelanggaran mengurangi sesuai bobotnya.",
  },
];

export const TUGAS3_VIOLATIONS: Violation[] = [
  { code: "P1", name: "Bermain HP untuk keperlukan di luar praktikum (media sosial, chat, game, video) selama sesi berlangsung.", penalty: 1 },
  { code: "P2", name: "Menonton video, membuka media sosial, bermain game, atau membuka situs hiburan di komputer praktikum.", penalty: 1 },
  { code: "P3", name: "Tidak mengerjakan tugas praktikum selama sesi (mengerjakan tugas mata kuliah lain, hanya diam, atau tidur).", penalty: 2 },
  { code: "P4", name: "Terlambat hadir lebih dari 15 menit tanpa alasan yang dapat diterima.", penalty: 1 },
  { code: "P5", name: "Meninggalkan ruang praktikum tanpa izin atau pulang sebelum sesi selesai.", penalty: 1 },
  { code: "P6", name: "Membuat gaduh atau mengganggu mahasiswa lain yang sedang mengerjakan tugas.", penalty: 1 },
  { code: "P7", name: "Menyalin pekerjaan mahasiswa atau kelompok lain, termasuk desain dan prototipe Figma, dan mengakuinya sebagai hasil sendiri.", penalty: 2 },
  { code: "P8", name: "Tidak hadir praktikum tanpa keterangan.", penalty: 2 },
];

export const TUGAS3_LABEL = "Tugas 3 - Tahap III (Perancangan Antarmuka Pengguna/UI/UX)";

// Kelompok utama: A (Administrasi, 20), B (Substansi, 55), C (Tata Tulis, 5), D (Sikap, 20).
export const TUGAS3_GROUPS: RubricGroup[] = [
  { code: "A", name: "Administrasi Pengumpulan", max: 20, aspects: TUGAS3_ASPECTS.filter((a) => a.group === "Administrasi") },
  { code: "B", name: "Substansi Laporan", max: 55, aspects: TUGAS3_ASPECTS.filter((a) => a.group === "Substansi") },
  { code: "C", name: "Tata Tulis dan Format", max: 5, aspects: TUGAS3_ASPECTS.filter((a) => a.group === "Tata Tulis") },
  { code: "D", name: "Sikap Selama Praktikum", max: 20, aspects: TUGAS3_ASPECTS.filter((a) => a.group === "Sikap") },
];

// ---------------------------------------------------------------------------
// Data kosong & utilitas.
// ---------------------------------------------------------------------------

export function emptyTugas3Data(): Tugas3Data {
  return { a: {}, b: {}, d1: {}, d2: [], d2Reviewed: false };
}

/** Normalisasi bentuk lama `a` (per minggu: {time, content}) ke Tugas3Data["a"]. */
export function normalizeTugas3A(a: any): Tugas3Data["a"] {
  const out: Tugas3Data["a"] = {};
  if (!a || typeof a !== "object") return out;
  for (const [week, entry] of Object.entries(a as Record<string, any>)) {
    if (!entry || typeof entry !== "object") continue;
    // format langsung: {time, content} per minggu
    if ("time" in entry || "content" in entry) {
      out[week] = { time: entry.time ?? "", content: entry.content ?? "" };
    }
  }
  return out;
}

/** Pemilihan data Tugas 3 dari bentuk mentah (misalnya dari jsonb). */
export function pickTugas3Data(data: any): Tugas3Data {
  return {
    a: normalizeTugas3A(data?.a),
    b: data?.b ?? {},
    d1: data?.d1 ?? {},
    d2: Array.isArray(data?.d2) ? data.d2 : [],
    d2Reviewed: Boolean(data?.d2Reviewed),
  };
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

// ---------------------------------------------------------------------------
// Perhitungan A1/A2 (dari status pengumpulan minggu ke-10 dan ke-11).
// ---------------------------------------------------------------------------

function calcA1Records(data: Tugas3Data): { late: number; kurang: number; recorded: boolean } {
  let late = 0;
  let kurang = 0;
  let recorded = true;
  for (const week of TUGAS3_WEEKS) {
    const entry = data.a[week];
    if (!entry || !entry.time || !entry.content) {
      recorded = false;
      continue;
    }
    if (entry.time === "late" || entry.time === "missing") late++;
    if (entry.content === "lacking" || entry.content === "unreadable" || entry.content === "missing") kurang++;
  }
  return { late, kurang, recorded };
}

export function calcA1(data: Tugas3Data): number | null {
  const { late, recorded } = calcA1Records(data);
  return recorded ? Math.max(0, 10 - late * 2) : null;
}

export function calcA2(data: Tugas3Data): number | null {
  const { kurang, recorded } = calcA1Records(data);
  return recorded ? Math.max(0, 10 - kurang * 2) : null;
}

// ---------------------------------------------------------------------------
// Perhitungan D1 (rata-rata skor minggu yang diikuti) & D2 (deduction).
// ---------------------------------------------------------------------------

export function calcD1(data: Tugas3Data): { score: number | null; manualReview: boolean; recorded: boolean } {
  let recorded = true;
  const attendedScores: number[] = [];
  for (const week of TUGAS3_WEEKS) {
    const entry = data.d1[week];
    if (!entry || !entry.status) {
      recorded = false;
      continue;
    }
    if (entry.status === "hadir") {
      if (entry.score === null) recorded = false;
      else attendedScores.push(entry.score);
    }
    // izin/alpa: tanpa skor pada minggu itu.
  }
  if (!attendedScores.length && recorded) return { score: null, manualReview: true, recorded };
  if (!recorded) return { score: null, manualReview: false, recorded };
  const avg = attendedScores.reduce((sum, value) => sum + value, 0) / attendedScores.length;
  return { score: round2(avg), manualReview: false, recorded };
}

export function calcD2(data: Tugas3Data): number | null {
  if (!data.d2Reviewed) return null;
  const deduction = data.d2.reduce((sum, entry) => {
    const violation = TUGAS3_VIOLATIONS.find((item) => item.code === entry.code);
    return sum + (violation?.penalty ?? 0);
  }, 0);
  return Math.max(0, 10 - deduction);
}

export function deductionByCode(data: Tugas3Data): Record<string, number> {
  const result: Record<string, number> = {};
  for (const entry of data.d2) {
    const violation = TUGAS3_VIOLATIONS.find((item) => item.code === entry.code);
    if (violation) result[entry.code] = (result[entry.code] ?? 0) + violation.penalty;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Kalkulasi keseluruhan.
// ---------------------------------------------------------------------------

export function calculateTugas3(data: Tugas3Data): Tugas3Result {
  const a1 = calcA1(data);
  const a2 = calcA2(data);
  const d1 = calcD1(data);
  const d2 = calcD2(data);
  const scores = { A1: a1, A2: a2, D1: d1.score, D2: d2 } as Tugas3Result["scores"];
  for (const aspect of TUGAS3_CRITERION_ASPECTS) {
    const entry = data.b[aspect.code];
    (scores as Record<string, number | null>)[aspect.code] = entry && entry.score !== null ? entry.score : null;
  }
  const values = Object.values(scores).filter((value) => value != null) as number[];
  const completed = values.length;
  const required = 10;
  const total = round2(values.reduce((sum, value) => sum + value, 0));
  const touched =
    Object.keys(data.a).length > 0 ||
    Object.keys(data.b).length > 0 ||
    Object.keys(data.d1).length > 0 ||
    data.d2.length > 0 ||
    data.d2Reviewed;
  const complete = !d1.manualReview && completed === required;
  return {
    scores,
    completed,
    required,
    complete,
    total,
    manualReview: d1.manualReview,
    status: d1.manualReview && touched ? "manual-review" : !touched ? "empty" : complete ? "complete" : "partial",
  };
}

// ---------------------------------------------------------------------------
// Validasi data.
// ---------------------------------------------------------------------------

function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const TIME_VALUES: TimeStatus[] = ["", "on-time", "late", "missing"];
const CONTENT_VALUES: ContentStatus[] = ["", "suitable", "lacking", "unreadable", "missing"];
const ATTENDANCE_VALUES: AttendanceStatus[] = ["", "hadir", "izin", "alpa"];
const TUGAS3_WEEKS_LIST = TUGAS3_WEEKS as readonly string[];

export function validateTugas3(data: Tugas3Data) {
  ensure(
    data && typeof data === "object" && data.a && data.b && data.d1 && Array.isArray(data.d2),
    "Data penilaian tidak valid.",
  );
  ensure(typeof data.d2Reviewed === "boolean", "Status pemeriksaan pelanggaran tidak valid.");
  for (const [week, entry] of Object.entries(data.a)) {
    ensure(TUGAS3_WEEKS_LIST.includes(week) && entry && typeof entry === "object", `Status pengumpulan minggu ${week} tidak valid.`);
    const s = entry as SlotEntry;
    ensure(
      TIME_VALUES.includes(s.time) && CONTENT_VALUES.includes(s.content),
      `Status pengumpulan minggu ${week} tidak valid.`,
    );
  }
  for (const [code, entry] of Object.entries(data.b)) {
    const aspect = TUGAS3_ASPECTS.find((item) => item.code === code && item.criteria);
    ensure(aspect && entry && typeof entry.note === "string" && entry.note.length <= 5000, `Aspek ${code} tidak valid.`);
    if (entry.score === null) continue;
    ensure(!!entry.level, `Kategori ${code} belum dipilih.`);
    const criterion = aspect!.criteria!.find((item) => item.level === entry.level);
    const score = entry.score;
    ensure(
      criterion && Number.isInteger(score) && score >= criterion.min && score <= criterion.max,
      `Skor ${code} harus dalam rentang ${entry.level} (0-${aspect!.max}).`,
    );
  }
  for (const [week, entry] of Object.entries(data.d1)) {
    ensure(
      TUGAS3_WEEKS_LIST.includes(week) && entry && ATTENDANCE_VALUES.includes(entry.status),
      `Status kehadiran minggu ${week} tidak valid.`,
    );
    if (entry.status === "hadir") {
      ensure(Number.isInteger(entry.score) && entry.score! >= 0 && entry.score! <= 10, `Skor D1 minggu ${week} harus 0-10.`);
    }
    ensure(
      entry.status !== "izin" || entry.score === null,
      "Pertemuan izin sah tidak memiliki skor manual.",
    );
  }
  for (const entry of data.d2) {
    ensure(
      entry && TUGAS3_WEEKS_LIST.includes(entry.week) && TUGAS3_VIOLATIONS.some((item) => item.code === entry.code),
      "Catatan pelanggaran tidak valid.",
    );
    ensure(typeof entry.note === "string" && entry.note.length <= 1000, "Catatan pelanggaran terlalu panjang.");
  }
}

export function formatTugas3Score(value: number | null | undefined) {
  return value == null
    ? "-"
    : value.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}
