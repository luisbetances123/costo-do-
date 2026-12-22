-- Paso 2: Órdenes de cambio (aprobadas impactan presupuesto) y soporte documental / NCF

create table if not exists costo.change_orders (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references costo.projects(id) on delete cascade,
  cost_item_id uuid references costo.cost_items(id) on delete set null,
  code text not null,
  title text not null,
  currency text not null check (currency in ('DOP', 'USD')),
  delta_amount numeric(14, 2) not null check (delta_amount <> 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason text,
  created_by uuid not null,
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint change_orders_project_code_unique unique (project_id, code)
);

create index if not exists change_orders_project_currency_idx
  on costo.change_orders (project_id, currency, status);

alter table costo.cost_item_executions
  add column if not exists ncf_type text,
  add column if not exists ncf_number text,
  add column if not exists supplier_rnc text,
  add column if not exists support_url text,
  add column if not exists support_note text;

create index if not exists cost_item_executions_ncf_idx
  on costo.cost_item_executions (project_id, ncf_number)
  where ncf_number is not null;

-- Función auxiliar para aplicar/revertir delta de OC aprobada en budget_amount
create or replace function costo.apply_change_order_budget()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    -- Transición a aprobada: sumar delta a budget_amount del libro correspondiente
    if old.status <> 'approved' and new.status = 'approved' and new.cost_item_id is not null then
      update costo.cost_items
      set budget_amount = coalesce(budget_amount, amount) + new.delta_amount
      where id = new.cost_item_id
        and project_id = new.project_id
        and upper(currency) = new.currency;
    end if;

    -- Si se revierte una OC ya aprobada
    if old.status = 'approved' and new.status <> 'approved' and new.cost_item_id is not null then
      update costo.cost_items
      set budget_amount = coalesce(budget_amount, amount) - old.delta_amount
      where id = old.cost_item_id
        and project_id = old.project_id
        and upper(currency) = old.currency;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_change_orders_apply_budget on costo.change_orders;
create trigger trg_change_orders_apply_budget
after update on costo.change_orders
for each row
execute function costo.apply_change_order_budget();

-- RLS coherente con membresía del proyecto
alter table costo.change_orders enable row level security;

drop policy if exists change_orders_member_select on costo.change_orders;
create policy change_orders_member_select on costo.change_orders
  for select using (costo.is_project_member(project_id));

drop policy if exists change_orders_member_insert on costo.change_orders;
create policy change_orders_member_insert on costo.change_orders
  for insert with check (costo.is_project_member(project_id) and auth.uid() = created_by);

drop policy if exists change_orders_member_update on costo.change_orders;
create policy change_orders_member_update on costo.change_orders
  for update using (costo.is_project_member(project_id));
