/**
 * Business Performance Improvement & Evaluation — kerangka metodologi (HPI Model).
 * Digitalisasi dari deck HO (hal. 12, 13–20, 21–41, 42–49, 50–62, 63–84, 85–91, 92–106).
 * Dipakai sebagai referensi alur engagement. MVP aplikasi fokus pada fase 4 (Cause Analysis / BEM).
 */

export interface PhaseStep {
  title: string;
  detail: string;
}

export interface MethodologyPhase {
  id: string;
  no: number;
  name: string;
  icon: string;
  hue: string;
  summary: string;
  activities: string[];
  outputs: string[];
  methods: string[];
  status: "available" | "planned";
}

export const PHASES: MethodologyPhase[] = [
  {
    id: "business-analysis",
    no: 1,
    name: "Business Analysis",
    icon: "Briefcase",
    hue: "blue",
    summary:
      "Identifikasi business goal client, performance gap, job function terkait, dan stakeholder. Menghasilkan Project Charter.",
    activities: [
      "Project start-up meeting dengan sponsor/client",
      "Identifikasi business plan/goal client",
      "Identifikasi job function terkait pencapaian goal",
      "Identifikasi business/performance gap",
      "Stakeholder analysis",
    ],
    outputs: ["Project Background", "Business goal & target vs current performance", "Performance Gap", "Job function & kontribusi", "Stakeholder Impact Quadrant & Matrix", "Project Charter"],
    methods: ["On-site Discussion", "Group meeting", "On-desk analysis", "Online meeting"],
    status: "planned",
  },
  {
    id: "performance-analysis",
    no: 2,
    name: "Performance Analysis",
    icon: "TrendingUp",
    hue: "indigo",
    summary:
      "Petakan proses kerja kunci & definisikan Outcome–Task–Step. Outcome + Behavior = Performance.",
    activities: [
      "Membuat process map",
      "Mempelajari SOP, manual & work instruction",
      "Observasi pelaksanaan proses kerja",
      "Diskusi/interview/FGD dengan performer, SME & manajer",
      "Identifikasi key performer",
    ],
    outputs: ["Key Work Process Map", "Daftar Outcomes & Tasks", "Daftar key performer & standard performer"],
    methods: ["On-site Discussion", "Group meeting", "On-desk analysis", "Online meeting"],
    status: "planned",
  },
  {
    id: "key-performer-analysis",
    no: 3,
    name: "Key Performer Analysis",
    icon: "Award",
    hue: "violet",
    summary:
      "Structured observation key performer vs standard performer untuk menemukan hambatan & dukungan pencapaian outcome.",
    activities: [
      "Observasi pelaksanaan proses oleh key & standard performer",
      "Structured observation (interview di tempat kerja)",
      "Identifikasi outcome serta hambatan/dukungan",
    ],
    outputs: ["Process & task key vs standard performer", "Daftar outcome", "Hambatan & dukungan untuk menghasilkan outcome"],
    methods: ["Structured Observation", "On-site Discussion", "Group meeting", "Online meeting"],
    status: "planned",
  },
  {
    id: "cause-analysis",
    no: 4,
    name: "Influence / Cause Analysis (BEM)",
    icon: "Crosshair",
    hue: "rose",
    summary:
      "Analisa akar penyebab gap performa melalui 6 faktor Behavior Engineering Model. Inti modul aplikasi ini.",
    activities: [
      "Analisa informasi tahapan sebelumnya",
      "Influence analysis 6 faktor BEM",
      "Merangkum hasil analisa (root cause)",
    ],
    outputs: [
      "Physical Resources causes",
      "Structure & Process causes",
      "Information causes",
      "Knowledge & Skill causes",
      "Motives causes",
      "Wellness/Capacity causes",
    ],
    methods: ["Focus Group Discussion", "Survey", "On-desk Analysis", "Online Discussion"],
    status: "available",
  },
  {
    id: "solution-selection",
    no: 5,
    name: "Solution Selection",
    icon: "Lightbulb",
    hue: "amber",
    summary:
      "Divergent→convergent thinking: daftar solusi generik→spesifik per faktor, lalu pilih solusi optimal (selection matrix, 5W1H).",
    activities: ["Daftar solusi generik", "Jabarkan solusi spesifik", "Pilih solusi optimal"],
    outputs: ["Daftar solusi generik & spesifik per faktor", "Solusi optimal terpilih (scored)", "Customisasi 5W1H + success indicator"],
    methods: ["Focus Group Discussion", "Observation", "Analysis & study", "Technical experiments"],
    status: "available",
  },
  {
    id: "solution-implementation",
    no: 6,
    name: "Implementation & Evaluation",
    icon: "Rocket",
    hue: "emerald",
    summary:
      "Implementasi solusi (jadwal, stakeholder mgmt, komunikasi) lalu evaluasi formatif & sumatif (cost/benefit, ROI).",
    activities: [
      "Tetapkan tujuan & rencana implementasi",
      "Stakeholder management & communication program",
      "Implementasi & progress reporting",
      "Evaluasi formatif & sumatif",
    ],
    outputs: ["Implementation schedule & progress", "Stakeholder communication plan", "Cost/Benefit & ROI", "Hasil evaluasi sumatif"],
    methods: ["Interview", "Focus Group Discussion", "Survey", "Observation", "On-desk Analysis"],
    status: "planned",
  },
];
