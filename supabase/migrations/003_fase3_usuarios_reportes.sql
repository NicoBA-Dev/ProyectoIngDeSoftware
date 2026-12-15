-- CEAB S.R.L. - Fase 3: gestión de usuarios internos y reportes comerciales.
-- Ejecutar en Supabase > SQL Editor DESPUÉS de 002_fase2_pedidos.sql.

-- El administrador no puede quitarse a sí mismo el rol ni desactivar su propia cuenta
create or replace function proteger_rol() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.rol is distinct from old.rol or new.estado is distinct from old.estado)
     and coalesce(rol_actual() <> 'administrador', true) then
    raise exception 'Solo el Administrador puede cambiar rol o estado de cuentas';
  end if;
  if old.id = auth.uid() and (new.rol is distinct from old.rol or new.estado is distinct from old.estado) then
    raise exception 'No puedes cambiar tu propio rol ni desactivar tu propia cuenta';
  end if;
  return new;
end $$;

-- ===== CU-02 / RN-05: crear cuenta interna (solo Administrador) =====
create function crear_usuario_interno(p_correo text, p_contrasena text, p_nombres text, p_apellidos text, p_telefono text, p_rol rol_usuario)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := gen_random_uuid(); correo text := lower(trim(p_correo));
begin
  if rol_actual() is distinct from 'administrador' then raise exception 'Solo el Administrador puede crear cuentas internas'; end if;
  if p_rol not in ('encargado', 'administrador') then raise exception 'El rol debe ser Encargado o Administrador'; end if;
  if correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Ingresa un correo válido'; end if;
  if char_length(trim(coalesce(p_nombres,''))) < 2 or char_length(trim(coalesce(p_apellidos,''))) < 2 then raise exception 'Ingresa nombres y apellidos'; end if;
  if p_contrasena is null or char_length(p_contrasena) < 8 or p_contrasena !~ '\d' then raise exception 'La contraseña debe tener al menos 8 caracteres y un número'; end if;
  if nullif(p_telefono,'') is not null and p_telefono !~ '^[67][0-9]{7}$' then raise exception 'Celular inválido: 8 dígitos que empiecen con 6 o 7'; end if;
  if exists (select 1 from auth.users where lower(email) = correo) then raise exception 'Ya existe una cuenta con ese correo'; end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', correo, crypt(p_contrasena, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('nombres', trim(p_nombres), 'apellidos', trim(p_apellidos), 'telefono', coalesce(p_telefono,'')), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', correo, 'email_verified', true), 'email', now(), now(), now());
  -- el trigger de alta creó el perfil como cliente; lo elevamos al rol pedido
  update usuario set rol = p_rol where id = uid;
  return json_build_object('id', uid, 'correo', correo);
end $$;

-- Restablecer la contraseña de una cuenta interna (solo Administrador)
create function restablecer_contrasena(p_id uuid, p_contrasena text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if rol_actual() is distinct from 'administrador' then raise exception 'Solo el Administrador puede restablecer contraseñas'; end if;
  if p_contrasena is null or char_length(p_contrasena) < 8 or p_contrasena !~ '\d' then raise exception 'La contraseña debe tener al menos 8 caracteres y un número'; end if;
  if not exists (select 1 from usuario where id = p_id and rol in ('encargado','administrador')) then raise exception 'La cuenta no es de personal interno'; end if;
  update auth.users set encrypted_password = crypt(p_contrasena, gen_salt('bf')), updated_at = now() where id = p_id;
end $$;

-- ===== CU-12 / CU-17: reporte comercial por rango de fechas (solo Administrador) =====
create function reporte_comercial(p_inicio date, p_fin date) returns json
language plpgsql stable security definer set search_path = public as $$
declare desde timestamptz; hasta timestamptz;
begin
  if rol_actual() is distinct from 'administrador' then raise exception 'Solo el Administrador puede generar reportes'; end if;
  if p_inicio is null or p_fin is null then raise exception 'Selecciona el rango de fechas'; end if;
  if p_inicio > p_fin then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  if p_fin - p_inicio > 366 then raise exception 'El rango máximo es de 366 días'; end if;
  desde := p_inicio::timestamp at time zone 'America/La_Paz';
  hasta := (p_fin + 1)::timestamp at time zone 'America/La_Paz';

  return json_build_object(
    'inicio', p_inicio, 'fin', p_fin,
    'total_pedidos', (select count(*) from pedido where fecha_registro >= desde and fecha_registro < hasta),
    'por_estado', (select json_object_agg(e, coalesce(c, 0)) from
        (select e::text as e, (select count(*) from pedido p where p.estado = e and p.fecha_registro >= desde and p.fecha_registro < hasta) as c
         from unnest(enum_range(null::estado_pedido)) e) x),
    -- monto estimado: pedidos confirmados en adelante (excluye pendientes y cancelados)
    'monto_total', (select coalesce(sum(total), 0) from pedido where estado in ('confirmado','en_preparacion','entregado') and fecha_registro >= desde and fecha_registro < hasta),
    'mas_solicitados', (select coalesce(json_agg(t), '[]'::json) from (
        select pr.codigo, pr.nombre, sum(d.cantidad)::int as unidades, sum(d.subtotal) as monto
        from detalle_pedido d join pedido p on p.id = d.pedido_id join producto pr on pr.id = d.producto_id
        where p.estado <> 'cancelado' and p.fecha_registro >= desde and p.fecha_registro < hasta
        group by pr.id order by unidades desc, pr.nombre limit 10) t),
    'alertas_stock', (select coalesce(json_agg(a), '[]'::json) from (
        select pr.codigo, pr.nombre, c.nombre as categoria, pr.stock, pr.stock_minimo
        from producto pr join categoria c on c.id = pr.categoria_id
        where pr.estado and pr.stock <= pr.stock_minimo order by pr.stock, pr.nombre) a)
  );
end $$;

revoke all on function crear_usuario_interno(text, text, text, text, text, rol_usuario) from public, anon;
revoke all on function restablecer_contrasena(uuid, text) from public, anon;
revoke all on function reporte_comercial(date, date) from public, anon;
grant execute on function crear_usuario_interno(text, text, text, text, text, rol_usuario) to authenticated;
grant execute on function restablecer_contrasena(uuid, text) to authenticated;
grant execute on function reporte_comercial(date, date) to authenticated;
