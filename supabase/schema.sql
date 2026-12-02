-- Vision Sprint CRM schema. Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Access model:
--   * No public sign-up. People are invited (Dashboard > Authentication > Users > Invite user).
--   * A new user has no role and sees nothing until the CEO assigns one on the Team page.
--   * CEO / COO / CTO ("execs") see finance: invoices, expenses, business settings, invoice PDFs.
--   * Everyone with a role sees leads, outreach, meetings, enquiries and the team.
--   * Website visitors (anon) can only INSERT enquiries.

-- ---------- Team & roles ----------
create type public.team_role as enum ('CEO', 'COO', 'CTO', 'CMO', 'Software Engineer');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text not null default '',
  role public.team_role,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create function public.my_role() returns public.team_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.is_team() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.my_role() is not null
$$;

create function public.is_exec() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.my_role() in ('CEO', 'COO', 'CTO'), false)
$$;

-- Every new auth user gets an (access-less) profile
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only the CEO may change roles (SQL editor / service role, where auth.uid() is null, may too)
create function public.guard_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null
     and public.my_role() is distinct from 'CEO' then
    raise exception 'Only the CEO can change roles';
  end if;
  new.email := old.email;
  new.created_at := old.created_at;
  return new;
end $$;

create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

-- Stamp who created a row; never let a client rewrite it
create function public.stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(auth.uid(), new.created_by);
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

-- ---------- CRM tables ----------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  lead_id text,
  company text not null,
  industry text,
  source text,
  date_sourced date,
  vat_no text,
  address text,
  contact text,
  role text,
  has_whatsapp text,
  phone text,
  email text,
  website text,
  website_url text,
  google_rank text,
  google_profile text,
  instagram text,
  facebook text,
  linkedin text,
  tiktok text,
  priority text,
  outreach_channel text,
  outreach_status text,
  last_contacted date,
  next_follow_up date,
  deal_value numeric(12, 2),
  audit_notes text,
  owner_id uuid references public.profiles on delete set null,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.outreach_logs (
  id uuid primary key default gen_random_uuid(),
  log_id text,
  date date not null,
  client_id uuid references public.clients on delete set null,
  channel text,
  notes text,
  next_follow_up date,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients on delete cascade,
  title text not null,
  date date not null,
  time text,
  duration int,
  location text,
  status text not null default 'Scheduled' check (status in ('Scheduled', 'Done', 'Cancelled')),
  notes text,
  attendee_ids uuid[] not null default '{}',
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  phone text check (char_length(phone) <= 40),
  company text check (char_length(company) <= 200),
  project_type text check (char_length(project_type) <= 100),
  budget text check (char_length(budget) <= 100),
  timeline text check (char_length(timeline) <= 100),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'converted', 'archived')),
  client_id uuid references public.clients on delete set null,
  handled_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Finance tables (execs only) ----------
create table public.settings (
  id int primary key default 1 check (id = 1),
  name text default 'Vision Sprint',
  email text,
  phone text,
  address text,
  vat_no text,
  bank text
);
insert into public.settings (id) values (1);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  client_id uuid not null references public.clients on delete restrict,
  date date not null,
  due_date date,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid')),
  paid_date date,
  vat_rate numeric(5, 4) not null default 0.15,
  notes text,
  items jsonb not null default '[]',
  snapshot jsonb,          -- business + client details frozen at issue time
  pdf_path text,           -- archived PDF in storage bucket "invoices"
  issued_at timestamptz,
  issued_by uuid references public.profiles on delete set null,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  description text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

-- Issued invoices are immutable: only payment status may change, and they can't be deleted.
create function public.lock_issued_invoice() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'Invoice % is issued and cannot be deleted', old.number;
    end if;
    return old;
  end if;

  if old.status = 'draft' then
    if new.status <> 'draft' then   -- issuing now
      new.issued_at := now();
      new.issued_by := auth.uid();
    end if;
    return new;
  end if;

  if new.status = 'draft'
     or (new.number, new.client_id, new.date, new.due_date, new.vat_rate, new.notes, new.items,
         new.snapshot, new.pdf_path, new.issued_at, new.issued_by)
        is distinct from
        (old.number, old.client_id, old.date, old.due_date, old.vat_rate, old.notes, old.items,
         old.snapshot, old.pdf_path, old.issued_at, old.issued_by) then
    raise exception 'Invoice % is issued and locked; only its payment status can change', old.number;
  end if;
  return new;
end $$;

create trigger lock_issued_invoice before update or delete on public.invoices
  for each row execute function public.lock_issued_invoice();

do $$
declare t text;
begin
  foreach t in array array['clients', 'outreach_logs', 'meetings', 'invoices', 'expenses'] loop
    execute format('create trigger stamp before insert or update on public.%I for each row execute function public.stamp()', t);
  end loop;
end $$;

-- ---------- Row level security ----------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.outreach_logs enable row level security;
alter table public.meetings enable row level security;
alter table public.enquiries enable row level security;
alter table public.settings enable row level security;
alter table public.invoices enable row level security;
alter table public.expenses enable row level security;

create policy "see own profile or team" on public.profiles for select to authenticated
  using (id = auth.uid() or (select public.is_team()));
create policy "edit own profile; CEO edits all" on public.profiles for update to authenticated
  using (id = auth.uid() or (select public.my_role()) = 'CEO');

create policy "team" on public.clients for all to authenticated
  using ((select public.is_team())) with check ((select public.is_team()));
create policy "team" on public.outreach_logs for all to authenticated
  using ((select public.is_team())) with check ((select public.is_team()));
create policy "team" on public.meetings for all to authenticated
  using ((select public.is_team())) with check ((select public.is_team()));
create policy "team" on public.enquiries for all to authenticated
  using ((select public.is_team())) with check ((select public.is_team()));

-- Website contact form: anyone may submit a new enquiry, nobody anonymous can read them
create policy "website submits enquiries" on public.enquiries for insert to anon, authenticated
  with check (status = 'new' and client_id is null and handled_by is null);

create policy "execs" on public.settings for all to authenticated
  using ((select public.is_exec())) with check ((select public.is_exec()));
create policy "execs" on public.invoices for all to authenticated
  using ((select public.is_exec())) with check ((select public.is_exec()));
create policy "execs" on public.expenses for all to authenticated
  using ((select public.is_exec())) with check ((select public.is_exec()));

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('invoices', 'invoices', false), ('avatars', 'avatars', true);

-- Invoice PDFs: execs can archive and read; no update/delete policy, so archived PDFs can't be replaced or removed.
create policy "execs read invoice pdfs" on storage.objects for select to authenticated
  using (bucket_id = 'invoices' and (select public.is_exec()));
create policy "execs archive invoice pdfs" on storage.objects for insert to authenticated
  with check (bucket_id = 'invoices' and (select public.is_exec()));

-- Profile photos: each person uploads into their own folder; the bucket is public-read.
create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
