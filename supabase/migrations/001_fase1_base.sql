-- CEAB S.R.L. - Fase 1: usuarios, categorías y productos
-- Ejecutar en Supabase > SQL Editor (o con la CLI de Supabase).

create type rol_usuario as enum ('cliente', 'encargado', 'administrador');

-- Perfil de aplicación (extiende auth.users). Clase padre "Usuario" + especializaciones por rol.
create table usuario (
  id uuid primary key references auth.users(id) on delete cascade,
  nombres text not null check (char_length(trim(nombres)) between 2 and 80),
  apellidos text not null check (char_length(trim(apellidos)) between 2 and 80),
  correo text not null unique,
  telefono text check (telefono is null or telefono ~ '^[67][0-9]{7}$'),
  direccion text,
  rol rol_usuario not null default 'cliente',
  estado boolean not null default true,
  fecha_registro timestamptz not null default now()
);

create table categoria (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique check (char_length(trim(nombre)) between 2 and 60),
  descripcion text,
  estado boolean not null default true
);

create table producto (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^[A-Za-z0-9-]{2,20}$'),
  nombre text not null check (char_length(trim(nombre)) between 2 and 120),
  categoria_id uuid not null references categoria(id),
  presentacion text not null,
  precio_unitario numeric(10,2) not null check (precio_unitario >= 0),
  descripcion text not null,
  ingredientes text not null,
  vida_util text not null,
  fotografia text,
  stock integer not null default 0 check (stock >= 0),
  stock_minimo integer not null default 10 check (stock_minimo >= 0),
  estado boolean not null default true,
  destacado boolean not null default false,
  fecha_actualizacion timestamptz not null default now()
);
create index on producto (categoria_id);
create index on producto (nombre);

-- ===== Funciones auxiliares =====
create function rol_actual() returns rol_usuario
language sql stable security definer set search_path = public as $$
  select rol from usuario where id = auth.uid() and estado
$$;

create function es_personal() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(rol_actual() in ('encargado','administrador'), false)
$$;

-- Alta automática del perfil cuando alguien se registra (siempre como cliente)
create function crear_perfil_cliente() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into usuario (id, nombres, apellidos, correo, telefono, direccion, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nombres', 'Cliente'),
    coalesce(new.raw_user_meta_data->>'apellidos', 'CEAB'),
    new.email,
    nullif(new.raw_user_meta_data->>'telefono', ''),
    nullif(new.raw_user_meta_data->>'direccion', ''),
    'cliente'
  ) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function crear_perfil_cliente();

-- RN-04: solo el administrador puede fijar/modificar precios
create function proteger_precio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.precio_unitario is distinct from old.precio_unitario
     and coalesce(rol_actual() <> 'administrador', true) then
    raise exception 'Solo el Administrador puede modificar el precio unitario';
  end if;
  new.fecha_actualizacion := now();
  return new;
end $$;
create trigger producto_proteger_precio before update on producto
  for each row execute function proteger_precio();

-- Un usuario no puede cambiar su propio rol ni estado (evita escalada de privilegios)
create function proteger_rol() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.rol is distinct from old.rol or new.estado is distinct from old.estado)
     and coalesce(rol_actual() <> 'administrador', true) then
    raise exception 'Solo el Administrador puede cambiar rol o estado de cuentas';
  end if;
  return new;
end $$;
create trigger usuario_proteger_rol before update on usuario
  for each row execute function proteger_rol();

-- ===== Seguridad por filas (RLS) =====
alter table usuario enable row level security;
alter table categoria enable row level security;
alter table producto enable row level security;

-- usuario: cada quien ve/edita su perfil; el administrador gestiona todos
create policy usuario_propio_select on usuario for select using (id = auth.uid());
create policy usuario_propio_update on usuario for update using (id = auth.uid());
create policy usuario_admin_all on usuario for all
  using (rol_actual() = 'administrador') with check (rol_actual() = 'administrador');

-- categoria / producto: lectura pública de activos; personal gestiona (sin DELETE: baja lógica, RN-07)
create policy categoria_publica on categoria for select using (estado or es_personal());
create policy categoria_personal_ins on categoria for insert with check (es_personal());
create policy categoria_personal_upd on categoria for update using (es_personal());

create policy producto_publico on producto for select using (estado or es_personal());
create policy producto_personal_ins on producto for insert with check (es_personal());
create policy producto_personal_upd on producto for update using (es_personal());

-- Storage para fotografías de productos
insert into storage.buckets (id, name, public) values ('productos', 'productos', true)
  on conflict (id) do nothing;
create policy productos_lectura on storage.objects for select using (bucket_id = 'productos');
create policy productos_subida on storage.objects for insert with check (bucket_id = 'productos' and es_personal());
create policy productos_edicion on storage.objects for update using (bucket_id = 'productos' and es_personal());
create policy productos_borrado on storage.objects for delete using (bucket_id = 'productos' and es_personal());
