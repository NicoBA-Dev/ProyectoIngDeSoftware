-- ===== Código de producción derivado del id (UUID) =====
-- El código lo asigna la base de datos al insertar y no se puede modificar después.
create function asignar_codigo_producto() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.codigo := 'PRD-' || upper(substr(new.id::text, 1, 8));
  else
    new.codigo := old.codigo;
  end if;
  return new;
end $$;

create trigger producto_codigo before insert or update on producto
  for each row execute function asignar_codigo_producto();

-- Productos existentes: se les asigna el código derivado de su id
alter table producto disable trigger producto_codigo;
update producto set codigo = 'PRD-' || upper(substr(id::text, 1, 8));
alter table producto enable trigger producto_codigo;

-- ===== Edición de datos de contacto del pedido (solo personal; no entregados ni cancelados) =====
create function editar_pedido(p_id uuid, p_nombre text, p_telefono text, p_direccion text, p_pago modalidad_pago) returns void
language plpgsql security definer set search_path = public as $$
declare ped pedido%rowtype;
begin
  if not es_personal() then raise exception 'No tienes permiso para realizar esta acción'; end if;
  select * into ped from pedido where id = p_id for update;
  if not found then raise exception 'Pedido no encontrado'; end if;
  if ped.estado in ('entregado','cancelado') then raise exception 'No se pueden editar pedidos entregados o cancelados'; end if;
  if char_length(trim(coalesce(p_nombre,''))) < 2 then raise exception 'Ingresa el nombre del cliente'; end if;
  if p_telefono !~ '^[67][0-9]{7}$' then raise exception 'Celular inválido: 8 dígitos que empiecen con 6 o 7'; end if;
  if char_length(trim(coalesce(p_direccion,''))) < 5 then raise exception 'Ingresa una dirección válida'; end if;
  update pedido set nombre_contacto = trim(p_nombre), telefono_contacto = p_telefono,
    direccion_entrega = trim(p_direccion), modalidad_pago = p_pago where id = p_id;
end $$;

revoke all on function editar_pedido(uuid, text, text, text, modalidad_pago) from public, anon;
grant execute on function editar_pedido(uuid, text, text, text, modalidad_pago) to authenticated;
