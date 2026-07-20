# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

# About this app

**Business Performance Consultant (BPC)** — internal tool for the company's Business Improvement Consultants, based on the *Business Performance Improvement & Evaluation* methodology (HPI / Behavior Engineering Model).

- MVP scope: **BEM Root Cause Analysis** (Influence/Cause Analysis) — 6-factor diagnostic.
- Styling cloned from `../bpi-hpi/bpi-hpi-app` (Tailwind v4, CSS-variable theme, framer-motion, lucide).
- Shares the same Supabase project as bpi-hpi-app (`ojhjtcbrroxhmuykxeyk`); own tables are prefixed `bpc_`.
- No auth gate (yet). AI assist via OpenAI.
- Dev port: **3050**.

The 6 BEM factors: Physical Resources, Structure & Process, Information, Knowledge & Skills, Motives, Wellness/Capacity. Knowledge base lives in `src/data/bemKnowledge.ts` (digitized from the source deck).
