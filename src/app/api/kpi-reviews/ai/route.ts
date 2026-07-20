import OpenAI from "openai";
import { requireSession } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

interface KpiIn {
  kpi?: string; satuan?: string | null; perspektif?: string | null;
  sasaran?: number | null; realisasi?: number | null; achievement?: number | null;
}
interface AiBody {
  nama?: string; jabatan?: string | null; divisi?: string | null;
  jobFunction?: string | null; period?: string | null;
  avgAchievement?: number | null; underTarget?: number; totalKpi?: number;
  kpis?: KpiIn[];
}

const SYSTEM = `Anda adalah Senior HPI / Business Performance Consultant.
Tugas: menilai capaian KPI seorang pegawai pada periode terakhir dan memberi insight ringkas untuk keperluan review kinerja.

Aturan:
- Berbasis DATA yang diberikan saja. Jangan mengarang angka atau KPI yang tidak ada.
- Objektif & seimbang: sebut kekuatan (KPI tercapai) dan area risiko (KPI di bawah target).
- Rekomendasi harus actionable dan relevan dengan KPI yang bermasalah.
- Sarankan status: "on_track" (mayoritas KPI >= target, tidak ada risiko berarti), "watch" (ada beberapa KPI di bawah target), atau "at_risk" (banyak/kritis KPI di bawah target).
- Bahasa Indonesia, ringkas, profesional.
- Keluaran HARUS JSON valid sesuai skema. Jangan tambahkan teks lain.`;

const SCHEMA_HINT = `Skema JSON keluaran:
{
  "summary": "ringkasan kinerja 2-3 kalimat",
  "strengths": ["poin kekuatan singkat", "..."],
  "concerns": ["area risiko / KPI bermasalah singkat", "..."],
  "recommendations": ["rekomendasi actionable", "..."],
  "suggestedStatus": "on_track|watch|at_risk"
}`;

export async function POST(request: Request) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return Response.json({ error: "OPENAI_API_KEY belum dikonfigurasi." }, { status: 500 });

  let body: AiBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 });
  }

  const kpis = body.kpis ?? [];
  const kpiLines = kpis.map((k) => {
    const ach = typeof k.achievement === "number" ? `${k.achievement}%` : "-";
    const flag = typeof k.achievement === "number" && k.achievement < 100 ? " ⚠ di bawah target" : "";
    return `- ${k.kpi ?? "-"}: sasaran ${k.sasaran ?? "-"}${k.satuan ? ` ${k.satuan}` : ""}, realisasi ${k.realisasi ?? "-"}, capaian ${ach}${k.perspektif ? ` [${k.perspektif}]` : ""}${flag}`;
  }).join("\n");

  const userPrompt = `# Pegawai
Nama: ${body.nama ?? "-"}
Jabatan: ${body.jabatan ?? "-"}
Divisi: ${body.divisi ?? "-"}
Job function: ${body.jobFunction ?? "-"}
Periode: ${body.period ?? "-"}

# Ringkasan
Capaian rata-rata: ${body.avgAchievement ?? "-"}% · ${body.underTarget ?? 0}/${body.totalKpi ?? kpis.length} KPI di bawah target.

# Rincian KPI
${kpiLines || "(tidak ada KPI)"}

${SCHEMA_HINT}`;

  try {
    const client = new OpenAI({ apiKey });
    const completion = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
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
    const result = { ...(parsed as Record<string, unknown>), generatedAt: new Date().toISOString() };
    return Response.json({ result });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memanggil model." }, { status: 502 });
  }
}
