-- DRAFT CANALLA · agrega la WISHLIST (pegar en Supabase → SQL Editor → New query → Run). Se puede correr más de una vez.
alter table public.colecciones add column if not exists deseadas jsonb not null default '[]'::jsonb;
alter table public.colecciones drop constraint if exists colecciones_deseadas_max;
alter table public.colecciones add constraint colecciones_deseadas_max check (jsonb_typeof(deseadas) = 'array' and jsonb_array_length(deseadas) <= 40);
