/**
 * Behavior Engineering Model (BEM) — Knowledge Base
 * ==================================================
 * Didigitalisasi dari materi training "Business Performance Improvement & Evaluation"
 * (Influence/Cause Analysis). Sumber: deck HO, hal. 9, 52, 58–78, 61–62.
 *
 * BEM (Thomas Gilbert) menganalisa performance gap melalui 6 faktor:
 *   Environment Factors : Physical Resources · Structure & Process · Information
 *   Individual Factors  : Knowledge & Skills · Motives · Wellness/Capacity
 *
 * Tiap faktor memuat:
 *  - diagnosticQuestion : pertanyaan utama RCA (hal. 52, verbatim)
 *  - probes             : pernyataan untuk dinilai (skala 1–5) dalam assessment
 *  - definition         : batasan masalah faktor (hal. 67/69/71/73/75/77)
 *  - causes             : daftar root cause tipikal (hal. 59–60, 67–77)
 *  - genericSolutions   : solusi generik (hal. 66)
 *  - specificSolutions  : solusi spesifik (hal. 68/70/72/74/76/78)
 */

export type BemCategory = "environment" | "individual";

export interface BemSolution {
  name: string;
  detail?: string;
}

export interface BemFactor {
  id: string;
  key: string; // mesin-friendly (mis. dipakai AI & DB)
  name: string; // EN
  nameId: string; // ID
  category: BemCategory;
  /** lucide-react icon name */
  icon: string;
  /** tailwind hue dasar untuk warna aksen (mis. "blue") */
  hue: string;
  /** pertanyaan diagnostik utama (hal. 52, verbatim) — sudut pandang konsultan (orang ketiga) */
  diagnosticQuestion: string;
  /** versi orang kedua untuk form isian mandiri karyawan ("Apakah Anda …") */
  selfQuestion: string;
  /** definisi/batasan masalah faktor */
  definition: string;
  /** pernyataan (positif) untuk dinilai 1–5 (1 = sangat tidak setuju, 5 = sangat setuju; skor rendah = faktor bermasalah) — sudut pandang konsultan */
  probes: string[];
  /** versi orang pertama untuk form isian mandiri karyawan ("Saya …"); urutan sama persis dgn probes */
  selfProbes: string[];
  /** root cause tipikal */
  causes: string[];
  genericSolutions: string[];
  specificSolutions: BemSolution[];
}

export const BEM_FACTORS: BemFactor[] = [
  // ─────────────────────────────────────────────────────────── ENVIRONMENT
  {
    id: "physical-resources",
    key: "physical_resources",
    name: "Physical Resources",
    nameId: "Sumber Daya Pendukung",
    category: "environment",
    icon: "Wrench",
    hue: "sky",
    diagnosticQuestion:
      "Apakah mereka memiliki alat, bahan, dan sumber daya yang diperlukan untuk mencapai hasil yang diinginkan?",
    selfQuestion:
      "Apakah Anda memiliki alat, bahan, dan sumber daya yang diperlukan untuk mencapai hasil yang diinginkan?",
    definition:
      "Permasalahan performance yang disebabkan oleh jumlah resource yang tidak mencukupi, kemudahan untuk mendapatkan, atau terkait dengan kondisi physical resource. Resource meliputi perlengkapan, peralatan, furniture, teknologi (hardware/software), kondisi temperatur atau pencahayaan.",
    // 6 pertanyaan diturunkan dari hal. 59 (Perlengkapan, Material, Teknologi/peralatan, Pencahayaan, Anggaran, Kendaraan, Tenaga kerja)
    probes: [
      "Perlengkapan/peralatan kerja tersedia, berfungsi baik, dan mudah dijangkau.",
      "Material/bahan kerja tersedia dengan kualitas & jumlah yang sesuai kebutuhan.",
      "Teknologi/peralatan yang dipakai memadai dan up-to-date.",
      "Kondisi fisik tempat kerja (pencahayaan, suhu, ruang) menunjang pekerjaan.",
      "Anggaran untuk pelaksanaan tugas mencukupi.",
      "Sarana pendukung (kendaraan/transport, akses jaringan) & jumlah tenaga kerja memadai.",
    ],
    selfProbes: [
      "Perlengkapan/peralatan kerja saya tersedia, berfungsi baik, dan mudah dijangkau.",
      "Material/bahan kerja saya tersedia dengan kualitas & jumlah yang sesuai kebutuhan.",
      "Teknologi/peralatan yang saya pakai memadai dan up-to-date.",
      "Kondisi fisik tempat kerja saya (pencahayaan, suhu, ruang) menunjang pekerjaan.",
      "Anggaran untuk pelaksanaan tugas saya mencukupi.",
      "Sarana pendukung (kendaraan/transport, akses jaringan) & jumlah tenaga kerja saya rasakan memadai.",
    ],
    causes: [
      "Mendapatkan bahan baku dengan kualitas yang rendah",
      "Menerima bahan baku yang tidak sesuai kebutuhan",
      "Tidak mendapatkan resource yang diperlukan tepat pada waktunya",
      "Material terlalu berat untuk diangkat/dipindahkan",
      "Perlengkapan/peralatan dalam kondisi rusak atau hilang",
      "Perlengkapan/peralatan yang dibutuhkan sulit untuk dijangkau",
      "Perlengkapan/peralatan tidak nyaman ketika digunakan",
      "Proses pengadaan perlengkapan/peralatan baru terlalu rumit atau lama",
      "Kondisi tempat kerja terlalu dingin/panas/berbahaya/kecil/basah/tidak teratur",
      "Resource tidak mencukupi sehingga terjadi perebutan",
      "Anggaran kurang mencukupi",
      "Kendaraan/alat transportasi sering mogok",
      "Kesulitan akses terhadap internet, jaringan, telepon, dll.",
      "Peralatan kerja tidak up-to-date / kurang efektif",
    ],
    genericSolutions: ["Ergonomic & Human Factor", "Automation, Computerization & Digitization", "Resource Management"],
    specificSolutions: [
      { name: "Adequate Tools and Resources", detail: "Pastikan akses ke alat, peralatan & teknologi yang diperlukan agar pekerjaan tak tertunda." },
      { name: "Technology Upgrades", detail: "Investasi teknologi terkini — komputer/perangkat lunak/perangkat mobile yang lebih cepat." },
      { name: "Resource Accessibility", detail: "Buat resource (dokumen, alat) mudah diakses oleh pegawai." },
      { name: "Maintenance Programs", detail: "Program perawatan rutin peralatan untuk meminimalkan downtime." },
      { name: "Ergonomic Workspace Design", detail: "Desain ruang kerja ergonomis & nyaman untuk meningkatkan produktivitas." },
      { name: "Environmental Controls", detail: "Atur suhu, kualitas udara, dan kebisingan agar lingkungan kerja nyaman." },
      { name: "Optimal Lighting", detail: "Perbaiki pencahayaan untuk mengurangi kelelahan mata." },
      { name: "Adequate Supplies", detail: "Pastikan ketersediaan supplies (ATK, bahan produksi) agar tak ada penundaan." },
      { name: "Safety Gear", detail: "Sediakan perlengkapan keselamatan (helm, sarung tangan) untuk melindungi pegawai." },
    ],
  },
  {
    id: "structure-process",
    key: "structure_process",
    name: "Structure & Process",
    nameId: "Struktur & Proses Kerja",
    category: "environment",
    icon: "Workflow",
    hue: "violet",
    diagnosticQuestion:
      "Apakah ada dukungan struktural yang memadai, seperti kepemimpinan, supervisi, dan jalur komunikasi yang jelas?",
    selfQuestion:
      "Apakah Anda mendapat dukungan struktural yang memadai — kepemimpinan, supervisi, dan jalur komunikasi yang jelas?",
    definition:
      "Permasalahan performance yang disebabkan oleh urutan tugas yang tidak teratur atau pembagian tugas antar individu dan unit kerja yang tidak efektif — bagaimana tugas dikerjakan, dengan urutan apa, dan siapa yang bertanggung jawab.",
    // 6 pertanyaan dari hal. 59 (Keserasian hubungan atasan-bawahan, Kebijakan kerja, Sistem pelaksanaan kerja, Pembagian kerja, Teamwork, Dukungan bimbingan)
    probes: [
      "Hubungan atasan–bawahan serasi dan saling mendukung.",
      "Kebijakan kerja jelas dan selaras dengan tujuan unit.",
      "Sistem/alur pelaksanaan kerja teratur, tuntas, dan tidak berbelit.",
      "Pembagian kerja & tanggung jawab merata dan jelas (tidak tumpang tindih).",
      "Teamwork/koordinasi antar individu & unit berjalan baik.",
      "Tersedia dukungan bimbingan/supervisi yang memadai.",
    ],
    selfProbes: [
      "Hubungan saya dengan atasan serasi dan saling mendukung.",
      "Kebijakan kerja yang berlaku bagi saya jelas dan selaras dengan tujuan unit.",
      "Sistem/alur pelaksanaan kerja saya teratur, tuntas, dan tidak berbelit.",
      "Pembagian kerja & tanggung jawab saya jelas (tidak tumpang tindih).",
      "Teamwork/koordinasi saya dengan individu & unit lain berjalan baik.",
      "Saya memperoleh dukungan bimbingan/supervisi yang memadai.",
    ],
    causes: [
      "Konflik antar manajer",
      "Akuntabilitas outcome kurang memadai",
      "Hubungan pelaporan yang tidak jelas",
      "Pembagian pekerjaan yang tidak merata",
      "Proses kerja rumit / tidak tuntas",
      "Urutan proses kerja yang tidak teratur",
      "Tanggung jawab dan tugas yang dilaksanakan tidak selaras",
      "Keserasian hubungan atasan-bawahan kurang",
      "Sistem pelaksanaan kerja semrawut",
      "Otomasi tidak jalan / belum digitisasi",
      "Level jabatan tidak sesuai dengan beban pekerjaan",
      "Target yang harus dicapai kurang realistis",
      "Terlalu banyak yang harus dikerjakan dalam waktu bersamaan",
      "Tugas rutin & membosankan (monitoring, pelaporan) menyita waktu",
    ],
    genericSolutions: ["Conflict Management", "Culture Reshaping", "Process Leadership", "Performance Appraisal", "Process Redesign", "Staffing"],
    specificSolutions: [
      { name: "Process Mapping & Redesign", detail: "Petakan workflow untuk identifikasi inefisiensi & rancang ulang agar lebih sederhana." },
      { name: "Process Automation", detail: "Otomasi tugas repetitif untuk menambah kecepatan & mengurangi error." },
      { name: "Adjust Workflows and Processes", detail: "Sederhanakan proses, hilangkan langkah tak perlu & bottleneck." },
      { name: "Role Clarity", detail: "Definisikan peran & tanggung jawab dengan jelas agar tidak tumpang tindih." },
      { name: "Task Prioritization Systems", detail: "Sistem prioritas tugas berdasarkan kepentingan & urgensi." },
      { name: "Standard Operating Procedures (SOPs)", detail: "Kembangkan/perbarui SOP untuk konsistensi & best practice." },
      { name: "Conflict Resolution", detail: "Atasi konflik karena ketidakadilan/ketidakpuasan." },
      { name: "Benchmarking Against Best Practices", detail: "Benchmark berkala terhadap industri untuk menetapkan target realistis." },
      { name: "Delegation of Authority", detail: "Beri kewenangan pengambilan keputusan agar tak bergantung pada oversight terus-menerus." },
    ],
  },
  {
    id: "information",
    key: "information",
    name: "Information",
    nameId: "Informasi Pendukung Kerja",
    category: "environment",
    icon: "Info",
    hue: "cyan",
    diagnosticQuestion:
      "Apakah orang memiliki akses ke informasi yang dibutuhkan untuk melakukan tugas dengan baik?",
    selfQuestion:
      "Apakah Anda memiliki akses ke informasi yang dibutuhkan untuk melakukan tugas dengan baik?",
    definition:
      "Permasalahan performance karena data tidak terdistribusi secara efektif antara dua orang atau lebih, antara pekerja dengan peralatan/mesin, atau data pada suatu sistem manajemen informasi.",
    // 6 pertanyaan dari hal. 59 (Data penunjang, Informasi umpan balik, Standar kerja, Feedback pelanggan, Referensi, + kemudahan akses)
    probes: [
      "Data penunjang untuk pelaksanaan tugas memadai, akurat, dan tepat waktu.",
      "Tersedia informasi umpan balik atas hasil kerja.",
      "Standar/pedoman kerja jelas dan sesuai dengan pelaksanaan.",
      "Feedback dari pelanggan (internal/eksternal) tersampaikan.",
      "Referensi/sumber acuan kerja mencukupi.",
      "Informasi mudah diperoleh, relevan, dan tidak saling bertentangan.",
    ],
    selfProbes: [
      "Data penunjang untuk pelaksanaan tugas saya memadai, akurat, dan tepat waktu.",
      "Saya menerima informasi umpan balik atas hasil kerja saya.",
      "Standar/pedoman kerja saya jelas dan sesuai dengan pelaksanaan.",
      "Feedback dari pelanggan (internal/eksternal) sampai kepada saya.",
      "Referensi/sumber acuan kerja saya mencukupi.",
      "Informasi yang saya butuhkan mudah diperoleh, relevan, dan tidak saling bertentangan.",
    ],
    causes: [
      "Informasi tidak memadai, kedaluwarsa, atau tidak akurat",
      "Informasi diterima tidak tepat waktu",
      "Informasi terlalu kompleks/rumit sehingga tak langsung dapat digunakan",
      "Informasi yang diterima tidak lengkap / tidak relevan",
      "Informasi yang diperlukan sulit diperoleh",
      "Data sulit dianalisa",
      "Standar/pedoman kerja kurang memadai atau tidak sesuai pelaksanaan",
      "Fakta yang dimiliki tidak benar",
      "Kurangnya feedback/umpan balik terhadap hasil kerja",
      "Informasi terlalu banyak / pengelolaan tidak terorganisir",
      "Masalah konversi data antar sistem",
      "Terdapat informasi yang saling bertentangan",
      "Adanya informasi ketidakpuasan pelanggan (internal/eksternal)",
    ],
    genericSolutions: ["Knowledge Management", "Networks for Information", "Balanced Scorecard", "Meetings & Dialogs", "Newsletters", "Briefing"],
    specificSolutions: [
      { name: "Real-Time Data Dashboards", detail: "Sediakan akses real-time ke metrik kinerja utama via dashboard." },
      { name: "Feedback Mechanisms", detail: "Mekanisme agar pegawai dapat memberi & menerima feedback secara rutin." },
      { name: "Internal Knowledge Base", detail: "Knowledge base terpusat yang mudah diakses pegawai." },
      { name: "Clear Goal Setting & Feedback", detail: "Tetapkan goal jelas & beri feedback konstruktif berkala." },
      { name: "Performance Metrics", detail: "Tetapkan KPI untuk melacak efektivitas solusi & sesuaikan strategi." },
      { name: "Team Meetings and Check-ins", detail: "Rapat tim / one-on-one rutin untuk klarifikasi & feedback." },
      { name: "Documentation Systems", detail: "Pelihara dokumentasi proses, prosedur & kebijakan yang akurat & terkini." },
      { name: "Data Analytics Tools", detail: "Manfaatkan analitik data untuk insight tren & keputusan berbasis data." },
    ],
  },
  // ─────────────────────────────────────────────────────────── INDIVIDUAL
  {
    id: "knowledge-skills",
    key: "knowledge_skills",
    name: "Knowledge & Skills",
    nameId: "Pengetahuan & Keterampilan",
    category: "individual",
    icon: "GraduationCap",
    hue: "emerald",
    diagnosticQuestion:
      "Apakah orang memiliki pelatihan dan keterampilan yang cukup untuk melaksanakan tugas mereka?",
    selfQuestion:
      "Apakah Anda memiliki pelatihan dan keterampilan yang cukup untuk melaksanakan tugas Anda?",
    definition:
      "Permasalahan performance yang disebabkan oleh skill yang tidak memadai, perilaku yang tidak sesuai, skill yang tidak sesuai, atau skill yang sedang ditingkatkan. Skill bisa teknikal maupun interpersonal. (Catatan: training bukan satu-satunya solusi area ini.)",
    // 6 pertanyaan dari hal. 59 (Kesesuaian training, Coaching, Mentoring, On the job training, Pendidikan lanjutan, E-learning)
    probes: [
      "Training yang diterima sesuai dengan kebutuhan tugas.",
      "Tersedia coaching dari atasan/ahli saat diperlukan.",
      "Tersedia mentoring untuk pengembangan kompetensi.",
      "Pembelajaran langsung di tempat kerja (OJT/penugasan) memadai untuk membangun skill praktis.",
      "Ada kesempatan pendidikan/pengembangan lanjutan.",
      "Tersedia alternatif pembelajaran (e-learning/job aid) yang relevan.",
    ],
    selfProbes: [
      "Training yang saya terima sesuai dengan kebutuhan tugas saya.",
      "Saya memperoleh coaching dari atasan/ahli saat diperlukan.",
      "Saya memperoleh mentoring untuk pengembangan kompetensi.",
      "Pembelajaran langsung di tempat kerja (OJT/penugasan) yang saya peroleh memadai untuk membangun skill praktis.",
      "Saya memiliki kesempatan pendidikan/pengembangan lanjutan.",
      "Tersedia alternatif pembelajaran (e-learning/job aid) yang relevan bagi saya.",
    ],
    causes: [
      "Tidak mengetahui bagaimana melaksanakan tugasnya",
      "Tidak memahami behavior yang diperlukan untuk berhasil dalam tugasnya",
      "Telah mempelajari behavior/skill yang tidak sesuai untuk pekerjaannya",
      "Tidak pernah mendapatkan upaya peningkatan skill yang sesuai",
      "Belum sepenuhnya memahami tahapan pekerjaannya",
      "Ada kesenjangan waktu antara training dan pelaksanaan di tempat kerja",
      "Kurangnya alternatif pembelajaran selain pelatihan langsung",
      "Kesulitan mendapatkan training yang terkait tugas saat ini",
    ],
    genericSolutions: ["Accelerated Learning", "Action Learning", "Coaching", "Electronic Performance Support System", "Job Aid", "On the Job Training", "Self Directed Learning"],
    specificSolutions: [
      { name: "Training Programs", detail: "Kembangkan/perbarui program training untuk menutup gap pengetahuan & skill." },
      { name: "Tailored Training Program", detail: "Training yang dikustomisasi untuk gap skill spesifik tiap individu." },
      { name: "Coaching & Mentoring", detail: "Pasangkan pegawai dengan mentor/coach berpengalaman untuk dukungan berkelanjutan." },
      { name: "E-Learning Modules", detail: "Pembelajaran mandiri berbasis digital sesuai kecepatan masing-masing." },
      { name: "On-the-Job Training", detail: "Pelatihan langsung di tempat kerja untuk membangun skill praktis." },
      { name: "Job Aids & Performance Support", detail: "Checklist/panduan/tools yang dipakai saat bekerja untuk akurasi & konsistensi." },
      { name: "Cross-Training", detail: "Latih pegawai pada beberapa peran untuk fleksibilitas & knowledge sharing." },
    ],
  },
  {
    id: "motives",
    key: "motives",
    name: "Motives",
    nameId: "Motif Bekerja",
    category: "individual",
    icon: "Flame",
    hue: "amber",
    diagnosticQuestion:
      "Apakah mereka memiliki insentif atau penghargaan yang memadai untuk memotivasi kinerja yang baik?",
    selfQuestion:
      "Apakah Anda memiliki insentif atau penghargaan yang memadai untuk memotivasi kinerja yang baik?",
    definition:
      "Permasalahan performance karena kesalahan persepsi terhadap urgensi/kepentingan/manfaat dari behavior, performance, organisasi, atau industri. Bisa disebabkan pengalaman di tempat kerja (mis. pernah dihukum) atau faktor di luar kerja (values, kepercayaan, kewajiban keluarga).",
    // 6 pertanyaan dari hal. 59 (Insentif finansial, Pembagian keuntungan, Penghargaan, Penghasilan berdasar hasil, Bonus, Nilai pekerjaan)
    probes: [
      "Insentif finansial yang diterima memadai.",
      "Skema pembagian keuntungan/benefit dirasa adil.",
      "Ada penghargaan (recognition) atas prestasi kerja.",
      "Penghasilan terkait dengan hasil/kinerja (pay-for-performance).",
      "Bonus untuk pencapaian memadai.",
      "Pekerjaan dirasa bermakna/bernilai bagi karyawan.",
    ],
    selfProbes: [
      "Insentif finansial yang saya terima memadai.",
      "Skema pembagian keuntungan/benefit saya rasa adil.",
      "Saya memperoleh penghargaan (recognition) atas prestasi kerja saya.",
      "Penghasilan saya terkait dengan hasil/kinerja (pay-for-performance).",
      "Bonus untuk pencapaian saya memadai.",
      "Pekerjaan terasa bermakna/bernilai bagi saya.",
    ],
    causes: [
      "Kurangnya feedback",
      "Adanya persaingan yang tidak sehat",
      "Konflik values",
      "Mendapatkan penghargaan atas perilaku yang tidak benar",
      "Mendapatkan hukuman atas perilaku yang benar",
      "Kurangnya dorongan untuk menuntaskan pekerjaan",
      "Kurangnya kompensasi, benefit, dan penghargaan berupa uang",
      "Komitmen yang kurang memadai",
      "Gaji & tunjangan kurang mencukupi",
      "Bonus & insentif finansial untuk prestasi kurang memadai",
      "Kurang penghargaan atas prestasi kerja",
      "Pekerjaan & tugas monoton dan membosankan",
      "Tidak ada peluang pengembangan diri",
    ],
    genericSolutions: ["Reward & Recognition", "Compensation System", "Playfulness", "Entertainment", "Motivation System", "Team Building"],
    specificSolutions: [
      { name: "Incentive Programs", detail: "Insentif berbasis kinerja: bonus, komisi, atau recognition award." },
      { name: "Reward & Recognition System", detail: "Program penghargaan yang selaras dengan behavior & outcome yang diinginkan." },
      { name: "Compensation System", detail: "Tinjau & sesuaikan struktur kompensasi agar kompetitif & adil." },
      { name: "Gamification", detail: "Elemen permainan (poin, leaderboard) agar tugas lebih menarik." },
      { name: "Career Development Opportunities", detail: "Peluang pertumbuhan & pengembangan karir untuk meningkatkan motivasi." },
      { name: "Job Enrichment", detail: "Perkaya peran dengan tugas bermakna, otonomi & tantangan." },
      { name: "Employee Recognition", detail: "Apresiasi rutin atas pencapaian individu & tim." },
    ],
  },
  {
    id: "wellness-capacity",
    key: "wellness_capacity",
    name: "Wellness / Capacity",
    nameId: "Kebugaran Jasmani & Rohani",
    category: "individual",
    icon: "HeartPulse",
    hue: "rose",
    diagnosticQuestion:
      "Apakah individu memiliki kemampuan jasmani & rohani untuk melakukan pekerjaannya dengan baik?",
    selfQuestion:
      "Apakah Anda memiliki kemampuan jasmani & rohani untuk melakukan pekerjaan Anda dengan baik?",
    definition:
      "Permasalahan performance karena penurunan kondisi mental atau fisik yang berdampak pada performance kerja. Kekurangan kondisi fisik/mental yang tidak relevan dengan tugas tidak termasuk.",
    // 6 pertanyaan dari hal. 59 (Kesiapan mental & kemampuan fisik, Kesehatan, Extra Fooding, Kebugaran Fisik, Menu Makanan, + work-life balance)
    probes: [
      "Karyawan memiliki kesiapan mental & kemampuan fisik untuk tugasnya.",
      "Kondisi kesehatan karyawan menunjang pekerjaan.",
      "Tersedia dukungan asupan/extra fooding yang memadai.",
      "Ada fasilitas/program kebugaran fisik.",
      "Menu makanan/gizi yang tersedia mendukung stamina kerja.",
      "Beban kerja tidak mengganggu keseimbangan hidup (stres/kelelahan terkendali).",
    ],
    selfProbes: [
      "Saya memiliki kesiapan mental & kemampuan fisik untuk tugas saya.",
      "Kondisi kesehatan saya menunjang pekerjaan.",
      "Tersedia dukungan asupan/extra fooding yang memadai bagi saya.",
      "Tersedia fasilitas/program kebugaran fisik yang dapat saya akses.",
      "Menu makanan/gizi yang tersedia mendukung stamina kerja saya.",
      "Beban kerja saya tidak mengganggu keseimbangan hidup (stres/kelelahan terkendali).",
    ],
    causes: [
      "Tidak dapat fokus karena depresi klinis",
      "Tidak mampu memenuhi batas waktu karena penurunan kemampuan",
      "Konflik karena permasalahan rumah tangga",
      "Kehilangan banyak waktu bekerja karena sakit",
      "Jadwal kerja tidak menentu karena mengurus keluarga yang sakit",
      "Pengaruh obat-obatan terlarang",
      "Cedera fisik (mis. tidak mampu mengangkat beban)",
      "Kurang gizi / extra fooding tidak memadai",
      "Fisik selalu kelelahan",
      "Mengalami stres karena tuntutan pekerjaan",
      "Kurangnya waktu istirahat karena sibuk bekerja",
      "Beban pekerjaan mengganggu keseimbangan hidup",
    ],
    genericSolutions: ["Energy Management", "Work-life Balance", "Employee Assistance Program", "Counseling", "Stress Management Program", "Workplace Fitness", "Work-site Health Promotion"],
    specificSolutions: [
      { name: "Work-Life Balance Initiatives", detail: "Kebijakan jam kerja wajar & cuti untuk mendorong keseimbangan hidup." },
      { name: "Flexible Work Arrangements", detail: "Jam kerja fleksibel / opsi remote untuk meningkatkan work-life balance." },
      { name: "Mental Health Days", detail: "Hari kesehatan mental sebagai bagian benefit untuk mencegah burnout." },
      { name: "Stress Management Workshops", detail: "Workshop manajemen stres, mindfulness & resiliensi." },
      { name: "Employee Assistance Programs (EAP)", detail: "Akses konseling & layanan dukungan untuk masalah personal/kerja." },
      { name: "Wellness Programs", detail: "Program kesehatan fisik, dukungan mental & panduan nutrisi." },
      { name: "Physical Fitness Programs", detail: "Fasilitas kebugaran / tantangan fitness untuk gaya hidup sehat." },
    ],
  },
];

/** Diagnostic tools untuk Influence/Cause Analysis (hal. 56). */
export const RCA_TOOLS = [
  { name: "Fishbone (Ishikawa) Diagram", detail: "Mengidentifikasi & mengkategorikan potensi penyebab masalah." },
  { name: "5 Whys", detail: "Menggali akar masalah dengan bertanya 'mengapa' berulang hingga inti masalah." },
  { name: "Pareto Analysis", detail: "Memprioritaskan penyebab berdasarkan dampak (aturan 80/20)." },
  { name: "Flowcharts", detail: "Visualisasi proses untuk menemukan bottleneck/inefisiensi." },
];

/** Metode pengumpulan data (hal. 57). */
export const RCA_METHODS = [
  "Focus Group Discussion",
  "Questionnaires",
  "Interviews",
  "Observation to the relevant procedures or processes",
  "Analysis and further study (e.g. statistical analysis)",
  "Conduct technical experiments",
];

/**
 * Benchmark kasus nyata (hal. 61–62) — pasangan root cause → solusi dengan skor
 * (indeks dampak/ROI relatif dari proyek terdahulu). Berguna sebagai referensi
 * prioritas, BUKAN angka yang difabrikasi untuk engagement saat ini.
 */
export interface BenchmarkCase {
  source: string;
  factorKey: string;
  cause: string;
  solution: string;
  score: number;
}

export const BENCHMARK_CASES: BenchmarkCase[] = [
  // Bank Buku 3 — Sales Force 2022
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "physical_resources", cause: "Kurangnya tenaga kerja untuk pelaksanaan tugas", solution: "Adequate Tools and Resources", score: 77 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "physical_resources", cause: "Kurangnya material & bahan untuk melaksanakan tugas", solution: "Adequate Supplies", score: 71 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "structure_process", cause: "Target yang harus dicapai kurang realistis", solution: "Benchmarking Against Industry Best Practices", score: 94 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "structure_process", cause: "Level jabatan tidak sesuai dengan beban pekerjaan", solution: "Role Clarity", score: 78 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "structure_process", cause: "Terlalu banyak yang harus dikerjakan dalam waktu bersamaan", solution: "Adjust Workflows and Processes", score: 92 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "information", cause: "Data penunjang untuk pelaksanaan tugas kurang", solution: "Real-Time Data Dashboards", score: 70 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "information", cause: "Kurangnya feedback terhadap hasil kerja", solution: "Feedback Mechanisms", score: 70 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "knowledge_skills", cause: "Kesenjangan waktu antara training dan pelaksanaan", solution: "Coaching & Mentoring", score: 72 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "motives", cause: "Gaji & tunjangan kurang mencukupi", solution: "Incentives Program", score: 84 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "motives", cause: "Bonus & insentif finansial untuk prestasi kurang memadai", solution: "Incentives Program", score: 79 },
  { source: "Bank Buku 3 Sales Force 2022", factorKey: "wellness_capacity", cause: "Mengalami stres karena tuntutan pekerjaan", solution: "Mental Health Days", score: 82 },
  // RSIA Bandar Lampung 2024
  { source: "RSIA Bandar Lampung 2024", factorKey: "physical_resources", cause: "Kurangnya tenaga kerja untuk pelaksanaan tugas", solution: "Adequate Tools and Resources", score: 92 },
  { source: "RSIA Bandar Lampung 2024", factorKey: "physical_resources", cause: "Peralatan kerja tidak up-to-date", solution: "Technology Upgrades", score: 87 },
  { source: "RSIA Bandar Lampung 2024", factorKey: "structure_process", cause: "Terlalu banyak yang harus dikerjakan dalam waktu bersamaan", solution: "Process Mapping & Redesign", score: 90 },
  { source: "RSIA Bandar Lampung 2024", factorKey: "information", cause: "Adanya informasi ketidakpuasan pelanggan", solution: "Team Meetings and Check-ins", score: 92 },
  { source: "RSIA Bandar Lampung 2024", factorKey: "information", cause: "Kurangnya feedback terhadap hasil kerja", solution: "Clear Goal Setting & Feedback", score: 91 },
  { source: "RSIA Bandar Lampung 2024", factorKey: "knowledge_skills", cause: "Kurangnya kesempatan training lanjutan", solution: "Training Programs", score: 88 },
  { source: "RSIA Bandar Lampung 2024", factorKey: "motives", cause: "Bonus & insentif finansial untuk prestasi kurang memadai", solution: "Incentive Programs", score: 107 },
  { source: "RSIA Bandar Lampung 2024", factorKey: "motives", cause: "Gaji & tunjangan kurang mencukupi", solution: "Compensation System", score: 102 },
];

/** Kriteria seleksi solusi (hal. 80) — dipakai di Solution Selection (fase berikutnya). */
export const SOLUTION_SELECTION_CRITERIA = [
  "Cakupan/scope",
  "Biaya langsung",
  "ROI (biaya vs nilai tambah)",
  "Kompleksitas",
  "Waktu pelaksanaan",
  "Tingkat kesulitan",
  "Kepatuhan (peraturan & internal compliance)",
  "Potensi nilai tambah",
  "Keselamatan pegawai",
  "Potensi pengaruh negatif",
];

export function factorByKey(key: string): BemFactor | undefined {
  return BEM_FACTORS.find((f) => f.key === key || f.id === key);
}
