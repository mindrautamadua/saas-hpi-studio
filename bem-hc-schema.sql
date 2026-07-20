-- ============================================================================
-- BEM-HC schema clone (public)  -- generated from project scwmetwvcdwqpxjjrfgn
-- Jalankan di: Supabase Dashboard > SQL Editor (project database BARU).
-- Struktur identik dengan BEM-HC: tabel, PK/unique/check, index, FK,
-- function, trigger, RLS + policy, comment. TANPA data (schema-only).
-- ============================================================================

-- Matikan validasi body function agar urutan antar-function tidak masalah.
SET check_function_bodies = false;

-- Extensions yang dipakai default & function (pgcrypto, uuid-ossp).
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto    WITH SCHEMA extensions;


-- 1. TABLES

CREATE TABLE IF NOT EXISTS public.activities (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  type text NOT NULL,
  text text NOT NULL,
  user_nik text,
  user_name text,
  related_id text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  occurred_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ai_recommendations (
  id text NOT NULL,
  company_id uuid NOT NULL,
  for_unit_id uuid,
  for_cause_key text NOT NULL,
  recommended_intervention_id text NOT NULL,
  alternative_intervention_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
  predicted_impact_pct numeric,
  predicted_impact_range_min numeric,
  predicted_impact_range_max numeric,
  predicted_cost_rp numeric,
  predicted_time_weeks integer,
  confidence_score integer,
  rationale text,
  similar_cases integer,
  model_version text,
  status text DEFAULT 'open'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.app_analysts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  nik text,
  nama text NOT NULL,
  email text,
  divisi text,
  jabatan text,
  spesialisasi text,
  active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.app_sessions (
  token text NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  expires_at timestamp with time zone NOT NULL
);

CREATE TABLE IF NOT EXISTS public.app_users (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  username text NOT NULL,
  password_hash text NOT NULL,
  nama text,
  role text DEFAULT 'admin'::text NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  last_login_at timestamp with time zone
);

CREATE TABLE IF NOT EXISTS public.attribution_analyses (
  id text NOT NULL,
  company_id uuid NOT NULL,
  kpi_evaluation_id text NOT NULL,
  design_type text NOT NULL,
  total_improvement numeric NOT NULL,
  attribution jsonb DEFAULT '[]'::jsonb NOT NULL,
  external_factor_pct numeric DEFAULT 0 NOT NULL,
  unexplained_pct numeric DEFAULT 0 NOT NULL,
  p_value numeric,
  sample_size integer,
  control_size integer,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.baseline_entries (
  id text NOT NULL,
  company_id uuid NOT NULL,
  unit_id uuid,
  kpi text NOT NULL,
  description text,
  category text,
  polarity text NOT NULL,
  unit_of_measure text NOT NULL,
  current_baseline numeric NOT NULL,
  previous_baseline numeric,
  source text,
  set_date date NOT NULL,
  next_review_date date,
  status text DEFAULT 'active'::text NOT NULL,
  owner_employee_nik text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.baseline_history (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  baseline_id text NOT NULL,
  company_id uuid NOT NULL,
  change_date date NOT NULL,
  value numeric NOT NULL,
  changed_by text,
  reason text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.behavioral_nudges (
  id text NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  context text,
  theory text,
  example_message text,
  status text DEFAULT 'draft'::text NOT NULL,
  reach integer DEFAULT 0,
  adoption_lift integer DEFAULT 0,
  applied_since date,
  is_global boolean DEFAULT true NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bem_quick_assessment (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  divisi text NOT NULL,
  year integer NOT NULL,
  month smallint NOT NULL,
  knowledge_score smallint,
  motives_score smallint,
  incentives_score smallint,
  information_score smallint,
  resources_score smallint,
  knowledge_note text,
  motives_note text,
  incentives_note text,
  information_note text,
  resources_note text,
  assessor_nik text,
  assessor_name text,
  submitted_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.benchmark_data (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  baseline_id text NOT NULL,
  company_id uuid NOT NULL,
  internal_baseline numeric,
  industry_median numeric,
  top_25_pct numeric,
  top_10_pct numeric,
  source text,
  last_updated date,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bias_flags (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  manager_nik text NOT NULL,
  bias_type text NOT NULL,
  severity text NOT NULL,
  evidence text NOT NULL,
  detected_at date NOT NULL,
  resolved_at date,
  resolution text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bpc_engagements (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  client_unit text,
  company_id uuid,
  company_name text,
  business_goal text,
  target_performance text,
  current_performance text,
  performance_gap text,
  job_functions jsonb DEFAULT '[]'::jsonb,
  consultant text,
  status text DEFAULT 'draft'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  kpi_snapshot jsonb,
  deadline timestamp with time zone,
  finalized_at timestamp with time zone
);

CREATE TABLE IF NOT EXISTS public.bpc_participants (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  engagement_id uuid NOT NULL,
  nik_sap text,
  nama text,
  jabatan text,
  divisi text,
  kpis jsonb DEFAULT '[]'::jsonb NOT NULL,
  token text NOT NULL,
  secret_code text NOT NULL,
  status text DEFAULT 'pending'::text NOT NULL,
  submitted_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bpc_rca_assessments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  engagement_id uuid NOT NULL,
  title text DEFAULT 'Influence/Cause Analysis (BEM)'::text NOT NULL,
  context_notes text,
  responses jsonb DEFAULT '{}'::jsonb NOT NULL,
  selected_causes jsonb DEFAULT '[]'::jsonb NOT NULL,
  selected_solutions jsonb DEFAULT '[]'::jsonb NOT NULL,
  ai_result jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  participant_id uuid,
  kpi_comments jsonb DEFAULT '{}'::jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bpc_solutions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  engagement_id uuid NOT NULL,
  factor_key text,
  name text NOT NULL,
  detail text,
  score_impact integer DEFAULT 0 NOT NULL,
  score_ease integer DEFAULT 0 NOT NULL,
  score_cost integer DEFAULT 0 NOT NULL,
  score_time integer DEFAULT 0 NOT NULL,
  is_selected boolean DEFAULT false NOT NULL,
  what text,
  success_indicator text,
  why text,
  who text,
  when_plan text,
  where_loc text,
  how text,
  how_much text,
  sort integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bsc_perspectives (
  id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  description text,
  sort_order integer DEFAULT 0 NOT NULL,
  color text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.calibration_proposals (
  id text NOT NULL,
  company_id uuid NOT NULL,
  session_id text NOT NULL,
  employee_nik text NOT NULL,
  manager_nik text NOT NULL,
  original_tier text NOT NULL,
  proposed_tier text NOT NULL,
  rationale text NOT NULL,
  status text DEFAULT 'pending'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.calibration_sessions (
  id text NOT NULL,
  company_id uuid NOT NULL,
  title text NOT NULL,
  cycle text NOT NULL,
  scheduled_date date NOT NULL,
  facilitator_nik text,
  participant_manager_niks jsonb DEFAULT '[]'::jsonb NOT NULL,
  participant_unit_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
  total_employees_reviewed integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'scheduled'::text NOT NULL,
  rating_changes_count integer DEFAULT 0 NOT NULL,
  bias_flags_count integer DEFAULT 0 NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.case_studies (
  id text NOT NULL,
  company_id uuid NOT NULL,
  title text NOT NULL,
  unit_id uuid,
  cause_key text,
  intervention text,
  context text,
  approach text,
  outcome text,
  measurable_impact text,
  duration text,
  cost numeric,
  roi numeric,
  key_takeaways jsonb DEFAULT '[]'::jsonb NOT NULL,
  pitfalls_avoided jsonb DEFAULT '[]'::jsonb NOT NULL,
  contributor_nik text,
  tags jsonb DEFAULT '[]'::jsonb NOT NULL,
  published_date date NOT NULL,
  citations integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.coaching_scripts (
  id text NOT NULL,
  framework text NOT NULL,
  conversation_type text NOT NULL,
  title text NOT NULL,
  description text,
  scenario text,
  steps jsonb DEFAULT '[]'::jsonb NOT NULL,
  duration_minutes integer,
  difficulty text,
  tags jsonb DEFAULT '[]'::jsonb NOT NULL,
  is_global boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.companies (
  id uuid NOT NULL,
  kode_perusahaan text NOT NULL,
  nama_perusahaan text NOT NULL,
  singkatan_perusahaan text NOT NULL,
  type text,
  status_aktif boolean DEFAULT true NOT NULL,
  urutan integer DEFAULT 0,
  latitude double precision,
  longitude double precision,
  logo_url text,
  parent_id uuid,
  theme_color text,
  timezone text DEFAULT 'Asia/Jakarta'::text NOT NULL,
  locale text DEFAULT 'id-ID'::text NOT NULL,
  hpi_status text DEFAULT 'active'::text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  source text DEFAULT 'IHCMIS-DEV'::text NOT NULL,
  last_synced_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.cost_impact_records (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  solution_id text NOT NULL,
  projected_roi numeric,
  actual_roi numeric,
  payback_months integer,
  business_value_estimate numeric,
  monthly_savings numeric,
  productivity_gain_pct numeric,
  risk_level text,
  isolation_method text,
  isolation_factor numeric,
  level1_score integer,
  level1_notes text,
  level2_score integer,
  level2_notes text,
  level3_score integer,
  level3_notes text,
  level4_score integer,
  level4_notes text,
  roi_range_lower numeric,
  roi_range_upper numeric,
  tangible_benefit numeric,
  intangible_benefits jsonb DEFAULT '[]'::jsonb,
  time_to_first_value_weeks integer,
  monetization_method text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.critical_roles (
  id text NOT NULL,
  company_id uuid NOT NULL,
  title text NOT NULL,
  unit_id uuid,
  incumbent_employee_nik text,
  successor_readiness_level smallint NOT NULL,
  successors jsonb DEFAULT '[]'::jsonb NOT NULL,
  cover_risk text NOT NULL,
  years_to_retirement integer,
  rationale text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.division_reports (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  divisi text,
  period_year integer,
  period_month integer,
  report_type text,
  file_name text NOT NULL,
  file_path text NOT NULL,
  mime text,
  char_count integer,
  signal_count integer DEFAULT 0,
  status text DEFAULT 'uploaded'::text NOT NULL,
  uploaded_by text,
  error text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.dna_factors (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  unit_id uuid,
  period text NOT NULL,
  label text NOT NULL,
  score integer NOT NULL,
  top_score integer NOT NULL,
  display_order integer DEFAULT 0,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.employee_position_history (
  company_id uuid NOT NULL,
  nik_sap text NOT NULL,
  tahun smallint NOT NULL,
  bulan smallint NOT NULL,
  nama text,
  kode_jabatan text,
  nama_jabatan text,
  level_bod smallint,
  source text DEFAULT 'AGHRIS_PEER'::text,
  synced_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employee_talent (
  company_id uuid NOT NULL,
  nik_sap text NOT NULL,
  nik_internal text,
  nama_karyawan text,
  tanggal_lahir date,
  usia integer,
  tanggal_kerja date,
  masa_kerja integer,
  entitas text,
  grup_level text,
  level_bod text,
  job_grade text,
  person_grade text,
  divisi text,
  jenis_kelamin text,
  job_function text,
  performance numeric,
  capacity numeric,
  kat_performance text,
  kat_competency text,
  kategori_9box text,
  jabatan text,
  asesmen_terakhir text,
  tgl_asesmen_terakhir date,
  jenis_asesmen text,
  lembaga_asesmen text,
  no_handphone text,
  email text,
  pendidikan jsonb,
  source text DEFAULT 'AGHRIS'::text,
  synced_at timestamp with time zone
);

CREATE TABLE IF NOT EXISTS public.employee_trainings (
  company_id uuid NOT NULL,
  tahun smallint NOT NULL,
  source_id text NOT NULL,
  group_name text,
  nama_pelatihan text,
  member_nip text,
  member_name text,
  kategori text,
  tgl_mulai date,
  tgl_selesai date,
  jabatan text,
  unit_kerja text,
  level text,
  jpl numeric,
  biaya numeric,
  penyelenggara text,
  source text DEFAULT 'AGRONOW'::text,
  synced_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employees (
  nik_sap text NOT NULL,
  uuid uuid,
  nama text NOT NULL,
  jenis_kelamin text,
  tgl_lahir date,
  agama text,
  status_keluarga text,
  tgl_masuk_kerja date,
  tgl_pengangkatan date,
  tgl_pensiun date,
  tgl_acuan_masa_kerja date,
  job text,
  "position" text,
  position_name text,
  position_abbreviation text,
  golongan text,
  job_grade text,
  job_group text,
  job_function text,
  employee_group text,
  employee_sub_group text,
  company_id uuid,
  unit_id uuid,
  perusahaan_sap text,
  organizational_code text,
  organizational_unit_name text,
  cost_center text,
  personnel_area_sap text,
  personnel_sub_area_sap text,
  atasan_nik text,
  email_company text,
  email_personnel text,
  mobile_phone text,
  foto_url text,
  status_karyawan text,
  hpi_status text DEFAULT 'active'::text NOT NULL,
  performance_tier text,
  performance_score numeric(6,2),
  performance_trend text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  source text DEFAULT 'IHCMIS-DEV'::text NOT NULL,
  last_synced_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.eom_scores (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  nik_sap text NOT NULL,
  bulan integer NOT NULL,
  tahun integer NOT NULL,
  p2_score numeric,
  p2_method text,
  p2_notes text,
  p3_score numeric,
  p3_hours numeric,
  p3_notes text,
  p4_score numeric,
  p4_respondents integer,
  p4_notes text,
  status text DEFAULT 'draft'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.executive_briefings (
  id text NOT NULL,
  company_id uuid NOT NULL,
  cycle text NOT NULL,
  generated_date date NOT NULL,
  audience text NOT NULL,
  status text DEFAULT 'draft'::text NOT NULL,
  headline_metrics jsonb DEFAULT '[]'::jsonb NOT NULL,
  top_wins jsonb DEFAULT '[]'::jsonb NOT NULL,
  top_concerns jsonb DEFAULT '[]'::jsonb NOT NULL,
  strategic_narrative text,
  roi_summary jsonb DEFAULT '{}'::jsonb NOT NULL,
  recommended_decisions jsonb DEFAULT '[]'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.expert_profiles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  employee_nik text NOT NULL,
  domains jsonb DEFAULT '[]'::jsonb NOT NULL,
  expertise jsonb DEFAULT '[]'::jsonb NOT NULL,
  years_experience integer,
  publications integer DEFAULT 0,
  mentees integer DEFAULT 0,
  available_for_consult boolean DEFAULT false NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.feedback_entries (
  id text NOT NULL,
  company_id uuid NOT NULL,
  from_nik text,
  to_nik text,
  to_all boolean DEFAULT false NOT NULL,
  type text NOT NULL,
  mood text NOT NULL,
  visibility text DEFAULT 'private'::text NOT NULL,
  feedback_date date NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  tags jsonb DEFAULT '[]'::jsonb NOT NULL,
  reactions integer DEFAULT 0 NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.fso_bsc_mapping (
  company_id uuid NOT NULL,
  fso_id uuid NOT NULL,
  kode_objective text NOT NULL,
  alignment_strength text DEFAULT 'Secondary'::text NOT NULL,
  mapping_source text DEFAULT 'HEURISTIC_DRAFT'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  confidence integer
);

CREATE TABLE IF NOT EXISTS public.functional_areas (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  display_order integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.functional_strategic_objective (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  code text NOT NULL,
  pillar_id uuid,
  strategic_initiative_id uuid,
  function_id uuid,
  fso_name text NOT NULL,
  start_year integer DEFAULT 2026,
  end_year integer DEFAULT 2030,
  source_rjpp text DEFAULT 'RJPP 2026-2030'::text,
  display_order integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.future_skill_forecast (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  skill_id text NOT NULL,
  current_demand integer,
  forecast_demand_2027 integer,
  forecast_demand_2029 integer,
  current_supply integer,
  gap_2027 integer,
  build_buy_borrow text,
  source text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.hpi_analyses (
  id text NOT NULL,
  company_id uuid NOT NULL,
  unit_id uuid,
  title text NOT NULL,
  analyst_nik text,
  start_date date NOT NULL,
  current_step smallint DEFAULT 1 NOT NULL,
  status text DEFAULT 'on-track'::text NOT NULL,
  stakeholder_engagement integer DEFAULT 0 NOT NULL,
  cause_information integer DEFAULT 0 NOT NULL,
  cause_resources integer DEFAULT 0 NOT NULL,
  cause_incentives integer DEFAULT 0 NOT NULL,
  cause_knowledge integer DEFAULT 0 NOT NULL,
  cause_motives integer DEFAULT 0 NOT NULL,
  cause_structure integer DEFAULT 0 NOT NULL,
  detail jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.intervention_library (
  id text NOT NULL,
  title text NOT NULL,
  cause_key text NOT NULL,
  type text NOT NULL,
  description text NOT NULL,
  scenarios jsonb DEFAULT '[]'::jsonb NOT NULL,
  typical_impact text,
  typical_effort text,
  cost_range_min numeric,
  cost_range_max numeric,
  duration_weeks integer,
  framework text,
  tags jsonb DEFAULT '[]'::jsonb NOT NULL,
  adopted_count integer DEFAULT 0 NOT NULL,
  is_global boolean DEFAULT true NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.intervention_outcomes (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  intervention_library_id text NOT NULL,
  total_applications integer DEFAULT 0 NOT NULL,
  successful_applications integer DEFAULT 0 NOT NULL,
  effectiveness_rate integer,
  avg_impact_pct numeric,
  avg_time_to_impact_weeks integer,
  avg_cost_per_application numeric,
  confidence_score integer,
  last_updated date NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.komite_rating_summaries (
  company_id uuid NOT NULL,
  nik_sap_dinilai text NOT NULL,
  bulan smallint NOT NULL,
  tahun smallint NOT NULL,
  ringkasan text,
  kekuatan text[] DEFAULT '{}'::text[],
  pengembangan text[] DEFAULT '{}'::text[],
  nada text,
  n integer,
  source_hash text,
  generated_at timestamp with time zone DEFAULT now(),
  l_and_d jsonb
);

CREATE TABLE IF NOT EXISTS public.komite_ratings (
  rowstamp text NOT NULL,
  company_id uuid NOT NULL,
  source_id text,
  nik_sap_penilai text,
  nama_penilai text,
  nik_sap_dinilai text NOT NULL,
  nama_dinilai text,
  nama_divisi text,
  level_bod smallint,
  ranking smallint,
  psa text,
  tahun smallint NOT NULL,
  bulan smallint NOT NULL,
  keterangan text,
  source text,
  synced_at timestamp with time zone,
  sentiment text
);

CREATE TABLE IF NOT EXISTS public.kpi_evaluations (
  id text NOT NULL,
  company_id uuid NOT NULL,
  hpi_id text,
  unit_id uuid,
  business_kpi text NOT NULL,
  kpi_unit text,
  baseline numeric NOT NULL,
  target numeric NOT NULL,
  actual numeric,
  measure_date date,
  status text DEFAULT 'pending'::text NOT NULL,
  trend jsonb DEFAULT '[]'::jsonb NOT NULL,
  linked_solution_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
  impact_notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.kpi_monthly_target (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid,
  nik_sap text NOT NULL,
  kode_kpi text NOT NULL,
  bulan integer NOT NULL,
  tahun integer NOT NULL,
  sasaran numeric,
  source text DEFAULT 'AGHRIS'::text,
  synced_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kpi_risk_map (
  company_id uuid NOT NULL,
  kode_kpi text NOT NULL,
  risk_id text NOT NULL,
  mapping_source text DEFAULT 'AI'::text NOT NULL,
  confidence integer,
  rationale text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.kpi_scorecard (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid,
  nik_sap text NOT NULL,
  nama_karyawan text,
  sub_divisi text,
  divisi text,
  kode_kpi text NOT NULL,
  pola_distribusi text,
  kpi text,
  definisi_kpi text,
  satuan_kpi text,
  polaritas text,
  formula text,
  bobot numeric,
  sasaran numeric,
  realisasi numeric,
  skor numeric,
  bulan integer NOT NULL,
  tahun integer NOT NULL,
  status_bsc text,
  perspektif text,
  source text DEFAULT 'AGHRIS'::text,
  synced_at timestamp with time zone DEFAULT now(),
  frekuensi text,
  kode_objective text,
  strategic_objective text,
  level_bod_minus smallint
);

CREATE TABLE IF NOT EXISTS public.kpi_stat_tests (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  kpi_evaluation_id text NOT NULL,
  test_type text NOT NULL,
  p_value numeric NOT NULL,
  confidence_level integer DEFAULT 95 NOT NULL,
  ci_lower numeric,
  ci_upper numeric,
  effect_size numeric,
  sample_size integer,
  control_size integer,
  power integer,
  significance_label text,
  interpretation text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.lessons_learned (
  id text NOT NULL,
  company_id uuid NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  context text,
  what_happened text NOT NULL,
  root_cause text,
  applicable_next_time text,
  severity text,
  published_date date NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.manager_spotlights (
  id text NOT NULL,
  company_id uuid NOT NULL,
  employee_nik text NOT NULL,
  week text NOT NULL,
  reason text NOT NULL,
  highlights jsonb DEFAULT '[]'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.manager_team_summaries (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  manager_nik text NOT NULL,
  team_size integer NOT NULL,
  avg_performance integer,
  top_performers integer,
  under_performers integer,
  engagement_score integer,
  retention_rate integer,
  overdue_one_on_ones integer DEFAULT 0 NOT NULL,
  suggested_actions jsonb DEFAULT '[]'::jsonb NOT NULL,
  snapshot_date date NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.mcda_scores (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  solution_id text NOT NULL,
  impact integer NOT NULL,
  effort integer NOT NULL,
  cost integer NOT NULL,
  time_to_value integer NOT NULL,
  risk integer NOT NULL,
  stakeholder_acceptance integer NOT NULL,
  weights jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ml_feature_importance (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  model_id uuid NOT NULL,
  feature text NOT NULL,
  description text,
  importance integer NOT NULL,
  category text NOT NULL,
  display_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ml_model_metadata (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  model_name text NOT NULL,
  version text NOT NULL,
  model_type text NOT NULL,
  algorithm text NOT NULL,
  training_data_size integer NOT NULL,
  train_accuracy integer,
  test_accuracy integer,
  features_count integer,
  last_retrained date NOT NULL,
  prediction_window text,
  is_active boolean DEFAULT true NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.nudge_experiments (
  id text NOT NULL,
  company_id uuid NOT NULL,
  nudge_id text NOT NULL,
  hypothesis text NOT NULL,
  control_group_size integer,
  treatment_group_size integer,
  control_behavior_rate numeric,
  treatment_behavior_rate numeric,
  lift_pct numeric,
  p_value numeric,
  start_date date NOT NULL,
  end_date date,
  status text DEFAULT 'running'::text NOT NULL,
  conclusion text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.one_on_one_sessions (
  id text NOT NULL,
  company_id uuid NOT NULL,
  manager_nik text NOT NULL,
  employee_nik text NOT NULL,
  scheduled_date date NOT NULL,
  frequency text NOT NULL,
  last_held date,
  next_due date,
  topics jsonb DEFAULT '[]'::jsonb NOT NULL,
  status text DEFAULT 'scheduled'::text NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.peer_rating_summaries (
  company_id uuid NOT NULL,
  nik_sap_dinilai text NOT NULL,
  bulan smallint NOT NULL,
  tahun smallint NOT NULL,
  ringkasan text,
  kekuatan text[] DEFAULT '{}'::text[],
  pengembangan text[] DEFAULT '{}'::text[],
  nada text,
  n integer,
  source_hash text,
  generated_at timestamp with time zone DEFAULT now(),
  l_and_d jsonb
);

CREATE TABLE IF NOT EXISTS public.peer_ratings (
  rowstamp text NOT NULL,
  company_id uuid NOT NULL,
  nik_sap_penilai text,
  nama_penilai text,
  nik_sap_dinilai text NOT NULL,
  nama_dinilai text,
  level_bod smallint,
  ranking smallint,
  psa text,
  tahun smallint NOT NULL,
  bulan smallint NOT NULL,
  keterangan text,
  source text DEFAULT 'AGHRIS'::text,
  synced_at timestamp with time zone DEFAULT now(),
  sentiment text
);

CREATE TABLE IF NOT EXISTS public.performance_plans (
  id text NOT NULL,
  company_id uuid NOT NULL,
  scope text NOT NULL,
  title text NOT NULL,
  unit_id uuid,
  employee_nik text,
  kpi text NOT NULL,
  polarity text NOT NULL,
  baseline numeric NOT NULL,
  target numeric NOT NULL,
  period text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  progress integer DEFAULT 0 NOT NULL,
  actual_kpi numeric,
  strategic_objective_id text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.plan_evidences (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  plan_id text NOT NULL,
  company_id uuid NOT NULL,
  evidence_date date NOT NULL,
  actual_kpi numeric,
  note text NOT NULL,
  progress integer NOT NULL,
  status text NOT NULL,
  submitted_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.post_intervention_checks (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  solution_id text NOT NULL,
  day smallint NOT NULL,
  behavior_score integer,
  manager_observation text,
  transfer_rate integer,
  status text DEFAULT 'pending'::text NOT NULL,
  recorded_by text,
  recorded_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL,
  email text NOT NULL,
  full_name text,
  avatar_url text,
  default_company_id uuid,
  is_super_admin boolean DEFAULT false NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  last_login_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.pulse_survey_results (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  month text NOT NULL,
  year integer NOT NULL,
  enps integer,
  engagement integer,
  wellbeing integer,
  manager_effectiveness integer,
  response_rate integer,
  top_concern text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.recognition_badges (
  id text NOT NULL,
  category text NOT NULL,
  label text NOT NULL,
  description text NOT NULL,
  color text,
  icon_name text,
  is_global boolean DEFAULT true NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.recognition_events (
  id text NOT NULL,
  company_id uuid NOT NULL,
  from_nik text NOT NULL,
  to_nik text NOT NULL,
  badge_id text NOT NULL,
  event_date date NOT NULL,
  message text NOT NULL,
  reactions integer DEFAULT 0 NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.report_signals (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  report_id uuid NOT NULL,
  company_id uuid NOT NULL,
  divisi text,
  factor text NOT NULL,
  direction text,
  quote text NOT NULL,
  interpretation text,
  confidence numeric,
  source_loc text,
  verification_status text DEFAULT 'unverified'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rjpp_risk (
  id text NOT NULL,
  company_id uuid NOT NULL,
  risk_event text NOT NULL,
  category text,
  cause text,
  kri text,
  threshold text,
  impact text,
  display_order integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.skill_assessments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  employee_nik text NOT NULL,
  skill_id text NOT NULL,
  current_level smallint NOT NULL,
  required_level smallint NOT NULL,
  manager_validated boolean DEFAULT false NOT NULL,
  last_assessed date NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.skills (
  id text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  description text,
  future_relevance text,
  scarcity text,
  is_global boolean DEFAULT true NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.solution_dependencies (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  solution_id text NOT NULL,
  depends_on jsonb DEFAULT '[]'::jsonb NOT NULL,
  blocking_for jsonb DEFAULT '[]'::jsonb NOT NULL,
  start_week integer DEFAULT 0 NOT NULL,
  duration_weeks integer DEFAULT 1 NOT NULL,
  critical_path boolean DEFAULT false NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.solutions (
  id text NOT NULL,
  company_id uuid NOT NULL,
  hpi_id text,
  unit_id uuid,
  library_id text,
  title text NOT NULL,
  type text NOT NULL,
  pic_nik text,
  impact integer DEFAULT 50 NOT NULL,
  effort integer DEFAULT 50 NOT NULL,
  cost numeric DEFAULT 0 NOT NULL,
  status text DEFAULT 'planned'::text NOT NULL,
  start_date date,
  end_date date,
  progress integer DEFAULT 0 NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.strategic_initiatives (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  pillar_id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  description text,
  display_order integer,
  status text DEFAULT 'Active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.strategic_objectives (
  id uuid NOT NULL,
  company_id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  description text,
  perspective_id uuid,
  perspective_code text,
  perspective_name text,
  theme_id uuid,
  pillar_id uuid,
  level text,
  parent_objective_id uuid,
  directorate_id uuid,
  department_id uuid,
  year integer,
  target_year integer,
  period_id uuid,
  weight integer DEFAULT 0 NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  category text,
  sub_category text,
  owner_role text,
  owner_type text,
  owner_id uuid,
  owner_unit_id uuid,
  progress integer DEFAULT 0 NOT NULL,
  tags jsonb DEFAULT '[]'::jsonb NOT NULL,
  impact_area jsonb DEFAULT '[]'::jsonb NOT NULL,
  linked_maturity_domain text,
  linked_baseline_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
  linked_plan_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  is_global boolean DEFAULT false NOT NULL,
  lifecycle_status text DEFAULT 'Active'::text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  source text DEFAULT 'ihcmis'::text NOT NULL,
  last_synced_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.strategic_pillars (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  owner text,
  color text,
  display_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.strategic_themes (
  id uuid NOT NULL,
  company_id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  description text,
  year_start integer,
  year_end integer,
  status text DEFAULT 'Active'::text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  pillar_id uuid,
  theme_type text DEFAULT 'PILLAR'::text NOT NULL,
  display_order integer
);

CREATE TABLE IF NOT EXISTS public.three_sixty_feedback (
  id text NOT NULL,
  company_id uuid NOT NULL,
  employee_nik text NOT NULL,
  cycle text NOT NULL,
  self_score integer,
  manager_score integer,
  peer_score integer,
  subordinate_score integer,
  overall_score integer,
  strengths jsonb DEFAULT '[]'::jsonb NOT NULL,
  growth_areas jsonb DEFAULT '[]'::jsonb NOT NULL,
  completion_rate integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.unit_performance (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  unit_id uuid NOT NULL,
  period text NOT NULL,
  target numeric NOT NULL,
  actual numeric NOT NULL,
  gap numeric GENERATED ALWAYS AS ((target - actual)) STORED,
  top_performer_pct numeric,
  average_pct numeric,
  non_performer_pct numeric,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.units (
  id uuid NOT NULL,
  kode text,
  nama text NOT NULL,
  plant text,
  profit_center text,
  regional text,
  kode_regional uuid,
  komoditas text,
  sub_unit text,
  company_id uuid NOT NULL,
  latitude double precision,
  longitude double precision,
  status_aktif boolean DEFAULT true NOT NULL,
  short_name text,
  manager_nik text,
  headcount integer DEFAULT 0,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  source text DEFAULT 'IHCMIS-DEV'::text NOT NULL,
  last_synced_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.user_companies (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  company_id uuid NOT NULL,
  role text DEFAULT 'viewer'::text NOT NULL,
  granted_by uuid,
  granted_at timestamp with time zone DEFAULT now() NOT NULL,
  expires_at timestamp with time zone
);

CREATE TABLE IF NOT EXISTS public.workforce_headcounts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  company_id uuid NOT NULL,
  unit_id uuid,
  current_headcount integer NOT NULL,
  forecast_year_1 integer,
  forecast_year_2 integer,
  forecast_year_3 integer,
  retirements_next_3y integer DEFAULT 0 NOT NULL,
  attrition_rate_annual numeric,
  hiring_plan_annual integer DEFAULT 0 NOT NULL,
  snapshot_date date NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.workforce_scenarios (
  id text NOT NULL,
  company_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  assumptions jsonb DEFAULT '[]'::jsonb NOT NULL,
  headcount_change numeric,
  cost_change numeric,
  productivity_impact numeric,
  risk_level text,
  outcome text,
  recommendation text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);


-- 2. PRIMARY KEYS / UNIQUE / CHECK

ALTER TABLE public.activities ADD CONSTRAINT activities_pkey PRIMARY KEY (id);
ALTER TABLE public.activities ADD CONSTRAINT activities_type_check CHECK ((type = ANY (ARRAY['analysis'::text, 'solution'::text, 'plan'::text, 'alert'::text, 'recognition'::text, 'feedback'::text, 'calibration'::text, 'briefing'::text, 'other'::text])));
ALTER TABLE public.ai_recommendations ADD CONSTRAINT ai_recommendations_confidence_score_check CHECK (((confidence_score >= 0) AND (confidence_score <= 100)));
ALTER TABLE public.ai_recommendations ADD CONSTRAINT ai_recommendations_for_cause_key_check CHECK ((for_cause_key = ANY (ARRAY['information'::text, 'resources'::text, 'incentives'::text, 'knowledge'::text, 'motives'::text, 'structure'::text])));
ALTER TABLE public.ai_recommendations ADD CONSTRAINT ai_recommendations_pkey PRIMARY KEY (id);
ALTER TABLE public.ai_recommendations ADD CONSTRAINT ai_recommendations_status_check CHECK ((status = ANY (ARRAY['open'::text, 'adopted'::text, 'rejected'::text, 'expired'::text])));
ALTER TABLE public.app_analysts ADD CONSTRAINT app_analysts_pkey PRIMARY KEY (id);
ALTER TABLE public.app_sessions ADD CONSTRAINT app_sessions_pkey PRIMARY KEY (token);
ALTER TABLE public.app_users ADD CONSTRAINT app_users_pkey PRIMARY KEY (id);
ALTER TABLE public.app_users ADD CONSTRAINT app_users_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'viewer'::text])));
ALTER TABLE public.attribution_analyses ADD CONSTRAINT attribution_analyses_design_type_check CHECK ((design_type = ANY (ARRAY['control-group'::text, 'diff-in-diff'::text, 'synthetic-control'::text, 'regression-discontinuity'::text, 'expert-elicitation'::text, 'trend-analysis'::text])));
ALTER TABLE public.attribution_analyses ADD CONSTRAINT attribution_analyses_pkey PRIMARY KEY (id);
ALTER TABLE public.baseline_entries ADD CONSTRAINT baseline_entries_pkey PRIMARY KEY (id);
ALTER TABLE public.baseline_entries ADD CONSTRAINT baseline_entries_polarity_check CHECK ((polarity = ANY (ARRAY['higher-is-better'::text, 'lower-is-better'::text])));
ALTER TABLE public.baseline_entries ADD CONSTRAINT baseline_entries_source_check CHECK ((source = ANY (ARRAY['Internal Survey'::text, 'Historical Average'::text, 'Industry Benchmark'::text, 'Management Decision'::text, 'SAP Integration'::text, 'Other'::text])));
ALTER TABLE public.baseline_entries ADD CONSTRAINT baseline_entries_status_check CHECK ((status = ANY (ARRAY['active'::text, 'under-review'::text, 'deprecated'::text])));
ALTER TABLE public.baseline_history ADD CONSTRAINT baseline_history_pkey PRIMARY KEY (id);
ALTER TABLE public.behavioral_nudges ADD CONSTRAINT behavioral_nudges_pkey PRIMARY KEY (id);
ALTER TABLE public.behavioral_nudges ADD CONSTRAINT behavioral_nudges_status_check CHECK ((status = ANY (ARRAY['active'::text, 'experimenting'::text, 'draft'::text])));
ALTER TABLE public.behavioral_nudges ADD CONSTRAINT behavioral_nudges_type_check CHECK ((type = ANY (ARRAY['default-setting'::text, 'loss-aversion'::text, 'social-proof'::text, 'implementation-intention'::text, 'commitment-device'::text, 'friction-reduction'::text])));
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_incentives_score_check CHECK (((incentives_score >= 1) AND (incentives_score <= 5)));
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_information_score_check CHECK (((information_score >= 1) AND (information_score <= 5)));
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_knowledge_score_check CHECK (((knowledge_score >= 1) AND (knowledge_score <= 5)));
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_month_check CHECK (((month >= 1) AND (month <= 12)));
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_motives_score_check CHECK (((motives_score >= 1) AND (motives_score <= 5)));
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_pkey PRIMARY KEY (id);
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_resources_score_check CHECK (((resources_score >= 1) AND (resources_score <= 5)));
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_uniq UNIQUE (company_id, divisi, year, month);
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_year_check CHECK (((year >= 2020) AND (year <= 2100)));
ALTER TABLE public.benchmark_data ADD CONSTRAINT benchmark_data_baseline_id_key UNIQUE (baseline_id);
ALTER TABLE public.benchmark_data ADD CONSTRAINT benchmark_data_pkey PRIMARY KEY (id);
ALTER TABLE public.bias_flags ADD CONSTRAINT bias_flags_bias_type_check CHECK ((bias_type = ANY (ARRAY['recency'::text, 'halo'::text, 'leniency'::text, 'severity'::text, 'central-tendency'::text, 'similarity'::text])));
ALTER TABLE public.bias_flags ADD CONSTRAINT bias_flags_pkey PRIMARY KEY (id);
ALTER TABLE public.bias_flags ADD CONSTRAINT bias_flags_severity_check CHECK ((severity = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text])));
ALTER TABLE public.bpc_engagements ADD CONSTRAINT bpc_engagements_pkey PRIMARY KEY (id);
ALTER TABLE public.bpc_participants ADD CONSTRAINT bpc_participants_pkey PRIMARY KEY (id);
ALTER TABLE public.bpc_participants ADD CONSTRAINT bpc_participants_token_key UNIQUE (token);
ALTER TABLE public.bpc_rca_assessments ADD CONSTRAINT bpc_rca_assessments_pkey PRIMARY KEY (id);
ALTER TABLE public.bpc_solutions ADD CONSTRAINT bpc_solutions_pkey PRIMARY KEY (id);
ALTER TABLE public.bsc_perspectives ADD CONSTRAINT bsc_perspectives_code_key UNIQUE (code);
ALTER TABLE public.bsc_perspectives ADD CONSTRAINT bsc_perspectives_pkey PRIMARY KEY (id);
ALTER TABLE public.calibration_proposals ADD CONSTRAINT calibration_proposals_original_tier_check CHECK ((original_tier = ANY (ARRAY['top'::text, 'average'::text, 'low'::text])));
ALTER TABLE public.calibration_proposals ADD CONSTRAINT calibration_proposals_pkey PRIMARY KEY (id);
ALTER TABLE public.calibration_proposals ADD CONSTRAINT calibration_proposals_proposed_tier_check CHECK ((proposed_tier = ANY (ARRAY['top'::text, 'average'::text, 'low'::text])));
ALTER TABLE public.calibration_proposals ADD CONSTRAINT calibration_proposals_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'rejected'::text])));
ALTER TABLE public.calibration_sessions ADD CONSTRAINT calibration_sessions_pkey PRIMARY KEY (id);
ALTER TABLE public.calibration_sessions ADD CONSTRAINT calibration_sessions_status_check CHECK ((status = ANY (ARRAY['scheduled'::text, 'in-progress'::text, 'completed'::text, 'cancelled'::text])));
ALTER TABLE public.case_studies ADD CONSTRAINT case_studies_cause_key_check CHECK ((cause_key = ANY (ARRAY['information'::text, 'resources'::text, 'incentives'::text, 'knowledge'::text, 'motives'::text, 'structure'::text])));
ALTER TABLE public.case_studies ADD CONSTRAINT case_studies_outcome_check CHECK ((outcome = ANY (ARRAY['successful'::text, 'partial-success'::text, 'failed'::text, 'ongoing'::text])));
ALTER TABLE public.case_studies ADD CONSTRAINT case_studies_pkey PRIMARY KEY (id);
ALTER TABLE public.coaching_scripts ADD CONSTRAINT coaching_scripts_conversation_type_check CHECK ((conversation_type = ANY (ARRAY['performance-feedback'::text, 'career-development'::text, 'difficult-conversation'::text, 'recognition'::text, 'PIP'::text, 'delegation'::text])));
ALTER TABLE public.coaching_scripts ADD CONSTRAINT coaching_scripts_difficulty_check CHECK ((difficulty = ANY (ARRAY['easy'::text, 'moderate'::text, 'challenging'::text])));
ALTER TABLE public.coaching_scripts ADD CONSTRAINT coaching_scripts_framework_check CHECK ((framework = ANY (ARRAY['GROW'::text, 'OSKAR'::text, 'CLEAR'::text, 'FUEL'::text])));
ALTER TABLE public.coaching_scripts ADD CONSTRAINT coaching_scripts_pkey PRIMARY KEY (id);
ALTER TABLE public.companies ADD CONSTRAINT companies_hpi_status_check CHECK ((hpi_status = ANY (ARRAY['active'::text, 'suspended'::text, 'archived'::text])));
ALTER TABLE public.companies ADD CONSTRAINT companies_kode_perusahaan_key UNIQUE (kode_perusahaan);
ALTER TABLE public.companies ADD CONSTRAINT companies_pkey PRIMARY KEY (id);
ALTER TABLE public.companies ADD CONSTRAINT companies_type_check CHECK ((type = ANY (ARRAY['HOLDING'::text, 'SUB HOLDING'::text, 'SUBSIDIARY'::text])));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_isolation_factor_check CHECK (((isolation_factor >= (0)::numeric) AND (isolation_factor <= (1)::numeric)));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_isolation_method_check CHECK ((isolation_method = ANY (ARRAY['control-group'::text, 'trend-analysis'::text, 'expert-estimation'::text, 'participant-estimation'::text])));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_level1_score_check CHECK (((level1_score >= 0) AND (level1_score <= 100)));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_level2_score_check CHECK (((level2_score >= 0) AND (level2_score <= 100)));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_level3_score_check CHECK (((level3_score >= 0) AND (level3_score <= 100)));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_level4_score_check CHECK (((level4_score >= 0) AND (level4_score <= 100)));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_monetization_method_check CHECK ((monetization_method = ANY (ARRAY['direct-savings'::text, 'productivity'::text, 'revenue-lift'::text, 'risk-mitigation'::text, 'mixed'::text])));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_pkey PRIMARY KEY (id);
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_risk_level_check CHECK ((risk_level = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text])));
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_solution_id_key UNIQUE (solution_id);
ALTER TABLE public.critical_roles ADD CONSTRAINT critical_roles_cover_risk_check CHECK ((cover_risk = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text, 'critical'::text])));
ALTER TABLE public.critical_roles ADD CONSTRAINT critical_roles_pkey PRIMARY KEY (id);
ALTER TABLE public.critical_roles ADD CONSTRAINT critical_roles_successor_readiness_level_check CHECK (((successor_readiness_level >= 0) AND (successor_readiness_level <= 3)));
ALTER TABLE public.division_reports ADD CONSTRAINT division_reports_pkey PRIMARY KEY (id);
ALTER TABLE public.dna_factors ADD CONSTRAINT dna_factors_pkey PRIMARY KEY (id);
ALTER TABLE public.dna_factors ADD CONSTRAINT dna_factors_score_check CHECK (((score >= 0) AND (score <= 100)));
ALTER TABLE public.dna_factors ADD CONSTRAINT dna_factors_top_score_check CHECK (((top_score >= 0) AND (top_score <= 100)));
ALTER TABLE public.employee_position_history ADD CONSTRAINT employee_position_history_pkey PRIMARY KEY (company_id, nik_sap, tahun, bulan);
ALTER TABLE public.employee_talent ADD CONSTRAINT employee_talent_pkey PRIMARY KEY (company_id, nik_sap);
ALTER TABLE public.employee_trainings ADD CONSTRAINT employee_trainings_pkey PRIMARY KEY (company_id, tahun, source_id);
ALTER TABLE public.employees ADD CONSTRAINT employees_hpi_status_check CHECK ((hpi_status = ANY (ARRAY['active'::text, 'inactive'::text, 'retired'::text, 'resigned'::text])));
ALTER TABLE public.employees ADD CONSTRAINT employees_performance_score_check CHECK (((performance_score >= (0)::numeric) AND (performance_score <= (110)::numeric)));
ALTER TABLE public.employees ADD CONSTRAINT employees_performance_tier_check CHECK ((performance_tier = ANY (ARRAY['top'::text, 'average'::text, 'low'::text])));
ALTER TABLE public.employees ADD CONSTRAINT employees_performance_trend_check CHECK ((performance_trend = ANY (ARRAY['up'::text, 'down'::text, 'stable'::text])));
ALTER TABLE public.employees ADD CONSTRAINT employees_pkey PRIMARY KEY (nik_sap);
ALTER TABLE public.employees ADD CONSTRAINT employees_uuid_key UNIQUE (uuid);
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_bulan_check CHECK (((bulan >= 1) AND (bulan <= 12)));
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_company_id_nik_sap_bulan_tahun_key UNIQUE (company_id, nik_sap, bulan, tahun);
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_p2_method_check CHECK (((p2_method IS NULL) OR (p2_method = ANY (ARRAY['rkap'::text, 'value_creation'::text]))));
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_p2_score_check CHECK (((p2_score IS NULL) OR ((p2_score >= (0)::numeric) AND (p2_score <= (100)::numeric))));
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_p3_score_check CHECK (((p3_score IS NULL) OR ((p3_score >= (0)::numeric) AND (p3_score <= (100)::numeric))));
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_p4_score_check CHECK (((p4_score IS NULL) OR ((p4_score >= (0)::numeric) AND (p4_score <= (100)::numeric))));
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_pkey PRIMARY KEY (id);
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'validated'::text, 'approved'::text])));
ALTER TABLE public.executive_briefings ADD CONSTRAINT executive_briefings_audience_check CHECK ((audience = ANY (ARRAY['Board'::text, 'Direksi'::text, 'Komisaris'::text, 'Steering Committee'::text])));
ALTER TABLE public.executive_briefings ADD CONSTRAINT executive_briefings_pkey PRIMARY KEY (id);
ALTER TABLE public.executive_briefings ADD CONSTRAINT executive_briefings_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'ready'::text, 'delivered'::text])));
ALTER TABLE public.expert_profiles ADD CONSTRAINT expert_profiles_employee_nik_key UNIQUE (employee_nik);
ALTER TABLE public.expert_profiles ADD CONSTRAINT expert_profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.feedback_entries ADD CONSTRAINT feedback_entries_mood_check CHECK ((mood = ANY (ARRAY['positive'::text, 'neutral'::text, 'negative'::text])));
ALTER TABLE public.feedback_entries ADD CONSTRAINT feedback_entries_pkey PRIMARY KEY (id);
ALTER TABLE public.feedback_entries ADD CONSTRAINT feedback_entries_type_check CHECK ((type = ANY (ARRAY['check-in'::text, '1-on-1'::text, 'kudos'::text, 'concern'::text, 'pulse'::text])));
ALTER TABLE public.feedback_entries ADD CONSTRAINT feedback_entries_visibility_check CHECK ((visibility = ANY (ARRAY['private'::text, 'manager'::text, 'team'::text, 'public'::text])));
ALTER TABLE public.fso_bsc_mapping ADD CONSTRAINT fso_bsc_mapping_pkey PRIMARY KEY (company_id, fso_id, kode_objective);
ALTER TABLE public.functional_areas ADD CONSTRAINT functional_areas_company_id_code_key UNIQUE (company_id, code);
ALTER TABLE public.functional_areas ADD CONSTRAINT functional_areas_pkey PRIMARY KEY (id);
ALTER TABLE public.functional_strategic_objective ADD CONSTRAINT functional_strategic_objective_company_id_code_key UNIQUE (company_id, code);
ALTER TABLE public.functional_strategic_objective ADD CONSTRAINT functional_strategic_objective_pkey PRIMARY KEY (id);
ALTER TABLE public.future_skill_forecast ADD CONSTRAINT future_skill_forecast_build_buy_borrow_check CHECK ((build_buy_borrow = ANY (ARRAY['build'::text, 'buy'::text, 'borrow'::text])));
ALTER TABLE public.future_skill_forecast ADD CONSTRAINT future_skill_forecast_company_id_skill_id_key UNIQUE (company_id, skill_id);
ALTER TABLE public.future_skill_forecast ADD CONSTRAINT future_skill_forecast_pkey PRIMARY KEY (id);
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_cause_incentives_check CHECK (((cause_incentives >= 0) AND (cause_incentives <= 100)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_cause_information_check CHECK (((cause_information >= 0) AND (cause_information <= 100)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_cause_knowledge_check CHECK (((cause_knowledge >= 0) AND (cause_knowledge <= 100)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_cause_motives_check CHECK (((cause_motives >= 0) AND (cause_motives <= 100)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_cause_resources_check CHECK (((cause_resources >= 0) AND (cause_resources <= 100)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_cause_structure_check CHECK (((cause_structure >= 0) AND (cause_structure <= 100)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_current_step_check CHECK (((current_step >= 1) AND (current_step <= 6)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_pkey PRIMARY KEY (id);
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_stakeholder_engagement_check CHECK (((stakeholder_engagement >= 0) AND (stakeholder_engagement <= 100)));
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_status_check CHECK ((status = ANY (ARRAY['on-track'::text, 'at-risk'::text, 'completed'::text, 'blocked'::text])));
ALTER TABLE public.intervention_library ADD CONSTRAINT intervention_library_cause_key_check CHECK ((cause_key = ANY (ARRAY['information'::text, 'resources'::text, 'incentives'::text, 'knowledge'::text, 'motives'::text, 'structure'::text])));
ALTER TABLE public.intervention_library ADD CONSTRAINT intervention_library_pkey PRIMARY KEY (id);
ALTER TABLE public.intervention_library ADD CONSTRAINT intervention_library_type_check CHECK ((type = ANY (ARRAY['training'::text, 'coaching'::text, 'job-aid'::text, 'process'::text, 'incentive'::text, 'structural'::text])));
ALTER TABLE public.intervention_library ADD CONSTRAINT intervention_library_typical_effort_check CHECK ((typical_effort = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text])));
ALTER TABLE public.intervention_library ADD CONSTRAINT intervention_library_typical_impact_check CHECK ((typical_impact = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text])));
ALTER TABLE public.intervention_outcomes ADD CONSTRAINT intervention_outcomes_company_id_intervention_library_id_key UNIQUE (company_id, intervention_library_id);
ALTER TABLE public.intervention_outcomes ADD CONSTRAINT intervention_outcomes_confidence_score_check CHECK (((confidence_score >= 0) AND (confidence_score <= 100)));
ALTER TABLE public.intervention_outcomes ADD CONSTRAINT intervention_outcomes_effectiveness_rate_check CHECK (((effectiveness_rate >= 0) AND (effectiveness_rate <= 100)));
ALTER TABLE public.intervention_outcomes ADD CONSTRAINT intervention_outcomes_pkey PRIMARY KEY (id);
ALTER TABLE public.komite_rating_summaries ADD CONSTRAINT komite_rating_summaries_pkey PRIMARY KEY (company_id, nik_sap_dinilai, bulan, tahun);
ALTER TABLE public.komite_ratings ADD CONSTRAINT komite_ratings_pkey PRIMARY KEY (rowstamp);
ALTER TABLE public.kpi_evaluations ADD CONSTRAINT kpi_evaluations_pkey PRIMARY KEY (id);
ALTER TABLE public.kpi_evaluations ADD CONSTRAINT kpi_evaluations_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'measuring'::text, 'achieved'::text, 'not-achieved'::text])));
ALTER TABLE public.kpi_monthly_target ADD CONSTRAINT kpi_monthly_target_company_id_nik_sap_kode_kpi_bulan_tahun_key UNIQUE (company_id, nik_sap, kode_kpi, bulan, tahun);
ALTER TABLE public.kpi_monthly_target ADD CONSTRAINT kpi_monthly_target_pkey PRIMARY KEY (id);
ALTER TABLE public.kpi_risk_map ADD CONSTRAINT kpi_risk_map_pkey PRIMARY KEY (company_id, kode_kpi, risk_id);
ALTER TABLE public.kpi_scorecard ADD CONSTRAINT kpi_scorecard_nik_sap_kode_kpi_bulan_tahun_key UNIQUE (nik_sap, kode_kpi, bulan, tahun);
ALTER TABLE public.kpi_scorecard ADD CONSTRAINT kpi_scorecard_pkey PRIMARY KEY (id);
ALTER TABLE public.kpi_stat_tests ADD CONSTRAINT kpi_stat_tests_pkey PRIMARY KEY (id);
ALTER TABLE public.kpi_stat_tests ADD CONSTRAINT kpi_stat_tests_significance_label_check CHECK ((significance_label = ANY (ARRAY['strong'::text, 'moderate'::text, 'weak'::text, 'not-significant'::text])));
ALTER TABLE public.kpi_stat_tests ADD CONSTRAINT kpi_stat_tests_test_type_check CHECK ((test_type = ANY (ARRAY['two-sample-t'::text, 'diff-in-diff'::text, 'trend-z'::text, 'chi-squared'::text])));
ALTER TABLE public.lessons_learned ADD CONSTRAINT lessons_learned_category_check CHECK ((category = ANY (ARRAY['process'::text, 'people'::text, 'technology'::text, 'governance'::text])));
ALTER TABLE public.lessons_learned ADD CONSTRAINT lessons_learned_pkey PRIMARY KEY (id);
ALTER TABLE public.lessons_learned ADD CONSTRAINT lessons_learned_severity_check CHECK ((severity = ANY (ARRAY['minor'::text, 'moderate'::text, 'major'::text])));
ALTER TABLE public.manager_spotlights ADD CONSTRAINT manager_spotlights_pkey PRIMARY KEY (id);
ALTER TABLE public.manager_team_summaries ADD CONSTRAINT manager_team_summaries_pkey PRIMARY KEY (id);
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_cost_check CHECK (((cost >= 0) AND (cost <= 100)));
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_effort_check CHECK (((effort >= 0) AND (effort <= 100)));
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_impact_check CHECK (((impact >= 0) AND (impact <= 100)));
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_pkey PRIMARY KEY (id);
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_risk_check CHECK (((risk >= 0) AND (risk <= 100)));
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_solution_id_key UNIQUE (solution_id);
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_stakeholder_acceptance_check CHECK (((stakeholder_acceptance >= 0) AND (stakeholder_acceptance <= 100)));
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_time_to_value_check CHECK (((time_to_value >= 0) AND (time_to_value <= 100)));
ALTER TABLE public.ml_feature_importance ADD CONSTRAINT ml_feature_importance_category_check CHECK ((category = ANY (ARRAY['performance'::text, 'people'::text, 'process'::text, 'external'::text])));
ALTER TABLE public.ml_feature_importance ADD CONSTRAINT ml_feature_importance_importance_check CHECK (((importance >= 0) AND (importance <= 100)));
ALTER TABLE public.ml_feature_importance ADD CONSTRAINT ml_feature_importance_pkey PRIMARY KEY (id);
ALTER TABLE public.ml_model_metadata ADD CONSTRAINT ml_model_metadata_model_name_version_key UNIQUE (model_name, version);
ALTER TABLE public.ml_model_metadata ADD CONSTRAINT ml_model_metadata_pkey PRIMARY KEY (id);
ALTER TABLE public.nudge_experiments ADD CONSTRAINT nudge_experiments_pkey PRIMARY KEY (id);
ALTER TABLE public.nudge_experiments ADD CONSTRAINT nudge_experiments_status_check CHECK ((status = ANY (ARRAY['running'::text, 'completed'::text, 'stopped'::text])));
ALTER TABLE public.one_on_one_sessions ADD CONSTRAINT one_on_one_sessions_frequency_check CHECK ((frequency = ANY (ARRAY['weekly'::text, 'biweekly'::text, 'monthly'::text])));
ALTER TABLE public.one_on_one_sessions ADD CONSTRAINT one_on_one_sessions_pkey PRIMARY KEY (id);
ALTER TABLE public.one_on_one_sessions ADD CONSTRAINT one_on_one_sessions_status_check CHECK ((status = ANY (ARRAY['scheduled'::text, 'completed'::text, 'overdue'::text, 'cancelled'::text])));
ALTER TABLE public.peer_rating_summaries ADD CONSTRAINT peer_rating_summaries_pkey PRIMARY KEY (company_id, nik_sap_dinilai, bulan, tahun);
ALTER TABLE public.peer_ratings ADD CONSTRAINT peer_ratings_pkey PRIMARY KEY (rowstamp);
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_check CHECK ((((scope = 'unit'::text) AND (unit_id IS NOT NULL)) OR ((scope = 'individual'::text) AND (employee_nik IS NOT NULL))));
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_pkey PRIMARY KEY (id);
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_polarity_check CHECK ((polarity = ANY (ARRAY['higher-is-better'::text, 'lower-is-better'::text])));
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_progress_check CHECK (((progress >= 0) AND (progress <= 100)));
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_scope_check CHECK ((scope = ANY (ARRAY['unit'::text, 'individual'::text])));
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_status_check CHECK ((status = ANY (ARRAY['active'::text, 'draft'::text, 'completed'::text, 'overdue'::text])));
ALTER TABLE public.plan_evidences ADD CONSTRAINT plan_evidences_pkey PRIMARY KEY (id);
ALTER TABLE public.plan_evidences ADD CONSTRAINT plan_evidences_progress_check CHECK (((progress >= 0) AND (progress <= 100)));
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_behavior_score_check CHECK (((behavior_score >= 0) AND (behavior_score <= 100)));
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_day_check CHECK ((day = ANY (ARRAY[30, 60, 90, 180])));
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_pkey PRIMARY KEY (id);
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_solution_id_day_key UNIQUE (solution_id, day);
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text, 'skipped'::text])));
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_transfer_rate_check CHECK (((transfer_rate >= 0) AND (transfer_rate <= 100)));
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_status_check CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text, 'suspended'::text])));
ALTER TABLE public.pulse_survey_results ADD CONSTRAINT pulse_survey_results_company_id_year_month_key UNIQUE (company_id, year, month);
ALTER TABLE public.pulse_survey_results ADD CONSTRAINT pulse_survey_results_engagement_check CHECK (((engagement >= 0) AND (engagement <= 100)));
ALTER TABLE public.pulse_survey_results ADD CONSTRAINT pulse_survey_results_manager_effectiveness_check CHECK (((manager_effectiveness >= 0) AND (manager_effectiveness <= 100)));
ALTER TABLE public.pulse_survey_results ADD CONSTRAINT pulse_survey_results_pkey PRIMARY KEY (id);
ALTER TABLE public.pulse_survey_results ADD CONSTRAINT pulse_survey_results_response_rate_check CHECK (((response_rate >= 0) AND (response_rate <= 100)));
ALTER TABLE public.pulse_survey_results ADD CONSTRAINT pulse_survey_results_wellbeing_check CHECK (((wellbeing >= 0) AND (wellbeing <= 100)));
ALTER TABLE public.recognition_badges ADD CONSTRAINT recognition_badges_category_check CHECK ((category = ANY (ARRAY['innovation'::text, 'collaboration'::text, 'customer-focus'::text, 'excellence'::text, 'leadership'::text, 'mentorship'::text])));
ALTER TABLE public.recognition_badges ADD CONSTRAINT recognition_badges_pkey PRIMARY KEY (id);
ALTER TABLE public.recognition_events ADD CONSTRAINT recognition_events_pkey PRIMARY KEY (id);
ALTER TABLE public.report_signals ADD CONSTRAINT report_signals_pkey PRIMARY KEY (id);
ALTER TABLE public.rjpp_risk ADD CONSTRAINT rjpp_risk_pkey PRIMARY KEY (company_id, id);
ALTER TABLE public.skill_assessments ADD CONSTRAINT skill_assessments_current_level_check CHECK (((current_level >= 0) AND (current_level <= 4)));
ALTER TABLE public.skill_assessments ADD CONSTRAINT skill_assessments_employee_nik_skill_id_key UNIQUE (employee_nik, skill_id);
ALTER TABLE public.skill_assessments ADD CONSTRAINT skill_assessments_pkey PRIMARY KEY (id);
ALTER TABLE public.skill_assessments ADD CONSTRAINT skill_assessments_required_level_check CHECK (((required_level >= 0) AND (required_level <= 4)));
ALTER TABLE public.skills ADD CONSTRAINT skills_category_check CHECK ((category = ANY (ARRAY['technical'::text, 'behavioral'::text, 'leadership'::text, 'domain'::text])));
ALTER TABLE public.skills ADD CONSTRAINT skills_future_relevance_check CHECK ((future_relevance = ANY (ARRAY['rising'::text, 'stable'::text, 'declining'::text])));
ALTER TABLE public.skills ADD CONSTRAINT skills_pkey PRIMARY KEY (id);
ALTER TABLE public.skills ADD CONSTRAINT skills_scarcity_check CHECK ((scarcity = ANY (ARRAY['common'::text, 'moderate'::text, 'scarce'::text, 'critical'::text])));
ALTER TABLE public.solution_dependencies ADD CONSTRAINT solution_dependencies_pkey PRIMARY KEY (id);
ALTER TABLE public.solution_dependencies ADD CONSTRAINT solution_dependencies_solution_id_key UNIQUE (solution_id);
ALTER TABLE public.solutions ADD CONSTRAINT solutions_effort_check CHECK (((effort >= 0) AND (effort <= 100)));
ALTER TABLE public.solutions ADD CONSTRAINT solutions_impact_check CHECK (((impact >= 0) AND (impact <= 100)));
ALTER TABLE public.solutions ADD CONSTRAINT solutions_pkey PRIMARY KEY (id);
ALTER TABLE public.solutions ADD CONSTRAINT solutions_progress_check CHECK (((progress >= 0) AND (progress <= 100)));
ALTER TABLE public.solutions ADD CONSTRAINT solutions_status_check CHECK ((status = ANY (ARRAY['planned'::text, 'in-progress'::text, 'completed'::text, 'on-hold'::text])));
ALTER TABLE public.solutions ADD CONSTRAINT solutions_type_check CHECK ((type = ANY (ARRAY['training'::text, 'coaching'::text, 'job-aid'::text, 'process'::text, 'incentive'::text, 'structural'::text])));
ALTER TABLE public.strategic_initiatives ADD CONSTRAINT strategic_initiatives_company_id_code_key UNIQUE (company_id, code);
ALTER TABLE public.strategic_initiatives ADD CONSTRAINT strategic_initiatives_pkey PRIMARY KEY (id);
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_level_check CHECK ((level = ANY (ARRAY['corporate'::text, 'directorate'::text, 'division'::text, 'department'::text, 'unit'::text])));
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_lifecycle_status_check CHECK ((lifecycle_status = ANY (ARRAY['Active'::text, 'Inactive'::text, 'Draft'::text, 'Archived'::text])));
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_pkey PRIMARY KEY (id);
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_progress_check CHECK (((progress >= 0) AND (progress <= 100)));
ALTER TABLE public.strategic_pillars ADD CONSTRAINT strategic_pillars_company_id_code_key UNIQUE (company_id, code);
ALTER TABLE public.strategic_pillars ADD CONSTRAINT strategic_pillars_pkey PRIMARY KEY (id);
ALTER TABLE public.strategic_themes ADD CONSTRAINT strategic_themes_company_id_code_key UNIQUE (company_id, code);
ALTER TABLE public.strategic_themes ADD CONSTRAINT strategic_themes_pkey PRIMARY KEY (id);
ALTER TABLE public.strategic_themes ADD CONSTRAINT strategic_themes_status_check CHECK ((status = ANY (ARRAY['Active'::text, 'Inactive'::text, 'Archived'::text])));
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_completion_rate_check CHECK (((completion_rate >= 0) AND (completion_rate <= 100)));
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_manager_score_check CHECK (((manager_score >= 0) AND (manager_score <= 100)));
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_overall_score_check CHECK (((overall_score >= 0) AND (overall_score <= 100)));
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_peer_score_check CHECK (((peer_score >= 0) AND (peer_score <= 100)));
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_pkey PRIMARY KEY (id);
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_self_score_check CHECK (((self_score >= 0) AND (self_score <= 100)));
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_subordinate_score_check CHECK (((subordinate_score >= 0) AND (subordinate_score <= 100)));
ALTER TABLE public.unit_performance ADD CONSTRAINT unit_performance_pkey PRIMARY KEY (id);
ALTER TABLE public.unit_performance ADD CONSTRAINT unit_performance_unit_id_period_key UNIQUE (unit_id, period);
ALTER TABLE public.units ADD CONSTRAINT units_pkey PRIMARY KEY (id);
ALTER TABLE public.user_companies ADD CONSTRAINT user_companies_pkey PRIMARY KEY (id);
ALTER TABLE public.user_companies ADD CONSTRAINT user_companies_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'analyst'::text, 'manager'::text, 'viewer'::text])));
ALTER TABLE public.user_companies ADD CONSTRAINT user_companies_user_id_company_id_key UNIQUE (user_id, company_id);
ALTER TABLE public.workforce_headcounts ADD CONSTRAINT workforce_headcounts_pkey PRIMARY KEY (id);
ALTER TABLE public.workforce_scenarios ADD CONSTRAINT workforce_scenarios_outcome_check CHECK ((outcome = ANY (ARRAY['favorable'::text, 'moderate'::text, 'challenging'::text])));
ALTER TABLE public.workforce_scenarios ADD CONSTRAINT workforce_scenarios_pkey PRIMARY KEY (id);
ALTER TABLE public.workforce_scenarios ADD CONSTRAINT workforce_scenarios_risk_level_check CHECK ((risk_level = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text])));


-- 3. INDEXES

CREATE INDEX idx_act_company ON public.activities USING btree (company_id);
CREATE INDEX idx_act_occurred ON public.activities USING btree (occurred_at DESC);
CREATE INDEX idx_act_type ON public.activities USING btree (type);
CREATE INDEX idx_airec_company ON public.ai_recommendations USING btree (company_id);
CREATE INDEX idx_airec_status ON public.ai_recommendations USING btree (status);
CREATE INDEX idx_airec_unit ON public.ai_recommendations USING btree (for_unit_id);
CREATE INDEX idx_app_analysts_company ON public.app_analysts USING btree (company_id);
CREATE UNIQUE INDEX ux_app_analysts_company_nama ON public.app_analysts USING btree (company_id, lower(nama));
CREATE INDEX app_sessions_user_idx ON public.app_sessions USING btree (user_id);
CREATE UNIQUE INDEX app_users_username_lower_idx ON public.app_users USING btree (lower(username));
CREATE INDEX idx_attr_company ON public.attribution_analyses USING btree (company_id);
CREATE INDEX idx_attr_kpieval ON public.attribution_analyses USING btree (kpi_evaluation_id);
CREATE INDEX idx_baseline_company ON public.baseline_entries USING btree (company_id);
CREATE INDEX idx_baseline_status ON public.baseline_entries USING btree (status);
CREATE INDEX idx_baseline_unit ON public.baseline_entries USING btree (unit_id);
CREATE INDEX idx_baseline_history_bid ON public.baseline_history USING btree (baseline_id);
CREATE INDEX idx_baseline_history_company ON public.baseline_history USING btree (company_id);
CREATE INDEX bem_quick_assessment_company_period_idx ON public.bem_quick_assessment USING btree (company_id, year, month);
CREATE INDEX bem_quick_assessment_divisi_idx ON public.bem_quick_assessment USING btree (company_id, divisi);
CREATE INDEX idx_benchmark_company ON public.benchmark_data USING btree (company_id);
CREATE INDEX idx_bias_company ON public.bias_flags USING btree (company_id);
CREATE INDEX idx_bias_manager ON public.bias_flags USING btree (manager_nik);
CREATE INDEX bpc_participants_engagement_idx ON public.bpc_participants USING btree (engagement_id);
CREATE INDEX bpc_participants_token_idx ON public.bpc_participants USING btree (token);
CREATE INDEX bpc_rca_assessments_engagement_idx ON public.bpc_rca_assessments USING btree (engagement_id);
CREATE INDEX bpc_solutions_engagement_idx ON public.bpc_solutions USING btree (engagement_id);
CREATE INDEX idx_calibp_company ON public.calibration_proposals USING btree (company_id);
CREATE INDEX idx_calibp_employee ON public.calibration_proposals USING btree (employee_nik);
CREATE INDEX idx_calibp_session ON public.calibration_proposals USING btree (session_id);
CREATE INDEX idx_calib_company ON public.calibration_sessions USING btree (company_id);
CREATE INDEX idx_case_company ON public.case_studies USING btree (company_id);
CREATE INDEX idx_case_outcome ON public.case_studies USING btree (outcome);
CREATE INDEX idx_companies_kode ON public.companies USING btree (kode_perusahaan);
CREATE INDEX idx_companies_parent_id ON public.companies USING btree (parent_id);
CREATE INDEX idx_companies_type ON public.companies USING btree (type);
CREATE INDEX idx_costimpact_company ON public.cost_impact_records USING btree (company_id);
CREATE INDEX idx_critrole_company ON public.critical_roles USING btree (company_id);
CREATE INDEX idx_critrole_unit ON public.critical_roles USING btree (unit_id);
CREATE INDEX idx_division_reports_company_divisi ON public.division_reports USING btree (company_id, divisi);
CREATE INDEX idx_dna_company ON public.dna_factors USING btree (company_id);
CREATE INDEX idx_dna_unit ON public.dna_factors USING btree (unit_id);
CREATE INDEX idx_eph_company_nik ON public.employee_position_history USING btree (company_id, nik_sap, tahun, bulan);
CREATE INDEX idx_eph_period ON public.employee_position_history USING btree (company_id, tahun, bulan);
CREATE INDEX idx_employee_talent_company ON public.employee_talent USING btree (company_id);
CREATE INDEX idx_employee_talent_kategori ON public.employee_talent USING btree (company_id, kategori_9box);
CREATE INDEX idx_trainings_nip ON public.employee_trainings USING btree (company_id, member_nip, tahun);
CREATE INDEX idx_trainings_period ON public.employee_trainings USING btree (company_id, tahun);
CREATE INDEX idx_employees_atasan ON public.employees USING btree (atasan_nik);
CREATE INDEX idx_employees_company_id ON public.employees USING btree (company_id);
CREATE INDEX idx_employees_org_code ON public.employees USING btree (organizational_code);
CREATE INDEX idx_employees_perf_tier ON public.employees USING btree (performance_tier);
CREATE INDEX idx_employees_position ON public.employees USING btree ("position");
CREATE INDEX idx_employees_status ON public.employees USING btree (hpi_status);
CREATE INDEX idx_employees_unit_id ON public.employees USING btree (unit_id);
CREATE INDEX idx_brief_company ON public.executive_briefings USING btree (company_id);
CREATE INDEX idx_brief_cycle ON public.executive_briefings USING btree (cycle);
CREATE INDEX idx_expert_company ON public.expert_profiles USING btree (company_id);
CREATE INDEX idx_fb_company ON public.feedback_entries USING btree (company_id);
CREATE INDEX idx_fb_date ON public.feedback_entries USING btree (feedback_date);
CREATE INDEX idx_fb_to_nik ON public.feedback_entries USING btree (to_nik);
CREATE INDEX idx_fb_type ON public.feedback_entries USING btree (type);
CREATE INDEX idx_skillfor_company ON public.future_skill_forecast USING btree (company_id);
CREATE INDEX idx_hpi_company ON public.hpi_analyses USING btree (company_id);
CREATE INDEX idx_hpi_status ON public.hpi_analyses USING btree (status);
CREATE INDEX idx_hpi_step ON public.hpi_analyses USING btree (current_step);
CREATE INDEX idx_hpi_unit ON public.hpi_analyses USING btree (unit_id);
CREATE INDEX idx_intlib_cause ON public.intervention_library USING btree (cause_key);
CREATE INDEX idx_intlib_type ON public.intervention_library USING btree (type);
CREATE INDEX idx_intout_company ON public.intervention_outcomes USING btree (company_id);
CREATE INDEX idx_komite_ratings_company_period ON public.komite_ratings USING btree (company_id, tahun, bulan);
CREATE INDEX idx_komite_ratings_dinilai ON public.komite_ratings USING btree (company_id, nik_sap_dinilai, tahun, bulan);
CREATE INDEX idx_kpieval_company ON public.kpi_evaluations USING btree (company_id);
CREATE INDEX idx_kpieval_hpi ON public.kpi_evaluations USING btree (hpi_id);
CREATE INDEX idx_kpieval_status ON public.kpi_evaluations USING btree (status);
CREATE INDEX idx_kmt_company_nik ON public.kpi_monthly_target USING btree (company_id, nik_sap);
CREATE INDEX idx_kmt_kode ON public.kpi_monthly_target USING btree (kode_kpi);
CREATE INDEX idx_kpi_scorecard_company ON public.kpi_scorecard USING btree (company_id);
CREATE INDEX idx_kpi_scorecard_nik ON public.kpi_scorecard USING btree (nik_sap);
CREATE INDEX idx_kpi_scorecard_period ON public.kpi_scorecard USING btree (tahun, bulan);
CREATE INDEX idx_stattest_company ON public.kpi_stat_tests USING btree (company_id);
CREATE INDEX idx_stattest_kpieval ON public.kpi_stat_tests USING btree (kpi_evaluation_id);
CREATE INDEX idx_lessons_company ON public.lessons_learned USING btree (company_id);
CREATE INDEX idx_spot_company ON public.manager_spotlights USING btree (company_id);
CREATE INDEX idx_mgrsum_company ON public.manager_team_summaries USING btree (company_id);
CREATE INDEX idx_mgrsum_manager ON public.manager_team_summaries USING btree (manager_nik);
CREATE INDEX idx_mgrsum_snapshot ON public.manager_team_summaries USING btree (snapshot_date);
CREATE INDEX idx_mcda_company ON public.mcda_scores USING btree (company_id);
CREATE INDEX idx_mlfeat_model ON public.ml_feature_importance USING btree (model_id);
CREATE INDEX idx_nudgeexp_company ON public.nudge_experiments USING btree (company_id);
CREATE INDEX idx_nudgeexp_nudge ON public.nudge_experiments USING btree (nudge_id);
CREATE INDEX idx_1on1_company ON public.one_on_one_sessions USING btree (company_id);
CREATE INDEX idx_1on1_employee ON public.one_on_one_sessions USING btree (employee_nik);
CREATE INDEX idx_1on1_manager ON public.one_on_one_sessions USING btree (manager_nik);
CREATE INDEX idx_1on1_status ON public.one_on_one_sessions USING btree (status);
CREATE INDEX idx_peer_ratings_company_period ON public.peer_ratings USING btree (company_id, tahun, bulan);
CREATE INDEX idx_peer_ratings_dinilai ON public.peer_ratings USING btree (company_id, nik_sap_dinilai, tahun, bulan);
CREATE INDEX idx_plan_company ON public.performance_plans USING btree (company_id);
CREATE INDEX idx_plan_employee ON public.performance_plans USING btree (employee_nik);
CREATE INDEX idx_plan_scope ON public.performance_plans USING btree (scope);
CREATE INDEX idx_plan_status ON public.performance_plans USING btree (status);
CREATE INDEX idx_plan_strategic ON public.performance_plans USING btree (strategic_objective_id);
CREATE INDEX idx_plan_unit ON public.performance_plans USING btree (unit_id);
CREATE INDEX idx_evidence_company ON public.plan_evidences USING btree (company_id);
CREATE INDEX idx_evidence_plan ON public.plan_evidences USING btree (plan_id);
CREATE INDEX idx_postint_company ON public.post_intervention_checks USING btree (company_id);
CREATE INDEX idx_profiles_default_co ON public.profiles USING btree (default_company_id);
CREATE INDEX idx_pulse_company ON public.pulse_survey_results USING btree (company_id);
CREATE INDEX idx_rec_company ON public.recognition_events USING btree (company_id);
CREATE INDEX idx_rec_date ON public.recognition_events USING btree (event_date);
CREATE INDEX idx_rec_to_nik ON public.recognition_events USING btree (to_nik);
CREATE INDEX idx_report_signals_company_divisi ON public.report_signals USING btree (company_id, divisi, verification_status);
CREATE INDEX idx_report_signals_report ON public.report_signals USING btree (report_id);
CREATE INDEX idx_skillass_company ON public.skill_assessments USING btree (company_id);
CREATE INDEX idx_skillass_employee ON public.skill_assessments USING btree (employee_nik);
CREATE INDEX idx_skillass_skill ON public.skill_assessments USING btree (skill_id);
CREATE INDEX idx_soldep_company ON public.solution_dependencies USING btree (company_id);
CREATE INDEX idx_sol_company ON public.solutions USING btree (company_id);
CREATE INDEX idx_sol_hpi ON public.solutions USING btree (hpi_id);
CREATE INDEX idx_sol_status ON public.solutions USING btree (status);
CREATE INDEX idx_sol_unit ON public.solutions USING btree (unit_id);
CREATE INDEX idx_obj_company ON public.strategic_objectives USING btree (company_id);
CREATE INDEX idx_obj_level ON public.strategic_objectives USING btree (level);
CREATE INDEX idx_obj_lifecycle ON public.strategic_objectives USING btree (lifecycle_status);
CREATE INDEX idx_obj_owner_unit ON public.strategic_objectives USING btree (owner_unit_id);
CREATE INDEX idx_obj_parent ON public.strategic_objectives USING btree (parent_objective_id);
CREATE INDEX idx_obj_perspective ON public.strategic_objectives USING btree (perspective_id);
CREATE INDEX idx_obj_perspective_c ON public.strategic_objectives USING btree (perspective_code);
CREATE INDEX idx_obj_pillar ON public.strategic_objectives USING btree (pillar_id);
CREATE INDEX idx_obj_theme ON public.strategic_objectives USING btree (theme_id);
CREATE INDEX idx_obj_year ON public.strategic_objectives USING btree (year);
CREATE INDEX idx_pillar_company ON public.strategic_pillars USING btree (company_id);
CREATE INDEX idx_theme_company ON public.strategic_themes USING btree (company_id);
CREATE INDEX idx_360_company ON public.three_sixty_feedback USING btree (company_id);
CREATE INDEX idx_360_employee ON public.three_sixty_feedback USING btree (employee_nik);
CREATE INDEX idx_unit_perf_company ON public.unit_performance USING btree (company_id);
CREATE INDEX idx_unit_perf_period ON public.unit_performance USING btree (period);
CREATE INDEX idx_units_company_id ON public.units USING btree (company_id);
CREATE INDEX idx_units_kode ON public.units USING btree (kode);
CREATE INDEX idx_units_komoditas ON public.units USING btree (komoditas);
CREATE INDEX idx_units_regional ON public.units USING btree (regional);
CREATE INDEX idx_user_companies_company ON public.user_companies USING btree (company_id);
CREATE INDEX idx_user_companies_user ON public.user_companies USING btree (user_id);
CREATE INDEX idx_whc_company ON public.workforce_headcounts USING btree (company_id);
CREATE INDEX idx_whc_unit ON public.workforce_headcounts USING btree (unit_id);
CREATE INDEX idx_scn_company ON public.workforce_scenarios USING btree (company_id);


-- 4. FOREIGN KEYS

ALTER TABLE public.activities ADD CONSTRAINT activities_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.ai_recommendations ADD CONSTRAINT ai_recommendations_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.ai_recommendations ADD CONSTRAINT ai_recommendations_for_unit_id_fkey FOREIGN KEY (for_unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.ai_recommendations ADD CONSTRAINT ai_recommendations_recommended_intervention_id_fkey FOREIGN KEY (recommended_intervention_id) REFERENCES intervention_library(id) ON DELETE CASCADE;
ALTER TABLE public.app_analysts ADD CONSTRAINT app_analysts_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.app_sessions ADD CONSTRAINT app_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE;
ALTER TABLE public.attribution_analyses ADD CONSTRAINT attribution_analyses_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.attribution_analyses ADD CONSTRAINT attribution_analyses_kpi_evaluation_id_fkey FOREIGN KEY (kpi_evaluation_id) REFERENCES kpi_evaluations(id) ON DELETE CASCADE;
ALTER TABLE public.baseline_entries ADD CONSTRAINT baseline_entries_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.baseline_entries ADD CONSTRAINT baseline_entries_owner_employee_nik_fkey FOREIGN KEY (owner_employee_nik) REFERENCES employees(nik_sap) ON DELETE SET NULL;
ALTER TABLE public.baseline_entries ADD CONSTRAINT baseline_entries_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.baseline_history ADD CONSTRAINT baseline_history_baseline_id_fkey FOREIGN KEY (baseline_id) REFERENCES baseline_entries(id) ON DELETE CASCADE;
ALTER TABLE public.baseline_history ADD CONSTRAINT baseline_history_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_assessor_nik_fkey FOREIGN KEY (assessor_nik) REFERENCES employees(nik_sap) ON DELETE SET NULL;
ALTER TABLE public.bem_quick_assessment ADD CONSTRAINT bem_quick_assessment_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.benchmark_data ADD CONSTRAINT benchmark_data_baseline_id_fkey FOREIGN KEY (baseline_id) REFERENCES baseline_entries(id) ON DELETE CASCADE;
ALTER TABLE public.benchmark_data ADD CONSTRAINT benchmark_data_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.bias_flags ADD CONSTRAINT bias_flags_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.bpc_participants ADD CONSTRAINT bpc_participants_engagement_id_fkey FOREIGN KEY (engagement_id) REFERENCES bpc_engagements(id) ON DELETE CASCADE;
ALTER TABLE public.bpc_rca_assessments ADD CONSTRAINT bpc_rca_assessments_engagement_id_fkey FOREIGN KEY (engagement_id) REFERENCES bpc_engagements(id) ON DELETE CASCADE;
ALTER TABLE public.bpc_rca_assessments ADD CONSTRAINT bpc_rca_assessments_participant_fk FOREIGN KEY (participant_id) REFERENCES bpc_participants(id) ON DELETE CASCADE;
ALTER TABLE public.bpc_solutions ADD CONSTRAINT bpc_solutions_engagement_id_fkey FOREIGN KEY (engagement_id) REFERENCES bpc_engagements(id) ON DELETE CASCADE;
ALTER TABLE public.calibration_proposals ADD CONSTRAINT calibration_proposals_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.calibration_proposals ADD CONSTRAINT calibration_proposals_session_id_fkey FOREIGN KEY (session_id) REFERENCES calibration_sessions(id) ON DELETE CASCADE;
ALTER TABLE public.calibration_sessions ADD CONSTRAINT calibration_sessions_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.case_studies ADD CONSTRAINT case_studies_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.case_studies ADD CONSTRAINT case_studies_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.companies ADD CONSTRAINT companies_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES companies(id) ON DELETE SET NULL;
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.cost_impact_records ADD CONSTRAINT cost_impact_records_solution_id_fkey FOREIGN KEY (solution_id) REFERENCES solutions(id) ON DELETE CASCADE;
ALTER TABLE public.critical_roles ADD CONSTRAINT critical_roles_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.critical_roles ADD CONSTRAINT critical_roles_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.dna_factors ADD CONSTRAINT dna_factors_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.dna_factors ADD CONSTRAINT dna_factors_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE CASCADE;
ALTER TABLE public.employee_talent ADD CONSTRAINT employee_talent_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.employees ADD CONSTRAINT employees_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;
ALTER TABLE public.employees ADD CONSTRAINT employees_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.eom_scores ADD CONSTRAINT eom_scores_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id);
ALTER TABLE public.executive_briefings ADD CONSTRAINT executive_briefings_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.expert_profiles ADD CONSTRAINT expert_profiles_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.feedback_entries ADD CONSTRAINT feedback_entries_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.fso_bsc_mapping ADD CONSTRAINT fso_bsc_mapping_fso_id_fkey FOREIGN KEY (fso_id) REFERENCES functional_strategic_objective(id) ON DELETE CASCADE;
ALTER TABLE public.functional_strategic_objective ADD CONSTRAINT functional_strategic_objective_function_id_fkey FOREIGN KEY (function_id) REFERENCES functional_areas(id) ON DELETE SET NULL;
ALTER TABLE public.functional_strategic_objective ADD CONSTRAINT functional_strategic_objective_pillar_id_fkey FOREIGN KEY (pillar_id) REFERENCES strategic_pillars(id) ON DELETE SET NULL;
ALTER TABLE public.functional_strategic_objective ADD CONSTRAINT functional_strategic_objective_strategic_initiative_id_fkey FOREIGN KEY (strategic_initiative_id) REFERENCES strategic_initiatives(id) ON DELETE SET NULL;
ALTER TABLE public.future_skill_forecast ADD CONSTRAINT future_skill_forecast_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.future_skill_forecast ADD CONSTRAINT future_skill_forecast_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE;
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.hpi_analyses ADD CONSTRAINT hpi_analyses_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.intervention_outcomes ADD CONSTRAINT intervention_outcomes_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.intervention_outcomes ADD CONSTRAINT intervention_outcomes_intervention_library_id_fkey FOREIGN KEY (intervention_library_id) REFERENCES intervention_library(id) ON DELETE CASCADE;
ALTER TABLE public.komite_rating_summaries ADD CONSTRAINT komite_rating_summaries_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.komite_ratings ADD CONSTRAINT komite_ratings_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.kpi_evaluations ADD CONSTRAINT kpi_evaluations_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.kpi_evaluations ADD CONSTRAINT kpi_evaluations_hpi_id_fkey FOREIGN KEY (hpi_id) REFERENCES hpi_analyses(id) ON DELETE SET NULL;
ALTER TABLE public.kpi_evaluations ADD CONSTRAINT kpi_evaluations_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.kpi_monthly_target ADD CONSTRAINT kpi_monthly_target_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id);
ALTER TABLE public.kpi_scorecard ADD CONSTRAINT kpi_scorecard_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id);
ALTER TABLE public.kpi_stat_tests ADD CONSTRAINT kpi_stat_tests_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.kpi_stat_tests ADD CONSTRAINT kpi_stat_tests_kpi_evaluation_id_fkey FOREIGN KEY (kpi_evaluation_id) REFERENCES kpi_evaluations(id) ON DELETE CASCADE;
ALTER TABLE public.lessons_learned ADD CONSTRAINT lessons_learned_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.manager_spotlights ADD CONSTRAINT manager_spotlights_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.manager_team_summaries ADD CONSTRAINT manager_team_summaries_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.mcda_scores ADD CONSTRAINT mcda_scores_solution_id_fkey FOREIGN KEY (solution_id) REFERENCES solutions(id) ON DELETE CASCADE;
ALTER TABLE public.ml_feature_importance ADD CONSTRAINT ml_feature_importance_model_id_fkey FOREIGN KEY (model_id) REFERENCES ml_model_metadata(id) ON DELETE CASCADE;
ALTER TABLE public.nudge_experiments ADD CONSTRAINT nudge_experiments_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.nudge_experiments ADD CONSTRAINT nudge_experiments_nudge_id_fkey FOREIGN KEY (nudge_id) REFERENCES behavioral_nudges(id) ON DELETE CASCADE;
ALTER TABLE public.one_on_one_sessions ADD CONSTRAINT one_on_one_sessions_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.peer_rating_summaries ADD CONSTRAINT peer_rating_summaries_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id);
ALTER TABLE public.peer_ratings ADD CONSTRAINT peer_ratings_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id);
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_employee_nik_fkey FOREIGN KEY (employee_nik) REFERENCES employees(nik_sap) ON DELETE SET NULL;
ALTER TABLE public.performance_plans ADD CONSTRAINT performance_plans_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.plan_evidences ADD CONSTRAINT plan_evidences_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.plan_evidences ADD CONSTRAINT plan_evidences_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES performance_plans(id) ON DELETE CASCADE;
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.post_intervention_checks ADD CONSTRAINT post_intervention_checks_solution_id_fkey FOREIGN KEY (solution_id) REFERENCES solutions(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_default_company_id_fkey FOREIGN KEY (default_company_id) REFERENCES companies(id) ON DELETE SET NULL;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.pulse_survey_results ADD CONSTRAINT pulse_survey_results_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.recognition_events ADD CONSTRAINT recognition_events_badge_id_fkey FOREIGN KEY (badge_id) REFERENCES recognition_badges(id) ON DELETE RESTRICT;
ALTER TABLE public.recognition_events ADD CONSTRAINT recognition_events_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.report_signals ADD CONSTRAINT report_signals_report_id_fkey FOREIGN KEY (report_id) REFERENCES division_reports(id) ON DELETE CASCADE;
ALTER TABLE public.skill_assessments ADD CONSTRAINT skill_assessments_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.skill_assessments ADD CONSTRAINT skill_assessments_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE;
ALTER TABLE public.solution_dependencies ADD CONSTRAINT solution_dependencies_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.solution_dependencies ADD CONSTRAINT solution_dependencies_solution_id_fkey FOREIGN KEY (solution_id) REFERENCES solutions(id) ON DELETE CASCADE;
ALTER TABLE public.solutions ADD CONSTRAINT solutions_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.solutions ADD CONSTRAINT solutions_hpi_id_fkey FOREIGN KEY (hpi_id) REFERENCES hpi_analyses(id) ON DELETE SET NULL;
ALTER TABLE public.solutions ADD CONSTRAINT solutions_library_id_fkey FOREIGN KEY (library_id) REFERENCES intervention_library(id) ON DELETE SET NULL;
ALTER TABLE public.solutions ADD CONSTRAINT solutions_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.strategic_initiatives ADD CONSTRAINT strategic_initiatives_pillar_id_fkey FOREIGN KEY (pillar_id) REFERENCES strategic_pillars(id) ON DELETE CASCADE;
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_owner_unit_id_fkey FOREIGN KEY (owner_unit_id) REFERENCES units(id) ON DELETE SET NULL;
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_parent_objective_id_fkey FOREIGN KEY (parent_objective_id) REFERENCES strategic_objectives(id) ON DELETE SET NULL;
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_perspective_id_fkey FOREIGN KEY (perspective_id) REFERENCES bsc_perspectives(id) ON DELETE SET NULL;
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_pillar_id_fkey FOREIGN KEY (pillar_id) REFERENCES strategic_pillars(id) ON DELETE SET NULL;
ALTER TABLE public.strategic_objectives ADD CONSTRAINT strategic_objectives_theme_id_fkey FOREIGN KEY (theme_id) REFERENCES strategic_themes(id) ON DELETE SET NULL;
ALTER TABLE public.strategic_pillars ADD CONSTRAINT strategic_pillars_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.strategic_themes ADD CONSTRAINT strategic_themes_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.strategic_themes ADD CONSTRAINT strategic_themes_pillar_id_fkey FOREIGN KEY (pillar_id) REFERENCES strategic_pillars(id) ON DELETE SET NULL;
ALTER TABLE public.three_sixty_feedback ADD CONSTRAINT three_sixty_feedback_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.unit_performance ADD CONSTRAINT unit_performance_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.unit_performance ADD CONSTRAINT unit_performance_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE CASCADE;
ALTER TABLE public.units ADD CONSTRAINT units_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.user_companies ADD CONSTRAINT user_companies_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.user_companies ADD CONSTRAINT user_companies_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE public.user_companies ADD CONSTRAINT user_companies_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.workforce_headcounts ADD CONSTRAINT workforce_headcounts_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE public.workforce_headcounts ADD CONSTRAINT workforce_headcounts_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE CASCADE;
ALTER TABLE public.workforce_scenarios ADD CONSTRAINT workforce_scenarios_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;


-- 5. FUNCTIONS

CREATE OR REPLACE FUNCTION public._app_caller(p_token text)
 RETURNS app_users
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select u.* from public.app_sessions s join public.app_users u on u.id = s.user_id
  where s.token = p_token and s.expires_at > now() and u.is_active = true;
$function$
;

CREATE OR REPLACE FUNCTION public.app_analysts_set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.updated_at := now();
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.app_create_user(p_token text, p_username text, p_password text, p_nama text, p_role text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare caller public.app_users; new_id uuid;
begin
  caller := public._app_caller(p_token);
  if caller.id is null or caller.role <> 'admin' then return json_build_object('ok', false, 'error', 'Tidak berwenang.'); end if;
  if coalesce(trim(p_username),'') = '' or coalesce(p_password,'') = '' then
    return json_build_object('ok', false, 'error', 'Username & password wajib diisi.'); end if;
  if exists(select 1 from public.app_users where lower(username) = lower(trim(p_username))) then
    return json_build_object('ok', false, 'error', 'Username sudah dipakai.'); end if;
  insert into public.app_users(username, password_hash, nama, role)
    values (trim(p_username), extensions.crypt(p_password, extensions.gen_salt('bf')),
            nullif(trim(p_nama),''), case when p_role = 'viewer' then 'viewer' else 'admin' end)
    returning id into new_id;
  return json_build_object('ok', true, 'id', new_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_delete_user(p_token text, p_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare caller public.app_users; remaining_admin int;
begin
  caller := public._app_caller(p_token);
  if caller.id is null or caller.role <> 'admin' then return json_build_object('ok', false, 'error', 'Tidak berwenang.'); end if;
  if caller.id = p_user_id then return json_build_object('ok', false, 'error', 'Tidak bisa menghapus akun sendiri.'); end if;
  select count(*) into remaining_admin from public.app_users
    where role = 'admin' and is_active = true and id <> p_user_id;
  if remaining_admin = 0 then return json_build_object('ok', false, 'error', 'Minimal harus ada 1 admin aktif.'); end if;
  delete from public.app_users where id = p_user_id;
  if not found then return json_build_object('ok', false, 'error', 'User tidak ditemukan.'); end if;
  return json_build_object('ok', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_list_users(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare caller public.app_users;
begin
  caller := public._app_caller(p_token);
  if caller.id is null or caller.role <> 'admin' then
    return json_build_object('ok', false, 'error', 'Tidak berwenang.');
  end if;
  return json_build_object('ok', true, 'users', coalesce((
    select json_agg(json_build_object(
      'id', id, 'username', username, 'nama', nama, 'role', role,
      'is_active', is_active, 'created_at', created_at, 'last_login_at', last_login_at) order by created_at)
    from public.app_users), '[]'::json));
end $function$
;

CREATE OR REPLACE FUNCTION public.app_login(p_username text, p_password text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u record; v_token text;
begin
  select * into u from public.app_users
    where lower(username) = lower(trim(p_username)) and is_active = true limit 1;
  if u.id is null or u.password_hash <> extensions.crypt(p_password, u.password_hash) then
    return json_build_object('ok', false, 'error', 'Username atau password salah.');
  end if;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.app_sessions(token, user_id, expires_at)
    values (v_token, u.id, now() + interval '7 days');
  update public.app_users set last_login_at = now() where id = u.id;
  return json_build_object('ok', true, 'token', v_token,
    'user', json_build_object('id', u.id, 'username', u.username, 'nama', u.nama, 'role', u.role));
end $function$
;

CREATE OR REPLACE FUNCTION public.app_logout(p_token text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  delete from public.app_sessions where token = p_token;
$function$
;

CREATE OR REPLACE FUNCTION public.app_session_user(p_token text)
 RETURNS json
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select json_build_object('id', u.id, 'username', u.username, 'nama', u.nama, 'role', u.role)
  from public.app_sessions s join public.app_users u on u.id = s.user_id
  where s.token = p_token and s.expires_at > now() and u.is_active = true;
$function$
;

CREATE OR REPLACE FUNCTION public.app_set_password(p_token text, p_user_id uuid, p_new_password text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare caller public.app_users;
begin
  caller := public._app_caller(p_token);
  if caller.id is null or caller.role <> 'admin' then return json_build_object('ok', false, 'error', 'Tidak berwenang.'); end if;
  if coalesce(p_new_password,'') = '' then return json_build_object('ok', false, 'error', 'Password baru wajib diisi.'); end if;
  update public.app_users set password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf')) where id = p_user_id;
  if not found then return json_build_object('ok', false, 'error', 'User tidak ditemukan.'); end if;
  delete from public.app_sessions where user_id = p_user_id; -- paksa login ulang
  return json_build_object('ok', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_update_user(p_token text, p_user_id uuid, p_nama text, p_role text, p_is_active boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare caller public.app_users; remaining_admin int; new_role text;
begin
  caller := public._app_caller(p_token);
  if caller.id is null or caller.role <> 'admin' then return json_build_object('ok', false, 'error', 'Tidak berwenang.'); end if;
  new_role := case when p_role = 'viewer' then 'viewer' else 'admin' end;
  if new_role <> 'admin' or coalesce(p_is_active, true) = false then
    select count(*) into remaining_admin from public.app_users
      where role = 'admin' and is_active = true and id <> p_user_id;
    if remaining_admin = 0 then return json_build_object('ok', false, 'error', 'Minimal harus ada 1 admin aktif.'); end if;
  end if;
  update public.app_users
    set nama = nullif(trim(p_nama),''), role = new_role, is_active = coalesce(p_is_active, true)
    where id = p_user_id;
  if not found then return json_build_object('ok', false, 'error', 'User tidak ditemukan.'); end if;
  return json_build_object('ok', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.bpc_engagement_participants(p_company_id uuid, p_job_function text, p_divisions text[], p_kpi_codes text[])
 RETURNS TABLE(nik_sap text, nama text, jabatan text, divisi text, kode_kpi text, kpi text, satuan text, sasaran numeric, realisasi numeric, achievement numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with niks as (
    select nik_sap, nama_karyawan, jabatan, divisi from employee_talent
    where company_id = p_company_id and job_function = p_job_function
      and (p_divisions is null or divisi = any(p_divisions))
  ),
  yr as (select max(k.tahun) y from kpi_scorecard k join niks n on n.nik_sap = k.nik_sap),
  mo as (select max(k.bulan) m from kpi_scorecard k join niks n on n.nik_sap = k.nik_sap, yr where k.tahun = yr.y and k.skor is not null)
  select distinct on (n.nik_sap, k.kode_kpi)
    n.nik_sap, n.nama_karyawan, n.jabatan, n.divisi,
    k.kode_kpi, k.kpi, k.satuan_kpi, k.sasaran, k.realisasi,
    round((case when k.polaritas = 'MIN' then case when coalesce(k.realisasi,0)=0 then 100 when coalesce(k.sasaran,0)=0 then 0 else k.sasaran/k.realisasi*100 end
                else case when coalesce(k.sasaran,0)=0 then 100 else k.realisasi/k.sasaran*100 end end)::numeric, 2)
  from kpi_scorecard k join niks n on n.nik_sap = k.nik_sap, yr, mo
  where k.tahun = yr.y and k.bulan = mo.m and k.skor is not null and k.kode_kpi = any(p_kpi_codes)
  order by n.nik_sap, k.kode_kpi, n.nama_karyawan;
$function$
;

CREATE OR REPLACE FUNCTION public.bpc_job_function_divisions(p_company_id uuid, p_job_function text)
 RETURNS TABLE(divisi text, employees integer, kpi_count integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select t.divisi,
         count(distinct t.nik_sap)::int as employees,
         count(distinct k.kode_kpi)::int as kpi_count
  from employee_talent t
  left join kpi_scorecard k on k.nik_sap = t.nik_sap
  where t.company_id = p_company_id and t.job_function = p_job_function and coalesce(t.divisi,'') <> ''
  group by t.divisi
  having count(distinct k.kode_kpi) > 0
  order by count(distinct t.nik_sap) desc;
$function$
;

CREATE OR REPLACE FUNCTION public.bpc_job_function_kpis(p_company_id uuid, p_job_function text, p_divisions text[] DEFAULT NULL::text[])
 RETURNS TABLE(kode_kpi text, kpi text, satuan text, perspektif text, polaritas text, frekuensi text, tahun integer, bulan integer, avg_sasaran numeric, avg_realisasi numeric, achievement numeric, n_pengemban integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with niks as (
    select distinct nik_sap from employee_talent
    where company_id = p_company_id and job_function = p_job_function
      and (p_divisions is null or divisi = any(p_divisions))
  ),
  yr as (select max(k.tahun) y from kpi_scorecard k join niks using(nik_sap)),
  mo as (
    select max(k.bulan) m from kpi_scorecard k join niks using(nik_sap), yr
    where k.tahun = yr.y and k.skor is not null
  ),
  rows as (
    select k.kode_kpi, k.kpi, k.satuan_kpi, k.perspektif, k.polaritas, k.frekuensi,
           k.nik_sap, k.sasaran, k.realisasi,
           case
             when k.polaritas = 'MIN' then
               case when coalesce(k.realisasi,0) = 0 then 100
                    when coalesce(k.sasaran,0) = 0 then 0
                    else k.sasaran / k.realisasi * 100 end
             else
               case when coalesce(k.sasaran,0) = 0 then 100
                    else k.realisasi / k.sasaran * 100 end
           end as ach
    from kpi_scorecard k join niks using(nik_sap), yr, mo
    where k.tahun = yr.y and k.bulan = mo.m and k.skor is not null
  )
  select r.kode_kpi, min(r.kpi), min(r.satuan_kpi), min(r.perspektif), min(r.polaritas), min(r.frekuensi),
         (select y from yr)::int, (select m from mo)::int,
         round(avg(r.sasaran)::numeric, 2), round(avg(r.realisasi)::numeric, 2),
         round(avg(r.ach)::numeric, 2), count(distinct r.nik_sap)::int
  from rows r
  group by r.kode_kpi
  order by round(avg(r.ach)::numeric, 2) asc;
$function$
;

CREATE OR REPLACE FUNCTION public.bpc_job_functions(p_company_id uuid)
 RETURNS TABLE(job_function text, employees integer, kpi_count integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select t.job_function,
         count(distinct t.nik_sap)::int as employees,
         count(distinct k.kode_kpi)::int as kpi_count
  from employee_talent t
  left join kpi_scorecard k on k.nik_sap = t.nik_sap
  where t.company_id = p_company_id and t.job_function is not null and t.job_function <> ''
  group by t.job_function
  having count(distinct k.kode_kpi) > 0
  order by count(distinct t.nik_sap) desc;
$function$
;

CREATE OR REPLACE FUNCTION public.bpc_set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.updated_at = now();
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.fn_is_measured(p_frekuensi text, p_bulan integer)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE
    WHEN upper(coalesce(p_frekuensi,'')) LIKE 'TRIWULAN%' THEN p_bulan % 3 = 0
    WHEN upper(coalesce(p_frekuensi,'')) LIKE 'TAHUN%'    THEN p_bulan = 12
    ELSE true END;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_kpi_min_measured_bobot()
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
AS $function$ select 10::numeric $function$
;

CREATE OR REPLACE FUNCTION public.fn_kpi_skor(p_bobot numeric, p_sasaran numeric, p_realisasi numeric, p_polaritas text)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE WHEN p_bobot IS NULL THEN NULL ELSE round((p_bobot * LEAST(GREATEST(
    CASE
      WHEN upper(coalesce(p_polaritas,'MAX'))='MIN' THEN
        CASE WHEN p_sasaran IS NULL OR p_sasaran = 0 THEN 1.0
             WHEN p_realisasi IS NULL THEN 1.0
             WHEN p_realisasi = 0 THEN 1.10
             ELSE 2 - p_realisasi/p_sasaran END
      ELSE
        CASE WHEN p_sasaran IS NULL THEN 0.0
             WHEN p_sasaran <= 0 THEN 1.10
             WHEN p_realisasi IS NULL THEN 0.0
             ELSE p_realisasi/p_sasaran END
    END, 0.0), 1.10))::numeric, 6) END;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_sync_performance_scores(p_company_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
DECLARE v_bulan int; v_tahun int; v_count int;
BEGIN
  SELECT max(bulan) INTO v_bulan FROM kpi_scorecard WHERE company_id = p_company_id;
  IF v_bulan IS NULL THEN RETURN 0; END IF;
  SELECT max(tahun) INTO v_tahun FROM kpi_scorecard WHERE company_id = p_company_id AND bulan = v_bulan;
  WITH agg AS (
    SELECT nik_sap,
      sum(skor)  FILTER (WHERE fn_is_measured(frekuensi, bulan)) AS sm,
      sum(bobot) FILTER (WHERE fn_is_measured(frekuensi, bulan)) AS bm
    FROM kpi_scorecard
    WHERE company_id = p_company_id AND bulan = v_bulan AND tahun = v_tahun
    GROUP BY nik_sap
  ), sc AS (
    SELECT e.nik_sap,
      CASE WHEN coalesce(a.bm,0) > 0 THEN round(a.sm / a.bm * 100, 2) ELSE NULL END AS score
    FROM employees e LEFT JOIN agg a ON a.nik_sap = e.nik_sap
    WHERE e.company_id = p_company_id
  )
  UPDATE employees e SET
    performance_score = sc.score,
    performance_tier = CASE WHEN sc.score IS NULL THEN NULL
                            WHEN sc.score >= 100 THEN 'top' WHEN sc.score >= 80 THEN 'average' ELSE 'low' END
  FROM sc WHERE e.nik_sap = sc.nik_sap AND e.company_id = p_company_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END $function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.has_company_access(target_company_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    public.is_super_admin()
    OR target_company_id = ANY(public.user_company_ids());
$function$
;

CREATE OR REPLACE FUNCTION public.is_super_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT is_super_admin FROM public.profiles WHERE id = auth.uid()),
    false
  );
$function$
;

CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.trg_set_kpi_skor()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.skor := fn_kpi_skor(NEW.bobot, NEW.sasaran, NEW.realisasi, NEW.polaritas);
  RETURN NEW;
END $function$
;

CREATE OR REPLACE FUNCTION public.user_company_ids()
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT ARRAY(
    SELECT company_id
    FROM public.user_companies
    WHERE user_id = auth.uid()
      AND (expires_at IS NULL OR expires_at > now())
  );
$function$
;


-- 6. TRIGGERS

CREATE TRIGGER trg_airec_upd BEFORE UPDATE ON public.ai_recommendations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_app_analysts_updated_at BEFORE UPDATE ON public.app_analysts FOR EACH ROW EXECUTE FUNCTION app_analysts_set_updated_at();
CREATE TRIGGER trg_attr_upd BEFORE UPDATE ON public.attribution_analyses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_baseline_entries_upd BEFORE UPDATE ON public.baseline_entries FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_nudge_upd BEFORE UPDATE ON public.behavioral_nudges FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_benchmark_data_upd BEFORE UPDATE ON public.benchmark_data FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER bpc_engagements_updated_at BEFORE UPDATE ON public.bpc_engagements FOR EACH ROW EXECUTE FUNCTION bpc_set_updated_at();
CREATE TRIGGER bpc_participants_updated_at BEFORE UPDATE ON public.bpc_participants FOR EACH ROW EXECUTE FUNCTION bpc_set_updated_at();
CREATE TRIGGER bpc_rca_assessments_updated_at BEFORE UPDATE ON public.bpc_rca_assessments FOR EACH ROW EXECUTE FUNCTION bpc_set_updated_at();
CREATE TRIGGER bpc_solutions_updated_at BEFORE UPDATE ON public.bpc_solutions FOR EACH ROW EXECUTE FUNCTION bpc_set_updated_at();
CREATE TRIGGER trg_bsc_upd BEFORE UPDATE ON public.bsc_perspectives FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_calib_upd BEFORE UPDATE ON public.calibration_sessions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_case_upd BEFORE UPDATE ON public.case_studies FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_coach_upd BEFORE UPDATE ON public.coaching_scripts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_costimpact_upd BEFORE UPDATE ON public.cost_impact_records FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_critrole_upd BEFORE UPDATE ON public.critical_roles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_dna_factors_upd BEFORE UPDATE ON public.dna_factors FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_employees_updated_at BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_brief_upd BEFORE UPDATE ON public.executive_briefings FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_expert_upd BEFORE UPDATE ON public.expert_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_fb_upd BEFORE UPDATE ON public.feedback_entries FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_skillfor_upd BEFORE UPDATE ON public.future_skill_forecast FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_hpi_upd BEFORE UPDATE ON public.hpi_analyses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_intlib_upd BEFORE UPDATE ON public.intervention_library FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_intout_upd BEFORE UPDATE ON public.intervention_outcomes FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_kpieval_upd BEFORE UPDATE ON public.kpi_evaluations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_kpi_skor BEFORE INSERT OR UPDATE OF bobot, sasaran, realisasi, polaritas, skor ON public.kpi_scorecard FOR EACH ROW EXECUTE FUNCTION trg_set_kpi_skor();
CREATE TRIGGER trg_mcda_upd BEFORE UPDATE ON public.mcda_scores FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_nudgeexp_upd BEFORE UPDATE ON public.nudge_experiments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_1on1_upd BEFORE UPDATE ON public.one_on_one_sessions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_perf_plans_upd BEFORE UPDATE ON public.performance_plans FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_skillass_upd BEFORE UPDATE ON public.skill_assessments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_skills_upd BEFORE UPDATE ON public.skills FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_soldep_upd BEFORE UPDATE ON public.solution_dependencies FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_sol_upd BEFORE UPDATE ON public.solutions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_obj_upd BEFORE UPDATE ON public.strategic_objectives FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pillar_upd BEFORE UPDATE ON public.strategic_pillars FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_theme_upd BEFORE UPDATE ON public.strategic_themes FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_360_upd BEFORE UPDATE ON public.three_sixty_feedback FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_unit_performance_upd BEFORE UPDATE ON public.unit_performance FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_units_updated_at BEFORE UPDATE ON public.units FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_scn_upd BEFORE UPDATE ON public.workforce_scenarios FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- 7. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_analysts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attribution_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.baseline_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.baseline_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.behavioral_nudges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bem_quick_assessment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.benchmark_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bias_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bpc_engagements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bpc_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bpc_rca_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bpc_solutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bsc_perspectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calibration_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calibration_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_studies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cost_impact_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.critical_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.division_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dna_factors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eom_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.executive_briefings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expert_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.future_skill_forecast ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hpi_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intervention_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intervention_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.komite_rating_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.komite_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_monthly_target ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_scorecard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_stat_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons_learned ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manager_spotlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manager_team_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcda_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_feature_importance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_model_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nudge_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.one_on_one_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_rating_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_evidences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_intervention_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pulse_survey_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recognition_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recognition_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solution_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_pillars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.three_sixty_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workforce_headcounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workforce_scenarios ENABLE ROW LEVEL SECURITY;


-- 8. RLS POLICIES

CREATE POLICY bem_quick_assessment_read_all ON public.bem_quick_assessment AS PERMISSIVE FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY bpc_engagements_all ON public.bpc_engagements AS PERMISSIVE FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
CREATE POLICY bpc_participants_all ON public.bpc_participants AS PERMISSIVE FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
CREATE POLICY bpc_rca_assessments_all ON public.bpc_rca_assessments AS PERMISSIVE FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
CREATE POLICY bpc_solutions_all ON public.bpc_solutions AS PERMISSIVE FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
CREATE POLICY dev_anon_read_division_reports ON public.division_reports AS PERMISSIVE FOR SELECT TO anon USING (true);
CREATE POLICY dev_anon_read_komite_rating_summaries ON public.komite_rating_summaries AS PERMISSIVE FOR SELECT TO anon USING (true);
CREATE POLICY dev_anon_read_komite_ratings ON public.komite_ratings AS PERMISSIVE FOR SELECT TO anon USING (true);
CREATE POLICY dev_anon_read ON public.kpi_monthly_target AS PERMISSIVE FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY dev_anon_read_kpi_scorecard ON public.kpi_scorecard AS PERMISSIVE FOR SELECT TO anon USING (true);
CREATE POLICY dev_anon_read_peer_rating_summaries ON public.peer_rating_summaries AS PERMISSIVE FOR SELECT TO anon USING (true);
CREATE POLICY dev_anon_read_peer_ratings ON public.peer_ratings AS PERMISSIVE FOR SELECT TO anon USING (true);
CREATE POLICY dev_anon_read_report_signals ON public.report_signals AS PERMISSIVE FOR SELECT TO anon USING (true);


-- 9. COMMENTS

COMMENT ON COLUMN public.fso_bsc_mapping.confidence IS 'Confidence level 0-100 (diisi oleh AI arrange); NULL untuk manual/heuristik lama';
COMMENT ON COLUMN public.hpi_analyses.analyst_nik IS 'Stable identifier analis. Bisa employees.nik_sap (karyawan) atau app_analysts.nik / app_analysts.id (curated). Resolve nama di app-level.';
COMMENT ON COLUMN public.solutions.pic_nik IS 'Stable identifier PIC. Bisa employees.nik_sap atau app_analysts.nik / app_analysts.id (curated).';
COMMENT ON TABLE public.bem_quick_assessment IS 'BEM 5-faktor (Gilbert) self-assessment bulanan oleh Kadiv per divisi. Likert 1-5 (1=constraint berat, 5=cukup/optimal). Sumber data quick-win utk engine deriveCauses sebelum tabel granular (skill_assessments dll) terisi.';
COMMENT ON TABLE public.bsc_perspectives IS 'Balanced Scorecard 4 perspectives. SHARED across all companies. Synced from ihcmis.';
COMMENT ON TABLE public.companies IS 'Multi-tenant parent. Mirror of ihcmis-dev.master_company. id = same UUID for direct cross-DB reference.';
COMMENT ON TABLE public.employees IS 'Employees mirror (subset) of ihcmis-dev.master_employee. PK = nik_sap.';
COMMENT ON TABLE public.profiles IS 'User profile extending auth.users. is_super_admin can access all companies.';
COMMENT ON TABLE public.strategic_objectives IS 'Strategic objectives with BSC perspectives + theme cascade. Source: ihcmis production data.';
COMMENT ON TABLE public.strategic_pillars IS 'Custom strategic pillars (alternative to BSC perspectives). Optional.';
COMMENT ON TABLE public.strategic_themes IS 'Strategic themes per company (PTPN III HCT-001/002/003).';
COMMENT ON TABLE public.units IS 'Work units (kebun/pabrik/regional). Mirror of ihcmis-dev.master_workunit.';


-- ============================================================================
-- CATATAN:
--  * FK ke auth.users (profiles, app_sessions, user_companies) mengandalkan
--    schema 'auth' bawaan Supabase -- sudah ada di tiap project baru.
--  * Trigger auto-create profile saat user auth dibuat (on auth.users) TIDAK
--    ikut karena berada di schema 'auth'. Jika perlu, tambahkan manual:
--      CREATE TRIGGER on_auth_user_created
--        AFTER INSERT ON auth.users
--        FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
--  * Ini schema-only (tanpa baris data). Untuk ikut data, lakukan dump/restore
--    terpisah atau minta saya buatkan script seed.
-- ============================================================================
