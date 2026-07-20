# Runbook Produksi — BPC/HPI di Indonesia (lepas Supabase Cloud)

Target: aplikasi **publik** (BPC) + DB **residensi Indonesia**, performa rendah-latensi,
sesuai compliance. Semua komponen berjalan **di Indonesia**, berdampingan dengan
DB managed (DCloud RDB / Datacomm).

> Prinsip: pertahankan `@supabase/supabase-js` di aplikasi (kode tak berubah) dengan
> menjalankan **PostgREST** sendiri. Auth kita sudah custom (bukan GoTrue), Realtime
> tak dipakai, Storage hanya 1 titik (HPI).

---

## 1. Topologi target (semua di Jakarta)

```
                      Internet (user publik)
                            │ HTTPS
        ┌───────────────────▼─────────────────────┐
        │  WAF / Anti-DDoS lokal (provider ID)     │  (untuk BPC publik)
        └───────────────────┬─────────────────────┘
                            │
        ┌───────────────────▼─────────────────────┐
        │  Reverse proxy + TLS (Caddy/Nginx)       │  IP publik, Jakarta
        │   app.domain      → BPC (Next.js)        │
        │   hpi.domain      → HPI (Next.js, dibatasi VPN/allowlist)
        │   api.domain/rest/v1/* → PostgREST       │  ← endpoint REST (publik, dilindungi RLS+JWT)
        └───────────┬───────────────┬─────────────┘
                    │ privat        │ privat
            ┌───────▼─────┐   ┌─────▼──────────┐
            │ Next.js app │   │   PostgREST    │  (container)
            └───────┬─────┘   └─────┬──────────┘
                    │ privat        │ privat (TLS)
                    └───────┬───────┘
                    ┌───────▼─────────────────────┐
                    │ Managed PostgreSQL 18        │  DCloud RDB (Datacomm)
                    │ PRIVAT — tidak diekspos publik│  HA 3-node utk produksi
                    └──────────────────────────────┘
```

Catatan penting: **PostgREST endik-endpoint REST bersifat publik** (browser memanggilnya
langsung via `@supabase/supabase-js`, persis seperti Supabase) — dilindungi RLS + anon key.
**Database-nya sendiri privat** (hanya PostgREST + app server yang menyambung).

---

## 2. ⚠️ HARDENING WAJIB sebelum publik: perketat RLS

Saat ini RLS kita **permisif** (policy `dev_all_access` = `USING true / WITH CHECK true`
untuk anon). Di Supabase Cloud pun ini sudah berlaku — tapi untuk **aplikasi publik**
ini **berbahaya**: siapa pun bisa ambil `ANON_KEY` dari bundle browser lalu memanggil
`/rest/v1` langsung dan **membaca/menulis seluruh data**.

Pilih salah satu sebelum go-live publik:
- **(A) Perketat RLS** — hapus `dev_all_access`, buat policy spesifik (anon hanya boleh
  yang aman; tulis sensitif lewat service role di server). **Direkomendasikan.**
- **(B) Pindah akses data ke server-side** — komponen client tidak lagi pakai anon key;
  semua query lewat Route Handlers Next.js dengan `service_role` (tak pernah ke browser),
  dan anon di-deny total. Lebih aman tapi perlu refactor pemanggilan client.

Untuk bank, jangan go-live publik dengan RLS permisif.

---

## 3. Prasyarat

- [ ] Managed PostgreSQL (DCloud RDB) ter-provision — **HA 3-node untuk produksi**, PG 18, Jakarta.
- [ ] 1 VPS/compute di Indonesia (provider sama / region sama) untuk app + PostgREST + reverse proxy.
      Mulai: 2 vCPU / 4 GB (bisa pisah app & proxy nanti).
- [ ] Domain + akses DNS (mis. `app.domain`, `api.domain`).
- [ ] Object storage S3-compatible lokal (untuk Storage HPI) — mis. dari provider ID / MinIO.
- [ ] Akses jaringan privat antara VPS ↔ DCloud RDB (VPC/peering/allowlist IP privat).

---

## 4. Langkah migrasi & deploy

### Step A — Siapkan role & JWT di DB
Buat secret & role yang dibutuhkan PostgREST (meniru model Supabase):

```sql
-- Roles
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE ROLE authenticator NOINHERIT LOGIN PASSWORD '<pw-authenticator>';
GRANT anon, authenticated, service_role TO authenticator;

-- Hak akses schema (sesuaikan; minimal agar PostgREST bisa baca)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
-- anon/authenticated: beri SELECT/INSERT/UPDATE sesuai kebutuhan + RLS (lihat Step B).
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
```

Pilih **JWT secret** kuat (≥ 32 char). Generate `ANON_KEY` & `SERVICE_ROLE_KEY` sebagai
JWT HS256 yang ditandatangani dengan secret itu (gunakan generator key Supabase, atau
`jsonwebtoken`):

```js
// generate-keys.mjs  (node)
import jwt from "jsonwebtoken";
const SECRET = process.env.JWT_SECRET;            // sama dgn PostgREST
const base = { iss: "supabase", iat: 1700000000, exp: 2000000000 };
console.log("ANON   :", jwt.sign({ ...base, role: "anon" }, SECRET));
console.log("SERVICE:", jwt.sign({ ...base, role: "service_role" }, SECRET));
```

### Step B — Migrasi data dari Supabase sekarang
```bash
# dump dari Supabase (schema + data; semua view/trigger/RPC/RLS ikut)
pg_dump "postgresql://postgres.<ref>:<pw>@<supabase-host>:5432/postgres" \
  --no-owner --no-privileges -Fc -f bpc_hpi.dump

# restore ke DCloud RDB
pg_restore --no-owner --no-privileges -d \
  "postgresql://<admin>:<pw>@<dcloud-host>:5432/<db>" bpc_hpi.dump
```
Lalu **re-apply policy RLS yang sudah diperketat** (Step 2) dan grant anon/authenticated.

### Step C — Jalankan PostgREST (container, dekat DB)
```yaml
# docker-compose.yml (di VPS Jakarta)
services:
  postgrest:
    image: postgrest/postgrest:v12
    environment:
      PGRST_DB_URI: "postgres://authenticator:<pw-authenticator>@<dcloud-host>:5432/<db>?sslmode=require"
      PGRST_DB_SCHEMAS: "public"
      PGRST_DB_ANON_ROLE: "anon"
      PGRST_JWT_SECRET: "<JWT_SECRET>"
      PGRST_DB_POOL: "20"
    restart: unless-stopped
    # tidak publish port langsung; diakses via reverse proxy
```

### Step D — Reverse proxy + TLS (contoh Caddy)
```
# Caddyfile
api.domain {
    handle_path /rest/v1/* {
        reverse_proxy postgrest:3000
    }
    # /auth/v1 TIDAK perlu (auth custom). /storage/v1 -> object storage bila dipakai.
}

app.domain {
    reverse_proxy bpc_app:3000
}

hpi.domain {
    @allowed remote_ip <kantor/VPN-CIDR>
    handle @allowed { reverse_proxy hpi_app:3000 }
    respond 403
}
```
Caddy mengurus **Let's Encrypt** otomatis. (Nginx/Traefik juga bisa.)

### Step E — Deploy aplikasi Next.js (di Indonesia)
- Pakai **Coolify**/**Dokku** di VPS (DX mirip Vercel: push-to-deploy, TLS) atau Docker manual.
- Build & jalankan BPC dan HPI sebagai container, di belakang reverse proxy.

### Step F — Repoint environment kedua app
`.env` BPC & HPI:
```
NEXT_PUBLIC_SUPABASE_URL=https://api.domain      # base; client menambah /rest/v1
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY baru>
SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY baru>
```
Kode aplikasi **tidak berubah** — `supabase.from()/.rpc()` tetap jalan ke PostgREST.

### Step G — Ganti Storage HPI (1 titik)
`src/app/api/report-ingest/route.ts` memakai `supabase.storage`. Ganti ke klien
S3-compatible (AWS SDK v3) menunjuk object storage lokal:
```ts
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
const s3 = new S3Client({ endpoint: process.env.S3_ENDPOINT, region: "id",
  credentials: { accessKeyId: ..., secretAccessKey: ... }, forcePathStyle: true });
// upload: new PutObjectCommand({ Bucket, Key, Body, ContentType })
```

### Step H — Keamanan & operasional
- [ ] DB **privat** (hanya IP privat VPS yang boleh; tutup akses publik DB).
- [ ] **WAF/anti-DDoS lokal** di depan `app.domain` (BPC publik).
- [ ] Firewall VPS: hanya 80/443 publik; PostgREST tidak di-publish langsung.
- [ ] **Backup**: pakai backup managed DCloud (PITR) + cron `pg_dump` cadangan ke object storage.
- [ ] Secret di vault/env terenkripsi, bukan di repo.
- [ ] HPI dibatasi VPN/IP allowlist (internal).

### Step I — Smoke test & cutover
1. Uji `curl https://api.domain/rest/v1/bpc_engagements -H "apikey: <ANON>"` (cek RLS).
2. Login BPC/HPI, buka halaman utama, cek CRUD + RPC + halaman integrasi (cost-impact).
3. Cek latensi halaman (harus jauh lebih cepat dari Vercel→Jakarta).
4. Cutover DNS → matikan ketergantungan Supabase Cloud.

---

## 5. Ringkas keputusan
- App **di Indonesia**, berdampingan DB → residensi ✅, latensi ✅, DB privat ✅.
- PostgREST mempertahankan auto-API Supabase → kode app nyaris tak berubah.
- **Wajib** perketat RLS sebelum BPC publik (Bagian 2).
- HA 3-node untuk produksi; backup ganda (managed PITR + pg_dump).
