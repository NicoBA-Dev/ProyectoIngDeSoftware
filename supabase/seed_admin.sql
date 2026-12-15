-- Administrador inicial: admin@mail.com / admin123  (CAMBIAR en producción)
-- Ejecutar DESPUÉS de 001_fase1_base.sql
do $$
declare uid uuid := gen_random_uuid();
begin
  if exists (select 1 from auth.users where email = 'admin@mail.com') then return; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', 'admin@mail.com',
    crypt('admin123', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"nombres":"Administrador","apellidos":"CEAB"}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
    jsonb_build_object('sub', uid::text, 'email', 'admin@mail.com', 'email_verified', true),
    'email', now(), now(), now());
  -- el trigger creó el perfil como cliente; lo elevamos a administrador
  alter table usuario disable trigger usuario_proteger_rol;
  update usuario set rol = 'administrador' where id = uid;
  alter table usuario enable trigger usuario_proteger_rol;
end $$;
