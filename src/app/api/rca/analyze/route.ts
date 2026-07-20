import OpenAI from "openai";
import { BEM_FACTORS, BENCHMARK_CASES } from "@/data/bemKnowledge";
import { requireSession } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

interface FactorResponseIn {
  probes?: number[];
  score?: number;
  note?: string;
  causes?: string[];
}

interface KpiContextIn {
  jobFunction?: string;
  avgAchievement?: number;
  underTarget?: number;
  totalKpi?: number;
  gapKpis?: { kpi?: string; achievement?: number | null; satuan?: string | null; perspektif?: string | null }[];
  strongKpis?: { kpi?: string; achievement?: number | null; satuan?: string | null; perspektif?: string | null }[];
}

interface AnalyzeBody {
  engagement?: {
    title?: string;
    client_unit?: string;
    business_goal?: string;
    performance_gap?: string;
    current_performance?: string;
    target_performance?: string;
    job_functions?: string[];
  };
  contextNotes?: string;
  practiceNotes?: string;
  responses?: Record<string, FactorResponseIn>;
  kpiContext?: KpiContextIn | null;
}

/** Knowledge base ringkas untuk grounding model. */
function kbContext(): string {
  const factors = BEM_FACTORS.map((f) => {
    const causes = f.causes.slice(0, 10).map((c) => `    - ${c}`).join("\n");
    const sols = f.specificSolutions.map((s) => s.name).join(", ");
    return `### ${f.name} (${f.nameId}) [key=${f.key}, kategori=${f.category}]
Pertanyaan diagnostik: ${f.diagnosticQuestion}
Definisi: ${f.definition}
Root cause tipikal:
${causes}
Solusi generik: ${f.genericSolutions.join(", ")}
Solusi spesifik: ${sols}`;
  }).join("\n\n");

  const bench = BENCHMARK_CASES.map(
    (b) => `- [${b.source}] ${b.factorKey}: "${b.cause}" → ${b.solution} (skor ${b.score})`
  ).join("\n");

  return `# Behavior Engineering Model (BEM) — 6 Faktor\n${factors}\n\n# Benchmark kasus nyata (referensi prioritas solusi)\n${bench}`;
}

const SYSTEM = `Anda adalah Senior Business Performance / HPI Consultant yang menerapkan Behavior Engineering Model (Thomas Gilbert) untuk Influence/Cause Analysis.

Tugas: dari konteks engagement, narasi gejala, dan hasil penilaian 6 faktor BEM, hasilkan diagnosa akar masalah dan rekomendasi solusi.

Aturan:
- Gunakan HANYA 6 faktor BEM (key: physical_resources, structure_process, information, knowledge_skills, motives, wellness_capacity).
- Skor faktor 1–5: makin RENDAH makin besar kemungkinan faktor itu menjadi root cause. severity yang Anda keluarkan = 1–100 (makin tinggi makin berat).
- Dasarkan root cause & solusi pada daftar di knowledge base; boleh pilih yang paling relevan, jangan mengarang faktor di luar 6 itu.
- Prioritaskan faktor lingkungan (Physical Resources, Structure & Process, Information) sebelum menyalahkan individu, sesuai prinsip BEM.
- Analisa dua arah: selain akar masalah untuk KPI yang bermasalah, kenali juga PRAKTIK/CARA KERJA BAIK pada KPI yang tercapai (dari narasi cara kerja) yang layak distandarkan/direplikasi — keluarkan di goodPractices. Jika bukti praktik baik tidak ada, kosongkan array-nya (jangan mengarang).
- summary harus menyeimbangkan: sebutkan kekuatan (praktik baik) sekaligus akar masalah utama.
- Bila ada benchmark kasus yang relevan, sertakan benchmarkScore pada rekomendasi.
- Bahasa Indonesia, ringkas, actionable, jujur (jangan membuat angka palsu).
- Keluaran HARUS JSON valid sesuai skema yang diminta. Jangan tambahkan teks lain.`;

const SCHEMA_HINT = `Skema JSON keluaran:
{
  "summary": "ringkasan diagnosa 2-4 kalimat",
  "rankedFactors": [{ "factorKey": "...", "factorName": "...", "severity": 0-100, "rationale": "..." }],
  "rootCauses": [{ "factorKey": "...", "cause": "...", "evidence": "kaitan dgn gejala/skor" }],
  "goodPractices": [{ "factorKey": "...", "practice": "cara kerja baik yang perlu distandarkan", "evidence": "KPI/capaian yang mendukung" }],
  "recommendations": [{ "factorKey": "...", "solution": "...", "type": "generic|specific", "rationale": "...", "benchmarkScore": 0-110 (opsional) }]
}`;

export async function POST(request: Request) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "OPENAI_API_KEY belum dikonfigurasi." }, { status: 500 });
  }

  let body: AnalyzeBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 });
  }

  const eng = body.engagement ?? {};
  const responses = body.responses ?? {};

  // Ringkas penilaian per faktor untuk prompt
  const scoreLines = BEM_FACTORS.map((f) => {
    const r = responses[f.key];
    if (!r) return `- ${f.name} (${f.key}): belum dinilai`;
    const sel = r.causes && r.causes.length ? ` | dicentang: ${r.causes.join("; ")}` : "";
    const note = r.note ? ` | catatan: ${r.note}` : "";
    const sc = typeof r.score === "number" ? r.score.toFixed(2) : "-";
    return `- ${f.name} (${f.key}): skor ${sc}/5${sel}${note}`;
  }).join("\n");

  const kc = body.kpiContext;
  const fmtKpi = (k: { kpi?: string; achievement?: number | null; satuan?: string | null; perspektif?: string | null }) =>
    `  - ${k.kpi} = ${k.achievement ?? "-"}%${k.satuan ? ` (${k.satuan})` : ""}${k.perspektif ? ` [${k.perspektif}]` : ""}`;
  const kpiBlock = kc && (kc.gapKpis?.length || kc.strongKpis?.length || kc.totalKpi)
    ? `# Bukti KPI dari IHCMIS (fungsi ${kc.jobFunction ?? "-"})
Capaian rata-rata: ${kc.avgAchievement ?? "-"}% · ${kc.underTarget ?? 0}/${kc.totalKpi ?? 0} KPI di bawah target.
KPI bermasalah (capaian < 100%):
${(kc.gapKpis ?? []).map(fmtKpi).join("\n") || "  (tidak ada)"}
KPI tercapai (capaian ≥ 100%):
${(kc.strongKpis ?? []).map(fmtKpi).join("\n") || "  (tidak ada)"}
Analisa DUA ARAH: (1) KPI bermasalah = bukti gap → tautkan ke faktor BEM skor rendah sebagai root cause. (2) KPI tercapai + narasi "cara kerja" pendukungnya = praktik baik → identifikasi cara kerja yang membuatnya tercapai untuk distandarkan/direplikasi (isi goodPractices). Kaitkan narasi cara kerja tiap KPI (yang bertanda [capaian ...%]) dengan capaiannya.`
    : "";

  const userPrompt = `# Konteks Engagement
Judul: ${eng.title ?? "-"}
Unit/Divisi: ${eng.client_unit ?? "-"}
Business goal: ${eng.business_goal ?? "-"}
Target: ${eng.target_performance ?? "-"} | Current: ${eng.current_performance ?? "-"} | Gap: ${eng.performance_gap ?? "-"}
Job function terkait: ${(eng.job_functions ?? []).join(", ") || "-"}
${kpiBlock}

# Narasi Gejala / Observasi (sisi masalah)
${body.contextNotes?.trim() || "(tidak ada catatan tambahan)"}

# Praktik Kerja Positif (cara kerja pada KPI yang tercapai — sumber goodPractices)
${body.practiceNotes?.trim() || "(tidak ada)"}

# Hasil Penilaian 6 Faktor BEM — pernyataan positif, skala 1=sangat tidak setuju, 5=sangat setuju (skor rendah = kondisi faktor bermasalah)
${scoreLines}

${SCHEMA_HINT}`;

  try {
    const client = new OpenAI({ apiKey });
    const completion = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${SYSTEM}\n\n${kbContext()}` },
        { role: "user", content: userPrompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return Response.json({ error: "Model mengembalikan format tidak valid." }, { status: 502 });
    }

    const result = {
      ...(parsed as Record<string, unknown>),
      generatedAt: new Date().toISOString(),
    };
    return Response.json({ result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Gagal memanggil model.";
    return Response.json({ error: msg }, { status: 502 });
  }
}
