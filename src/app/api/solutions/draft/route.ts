import OpenAI from "openai";
import { factorByKey } from "@/data/bemKnowledge";
import { requireSession } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

interface DraftBody {
  engagement?: {
    title?: string;
    client_unit?: string;
    business_goal?: string;
    performance_gap?: string;
    current_performance?: string;
    target_performance?: string;
    job_functions?: string[];
  };
  solution?: {
    name?: string;
    detail?: string | null;
    factor_key?: string | null;
  };
}

const SYSTEM = `Anda adalah Senior Business Performance / HPI Consultant yang menyusun rencana aksi konkret dengan kerangka 5W1H untuk sebuah solusi intervensi (Behavior Engineering Model / Thomas Gilbert).

Tugas: dari konteks engagement dan sebuah solusi terpilih untuk satu faktor BEM, draft rencana 5W1H yang realistis, spesifik untuk konteks perbankan, dan langsung bisa dieksekusi.

Aturan:
- Bahasa Indonesia, ringkas (tiap field 1–2 kalimat), konkret, dan jujur.
- "who" merujuk peran/jabatan/unit pelaksana (mis. atasan langsung, HC, IT, kepala cabang) — bukan nama orang.
- "when_plan" beri rentang waktu yang masuk akal (mis. "Q3 2026" atau "dalam 2 bulan"), bukan tanggal palsu yang presisi.
- "where_loc" merujuk unit/divisi/lokasi pelaksanaan dari konteks.
- "how_much" beri estimasi biaya KUALITATIF/rentang kasar dan tandai sebagai estimasi (mis. "Estimasi rendah — memanfaatkan sumber daya internal"); jangan mengarang angka rupiah yang seakurat data nyata.
- "success_indicator" harus terukur (kuantitatif bila mungkin) dan selaras dengan gap performa.
- Keluaran HARUS JSON valid sesuai skema. Jangan tambahkan teks lain.`;

const SCHEMA_HINT = `Skema JSON keluaran (semua nilai berupa string):
{
  "what": "ringkas apa yang dilakukan",
  "success_indicator": "kriteria sukses terukur",
  "why": "alasan/keterkaitan dengan akar masalah & gap",
  "who": "peran/jabatan/unit pelaksana",
  "when_plan": "rentang waktu pelaksanaan",
  "where_loc": "unit/divisi/lokasi",
  "how": "langkah pelaksanaan ringkas",
  "how_much": "estimasi biaya kualitatif/rentang"
}`;

export async function POST(request: Request) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "OPENAI_API_KEY belum dikonfigurasi." }, { status: 500 });
  }

  let body: DraftBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 });
  }

  const eng = body.engagement ?? {};
  const sol = body.solution ?? {};
  if (!sol.name) {
    return Response.json({ error: "Nama solusi wajib." }, { status: 400 });
  }

  const f = factorByKey(sol.factor_key ?? "");
  const factorBlock = f
    ? `# Faktor BEM terkait: ${f.name} (${f.nameId})
Definisi masalah: ${f.definition}
Solusi generik: ${f.genericSolutions.join(", ")}
Solusi spesifik referensi: ${f.specificSolutions.map((s) => s.name).join(", ")}`
    : "# Faktor BEM terkait: (tidak ditautkan)";

  const userPrompt = `# Konteks Engagement
Judul: ${eng.title ?? "-"}
Unit/Divisi: ${eng.client_unit ?? "-"}
Business goal: ${eng.business_goal ?? "-"}
Target: ${eng.target_performance ?? "-"} | Current: ${eng.current_performance ?? "-"} | Gap: ${eng.performance_gap ?? "-"}
Job function terkait: ${(eng.job_functions ?? []).join(", ") || "-"}

${factorBlock}

# Solusi terpilih yang akan di-draft 5W1H
Nama solusi: ${sol.name}
${sol.detail ? `Catatan/detail: ${sol.detail}` : ""}

Draft rencana 5W1H untuk solusi ini, spesifik untuk unit "${eng.client_unit ?? "unit kerja"}".

${SCHEMA_HINT}`;

  try {
    const client = new OpenAI({ apiKey });
    const completion = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: userPrompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return Response.json({ error: "Model mengembalikan format tidak valid." }, { status: 502 });
    }

    // Ambil hanya field yang dikenal, pastikan string.
    const keys = ["what", "success_indicator", "why", "who", "when_plan", "where_loc", "how", "how_much"] as const;
    const draft: Record<string, string> = {};
    for (const k of keys) {
      const v = parsed[k];
      draft[k] = typeof v === "string" ? v.trim() : "";
    }
    return Response.json({ draft });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Gagal memanggil model.";
    return Response.json({ error: msg }, { status: 502 });
  }
}
