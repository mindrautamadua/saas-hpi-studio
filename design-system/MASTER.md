# Design System — Nexa Business Performance Consultant

> **Source of Truth.** Semua halaman & komponen mengikuti dokumen ini. Deviasi per-halaman ditaruh di `design-system/pages/<nama>.md` dan meng-override file ini.
> Produk: platform konsultan **Business Performance Improvement (BEM / HPI)** — B2B enterprise, data-heavy, dark-first.
> Direction (UI/UX Pro Max): **Trust & Authority** + pattern **Enterprise Gateway**. Target: WCAG AA/AAA.

---

## 1. Prinsip Desain

1. **Kredibilitas dulu.** Angka, metrik, dan hierarki yang jelas mengalahkan dekorasi. Tampilkan data dengan presisi (tabular figures, kontras tinggi).
2. **Tenang & korporat.** Palet navy/blue konservatif, satu aksen hangat (amber) untuk aksi utama. **Hindari** gradient ungu/pink "AI", desain playful, dan warna sebagai satu-satunya penanda status.
3. **Konsistensi token.** Selalu pakai CSS variables (`var(--...)`) atau kelas Tailwind yang sudah di-remap di [globals.css](../src/app/globals.css). Jangan hardcode hex baru di markup.
4. **Dark-first, light-ready.** Default gelap; light mode wajib lolos kontras (sudah ada remap literal di globals.css — ikuti polanya, jangan lawan).
5. **Aksesibilitas non-negotiable.** Focus ring terlihat, target sentuh ≥44px, `prefers-reduced-motion` dihormati, label form eksplisit.

---

## 2. Warna (Tokens)

Sumber otoritatif: `:root` dan `[data-theme="light"]` di [globals.css](../src/app/globals.css). Jangan duplikasi hex — pakai variabel.

| Peran | Variable | Dark | Light |
|------|----------|------|-------|
| Background | `--background` | `#0b1120` | `#f8fafc` |
| Surface / card | `--bg-card` | `#111827` | `#ffffff` |
| Surface elevated | `--bg-card2` | `#1a2235` | `#f1f5f9` |
| Border halus | `--border` | `rgba(255,255,255,.07)` | `rgba(0,0,0,.07)` |
| Border tegas | `--border-md` | `rgba(255,255,255,.12)` | `rgba(0,0,0,.12)` |
| Teks utama | `--foreground` | `#f1f5f9` | `#0f172a` |
| Teks muted | `--muted` | `#94a3b8` | `#64748b` |
| **Primary (brand)** | `--primary` | `#3b82f6` | `#2563eb` |
| Primary hover | `--primary-dark` | `#2563eb` | `#1d4ed8` |
| Success | `--success` | `#10b981` | `#059669` |
| Warning | `--warning` | `#f59e0b` | `#d97706` |
| Danger | `--danger` | `#ef4444` | `#dc2626` |
| Info / accent-2 | `--info` | `#8b5cf6` | `#7c3aed` |

**CTA hangat (Trust & Authority).** Untuk 1 aksi konversi utama per layar (mis. "Hubungi Konsultan", "Mulai Asesmen"), gunakan **amber = `--warning`** sebagai fill, teks putih. Selebihnya tombol pakai `--primary`. Jangan lebih dari satu CTA amber per viewport.

**Aturan pakai:**
- Fill saturasi (mis. `bg-blue-600 text-white`) → teks putih, aman di dua mode (sudah di-exception di globals.css).
- Teks aksen pastel (shade 300–400) hanya untuk dark; light mode otomatis digelapkan via remap — **jangan** tulis hex terang manual.
- Status selalu **ikon + warna + teks**, bukan warna saja.

---

## 3. Tipografi

**Font (dipertahankan — lebih tepat untuk tone data/konsultan daripada Fira):**
- Sans (UI & body): **IBM Plex Sans** → `var(--font-plex-sans)` / kelas `font-sans`
- Mono (angka, kode, metrik, token): **IBM Plex Mono** → `var(--font-plex-mono)` / kelas `font-mono`

> Alternatif jika suatu saat ingin diganti: Fira Sans + Fira Code (rekomendasi skill). Tapi konsistensi > pergantian — jangan campur.

**Skala (rekomendasi, mobile-first):**

| Token | Ukuran | Pakai untuk |
|-------|--------|-------------|
| Display | 32–40px / 700 | Judul hero, landing |
| H1 | 24–28px / 700 | Judul halaman |
| H2 | 20px / 600 | Judul section |
| H3 | 16–18px / 600 | Judul kartu |
| Body | 14–16px / 400 | Isi (min **16px** di mobile) |
| Caption | 13px / 400–500 | Label, meta, sel tabel padat |
| Micro | 11–12px / 600 uppercase | Badge, flag |

**Aturan:**
- Line-height body 1.5–1.75; panjang baris 65–75 karakter.
- Angka/metrik/counter: pakai kelas `.nums` (tabular figures) — kolom angka tidak "loncat".
- `h1,h2,h3` sudah `text-wrap: balance`; body `text-wrap: pretty` (di globals.css).
- **Floor ukuran font** sudah dikelola terpusat di globals.css — jangan tambahkan `text-[9px]` baru berharap kecil; akan di-uplift ke 12–13px.

---

## 4. Spacing, Radius, Elevation

**Spacing scale** (kelipatan 4 — pakai skala Tailwind bawaan): `1(4px) · 2(8px) · 3(12px) · 4(16px) · 6(24px) · 8(32px) · 12(48px)`. Konten section: `py-8`→`py-12`. Padding kartu: `p-4`→`p-6`.

**Radius:** kontrol kecil `rounded-lg` (8px); kartu/panel `rounded-xl` (12px); modal/hero `rounded-2xl` (16px); pill/badge `rounded-full`. Konsisten — jangan campur radius acak dalam satu grup.

**Container:** maksimum konsisten `max-w-6xl` (atau `max-w-7xl` untuk dashboard lebar) — jangan campur.

**Elevation / shadow:**
- Permukaan mengambang (menu, tooltip, toast, popover): kelas `.shadow-elevated` (sudah tinted ke hue navy + primary) — **jangan** pakai `shadow-2xl`/`shadow-xl` hitam generik.
- Kartu statis: cukup border (`border-[var(--border)]`) + `bg-[var(--bg-card)]`, tanpa shadow berat.

---

## 5. Pola Komponen

Komponen dasar sudah ada di [ui.tsx](../src/components/ui.tsx) — **pakai ulang**, jangan bikin varian baru:
- `Card` — surface standar (`--bg-card` + border).
- `PagePurpose` — banner "Maksud & Tujuan", dipasang konsisten di tiap halaman.
- `HelpTip` — ikon bantuan + tooltip (hover **dan** focus; a11y ok).

**Tombol:**
- Primary: `bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white` + `cursor-pointer` + `transition-colors duration-200`.
- CTA utama: `bg-[var(--warning)]` (amber) teks putih — maks 1/viewport.
- Secondary: `border border-[var(--border-md)] bg-transparent hover:bg-white/5`.
- Saat async: **disable + spinner**, jangan biarkan diklik ganda.

**Ikon:** hanya **SVG dari Lucide** (`lucide-react`, sudah dipakai). viewBox konsisten `w-4 h-4`/`w-5 h-5`. **Dilarang emoji sebagai ikon.**

**Feedback interaksi:** semua elemen klik → `cursor-pointer` + feedback hover (warna/border/opacity), **bukan** scale transform yang menggeser layout.

---

## 6. Motion

- Micro-interaction (hover, tooltip, toggle): **150–300ms**, ease-out. Contoh existing: tooltip `duration-150`.
- Animasikan **`transform`/`opacity`** saja (bukan width/height/top).
- Konten async: reserve ruang (skeleton/placeholder) untuk cegah layout shift.
- `framer-motion` tersedia untuk transisi lebih kaya (login aurora, reveal metrik) — tetap tunduk pada `prefers-reduced-motion` (sudah global di globals.css).

---

## 7. Data & Chart (BEM/HPI)

- Palet kategori: turunan dari `--primary` (blue) + semantik (`success`/`warning`/`danger`/`info`) — konsisten antar chart, warna = makna yang sama di mana pun.
- 6 faktor BEM (Physical Resources, Structure & Process, Information, Knowledge & Skills, Motives, Wellness/Capacity) → beri **palet tetap** per faktor sekali, pakai ulang di semua visualisasi.
- Selalu sediakan alternatif tabel untuk chart (a11y) dan label langsung bila memungkinkan.
- Angka pakai `.nums`.

---

## 8. Landing / Enterprise Gateway (jika ada halaman publik)

Urutan section: **Hero (misi/nilai) → Solusi per Industri → Solusi per Peran → Logo/Bukti Klien (metrik case study) → Kontak Konsultan.**
CTA: "Hubungi Konsultan" (amber, primary) + "Masuk" (secondary). Tonjolkan trust signal: kredensial, metrik before/after, sertifikasi.

---

## 9. Pre-Delivery Checklist

**Visual**
- [ ] Tidak ada emoji sebagai ikon (pakai Lucide SVG).
- [ ] Warna dari token (`var(--...)` / kelas ter-remap), bukan hex baru.
- [ ] Hover tidak menyebabkan layout shift.
- [ ] Maks 1 CTA amber per viewport.

**Interaksi**
- [ ] Semua elemen klik `cursor-pointer` + feedback hover.
- [ ] Transisi 150–300ms.
- [ ] Focus ring keyboard terlihat.
- [ ] Tombol async: disable + loading.

**Light/Dark**
- [ ] Teks light mode kontras ≥4.5:1.
- [ ] Border & permukaan glass terlihat di dua mode.
- [ ] Diuji di kedua tema.

**Layout & A11y**
- [ ] Responsif di 375 / 768 / 1024 / 1440px, tanpa scroll horizontal.
- [ ] Body ≥16px di mobile.
- [ ] Semua gambar ada alt; input ada label.
- [ ] Status = ikon + teks + warna.
- [ ] `prefers-reduced-motion` dihormati.
