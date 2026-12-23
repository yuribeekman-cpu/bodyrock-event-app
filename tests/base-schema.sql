-- Testkopie van de event-tabellen zoals ze op 23 dec 2026 in productie stonden, dus VÓÓR
-- supabase/migrations/20261223_kerstworkout.sql. Alleen structuur, geen gegevens.
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;

create table events (
  id uuid primary key default gen_random_uuid(), name text not null, edition text not null,
  date date not null, location text, is_active boolean default false, event_code text unique,
  created_at timestamptz default now());
create table challenges (
  id uuid primary key default gen_random_uuid(), event_id uuid references events(id) on delete cascade,
  number integer not null, title text not null, description text,
  score_type text not null check (score_type in ('time', 'reps')),
  sort_order integer default 0, created_at timestamptz default now(), unique(event_id, number));
create table teams (
  id uuid primary key default gen_random_uuid(), event_id uuid references events(id) on delete cascade,
  name text not null, join_code text unique not null, captain_name text,
  created_at timestamptz default now(), start_challenge integer default 1, unique(event_id, name));
create table scores (
  id uuid primary key default gen_random_uuid(), team_id uuid references teams(id) on delete cascade,
  challenge_id uuid references challenges(id) on delete cascade, minutes integer, seconds integer,
  reps integer, photo_url text, submitted_at timestamptz default now(), verified boolean default false,
  started_at timestamptz, unique(team_id, challenge_id));
create table fun_photos (
  id uuid primary key default gen_random_uuid(), team_id uuid references teams(id) on delete cascade,
  photo_url text not null, submitted_at timestamptz default now());
create table challenge_steps (
  id uuid primary key default gen_random_uuid(), challenge_id uuid references challenges(id) on delete cascade,
  step_number integer not null, description text not null, sort_order integer default 0,
  unique(challenge_id, step_number));
create table step_completions (
  id uuid primary key default gen_random_uuid(), team_id uuid references teams(id) on delete cascade,
  step_id uuid references challenge_steps(id) on delete cascade, photo_url text,
  completed_at timestamptz default now(), unique(team_id, step_id));

-- Zelfde rechten als productie: lezen en toevoegen mag, wijzigen alleen waar de app dat doet.
grant usage on schema public to anon;
grant all on all tables in schema public to anon;
do $$ declare t text; begin
  foreach t in array array['events','challenges','teams','scores','fun_photos','challenge_steps','step_completions'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy lezen on %I for select using (true)', t);
    execute format('create policy toevoegen on %I for insert with check (true)', t);
  end loop;
  foreach t in array array['events','scores','step_completions'] loop
    execute format('create policy wijzigen on %I for update using (true)', t);
  end loop;
end $$;

-- Bestaande gegevens, om te bewijzen dat de migratie rijen ongemoeid laat.
insert into events (id, name, edition, date, is_active, event_code)
  values ('00000000-0000-0000-0000-000000000001', 'Body Rock Familie Fun', 'Zomer oud', '2026-07-19', true, 'ZOMER1');
insert into challenges (event_id, number, title, score_type)
  select '00000000-0000-0000-0000-000000000001', n, 'Oud ' || n, case when n in (5, 7) then 'reps' else 'time' end
  from generate_series(1, 10) n;
insert into teams (id, event_id, name, join_code)
  values ('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-000000000001', 'Oud team', 'OUD111');
insert into scores (team_id, challenge_id, minutes, seconds, photo_url)
  select '00000000-0000-0000-0000-0000000000aa', id, 1, 5, 'http://127.0.0.1:55401/x.jpg' from challenges where number < 4;
insert into fun_photos (team_id, photo_url)
  values ('00000000-0000-0000-0000-0000000000aa', 'http://127.0.0.1:55401/oud.jpg');
