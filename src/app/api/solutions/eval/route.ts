import OpenAI from "openai";
import { factorByKey } from "@/data/bemKnowledge";
import { requireSession } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

interface EvalBody {
  engagement?: {
    title?: string;
    client_unit?: string;
    business_goal?: string;
    performance_gap?: string;
  };
  solution?: {
    name?: string;
    factor_key?: string | null;
    what?: string | null;
    success_indicator?: string | null;
    how_much?: string | null;
    impl_status?: string;
    progress?: number;
    actual_result?: string | null;
  };
}

const STATUS_ID: Record<string, string> = {
  not_started: "Belum mulai",
  in_progress: "Sedang berjalan",
  done: "Selesai",
  cancelled: "Dibatalkan",
};

const SYSTEM = `Anda adalah Senior Business Performance / HPI Consultant yang menulis catatan EVALUASI implementasi solusi (Behavior Engineering Model).

Tugas: dari rencana solusi (What + Success Indicator), status pelaksanaan, progres, dan realisasi, tulis catatan evaluasi formatif & sumatif yang ringkas dan jujur.

Aturan:
- Bahasa Indonesia, 2–4 kalimat, padat dan objektif.
- Bandingkan realisasi vs Success Indicator: apakah tercapai/sebagian/belum.
- Bila progres < 100% atau belum selesai: fokus evaluasi FORMATIF (hambatan & langkah perbaikan).
- Bila selesai: evaluasi SUMATIF (dampak, apakah gap performa tertutup, pelajaran).
- Jangan mengarang angka/data yang tidak diberikan. Bila realisasi kosong, nyatakan bahwa bukti realisasi belum tersedia.
- Keluaran HARUS JSON valid: { "eval_note": "..." }. Tanpa teks lain.`;

export async function POST(request: Request) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "OPENAI_API_KEY belum dikonfigurasi." }, { status: 500 });
  }

  let body: EvalBody;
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

  const userPrompt = `# Konteks Engagement
Judul: ${eng.title ?? "-"} | Unit: ${eng.client_unit ?? "-"}
Business goal: ${eng.business_goal ?? "-"}
Performance gap (awal): ${eng.performance_gap ?? "-"}

# Solusi (faktor BEM: ${f ? `${f.name} / ${f.nameId}` : "-"})
Nama: ${sol.name}
What: ${sol.what ?? "-"}
Success Indicator: ${sol.success_indicator ?? "-"}
Estimasi biaya: ${sol.how_much ?? "-"}

# Status pelaksanaan
Status: ${STATUS_ID[sol.impl_status ?? "not_started"] ?? sol.impl_status ?? "-"}
Progres: ${typeof sol.progress === "number" ? `${sol.progress}%` : "-"}
Realisasi: ${sol.actual_result?.trim() || "(belum diisi)"}

Tulis catatan evaluasi sesuai aturan. Keluaran JSON: { "eval_note": "..." }`;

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
    const eval_note = typeof parsed.eval_note === "string" ? parsed.eval_note.trim() : "";
    return Response.json({ eval_note });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Gagal memanggil model.";
    return Response.json({ error: msg }, { status: 502 });
  }
}
