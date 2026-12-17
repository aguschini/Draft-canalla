-- =====================================================================
--  DRAFT CANALLA · BATALLA DE DRAFT (pegar en Supabase → SQL Editor → New query → Run; se puede correr más de una vez)
--  Dos amigos arman un draft al mismo tiempo (3 minutos) y después juegan un FATAL en vivo, turno por turno.
--  Sin premios: es para divertirse.
-- =====================================================================
create table if not exists public.batallas (
  id uuid primary key default gen_random_uuid(),
  de uuid not null references public.perfiles (id) on delete cascade,     -- el que invita
  para uuid not null references public.perfiles (id) on delete cascade,   -- el invitado
  estado text not null default 'invitada' check (estado in ('invitada', 'draft', 'fatal', 'terminada', 'cancelada')),
  fin_draft timestamptz,
  equipo_de jsonb, equipo_para jsonb,        -- 11 cartas: [{id, n, rol, val, atq, def}]
  listo_de boolean not null default false, listo_para boolean not null default false,
  empieza text check (empieza in ('de', 'para')),
  ronda integer not null default 0,
  atq_idx integer,                           -- carta con la que ataca el que ataca en esta ronda (oculta para el otro)
  usados_de jsonb not null default '[]'::jsonb, usados_para jsonb not null default '[]'::jsonb,
  goles_de integer not null default 0, goles_para integer not null default 0,
  log jsonb not null default '[]'::jsonb,
  penales jsonb,
  ganador text,                              -- 'de' | 'para'
  motivo text,
  version integer not null default 0,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  check (de <> para)
);
create index if not exists batallas_de_idx on public.batallas (de, estado);
create index if not exists batallas_para_idx on public.batallas (para, estado);
alter table public.batallas enable row level security;
drop policy if exists batallas_ver on public.batallas;
create policy batallas_ver on public.batallas for select to authenticated using (de = auth.uid() or para = auth.uid());
grant select on public.batallas to authenticated;

-- estado de la batalla + segundos que quedan de draft (calculado en el servidor, así los dos ven el mismo reloj)
create or replace function public.batalla_ver(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare b public.batallas;
begin
  select * into b from public.batallas where id = p_id and (de = auth.uid() or para = auth.uid());
  if not found then raise exception 'Batalla no encontrada'; end if;
  return to_jsonb(b) || jsonb_build_object('quedan', case when b.fin_draft is null then null else greatest(0, extract(epoch from b.fin_draft - now()))::int end);
end $$;

create or replace function public.batalla_invitar(p_amigo uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); b public.batallas;
begin
  if yo is null then raise exception 'Tenés que estar conectado'; end if;
  if not public.son_amigos(yo, p_amigo) then raise exception 'Solo podés desafiar a tus amigos'; end if;
  -- se cancelan las invitaciones viejas sin contestar entre los dos y las batallas colgadas de más de 30 minutos
  update public.batallas set estado = 'cancelada', motivo = 'Invitación reemplazada', actualizado = now()
    where estado = 'invitada' and ((de = yo and para = p_amigo) or (de = p_amigo and para = yo));
  update public.batallas set estado = 'cancelada', motivo = 'Quedó sin terminar', actualizado = now()
    where estado in ('draft', 'fatal') and (de = yo or para = yo) and actualizado < now() - interval '30 minutes';
  insert into public.batallas (de, para) values (yo, p_amigo) returning * into b;
  return public.batalla_ver(b.id);
end $$;

create or replace function public.batalla_aceptar(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b public.batallas;
begin
  select * into b from public.batallas where id = p_id for update;
  if not found or b.para <> auth.uid() then raise exception 'Invitación no encontrada'; end if;
  if b.estado <> 'invitada' then raise exception 'La invitación ya no está disponible'; end if;
  if b.creado < now() - interval '15 minutes' then
    update public.batallas set estado = 'cancelada', motivo = 'La invitación venció' where id = p_id;
    raise exception 'La invitación venció (duran 15 minutos)';
  end if;
  update public.batallas set estado = 'draft', fin_draft = now() + interval '3 minutes 5 seconds',
    version = version + 1, actualizado = now() where id = p_id;
  return public.batalla_ver(p_id);
end $$;

create or replace function public.batalla_cancelar(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); b public.batallas;
begin
  select * into b from public.batallas where id = p_id for update;
  if not found or (b.de <> yo and b.para <> yo) then raise exception 'Batalla no encontrada'; end if;
  if b.estado in ('terminada', 'cancelada') then return public.batalla_ver(p_id); end if;
  if b.estado = 'fatal' then
    -- abandonar en pleno Fatal: gana el otro
    update public.batallas set estado = 'terminada', ganador = case when b.de = yo then 'para' else 'de' end,
      motivo = 'Abandono', version = version + 1, actualizado = now() where id = p_id;
  else
    update public.batallas set estado = 'cancelada', motivo = case when b.estado = 'invitada' and b.para = yo then 'Rechazada' else 'Cancelada' end,
      version = version + 1, actualizado = now() where id = p_id;
  end if;
  return public.batalla_ver(p_id);
end $$;

-- arranca el Fatal (se llama cuando los dos están listos o se terminó el tiempo)
create or replace function public._batalla_arrancar(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.batallas set estado = 'fatal', empieza = case when random() < 0.5 then 'de' else 'para' end,
    ronda = 0, atq_idx = null, version = version + 1, actualizado = now() where id = p_id;
end $$;

-- un equipo válido: 11 cartas con ataque y defensa entre 1 y 99
create or replace function public._equipo_valido(e jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(e) = 'array' and jsonb_array_length(e) = 11 and not exists (
    select 1 from jsonb_array_elements(e) x
    where jsonb_typeof(x -> 'atq') <> 'number' or jsonb_typeof(x -> 'def') <> 'number'
      or (x ->> 'atq')::int not between 1 and 99 or (x ->> 'def')::int not between 1 and 99);
$$;

create or replace function public.batalla_subir(p_id uuid, p_equipo jsonb, p_listo boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); b public.batallas;
begin
  select * into b from public.batallas where id = p_id for update;
  if not found or (b.de <> yo and b.para <> yo) then raise exception 'Batalla no encontrada'; end if;
  if b.estado <> 'draft' then return public.batalla_ver(p_id); end if;
  if now() > b.fin_draft + interval '20 seconds' then raise exception 'Se terminó el tiempo del draft'; end if;
  if not public._equipo_valido(p_equipo) then raise exception 'El equipo tiene que tener 11 jugadores'; end if;
  if b.de = yo then update public.batallas set equipo_de = p_equipo, listo_de = p_listo where id = p_id returning * into b;
  else update public.batallas set equipo_para = p_equipo, listo_para = p_listo where id = p_id returning * into b; end if;
  update public.batallas set version = version + 1, actualizado = now() where id = p_id;
  if b.listo_de and b.listo_para then perform public._batalla_arrancar(p_id); end if;
  return public.batalla_ver(p_id);
end $$;

-- cuando se termina el tiempo: si están los dos equipos, arranca el Fatal; si falta alguno (pasados 20 s), se cancela
create or replace function public.batalla_avanzar(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); b public.batallas;
begin
  select * into b from public.batallas where id = p_id for update;
  if not found or (b.de <> yo and b.para <> yo) then raise exception 'Batalla no encontrada'; end if;
  if b.estado = 'draft' and now() >= b.fin_draft then
    if b.equipo_de is not null and b.equipo_para is not null then perform public._batalla_arrancar(p_id);
    elsif now() > b.fin_draft + interval '20 seconds' then
      update public.batallas set estado = 'cancelada', motivo = 'Alguno no llegó a armar su equipo', version = version + 1, actualizado = now() where id = p_id;
    end if;
  end if;
  return public.batalla_ver(p_id);
end $$;

-- penales: 5 por lado y después muerte súbita; patean los de más ataque contra el arquero rival
create or replace function public._batalla_penales(e_de jsonb, e_para jsonb) returns jsonb
language plpgsql volatile as $$
declare
  arq_de int; arq_para int; pat_de int[]; pat_para int[]; k int := 0; a boolean; b boolean; yo int := 0; el int := 0; serie jsonb := '[]'::jsonb;
begin
  select coalesce((select (x ->> 'def')::int from jsonb_array_elements(e_de) x where x ->> 'rol' = 'POR' limit 1),
                  (select max((x ->> 'def')::int) from jsonb_array_elements(e_de) x)) into arq_de;
  select coalesce((select (x ->> 'def')::int from jsonb_array_elements(e_para) x where x ->> 'rol' = 'POR' limit 1),
                  (select max((x ->> 'def')::int) from jsonb_array_elements(e_para) x)) into arq_para;
  select array_agg((x ->> 'atq')::int order by (x ->> 'atq')::int desc) into pat_de from jsonb_array_elements(e_de) x;
  select array_agg((x ->> 'atq')::int order by (x ->> 'atq')::int desc) into pat_para from jsonb_array_elements(e_para) x;
  loop
    a := random() < greatest(0.35, least(0.9, 0.62 + (pat_de[(k % 11) + 1] - arq_para) / 80.0));
    b := random() < greatest(0.35, least(0.9, 0.62 + (pat_para[(k % 11) + 1] - arq_de) / 80.0));
    yo := yo + a::int; el := el + b::int; k := k + 1;
    serie := serie || jsonb_build_array(jsonb_build_array(a, b));
    exit when k >= 5 and yo <> el;
    exit when k < 5 and (yo > el + (5 - k) or el > yo + (5 - k));
    if k > 12 then yo := yo + 1; exit; end if;
  end loop;
  return jsonb_build_object('de', yo, 'para', el, 'serie', serie);
end $$;

-- jugar una carta: el que ataca elige primero (queda oculta); después el que defiende elige y se resuelve
create or replace function public.batalla_jugar(p_id uuid, p_idx integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); b public.batallas; lado text; ataca text; e_atq jsonb; e_def jsonb; fa int; fd int; gol boolean; pen jsonb;
begin
  select * into b from public.batallas where id = p_id for update;
  if not found or (b.de <> yo and b.para <> yo) then raise exception 'Batalla no encontrada'; end if;
  if b.estado <> 'fatal' then raise exception 'No es momento de jugar'; end if;
  if p_idx is null or p_idx < 0 or p_idx > 10 then raise exception 'Carta inválida'; end if;
  lado := case when b.de = yo then 'de' else 'para' end;
  ataca := case when (b.ronda % 2 = 0) = (b.empieza = 'de') then 'de' else 'para' end;
  if (case when lado = 'de' then b.usados_de else b.usados_para end) @> to_jsonb(p_idx) then raise exception 'Esa carta ya la usaste'; end if;
  if b.atq_idx is null then
    if lado <> ataca then raise exception 'Esperá: el rival está eligiendo con quién atacar'; end if;
    update public.batallas set atq_idx = p_idx, version = version + 1, actualizado = now() where id = p_id;
    return public.batalla_ver(p_id);
  end if;
  if lado = ataca then raise exception 'Ya elegiste tu ataque: esperá que el rival defienda'; end if;
  e_atq := case when ataca = 'de' then b.equipo_de else b.equipo_para end;
  e_def := case when ataca = 'de' then b.equipo_para else b.equipo_de end;
  fa := (e_atq -> b.atq_idx ->> 'atq')::int;
  fd := (e_def -> p_idx ->> 'def')::int;
  gol := fa > fd;
  update public.batallas set
    usados_de = usados_de || to_jsonb(case when ataca = 'de' then b.atq_idx else p_idx end),
    usados_para = usados_para || to_jsonb(case when ataca = 'para' then b.atq_idx else p_idx end),
    goles_de = goles_de + (gol and ataca = 'de')::int,
    goles_para = goles_para + (gol and ataca = 'para')::int,
    log = jsonb_build_array(jsonb_build_object('ronda', b.ronda, 'ataca', ataca, 'ai', b.atq_idx, 'di', p_idx, 'fa', fa, 'fd', fd, 'gol', gol)) || log,
    ronda = ronda + 1, atq_idx = null, version = version + 1, actualizado = now()
  where id = p_id returning * into b;
  if b.ronda >= 10 then
    if b.goles_de = b.goles_para then
      pen := public._batalla_penales(b.equipo_de, b.equipo_para);
      update public.batallas set penales = pen, ganador = case when (pen ->> 'de')::int > (pen ->> 'para')::int then 'de' else 'para' end,
        estado = 'terminada', actualizado = now() where id = p_id;
    else
      update public.batallas set ganador = case when b.goles_de > b.goles_para then 'de' else 'para' end, estado = 'terminada', actualizado = now() where id = p_id;
    end if;
  end if;
  return public.batalla_ver(p_id);
end $$;

revoke all on function public._batalla_arrancar(uuid), public._equipo_valido(jsonb), public._batalla_penales(jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.batalla_ver(uuid), public.batalla_invitar(uuid), public.batalla_aceptar(uuid), public.batalla_cancelar(uuid),
  public.batalla_subir(uuid, jsonb, boolean), public.batalla_avanzar(uuid), public.batalla_jugar(uuid, integer) from public, anon;
grant execute on function public.batalla_ver(uuid), public.batalla_invitar(uuid), public.batalla_aceptar(uuid), public.batalla_cancelar(uuid),
  public.batalla_subir(uuid, jsonb, boolean), public.batalla_avanzar(uuid), public.batalla_jugar(uuid, integer) to authenticated;
