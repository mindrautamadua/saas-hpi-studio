-- BPC P1 — RPC buat user baru (app_users, dipakai bersama HPI).
-- Selalu role global 'viewer' (BUKAN 'admin' super-admin). Otorisasi & role
-- per-perusahaan diatur BPC lewat bpc_user_companies. Password di-hash bcrypt.
-- SECURITY DEFINER karena butuh extensions.crypt & tabel app_users.
CREATE OR REPLACE FUNCTION public.bpc_admin_create_user(
  p_username text,
  p_nama text,
  p_password text
)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_id uuid;
begin
  if coalesce(trim(p_username),'') = '' or coalesce(p_password,'') = '' then
    return json_build_object('ok', false, 'error', 'Username & password wajib.');
  end if;
  if exists (select 1 from public.app_users where lower(username) = lower(trim(p_username))) then
    return json_build_object('ok', false, 'error', 'Username sudah dipakai.');
  end if;
  insert into public.app_users (username, nama, role, is_active, password_hash)
  values (trim(p_username), nullif(trim(coalesce(p_nama,'')),''), 'viewer', true,
          extensions.crypt(p_password, extensions.gen_salt('bf')))
  returning id into v_id;
  return json_build_object('ok', true, 'user',
    json_build_object('id', v_id, 'username', trim(p_username), 'nama', nullif(trim(coalesce(p_nama,'')),''), 'role', 'viewer'));
end $function$;
