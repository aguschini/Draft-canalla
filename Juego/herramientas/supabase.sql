-- =====================================================================
--  DRAFT CANALLA · base de datos online (Supabase)
--  Pegar TODO en Supabase → SQL Editor → New query → Run. Se puede volver a correr sin romper nada.
--  Crea: perfiles, amigos, colecciones (para tradeos y comparar), tradeos y drafts guardados,
--  con seguridad por fila (cada uno solo toca lo suyo) y las funciones que hacen los tradeos.
-- =====================================================================

-- ---------- TABLAS ----------
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  apodo text not null check (char_length(apodo) between 2 and 20),
  codigo text not null unique,
  escudo text,
  actualizado timestamptz not null default now()
);

create table if not exists public.amigos (
  user_id uuid not null references public.perfiles (id) on delete cascade,
  amigo_id uuid not null references public.perfiles (id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (user_id, amigo_id),
  check (user_id <> amigo_id)
);

-- cartas: {"id de carta": cantidad}; bloqueadas: copias que no se pueden tradear (Modo Historia, objetivos, logros)
-- club: el Squad Builder (para que los amigos lo desafíen)
create table if not exists public.colecciones (
  user_id uuid primary key references public.perfiles (id) on delete cascade,
  cartas jsonb not null default '{}'::jsonb,
  bloqueadas jsonb not null default '{}'::jsonb,
  club jsonb,
  actualizado timestamptz not null default now()
);

-- wishlist: cartas que cada uno quiere conseguir (la ven sus amigos al tradear). Máximo 40.
alter table public.colecciones add column if not exists deseadas jsonb not null default '[]'::jsonb;
alter table public.colecciones drop constraint if exists colecciones_deseadas_max;
alter table public.colecciones add constraint colecciones_deseadas_max check (jsonb_typeof(deseadas) = 'array' and jsonb_array_length(deseadas) <= 40);

create table if not exists public.tradeos (
  id uuid primary key default gen_random_uuid(),
  de uuid not null references public.perfiles (id) on delete cascade,
  para uuid not null references public.perfiles (id) on delete cascade,
  cartas_de jsonb not null default '[]'::jsonb,     -- lo que da "de" (hasta 3 ids)
  cartas_para jsonb not null default '[]'::jsonb,   -- lo que da "para" (hasta 3 ids)
  listo_de boolean not null default false,
  listo_para boolean not null default false,
  ok_de boolean not null default false,
  ok_para boolean not null default false,
  estado text not null default 'abierto' check (estado in ('abierto', 'hecho', 'cancelado')),
  motivo text,
  version integer not null default 0,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  check (de <> para)
);
create index if not exists tradeos_de_idx on public.tradeos (de, estado);
create index if not exists tradeos_para_idx on public.tradeos (para, estado);

create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.perfiles (id) on delete cascade,
  media integer not null check (media between 1 and 99),
  quimica integer,
  formacion text,
  once jsonb not null default '[]'::jsonb,
  resultado text,
  creado timestamptz not null default now()
);
create index if not exists drafts_user_idx on public.drafts (user_id, media desc);

-- ---------- AYUDAS ----------
create or replace function public.son_amigos(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.amigos where user_id = a and amigo_id = b);
$$;

-- ---------- SEGURIDAD POR FILA ----------
alter table public.perfiles enable row level security;
alter table public.amigos enable row level security;
alter table public.colecciones enable row level security;
alter table public.tradeos enable row level security;
alter table public.drafts enable row level security;

drop policy if exists perfiles_ver on public.perfiles;
create policy perfiles_ver on public.perfiles for select to authenticated
  using (id = auth.uid() or public.son_amigos(auth.uid(), id));
drop policy if exists perfiles_editar on public.perfiles;
create policy perfiles_editar on public.perfiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists amigos_ver on public.amigos;
create policy amigos_ver on public.amigos for select to authenticated using (user_id = auth.uid());

drop policy if exists colecciones_ver on public.colecciones;
create policy colecciones_ver on public.colecciones for select to authenticated
  using (user_id = auth.uid() or public.son_amigos(auth.uid(), user_id));
drop policy if exists colecciones_crear on public.colecciones;
create policy colecciones_crear on public.colecciones for insert to authenticated with check (user_id = auth.uid());
drop policy if exists colecciones_editar on public.colecciones;
create policy colecciones_editar on public.colecciones for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists tradeos_ver on public.tradeos;
create policy tradeos_ver on public.tradeos for select to authenticated using (de = auth.uid() or para = auth.uid());
-- los tradeos solo se crean y modifican con las funciones de abajo

drop policy if exists drafts_ver on public.drafts;
create policy drafts_ver on public.drafts for select to authenticated
  using (user_id = auth.uid() or public.son_amigos(auth.uid(), user_id));
drop policy if exists drafts_crear on public.drafts;
create policy drafts_crear on public.drafts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists drafts_borrar on public.drafts;
create policy drafts_borrar on public.drafts for delete to authenticated using (user_id = auth.uid());

-- ---------- PERFIL Y AMIGOS ----------
create or replace function public.crear_perfil(p_apodo text, p_escudo text default null) returns public.perfiles
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); cod text; fila public.perfiles;
begin
  if yo is null then raise exception 'Tenés que estar conectado'; end if;
  p_apodo := btrim(p_apodo);
  if char_length(p_apodo) < 2 or char_length(p_apodo) > 20 then raise exception 'El apodo tiene que tener entre 2 y 20 letras'; end if;
  select * into fila from public.perfiles where id = yo;
  if found then
    update public.perfiles set apodo = p_apodo, escudo = coalesce(p_escudo, escudo), actualizado = now() where id = yo returning * into fila;
    return fila;
  end if;
  loop
    cod := 'CANALLA-' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from public.perfiles where codigo = cod);
  end loop;
  insert into public.perfiles (id, apodo, codigo, escudo) values (yo, p_apodo, cod, p_escudo) returning * into fila;
  insert into public.colecciones (user_id) values (yo) on conflict do nothing;
  return fila;
end $$;

create or replace function public.agregar_amigo(p_codigo text) returns public.perfiles
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); otro public.perfiles;
begin
  if yo is null then raise exception 'Tenés que estar conectado'; end if;
  select * into otro from public.perfiles where codigo = upper(btrim(p_codigo));
  if not found then raise exception 'No existe ningún jugador con ese código'; end if;
  if otro.id = yo then raise exception 'Ese es tu propio código'; end if;
  if (select count(*) from public.amigos where user_id = yo) >= 50 then raise exception 'Llegaste al máximo de 50 amigos'; end if;
  insert into public.amigos (user_id, amigo_id) values (yo, otro.id), (otro.id, yo) on conflict do nothing;
  return otro;
end $$;

create or replace function public.quitar_amigo(p_amigo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid();
begin
  delete from public.amigos where (user_id = yo and amigo_id = p_amigo) or (user_id = p_amigo and amigo_id = yo);
  update public.tradeos set estado = 'cancelado', motivo = 'Ya no son amigos', actualizado = now()
    where estado = 'abierto' and ((de = yo and para = p_amigo) or (de = p_amigo and para = yo));
end $$;

-- ---------- TRADEOS ----------
-- Reglas: solo cartas (sin monedas), hasta 3 por lado, solo repetidas (te tiene que quedar al menos 1),
-- nada de evoluciones ni copias bloqueadas (Modo Historia / objetivos), y los dos tienen que tocar Listo y después Confirmar.

-- cuántas copias de cada carta de la lista
create or replace function public._contar(lista jsonb) returns table (carta text, n integer)
language sql immutable as $$
  select value #>> '{}', count(*)::int from jsonb_array_elements(lista) group by 1;
$$;

-- revisa que "quien" pueda dar esas cartas según su colección en la nube; devuelve el problema o null
create or replace function public._problema_cartas(quien uuid, lista jsonb) returns text
language plpgsql stable security definer set search_path = public as $$
declare col public.colecciones; r record; tengo int; bloq int;
begin
  if jsonb_typeof(lista) <> 'array' then return 'Lista inválida'; end if;
  if jsonb_array_length(lista) > 3 then return 'Máximo 3 cartas por lado'; end if;
  select * into col from public.colecciones where user_id = quien;
  if not found then return 'Falta sincronizar la colección'; end if;
  for r in select * from public._contar(lista) loop
    if r.carta is null or r.carta = '' then return 'Carta inválida'; end if;
    if r.carta like '%|Evo %' then return 'Las evoluciones no se pueden tradear'; end if;
    tengo := coalesce((col.cartas ->> r.carta)::int, 0);
    bloq := coalesce((col.bloqueadas ->> r.carta)::int, 0);
    -- te tiene que quedar al menos 1 copia, y las bloqueadas no cuentan
    if tengo - bloq - r.n < 1 then return 'Solo se pueden tradear cartas repetidas (' || split_part(r.carta, '|', 1) || ')'; end if;
  end loop;
  return null;
end $$;

create or replace function public.tradeo_crear(p_amigo uuid) returns public.tradeos
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); t public.tradeos;
begin
  if yo is null then raise exception 'Tenés que estar conectado'; end if;
  if not public.son_amigos(yo, p_amigo) then raise exception 'Solo podés tradear con tus amigos'; end if;
  -- si ya hay uno abierto entre los dos, se reusa
  select * into t from public.tradeos where estado = 'abierto' and ((de = yo and para = p_amigo) or (de = p_amigo and para = yo)) limit 1;
  if found then return t; end if;
  if (select count(*) from public.tradeos where estado = 'abierto' and (de = yo or para = yo)) >= 10 then
    raise exception 'Tenés demasiados tradeos abiertos (máximo 10)'; end if;
  insert into public.tradeos (de, para) values (yo, p_amigo) returning * into t;
  return t;
end $$;

-- pone tus cartas (reemplaza tu lado). Cualquier cambio saca el "Listo" y el "Confirmar" de los dos.
create or replace function public.tradeo_poner(p_id uuid, p_cartas jsonb) returns public.tradeos
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); t public.tradeos; prob text;
begin
  select * into t from public.tradeos where id = p_id for update;
  if not found or (t.de <> yo and t.para <> yo) then raise exception 'Tradeo no encontrado'; end if;
  if t.estado <> 'abierto' then raise exception 'Este tradeo ya terminó'; end if;
  prob := public._problema_cartas(yo, p_cartas);
  if prob is not null then raise exception '%', prob; end if;
  if t.de = yo then update public.tradeos set cartas_de = p_cartas where id = p_id;
  else update public.tradeos set cartas_para = p_cartas where id = p_id; end if;
  update public.tradeos set listo_de = false, listo_para = false, ok_de = false, ok_para = false,
    version = version + 1, actualizado = now() where id = p_id returning * into t;
  return t;
end $$;

create or replace function public.tradeo_listo(p_id uuid, p_listo boolean) returns public.tradeos
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); t public.tradeos;
begin
  select * into t from public.tradeos where id = p_id for update;
  if not found or (t.de <> yo and t.para <> yo) then raise exception 'Tradeo no encontrado'; end if;
  if t.estado <> 'abierto' then raise exception 'Este tradeo ya terminó'; end if;
  if p_listo and (jsonb_array_length(t.cartas_de) = 0 or jsonb_array_length(t.cartas_para) = 0) then
    raise exception 'Los dos tienen que poner al menos 1 carta'; end if;
  if t.de = yo then update public.tradeos set listo_de = p_listo, ok_de = false, ok_para = false where id = p_id;
  else update public.tradeos set listo_para = p_listo, ok_de = false, ok_para = false where id = p_id; end if;
  update public.tradeos set version = version + 1, actualizado = now() where id = p_id returning * into t;
  return t;
end $$;

-- confirmar: solo con los dos "Listo". Cuando confirman los dos, se revisa todo otra vez y se hace el cambio.
create or replace function public.tradeo_confirmar(p_id uuid, p_version integer) returns public.tradeos
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); t public.tradeos; prob text; r record; c_de jsonb; c_para jsonb;
begin
  select * into t from public.tradeos where id = p_id for update;
  if not found or (t.de <> yo and t.para <> yo) then raise exception 'Tradeo no encontrado'; end if;
  if t.estado <> 'abierto' then raise exception 'Este tradeo ya terminó'; end if;
  if t.version <> p_version then raise exception 'El tradeo cambió, revisalo de nuevo'; end if;
  if not (t.listo_de and t.listo_para) then raise exception 'Los dos tienen que estar Listos'; end if;
  if t.de = yo then update public.tradeos set ok_de = true where id = p_id returning * into t;
  else update public.tradeos set ok_para = true where id = p_id returning * into t; end if;
  if not (t.ok_de and t.ok_para) then
    update public.tradeos set actualizado = now() where id = p_id returning * into t;
    return t;
  end if;
  -- los dos confirmaron: revisar de nuevo con las colecciones actuales
  prob := coalesce(public._problema_cartas(t.de, t.cartas_de), public._problema_cartas(t.para, t.cartas_para));
  if prob is not null then
    update public.tradeos set estado = 'cancelado', motivo = prob, actualizado = now() where id = p_id returning * into t;
    return t;
  end if;
  -- mover las cartas en la nube (cada celular aplica lo mismo en su colección al ver el tradeo "hecho")
  select cartas into c_de from public.colecciones where user_id = t.de for update;
  select cartas into c_para from public.colecciones where user_id = t.para for update;
  for r in select * from public._contar(t.cartas_de) loop
    c_de := jsonb_set(c_de, array[r.carta], to_jsonb(coalesce((c_de ->> r.carta)::int, 0) - r.n));
    c_para := jsonb_set(c_para, array[r.carta], to_jsonb(coalesce((c_para ->> r.carta)::int, 0) + r.n));
  end loop;
  for r in select * from public._contar(t.cartas_para) loop
    c_para := jsonb_set(c_para, array[r.carta], to_jsonb(coalesce((c_para ->> r.carta)::int, 0) - r.n));
    c_de := jsonb_set(c_de, array[r.carta], to_jsonb(coalesce((c_de ->> r.carta)::int, 0) + r.n));
  end loop;
  update public.colecciones set cartas = c_de, actualizado = now() where user_id = t.de;
  update public.colecciones set cartas = c_para, actualizado = now() where user_id = t.para;
  update public.tradeos set estado = 'hecho', actualizado = now() where id = p_id returning * into t;
  return t;
end $$;

create or replace function public.tradeo_cancelar(p_id uuid) returns public.tradeos
language plpgsql security definer set search_path = public as $$
declare yo uuid := auth.uid(); t public.tradeos;
begin
  update public.tradeos set estado = 'cancelado', motivo = 'Cancelado', actualizado = now()
    where id = p_id and estado = 'abierto' and (de = yo or para = yo) returning * into t;
  if not found then raise exception 'Tradeo no encontrado'; end if;
  return t;
end $$;

-- ---------- PERMISOS ----------
revoke all on function public._problema_cartas(uuid, jsonb) from public, anon, authenticated;
revoke all on function public._contar(jsonb) from public, anon, authenticated;
grant execute on function public.crear_perfil(text, text), public.agregar_amigo(text), public.quitar_amigo(uuid),
  public.tradeo_crear(uuid), public.tradeo_poner(uuid, jsonb), public.tradeo_listo(uuid, boolean),
  public.tradeo_confirmar(uuid, integer), public.tradeo_cancelar(uuid), public.son_amigos(uuid, uuid) to authenticated;
revoke execute on function public.crear_perfil(text, text), public.agregar_amigo(text), public.quitar_amigo(uuid),
  public.tradeo_crear(uuid), public.tradeo_poner(uuid, jsonb), public.tradeo_listo(uuid, boolean),
  public.tradeo_confirmar(uuid, integer), public.tradeo_cancelar(uuid), public.son_amigos(uuid, uuid) from anon, public;
grant select, update on public.perfiles to authenticated;
grant select on public.amigos to authenticated;
grant select, insert, update on public.colecciones to authenticated;
grant select on public.tradeos to authenticated;
grant select, insert, delete on public.drafts to authenticated;
