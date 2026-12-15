-- CEAB S.R.L. - Fase 2: pedidos, código de seguimiento y control transaccional de stock.
-- Ejecutar en Supabase > SQL Editor DESPUÉS de 001_fase1_base.sql.

create type estado_pedido as enum ('pendiente', 'confirmado', 'en_preparacion', 'entregado', 'cancelado');
create type modalidad_pago as enum ('efectivo', 'transferencia');

create table pedido (
  id uuid primary key default gen_random_uuid(),
  codigo_seguimiento text not null unique,
  cliente_id uuid not null references usuario(id),
  fecha_registro timestamptz not null default now(),
  nombre_contacto text not null check (char_length(trim(nombre_contacto)) between 2 and 120),
  telefono_contacto text not null check (telefono_contacto ~ '^[67][0-9]{7}$'),
  direccion_entrega text not null check (char_length(trim(direccion_entrega)) between 5 and 200),
  modalidad_pago modalidad_pago not null,
  estado estado_pedido not null default 'pendiente',
  total numeric(12,2) not null check (total >= 0),
  stock_descontado boolean not null default false
);
create index on pedido (cliente_id);
create index on pedido (estado, fecha_registro);

create table detalle_pedido (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedido(id) on delete cascade,
  producto_id uuid not null references producto(id),
  cantidad integer not null check (cantidad > 0),
  precio_unitario numeric(10,2) not null check (precio_unitario >= 0),
  subtotal numeric(12,2) generated always as (cantidad * precio_unitario) stored
);
create index on detalle_pedido (pedido_id);
create index on detalle_pedido (producto_id);

-- ===== RLS: lectura propia o de personal; las escrituras SOLO pasan por las funciones =====
alter table pedido enable row level security;
alter table detalle_pedido enable row level security;
create policy pedido_select on pedido for select using (cliente_id = auth.uid() or es_personal());
create policy detalle_select on detalle_pedido for select
  using (exists (select 1 from pedido p where p.id = pedido_id and (p.cliente_id = auth.uid() or es_personal())));

-- ===== RN-03: código alfanumérico único e irrepetible =====
create function generar_codigo_seguimiento() returns text
language plpgsql set search_path = public as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sin O/0/I/1 para evitar confusiones
  codigo text; i int;
begin
  loop
    codigo := 'CEAB-';
    for i in 1..8 loop
      codigo := codigo || substr(alfabeto, 1 + floor(random() * length(alfabeto))::int, 1);
    end loop;
    exit when not exists (select 1 from pedido where codigo_seguimiento = codigo);  -- A1: reintento si hay colisión
  end loop;
  return codigo;
end $$;

-- ===== CU-09 + CU-14: registrar pedido validando stock (RN-01, RN-02, RN-08) =====
-- p_items: [{"producto_id": "...", "cantidad": 2}, ...]
create function registrar_pedido(p_nombre text, p_telefono text, p_direccion text, p_pago modalidad_pago, p_items jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  item jsonb; prod producto%rowtype; cant int;
  pid uuid := gen_random_uuid(); codigo text; v_total numeric(12,2) := 0;
  vistos uuid[] := '{}';
begin
  if uid is null or rol_actual() is distinct from 'cliente' then
    raise exception 'Debes iniciar sesión como cliente para registrar un pedido';
  end if;
  if char_length(trim(coalesce(p_nombre,''))) < 2 then raise exception 'Ingresa tu nombre completo'; end if;
  if p_telefono !~ '^[67][0-9]{7}$' then raise exception 'Ingresa un celular válido de 8 dígitos que empiece con 6 o 7'; end if;
  if char_length(trim(coalesce(p_direccion,''))) < 5 then raise exception 'Ingresa una dirección de entrega válida'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'El carrito está vacío'; end if;

  codigo := generar_codigo_seguimiento();
  insert into pedido (id, codigo_seguimiento, cliente_id, nombre_contacto, telefono_contacto, direccion_entrega, modalidad_pago, total)
    values (pid, codigo, uid, trim(p_nombre), p_telefono, trim(p_direccion), p_pago, 0);

  for item in select * from jsonb_array_elements(p_items) loop
    cant := (item->>'cantidad')::int;
    if cant is null or cant < 1 then raise exception 'Cantidad inválida'; end if;
    select * into prod from producto where id = (item->>'producto_id')::uuid;
    if not found then raise exception 'Un producto del carrito ya no existe'; end if;
    if prod.id = any(vistos) then raise exception 'Producto repetido en el carrito'; end if;
    vistos := vistos || prod.id;
    if not prod.estado or not exists (select 1 from categoria c where c.id = prod.categoria_id and c.estado) or prod.stock <= 0 then
      raise exception '"%" no está disponible', prod.nombre;                                  -- RN-01
    end if;
    if cant > prod.stock then
      raise exception 'La cantidad solicitada de "%" supera el stock disponible (% unidades)', prod.nombre, prod.stock;  -- RN-02
    end if;
    insert into detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario) values (pid, prod.id, cant, prod.precio_unitario);
    v_total := v_total + cant * prod.precio_unitario;
  end loop;

  update pedido set total = v_total where id = pid;
  return json_build_object('id', pid, 'codigo', codigo, 'total', v_total);
end $$;

-- ===== CU-10 + CU-16: cambio de estado con descuento/reposición de stock (RN-06) =====
create function cambiar_estado_pedido(p_id uuid, p_nuevo estado_pedido) returns json
language plpgsql security definer set search_path = public as $$
declare
  ped pedido%rowtype; det record; personal boolean := es_personal();
begin
  select * into ped from pedido where id = p_id for update;
  if not found then raise exception 'Pedido no encontrado'; end if;

  -- Un cliente solo puede cancelar su propio pedido mientras esté Pendiente
  if not personal then
    if ped.cliente_id is distinct from auth.uid() or ped.estado <> 'pendiente' or p_nuevo <> 'cancelado' then
      raise exception 'No tienes permiso para realizar esta acción';
    end if;
  end if;

  if not (
    (ped.estado = 'pendiente' and p_nuevo in ('confirmado','cancelado')) or
    (ped.estado = 'confirmado' and p_nuevo in ('en_preparacion','cancelado')) or
    (ped.estado = 'en_preparacion' and p_nuevo in ('entregado','cancelado'))
  ) then
    raise exception 'No se puede pasar de "%" a "%"', ped.estado, p_nuevo;
  end if;

  if p_nuevo = 'confirmado' then
    -- descuento transaccional; orden fijo por producto para evitar bloqueos cruzados
    for det in select d.producto_id, d.cantidad, p.nombre from detalle_pedido d join producto p on p.id = d.producto_id
               where d.pedido_id = p_id order by d.producto_id loop
      update producto set stock = stock - det.cantidad where id = det.producto_id and stock >= det.cantidad;
      if not found then raise exception 'Stock insuficiente para confirmar: "%"', det.nombre; end if;
    end loop;
    update pedido set stock_descontado = true where id = p_id;
  elsif p_nuevo = 'cancelado' and ped.stock_descontado then
    for det in select producto_id, cantidad from detalle_pedido where pedido_id = p_id order by producto_id loop
      update producto set stock = stock + det.cantidad where id = det.producto_id;
    end loop;
    update pedido set stock_descontado = false where id = p_id;
  end if;

  update pedido set estado = p_nuevo where id = p_id;
  return json_build_object('id', p_id, 'estado', p_nuevo);
end $$;

-- ===== CU-11 / RF-09: consulta pública por código (sin datos personales) =====
create function consultar_pedido(p_codigo text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'codigo', p.codigo_seguimiento, 'estado', p.estado, 'fecha_registro', p.fecha_registro, 'total', p.total,
    'detalle', (select coalesce(json_agg(json_build_object('nombre', pr.nombre, 'cantidad', d.cantidad,
                  'precio_unitario', d.precio_unitario, 'subtotal', d.subtotal) order by pr.nombre), '[]'::json)
                from detalle_pedido d join producto pr on pr.id = d.producto_id where d.pedido_id = p.id))
  from pedido p where p.codigo_seguimiento = upper(trim(p_codigo))
$$;

revoke all on function registrar_pedido(text, text, text, modalidad_pago, jsonb) from public, anon;
revoke all on function cambiar_estado_pedido(uuid, estado_pedido) from public, anon;
grant execute on function registrar_pedido(text, text, text, modalidad_pago, jsonb) to authenticated;
grant execute on function cambiar_estado_pedido(uuid, estado_pedido) to authenticated;
grant execute on function consultar_pedido(text) to anon, authenticated;
revoke all on function generar_codigo_seguimiento() from public, anon, authenticated;
