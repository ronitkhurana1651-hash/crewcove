-- ============================================================================
-- CrewCove PostgreSQL Schema & Row Level Security (Supabase)
-- STATUS: UNVERIFIED DRAFT — NOT YET EXECUTED AGAINST A LIVE POSTGRES / SUPABASE INSTANCE.
-- Test thoroughly in a staging Supabase project before enabling in production.
-- Note: The current frontend runs in Demo Mode (browser localStorage) and does
-- not yet connect to Supabase.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABLES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  college text not null default '',
  degree text not null default '',
  academic_year text not null default '3rd Year',
  technical_skills text[] not null default '{}',
  non_technical_skills text[] not null default '{}',
  interests text[] not null default '{}',
  experience_level text not null default 'Intermediate'
    check (experience_level in ('Beginner', 'Intermediate', 'Advanced')),
  preferred_domains text[] not null default '{}',
  preferred_roles text[] not null default '{}',
  weekly_hours int not null default 10 check (weekly_hours between 1 and 40),
  schedules text[] not null default '{}',
  github_url text not null default '',
  linkedin_url text not null default '',
  bio text not null default '',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  description text not null,
  problem_statement text not null,
  domain text not null,
  required_tech_skills text[] not null default '{}',
  required_non_tech_skills text[] not null default '{}',
  experience_level text not null
    check (experience_level in ('Beginner', 'Intermediate', 'Advanced')),
  team_size int not null check (team_size between 2 and 10),
  weekly_commitment int not null check (weekly_commitment between 1 and 40),
  availability_requirements text[] not null default '{}',
  deadline date not null,
  collaboration_mode text not null
    check (collaboration_mode in ('Remote', 'Hybrid', 'On-Campus')),
  required_roles text[] not null default '{Contributor}',
  status text not null default 'Open' check (status in ('Open', 'Closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  role text not null,
  is_owner boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (project_id, student_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  role text not null,
  pitch text not null check (char_length(trim(pitch)) >= 10),
  status text not null default 'Pending'
    check (status in ('Pending', 'Accepted', 'Rejected')),
  created_at timestamptz not null default now(),
  unique (project_id, student_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 1),
  description text not null default '',
  assignee_id uuid not null,
  status text not null default 'To Do'
    check (status in ('To Do', 'In Progress', 'Completed')),
  priority text not null default 'Medium'
    check (priority in ('Low', 'Medium', 'High')),
  deadline date not null,
  created_at timestamptz not null default now(),
  constraint tasks_assignee_must_be_member
    foreign key (project_id, assignee_id)
    references public.project_members(project_id, student_id)
    on delete restrict
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 1),
  target_date date not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('application', 'accepted', 'rejected', 'member', 'task', 'project')),
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_projects_owner on public.projects(owner_id);
create index if not exists idx_project_members_student on public.project_members(student_id);
create index if not exists idx_applications_project on public.applications(project_id);
create index if not exists idx_applications_student on public.applications(student_id);
create index if not exists idx_tasks_project on public.tasks(project_id);
create index if not exists idx_milestones_project on public.milestones(project_id);
create index if not exists idx_notifications_user_read on public.notifications(user_id, read);

-- 2. CONCURRENCY-SAFE TRIGGERS & INVARIANTS

create or replace function public.add_owner_as_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.project_members (project_id, student_id, role, is_owner)
  values (
    new.id,
    new.owner_id,
    coalesce(new.required_roles[1], 'Project Lead'),
    true
  )
  on conflict (project_id, student_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_add_owner_as_member on public.projects;
create trigger trg_add_owner_as_member
  after insert on public.projects
  for each row execute function public.add_owner_as_member();

create or replace function public.guard_project_update()
returns trigger
language plpgsql
as $$
declare
  current_count int;
begin
  if new.owner_id <> old.owner_id then
    raise exception 'Project owner_id is immutable.';
  end if;
  select count(*) into current_count
  from public.project_members
  where project_id = new.id;
  if new.team_size < current_count then
    raise exception 'team_size (%) cannot be smaller than current member count (%).',
      new.team_size, current_count;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_project_update on public.projects;
create trigger trg_guard_project_update
  before update on public.projects
  for each row execute function public.guard_project_update();

-- Concurrency-safe team capacity enforcement using FOR UPDATE lock on parent project row
create or replace function public.check_team_capacity()
returns trigger
language plpgsql
as $$
declare
  current_count int;
  max_size int;
  proj_status text;
  proj_owner uuid;
begin
  select team_size, status, owner_id
    into max_size, proj_status, proj_owner
  from public.projects
  where id = new.project_id
  for update;

  if not found then
    raise exception 'Project not found.';
  end if;

  if new.is_owner and new.student_id <> proj_owner then
    raise exception 'Only the project owner can have is_owner = true.';
  end if;

  if not new.is_owner and proj_status <> 'Open' then
    raise exception 'Cannot add new members to a closed project.';
  end if;

  select count(*) into current_count
  from public.project_members
  where project_id = new.project_id;

  if current_count >= max_size then
    raise exception 'Team has reached maximum capacity (%).', max_size;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_team_capacity on public.project_members;
create trigger enforce_team_capacity
  before insert on public.project_members
  for each row execute function public.check_team_capacity();

create or replace function public.guard_application_update()
returns trigger
language plpgsql
as $$
begin
  if old.status <> 'Pending' then
    raise exception 'Application has already been decided (%).', old.status;
  end if;
  if new.status not in ('Accepted', 'Rejected') then
    raise exception 'Invalid application status transition to %.', new.status;
  end if;
  if new.project_id <> old.project_id
     or new.student_id <> old.student_id
     or new.role <> old.role
     or new.pitch <> old.pitch then
    raise exception 'Only application status may be updated.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_application_update on public.applications;
create trigger trg_guard_application_update
  before update on public.applications
  for each row execute function public.guard_application_update();

create or replace function public.guard_task_update()
returns trigger
language plpgsql
as $$
begin
  if new.project_id <> old.project_id then
    raise exception 'Task project_id is immutable.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_task_update on public.tasks;
create trigger trg_guard_task_update
  before update on public.tasks
  for each row execute function public.guard_task_update();

create or replace function public.guard_notification_update()
returns trigger
language plpgsql
as $$
begin
  if new.user_id <> old.user_id
     or new.type <> old.type
     or new.title <> old.title
     or new.message <> old.message then
    raise exception 'Only notification read state may be updated.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_notification_update on public.notifications;
create trigger trg_guard_notification_update
  before update on public.notifications
  for each row execute function public.guard_notification_update();

-- 3. ROW LEVEL SECURITY POLICIES (EXPLICIT PER-ACTION)
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.applications enable row level security;
alter table public.tasks enable row level security;
alter table public.milestones enable row level security;
alter table public.notifications enable row level security;

create policy "Profiles readable by authenticated users"
  on public.profiles for select to authenticated
  using (true);
create policy "Users insert own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Projects readable by all"
  on public.projects for select
  using (true);
create policy "Authenticated users create own projects"
  on public.projects for insert to authenticated
  with check (auth.uid() = owner_id);
create policy "Owners update own projects"
  on public.projects for update to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);
create policy "Owners delete own projects"
  on public.projects for delete to authenticated
  using (auth.uid() = owner_id);

create policy "Members readable by all"
  on public.project_members for select
  using (true);
create policy "Owners insert project members"
  on public.project_members for insert to authenticated
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
    and is_owner = false
  );
create policy "Owners remove non-owner members"
  on public.project_members for delete to authenticated
  using (
    is_owner = false
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

create policy "Applicants and project owners view applications"
  on public.applications for select to authenticated
  using (
    student_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );
create policy "Non-member students apply to open projects"
  on public.applications for insert to authenticated
  with check (
    student_id = auth.uid()
    and status = 'Pending'
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.status = 'Open' and p.owner_id <> auth.uid()
    )
    and not exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );
create policy "Only project owners decide pending applications"
  on public.applications for update to authenticated
  using (
    status = 'Pending'
    and student_id <> auth.uid()
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  )
  with check (
    status in ('Accepted', 'Rejected')
    and student_id <> auth.uid()
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );
create policy "Applicants withdraw own pending applications"
  on public.applications for delete to authenticated
  using (student_id = auth.uid() and status = 'Pending');

create policy "Project members view tasks"
  on public.tasks for select to authenticated
  using (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );
create policy "Project members insert tasks"
  on public.tasks for insert to authenticated
  with check (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );
create policy "Project members update tasks"
  on public.tasks for update to authenticated
  using (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );
create policy "Project members delete tasks"
  on public.tasks for delete to authenticated
  using (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );

create policy "Project members view milestones"
  on public.milestones for select to authenticated
  using (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );
create policy "Project members insert milestones"
  on public.milestones for insert to authenticated
  with check (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );
create policy "Project members update milestones"
  on public.milestones for update to authenticated
  using (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );
create policy "Project members delete milestones"
  on public.milestones for delete to authenticated
  using (
    exists (
      select 1 from public.project_members m
      where m.project_id = project_id and m.student_id = auth.uid()
    )
  );

create policy "Users view own notifications"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy "Users mark own notifications read"
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
