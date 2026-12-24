-- Fase 1: Multitenancy base (workspaces, workspace_members y enlace a projects)

create table if not exists costo.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  rnc text,
  default_itbis_rate numeric(5, 2) not null default 18.00 check (default_itbis_rate >= 0 and default_itbis_rate <= 100),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists costo.workspace_members (
  workspace_id uuid not null references costo.workspaces(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'owner' check (role in ('owner', 'estimator', 'purchasing', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index if not exists workspace_members_user_idx
  on costo.workspace_members (user_id, workspace_id);

alter table costo.projects
  add column if not exists workspace_id uuid references costo.workspaces(id) on delete restrict;

create index if not exists projects_workspace_idx
  on costo.projects (workspace_id);

-- Helpers de membresía y rol (SECURITY DEFINER con search_path fijo para evitar recursión RLS)
create or replace function costo.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = costo, public
as $$
  select exists (
    select 1
    from costo.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = auth.uid()
  );
$$;

create or replace function costo.has_workspace_role(p_workspace_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = costo, public
as $$
  select exists (
    select 1
    from costo.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = auth.uid()
      and wm.role = any(p_roles)
  );
$$;

-- RLS en workspaces y workspace_members
alter table costo.workspaces enable row level security;
alter table costo.workspace_members enable row level security;

drop policy if exists workspaces_member_select on costo.workspaces;
create policy workspaces_member_select on costo.workspaces
  for select using (costo.is_workspace_member(id) or created_by = auth.uid());

drop policy if exists workspaces_auth_insert on costo.workspaces;
create policy workspaces_auth_insert on costo.workspaces
  for insert with check (auth.uid() = created_by);

drop policy if exists workspaces_owner_update on costo.workspaces;
create policy workspaces_owner_update on costo.workspaces
  for update using (costo.has_workspace_role(id, array['owner']));

drop policy if exists workspace_members_member_select on costo.workspace_members;
create policy workspace_members_member_select on costo.workspace_members
  for select using (costo.is_workspace_member(workspace_id) or user_id = auth.uid());

drop policy if exists workspace_members_owner_insert on costo.workspace_members;
create policy workspace_members_owner_insert on costo.workspace_members
  for insert with check (
    costo.has_workspace_role(workspace_id, array['owner'])
    or (
      user_id = auth.uid()
      and exists (
        select 1 from costo.workspaces w
        where w.id = workspace_id and w.created_by = auth.uid()
      )
    )
  );

drop policy if exists workspace_members_owner_update on costo.workspace_members;
create policy workspace_members_owner_update on costo.workspace_members
  for update using (costo.has_workspace_role(workspace_id, array['owner']));

drop policy if exists workspace_members_owner_delete on costo.workspace_members;
create policy workspace_members_owner_delete on costo.workspace_members
  for delete using (costo.has_workspace_role(workspace_id, array['owner']));

-- Backfill idempotente para proyectos existentes con user_id
do $$
declare
  rec record;
  ws_id uuid;
  base_slug text;
begin
  for rec in
    select distinct user_id
    from costo.projects
    where user_id is not null and workspace_id is null
  loop
    base_slug := 'ws-' || left(replace(rec.user_id::text, '-', ''), 8);

    select wm.workspace_id into ws_id
    from costo.workspace_members wm
    where wm.user_id = rec.user_id
    order by wm.created_at asc
    limit 1;

    if ws_id is null then
      insert into costo.workspaces (name, slug, created_by)
      values ('Workspace principal', base_slug, rec.user_id)
      on conflict (slug) do update set updated_at = now()
      returning id into ws_id;

      insert into costo.workspace_members (workspace_id, user_id, role)
      values (ws_id, rec.user_id, 'owner')
      on conflict do nothing;
    end if;

    update costo.projects
    set workspace_id = ws_id
    where user_id = rec.user_id
      and workspace_id is null;
  end loop;
end;
$$;

-- Extender membresía de proyecto para incluir miembros del workspace (transición sin cortes)
create or replace function costo.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = costo, public
as $$
  select exists (
    select 1
    from costo.projects p
    where p.id = p_project_id
      and (
        p.user_id = auth.uid()
        or (p.workspace_id is not null and costo.is_workspace_member(p.workspace_id))
      )
  );
$$;
