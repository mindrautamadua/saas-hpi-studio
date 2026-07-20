/**
 * Client-side data layer untuk HPI Studio — engagement, RCA assessment, solusi.
 * SEMUA akses data lewat route server ber-guard tenant (requireCompany/
 * requireEngagement). Tidak ada lagi akses anon client langsung: company_id
 * di-scope dari sesi di server, bukan dari klien.
 */

/** Helper fetch JSON — throw dengan pesan error server bila non-2xx. */
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init?.body ? { headers: { "Content-Type": "application/json" }, ...init } : init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error ?? "Permintaan gagal.");
  return j as T;
}

export type EngagementStatus = "draft" | "diagnosing" | "solution" | "done";

/** Satu KPI terkait job function (dari IHCMIS). */
export interface KpiRow {
  kode_kpi: string;
  kpi: string;
  satuan: string | null;
  perspektif: string | null;
  polaritas: string | null;
  frekuensi: string | null;
  tahun: number | null;
  bulan: number | null;
  avg_sasaran: number | null;
  avg_realisasi: number | null;
  achievement: number | null;
  n_pengemban: number | null;
}

export interface KpiSnapshot {
  jobFunction: string;
  divisions: string[];
  meta: {
    year: number | null;
    month: number | null;
    avgAchievement: number;
    gap: number;
    totalKpi: number;
    underTarget: number;
  };
  kpis: KpiRow[];
}

export interface DivisionOption {
  divisi: string;
  employees: number;
  kpi_count: number;
}

export interface Consultant {
  id: string;
  nama: string;
  jabatan: string | null;
  divisi: string | null;
  company_id: string | null;
  company_name: string | null;
}

export interface JobFunctionOption {
  job_function: string;
  employees: number;
  kpi_count: number;
}

export interface Engagement {
  id: string;
  code: string | null; // human-ID, mis. ENG-2026-001 (auto-generate via trigger DB)
  title: string;
  client_unit: string | null;
  company_id: string | null;
  company_name: string | null;
  org_unit_id: string | null;
  org_unit_name?: string | null; // dilampirkan server (bukan kolom) untuk tampilan
  business_goal: string | null;
  target_performance: string | null;
  current_performance: string | null;
  performance_gap: string | null;
  job_functions: string[];
  consultant: string | null;
  status: EngagementStatus;
  kpi_snapshot: KpiSnapshot | null;
  deadline: string | null;
  finalized_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Respons per faktor BEM dalam satu assessment. */
export interface FactorResponse {
  /** nilai probe 1–5 (1 = sangat tidak setuju, 5 = sangat setuju; skor rendah = faktor bermasalah) */
  probes: number[];
  /** rerata probe (0–5); makin rendah makin jadi root cause */
  score: number;
  note: string;
  /** root cause yang dicentang konsultan untuk faktor ini */
  causes: string[];
}

export interface SelectedSolution {
  factorKey: string;
  solution: string;
  detail?: string;
  source?: "ai" | "manual";   // asal solusi (default 'ai' bila tak ada)
}

export interface AiRcaResult {
  summary: string;
  rankedFactors: { factorKey: string; factorName: string; severity: number; rationale: string }[];
  rootCauses: { factorKey: string; cause: string; evidence: string }[];
  goodPractices?: { factorKey: string; practice: string; evidence: string }[];
  recommendations: { factorKey: string; solution: string; type: "generic" | "specific"; rationale: string; benchmarkScore?: number }[];
  generatedAt?: string;
}

export interface RcaAssessment {
  id: string;
  engagement_id: string;
  title: string;
  context_notes: string | null;
  practice_notes: string | null;   // praktik kerja positif (cara kerja pada KPI tercapai)
  responses: Record<string, FactorResponse>;
  selected_causes: { factorKey: string; cause: string }[];
  selected_solutions: SelectedSolution[];
  ai_result: AiRcaResult | null;
  created_at: string;
  updated_at: string;
}

// ─────────────────────────────────────────────────────────── Engagements

export async function listEngagements(): Promise<Engagement[]> {
  return (await api<{ engagements: Engagement[] }>("/api/engagements")).engagements;
}

export async function getEngagement(id: string): Promise<Engagement | null> {
  try {
    return (await api<{ engagement: Engagement }>(`/api/engagements/${id}`)).engagement;
  } catch {
    return null;
  }
}

export async function createEngagement(input: Partial<Engagement>): Promise<Engagement> {
  return (await api<{ engagement: Engagement }>("/api/engagements", {
    method: "POST", body: JSON.stringify(input),
  })).engagement;
}

export async function updateEngagement(id: string, patch: Partial<Engagement>): Promise<void> {
  await api(`/api/engagements/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
}

export async function deleteEngagement(id: string): Promise<void> {
  await api(`/api/engagements/${id}`, { method: "DELETE" });
}

// ─────────────────────────────────────────────────────────── Assessments

// ─────────────────────────────────────────────────────────── Participants (distributed collection)

export interface ParticipantKpi {
  kode_kpi: string; kpi: string; satuan: string | null;
  sasaran: number | null; realisasi: number | null; achievement: number | null;
}

export interface ParticipantView {
  id: string;
  nik_sap: string | null;
  nama: string | null;
  jabatan: string | null;
  divisi: string | null;
  kpis: ParticipantKpi[];
  token: string;
  secret_code: string;
  status: "pending" | "submitted";
  submitted_at: string | null;
  submission: {
    responses: Record<string, FactorResponse>;
    // string = data lama (kendala saja); objek = cara kerja + kendala per KPI
    kpi_comments: Record<string, string | { cara_kerja?: string; kendala?: string }>;
    context_notes: string | null;
  } | null;
}

export async function generateParticipants(engagementId: string): Promise<{ created: number; total: number }> {
  const r = await fetch(`/api/engagements/${engagementId}/participants`, { method: "POST" });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal membuat partisipan.");
  return j;
}

export async function fetchParticipants(engagementId: string): Promise<ParticipantView[]> {
  const r = await fetch(`/api/engagements/${engagementId}/participants`);
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal memuat partisipan.");
  return (j.participants ?? []) as ParticipantView[];
}

export async function getLatestAssessment(engagementId: string): Promise<RcaAssessment | null> {
  return (await api<{ assessment: RcaAssessment | null }>(`/api/engagements/${engagementId}/assessment`)).assessment;
}

// ─────────────────────────────────────────────────────────── Solutions (fase 5)

export type ImplStatus = "not_started" | "in_progress" | "done" | "cancelled";

export interface Solution {
  id: string;
  engagement_id: string;
  factor_key: string | null;
  name: string;
  detail: string | null;
  source: "ai" | "manual";   // asal solusi (default 'ai')
  score_impact: number;
  score_ease: number;
  score_cost: number;
  score_time: number;
  is_selected: boolean;
  what: string | null;
  success_indicator: string | null;
  why: string | null;
  who: string | null;
  when_plan: string | null;
  where_loc: string | null;
  how: string | null;
  how_much: string | null;
  // Estimasi numerik (Rp) untuk ROI di HPI Cost-Impact Analysis
  cost_idr: number | null;    // total biaya
  benefit_idr: number | null; // manfaat per tahun
  // Fase 6 — Implementation & Evaluation
  impl_status: ImplStatus;
  progress: number; // 0–100
  work_change: string | null;  // perubahan cara kerja yang diterapkan
  actual_result: string | null;
  eval_note: string | null;
  sort: number;
  created_at: string;
  updated_at: string;
}

export function solutionTotal(s: Pick<Solution, "score_impact" | "score_ease" | "score_cost" | "score_time">): number {
  return s.score_impact + s.score_ease + s.score_cost + s.score_time;
}

export interface ImplSummary {
  engagement: Engagement;
  total: number;
  done: number;
  inProgress: number;
  avgProgress: number; // 0–100
}

/** Daftar engagement yang punya ≥1 solusi terpilih, beserta ringkasan progres implementasi. */
export async function listImplementations(): Promise<ImplSummary[]> {
  return (await api<{ implementations: ImplSummary[] }>("/api/implementations")).implementations;
}

export async function listSolutions(engagementId: string): Promise<Solution[]> {
  return (await api<{ solutions: Solution[] }>(`/api/engagements/${engagementId}/solutions`)).solutions;
}

export async function createSolution(input: Partial<Solution> & { engagement_id: string; name: string }): Promise<Solution> {
  const { engagement_id, ...rest } = input;
  return (await api<{ solution: Solution }>(`/api/engagements/${engagement_id}/solutions`, {
    method: "POST", body: JSON.stringify(rest),
  })).solution;
}

export async function updateSolution(id: string, patch: Partial<Solution>): Promise<void> {
  await api(`/api/solutions/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
}

export async function deleteSolution(id: string): Promise<void> {
  await api(`/api/solutions/${id}`, { method: "DELETE" });
}

/** Satu entri riwayat update implementasi & evaluasi (snapshot per perubahan). */
export interface ImplementationUpdate {
  id: string;
  actor_name: string | null;
  impl_status: ImplStatus | null;
  progress: number | null;
  work_change: string | null;
  actual_result: string | null;
  eval_note: string | null;
  note: string | null;
  created_at: string;
}

/** Riwayat update implementasi untuk sebuah solusi (terbaru dulu). */
export async function listImplementationUpdates(solutionId: string): Promise<ImplementationUpdate[]> {
  return (await api<{ updates: ImplementationUpdate[] }>(`/api/solutions/${solutionId}/updates`)).updates;
}

/**
 * Seed tabel bpc_solutions dari solusi yang dipilih di RCA assessment,
 * HANYA untuk yang belum ada (dedup berdasarkan nama). Dipanggil sekali saat
 * membuka Solution Selection jika tabel masih kosong / ada kandidat baru.
 */
export async function seedSolutionsFromAssessment(engagementId: string): Promise<Solution[]> {
  return (await api<{ solutions: Solution[] }>(`/api/engagements/${engagementId}/solutions/seed`, {
    method: "POST",
  })).solutions;
}

export async function upsertAssessment(
  engagementId: string,
  existingId: string | null,
  patch: Partial<RcaAssessment>
): Promise<RcaAssessment> {
  return (await api<{ assessment: RcaAssessment }>(`/api/engagements/${engagementId}/assessment`, {
    method: "PUT", body: JSON.stringify({ existingId, ...patch }),
  })).assessment;
}

// ─────────────────────────────────────────────────────── KPI Review (per orang)

export interface CompanyOption {
  id: string;
  nama: string;
}

export interface PersonKpi {
  kode_kpi: string;
  kpi: string;
  satuan: string | null;
  perspektif: string | null;
  polaritas: string | null;
  sasaran: number | null;
  realisasi: number | null;
  achievement: number | null;
}

export interface PersonKpiSummary {
  nik_sap: string;
  nama: string;
  jabatan: string | null;
  divisi: string | null;
  foto_url: string | null;
  jenis_kelamin: "L" | "P" | null;
  kpis: PersonKpi[];
  totalKpi: number;
  underTarget: number;
  avgAchievement: number | null;
}

export interface PersonKpiResult {
  people: PersonKpiSummary[];
  meta: { year: number | null; month: number | null; totalPeople: number };
}

export type ReviewStatus = "on_track" | "watch" | "at_risk";

export interface KpiAiInsight {
  summary: string;
  strengths: string[];
  concerns: string[];
  recommendations: string[];
  suggestedStatus: ReviewStatus;
  generatedAt?: string;
}

export interface KpiReview {
  id: string;
  company_id: string;
  nik_sap: string;
  nama: string | null;
  jabatan: string | null;
  divisi: string | null;
  job_function: string | null;
  period_year: number | null;
  period_month: number | null;
  status: ReviewStatus;
  note: string | null;
  ai_insight: KpiAiInsight | null;
  reviewer: string | null;
  avg_achievement: number | null;
  created_at: string;
  updated_at: string;
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal memuat data.");
  return j as T;
}

export async function listCompanies(): Promise<CompanyOption[]> {
  return (await getJson<{ companies: CompanyOption[] }>("/api/hpi/companies")).companies;
}

export async function listJobFunctions(companyId: string): Promise<JobFunctionOption[]> {
  return (await getJson<{ jobFunctions: JobFunctionOption[] }>(`/api/hpi/job-functions?companyId=${companyId}`)).jobFunctions;
}

// ───────────────────────────────────── Corporate dashboard (kesehatan KPI entitas)

export interface TrendPoint { tahun: number; bulan: number; achievement: number }

export interface CorporateKpi {
  period: { tahun: number; bulan: number } | null;
  prev_period: { tahun: number; bulan: number } | null;
  periods: { tahun: number; bulan: number }[];
  overall: { achievement: number; prev: number | null; kpi_count: number; employees: number; under_target: number } | null;
  trend: TrendPoint[];
  perspektif: { perspektif: string; achievement: number; kpi_count: number; prev: number | null; series: TrendPoint[] }[];
  divisi: { divisi: string; achievement: number; kpi_count: number; employees: number; prev: number | null }[];
  heatmap: { divisi: string; perspektif: string; achievement: number }[];
  job_functions: { job_function: string; achievement: number; kpi_count: number; employees: number; prev: number | null }[];
}

export async function fetchCorporateKpi(companyId: string, period?: { tahun: number; bulan: number } | null): Promise<CorporateKpi> {
  const qs = new URLSearchParams({ companyId });
  if (period) { qs.set("year", String(period.tahun)); qs.set("month", String(period.bulan)); }
  return (await getJson<{ corporate: CorporateKpi }>(`/api/hpi/corporate?${qs.toString()}`)).corporate;
}

/** Detail KPI drill-down untuk satu divisi (opsional filter perspektif), periode terakhir. */
export interface DivisionKpiDetail {
  kode_kpi: string;
  kpi: string;
  satuan: string | null;
  perspektif: string | null;
  polaritas: string | null;
  tahun: number | null;
  bulan: number | null;
  avg_sasaran: number | null;
  avg_realisasi: number | null;
  achievement: number | null;
  n_pengemban: number;
}

export async function fetchDivisionKpis(companyId: string, divisi: string, perspektif?: string | null): Promise<DivisionKpiDetail[]> {
  const qs = new URLSearchParams({ companyId, divisi });
  if (perspektif) qs.set("perspektif", perspektif);
  return (await getJson<{ kpis: DivisionKpiDetail[] }>(`/api/hpi/corporate/division?${qs.toString()}`)).kpis;
}

/** Solusi terpilih dgn estimasi biaya/manfaat — untuk Cost-Impact Analysis (ROI). */
export interface CostImpactItem {
  id: string;
  name: string;
  factor_key: string | null;
  score_impact: number;
  cost_idr: number | null;
  benefit_idr: number | null;
  impl_status: ImplStatus;
  progress: number;
  engagement_id: string;
  engagement_title: string;
  engagement_code: string | null;
  job_function: string | null;
}

export async function fetchCostImpact(companyId: string): Promise<CostImpactItem[]> {
  return (await getJson<{ items: CostImpactItem[] }>(`/api/hpi/cost-impact?companyId=${companyId}`)).items;
}

/** Ringkasan hasil per engagement — baseline vs capaian terkini + agregasi solusi. */
export interface OutcomeItem {
  id: string;
  code: string | null;
  title: string;
  status: EngagementStatus;
  job_function: string | null;
  baseline: number | null;   // rata-rata capaian saat engagement dibuat
  current: number | null;    // rata-rata capaian terkini (KPI yg sama)
  delta: number | null;      // poin perbaikan
  kpi_total: number;
  kpi_improved: number;
  has_impact: boolean;
  solutions: number;
  done: number;
  progress: number;
  cost: number;
  benefit: number;
  roi: number | null;
}

export async function fetchOutcome(companyId: string): Promise<OutcomeItem[]> {
  return (await getJson<{ items: OutcomeItem[] }>(`/api/hpi/outcome?companyId=${companyId}`)).items;
}

export async function listDivisions(companyId: string, jobFunction: string): Promise<DivisionOption[]> {
  return (await getJson<{ divisions: DivisionOption[] }>(
    `/api/hpi/divisions?companyId=${companyId}&jobFunction=${encodeURIComponent(jobFunction)}`
  )).divisions;
}

export async function fetchPersonKpis(
  companyId: string,
  jobFunction: string,
  divisions?: string[]
): Promise<PersonKpiResult> {
  const qs = new URLSearchParams({ companyId, jobFunction });
  if (divisions && divisions.length) qs.set("divisions", divisions.join(","));
  return getJson<PersonKpiResult>(`/api/hpi/person-kpis?${qs.toString()}`);
}

export async function fetchKpiReviews(companyId: string, jobFunction?: string): Promise<KpiReview[]> {
  const qs = new URLSearchParams({ companyId });
  if (jobFunction) qs.set("jobFunction", jobFunction);
  return (await getJson<{ reviews: KpiReview[] }>(`/api/kpi-reviews?${qs.toString()}`)).reviews;
}

export async function saveKpiReview(input: {
  companyId: string; nikSap: string; nama?: string | null; jabatan?: string | null; divisi?: string | null;
  jobFunction?: string | null; periodYear?: number | null; periodMonth?: number | null;
  status: ReviewStatus; note?: string | null; aiInsight?: KpiAiInsight | null; reviewer?: string | null;
  avgAchievement?: number | null;
}): Promise<KpiReview> {
  const r = await fetch("/api/kpi-reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal menyimpan review.");
  return j.review as KpiReview;
}

// ─────────────────────────────────────────────────────── Audit log (P2)

export interface AuditLog {
  id: string;
  company_id: string | null;
  actor_user_id: string | null;
  actor_name: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  summary: string;
  metadata: unknown;
  created_at: string;
}

export async function listAuditLogs(companyId?: string): Promise<AuditLog[]> {
  const qs = companyId ? `?companyId=${companyId}` : "";
  return (await getJson<{ logs: AuditLog[] }>(`/api/admin/audit${qs}`)).logs;
}

/** Unduh ekspor data tenant (csv|json) — memicu file download di browser. */
export async function downloadExport(companyId: string, format: "csv" | "json"): Promise<void> {
  const ts = new Date().toISOString().slice(0, 10);
  const r = await fetch(`/api/admin/export?companyId=${companyId}&format=${format}&ts=${ts}`);
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal ekspor.");
  const blob = await r.blob();
  const cd = r.headers.get("Content-Disposition") ?? "";
  const m = cd.match(/filename="([^"]+)"/);
  const filename = m?.[1] ?? `bpc-export-${ts}.${format}`;
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objUrl; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(objUrl);
}

// ─────────────────────────────────────────────── Impor pegawai/KPI (template Excel + parse file)

/** Kolom yang didukung impor (urutan = urutan kolom template). */
export const IMPORT_COLUMNS = [
  "nik", "nama", "jenis_kelamin", "foto_url", "jabatan", "divisi", "job_function",
  "kode_kpi", "kpi", "satuan", "perspektif", "polaritas", "agregasi",
  "tahun", "bulan", "bobot", "sasaran", "realisasi",
] as const;

/** Satu baris contoh untuk template. */
const IMPORT_EXAMPLE: Record<string, string | number> = {
  nik: "1001", nama: "Budi Santoso", jenis_kelamin: "L", foto_url: "",
  jabatan: "Staff", divisi: "Divisi A", job_function: "Sales",
  kode_kpi: "K01", kpi: "Penjualan", satuan: "Rp", perspektif: "Financial",
  polaritas: "MAX", agregasi: "kumulatif", tahun: 2026, bulan: 6, bobot: 40, sasaran: 100, realisasi: 85,
};

/** Unduh template Excel (.xlsx) berisi header + 1 baris contoh + sheet Petunjuk. */
export async function downloadImportTemplate(): Promise<void> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  // Sheet 1 "Data": header + 1 baris contoh (hapus baris contoh sebelum impor bila mau)
  const ws = XLSX.utils.json_to_sheet([IMPORT_EXAMPLE], { header: [...IMPORT_COLUMNS] });
  ws["!cols"] = IMPORT_COLUMNS.map((c) => ({ wch: Math.max(10, c.length + 2) }));
  XLSX.utils.book_append_sheet(wb, ws, "Data");

  // Sheet 2 "Petunjuk"
  const guide: string[][] = [
    ["Petunjuk Pengisian"],
    [""],
    ["1. Isi data di sheet \"Data\". Baris pertama (header) JANGAN diubah/dihapus."],
    ["2. Hapus baris contoh sebelum mengunggah, atau timpa dengan data Anda."],
    ["3. Satu baris = satu (pegawai, KPI) untuk satu bulan."],
    ["4. Baris tanpa kode_kpi hanya membuat pegawai (tanpa KPI)."],
    ["5. Kolom wajib: nik, nama."],
    [""],
    ["Keterangan kolom:"],
    ["jenis_kelamin", "L / P"],
    ["polaritas", "MAX (makin besar makin baik) / MIN (makin kecil makin baik)"],
    ["agregasi", "posisi_akhir / kumulatif / rata_rata"],
    ["tahun", "mis. 2026"],
    ["bulan", "1 - 12"],
    ["bobot", "persen, total seluruh KPI per orang per bulan = 100"],
    ["sasaran / realisasi", "angka"],
  ];
  const gs = XLSX.utils.aoa_to_sheet(guide);
  gs["!cols"] = [{ wch: 20 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, gs, "Petunjuk");

  XLSX.writeFile(wb, "template-impor-pegawai-kpi.xlsx");
}

/** Parse file .xlsx/.xls/.csv menjadi baris objek (key lowercase). */
export async function parseSpreadsheet(file: File): Promise<Record<string, string>[]> {
  const XLSX = await import("xlsx");
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const sheetName = wb.SheetNames.includes("Data") ? "Data" : wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  if (!ws) return [];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "", raw: false });
  return rows
    .map((r) => {
      const o: Record<string, string> = {};
      for (const k of Object.keys(r)) o[k.trim().toLowerCase()] = String(r[k] ?? "").trim();
      return o;
    })
    .filter((r) => Object.values(r).some((v) => v !== ""));
}

// ─────────────────────────────────────────────── Employees & KPI data (P1)

export interface BpcEmployee {
  id: string;
  company_id: string;
  nik: string;
  nama: string;
  jabatan: string | null;
  divisi: string | null;
  job_function: string | null;
  jenis_kelamin: "L" | "P" | null;
  foto_url: string | null;
  active: boolean;
  kpi_count: number;
}

/** Metode agregasi capaian s.d. (sampai dengan / YTD). */
export type KpiAgregasi = "posisi_akhir" | "kumulatif" | "rata_rata";

export interface BpcKpiEntry {
  id: string;
  employee_id: string;
  kode_kpi: string;
  kpi: string;
  satuan: string | null;
  perspektif: string | null;
  polaritas: string | null;
  agregasi: KpiAgregasi;
  tahun: number;
  bulan: number;
  bobot: number | null;
  sasaran: number | null;
  realisasi: number | null;
}

export async function listEmployees(companyId: string): Promise<BpcEmployee[]> {
  return (await getJson<{ employees: BpcEmployee[] }>(`/api/admin/employees?companyId=${companyId}`)).employees;
}

/** Capaian s.d. (tertimbang bobot) per pegawai untuk satu periode → { [employeeId]: %|null }. */
export async function fetchKpiCapaian(companyId: string, tahun: number, bulan: number): Promise<Record<string, number | null>> {
  return (await getJson<{ capaian: Record<string, number | null> }>(
    `/api/admin/kpi-capaian?companyId=${companyId}&tahun=${tahun}&bulan=${bulan}`,
  )).capaian;
}

/** Satu baris master library KPI (public.bpc_kpi_library). */
export interface KpiLibraryRow {
  id: string;
  industry: string;
  kode_kpi: string;
  nama: string;
  definisi: string | null;
  formula: string | null;
  satuan: string | null;
  polaritas: "MAX" | "MIN";
  perspektif: string | null;
  kode_objective: string | null;
  bobot_default: number | null;
  adopted_count: number;
}

/** Ambil katalog master KPI untuk satu industri (+ daftar industri tersedia). */
export async function listKpiLibrary(
  companyId: string,
  opts: { industry?: string; q?: string; perspektif?: string } = {},
): Promise<{ industries: string[]; kpis: KpiLibraryRow[] }> {
  const p = new URLSearchParams({ companyId });
  if (opts.industry) p.set("industry", opts.industry);
  if (opts.q) p.set("q", opts.q);
  if (opts.perspektif) p.set("perspektif", opts.perspektif);
  return getJson<{ industries: string[]; kpis: KpiLibraryRow[] }>(`/api/admin/kpi-library?${p.toString()}`);
}

/** Adopsi KPI terpilih dari library ke seorang pegawai pada satu periode. */
export async function adoptKpiLibrary(input: {
  companyId: string; employeeId: string; industry: string; kodeKpi: string[]; tahun: number; bulan: number;
}): Promise<{ added: number; requested: number }> {
  return api<{ added: number; requested: number }>("/api/admin/kpi-library", {
    method: "POST", body: JSON.stringify(input),
  });
}

export async function createEmployee(input: {
  companyId: string; nik: string; nama: string; jabatan?: string; divisi?: string; job_function?: string;
  jenis_kelamin?: "L" | "P"; foto_url?: string;
}): Promise<BpcEmployee> {
  const r = await fetch("/api/admin/employees", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal menambah pegawai.");
  return j.employee as BpcEmployee;
}

export async function updateEmployee(id: string, patch: Partial<Pick<BpcEmployee, "nik" | "nama" | "jabatan" | "divisi" | "job_function" | "active">>): Promise<void> {
  const r = await fetch(`/api/admin/employees/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal mengubah pegawai.");
}

export async function deleteEmployee(id: string): Promise<void> {
  const r = await fetch(`/api/admin/employees/${id}`, { method: "DELETE" });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal menghapus pegawai.");
}

export async function listKpiEntries(employeeId: string): Promise<BpcKpiEntry[]> {
  return (await getJson<{ entries: BpcKpiEntry[] }>(`/api/admin/employees/${employeeId}/kpis`)).entries;
}

export interface KpiPeriod { tahun: number; bulan: number }
export async function listKpiPeriods(companyId: string): Promise<KpiPeriod[]> {
  return (await getJson<{ periods: KpiPeriod[] }>(`/api/admin/kpi-periods?companyId=${companyId}`)).periods;
}

export async function addKpiEntry(employeeId: string, input: {
  kode_kpi: string; kpi: string; satuan?: string; perspektif?: string; polaritas?: string; agregasi?: KpiAgregasi;
  tahun: number; bulan: number; bobot?: number | null; sasaran?: number | null; realisasi?: number | null;
}): Promise<BpcKpiEntry> {
  const r = await fetch(`/api/admin/employees/${employeeId}/kpis`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal menambah KPI.");
  return j.entry as BpcKpiEntry;
}

export async function deleteKpiEntry(id: string): Promise<void> {
  const r = await fetch(`/api/admin/kpi-entries/${id}`, { method: "DELETE" });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal menghapus KPI.");
}

export async function importEmployees(companyId: string, rows: Record<string, string | number>[]): Promise<{ employees: number; kpis: number; skipped: number }> {
  const r = await fetch("/api/admin/employees/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyId, rows }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal impor.");
  return j;
}

// ─────────────────────────────────────────────────────── Companies (P1)

export interface BpcCompany {
  id: string;
  nama: string;
  kode: string | null;
  singkatan: string | null;
  status_aktif: boolean;
  member_count: number;
  engagement_count: number;
  created_at?: string;
  updated_at?: string;
}

export async function listCompaniesAdmin(): Promise<BpcCompany[]> {
  return (await getJson<{ companies: BpcCompany[] }>("/api/admin/companies")).companies;
}

export async function createCompany(input: { nama: string; kode?: string; singkatan?: string }): Promise<BpcCompany> {
  const r = await fetch("/api/admin/companies", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal membuat company.");
  return j.company as BpcCompany;
}

export async function updateCompany(id: string, patch: { nama?: string; kode?: string; singkatan?: string; status_aktif?: boolean }): Promise<void> {
  const r = await fetch(`/api/admin/companies/${id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal mengubah company.");
}

export async function deleteCompany(id: string): Promise<void> {
  const r = await fetch(`/api/admin/companies/${id}`, { method: "DELETE" });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal menghapus company.");
}

/** Hapus PERMANEN seluruh data perusahaan. `confirm` harus = nama perusahaan. */
export async function purgeCompany(id: string, confirm: string): Promise<{ purged: Record<string, number> }> {
  const r = await fetch(`/api/admin/companies/${id}/purge`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal purge.");
  return j;
}

// ─────────────────────────────────────────────────────── Team / Access (P1)

export type CompanyMemberRole = "owner" | "admin" | "consultant" | "viewer";

export interface CompanyMember {
  user_id: string;
  username: string;
  nama: string | null;
  is_active: boolean;
  role: CompanyMemberRole;
  created_at?: string;
}

export async function listMembers(companyId: string): Promise<CompanyMember[]> {
  return (await getJson<{ members: CompanyMember[] }>(`/api/admin/members?companyId=${companyId}`)).members;
}

export async function addMember(companyId: string, username: string, role: CompanyMemberRole): Promise<CompanyMember> {
  const r = await fetch("/api/admin/members", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ companyId, username, role }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal menambah anggota.");
  return j.member as CompanyMember;
}

export async function createMemberUser(input: {
  companyId: string; username: string; nama?: string; password: string; role: CompanyMemberRole;
}): Promise<CompanyMember> {
  const r = await fetch("/api/admin/users", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal membuat user.");
  return j.member as CompanyMember;
}

export async function updateMemberRole(companyId: string, userId: string, role: CompanyMemberRole): Promise<void> {
  const r = await fetch(`/api/admin/members/${userId}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyId, role }),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal mengubah role.");
}

export async function removeMember(companyId: string, userId: string): Promise<void> {
  const r = await fetch(`/api/admin/members/${userId}?companyId=${companyId}`, { method: "DELETE" });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Gagal mengeluarkan anggota.");
}

// ─────────────────────────────────────────────── Org unit (struktur organisasi)

export interface OrgUnit {
  id: string;
  parent_id: string | null;
  name: string;
  code: string | null;
  unit_type: string | null;
  path: string;
  depth: number;
  sort_order: number;
  is_active: boolean;
}

export async function listOrgUnits(companyId: string): Promise<OrgUnit[]> {
  return (await api<{ units: OrgUnit[] }>(`/api/admin/org-units?companyId=${companyId}`)).units;
}

export async function createOrgUnit(input: {
  companyId: string; name: string; parentId?: string | null; code?: string; unitType?: string;
}): Promise<OrgUnit> {
  return (await api<{ unit: OrgUnit }>("/api/admin/org-units", {
    method: "POST", body: JSON.stringify(input),
  })).unit;
}

export async function updateOrgUnit(id: string, input: {
  companyId: string; name?: string; code?: string | null; unitType?: string | null;
  parentId?: string | null; sortOrder?: number; isActive?: boolean;
}): Promise<OrgUnit> {
  return (await api<{ unit: OrgUnit }>(`/api/admin/org-units/${id}`, {
    method: "PATCH", body: JSON.stringify(input),
  })).unit;
}

export async function deleteOrgUnit(id: string, companyId: string): Promise<void> {
  await api(`/api/admin/org-units/${id}?companyId=${companyId}`, { method: "DELETE" });
}

export interface OrgUnitRollup {
  unit_id: string;
  self_count: number;
  subtree_count: number;
  subtree_avg_achievement: number | null;
}

export async function listOrgUnitRollups(companyId: string): Promise<OrgUnitRollup[]> {
  return (await api<{ rollups: OrgUnitRollup[] }>(`/api/admin/org-units/rollup?companyId=${companyId}`)).rollups;
}

export async function generateKpiAiInsight(input: {
  nama?: string; jabatan?: string | null; divisi?: string | null; jobFunction?: string | null;
  period?: string | null; avgAchievement?: number | null; underTarget?: number; totalKpi?: number;
  kpis: PersonKpi[];
}): Promise<KpiAiInsight> {
  const r = await fetch("/api/kpi-reviews/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Gagal membuat AI insight.");
  return j.result as KpiAiInsight;
}
