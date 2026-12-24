-- Fase 2 (PR 1): Proveedores y catálogo de insumos con RLS por workspace

create table if not exists costo.suppliers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references costo.workspaces(id) on delete cascade,
  name text not null,
  rnc text,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint suppliers_name_not_blank check (length(btrim(name)) > 0)
);

create index if not exists suppliers_workspace_name_idx
  on costo.suppliers (workspace_id, name);

create table if not exists costo.catalog_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references costo.workspaces(id) on delete cascade,
  preferred_supplier_id uuid references costo.suppliers(id) on delete set null,
  sku text,
  name text not null,
  chapter text,
  unit text not null default 'ud'
    check (unit in ('ud', 'm²', 'm³', 'ml', 'kg', 'gl')),
  default_unit_price numeric(14, 2) not null default 0
    check (default_unit_price >= 0),
  currency text not null default 'DOP'
    check (currency in ('DOP', 'USD')),
  itbis_rate numeric(5, 2) not null default 18.00
    check (itbis_rate >= 0 and itbis_rate <= 100),
  itbis_exempt boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint catalog_items_name_not_blank check (length(btrim(name)) > 0)
);

create index if not exists catalog_items_workspace_name_idx
  on costo.catalog_items (workspace_id, name);

alter table costo.suppliers enable row level security;
alter table costo.catalog_items enable row level security;

drop policy if exists suppliers_member_all on costo.suppliers;
create policy suppliers_member_all on costo.suppliers
  for all
  using (
    exists (
      select 1
      from costo.workspace_members wm
      where wm.workspace_id = suppliers.workspace_id
        and wm.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from costo.workspace_members wm
      where wm.workspace_id = suppliers.workspace_id
        and wm.user_id = auth.uid()
    )
  );

drop policy if exists catalog_items_member_all on costo.catalog_items;
create policy catalog_items_member_all on costo.catalog_items
  for all
  using (
    exists (
      select 1
      from costo.workspace_members wm
      where wm.workspace_id = catalog_items.workspace_id
        and wm.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from costo.workspace_members wm
      where wm.workspace_id = catalog_items.workspace_id
        and wm.user_id = auth.uid()
    )
  );
