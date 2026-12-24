-- Fase 1 (PR 3): Cubicación estructurada e ITBIS configurable en cost_items

alter table costo.cost_items
  add column if not exists unit text not null default 'ud',
  add column if not exists quantity numeric(14, 3),
  add column if not exists unit_price numeric(14, 2),
  add column if not exists itbis_rate numeric(5, 2) not null default 18.00
    check (itbis_rate >= 0 and itbis_rate <= 100),
  add column if not exists itbis_exempt boolean not null default false;

create index if not exists cost_items_project_chapter_idx
  on costo.cost_items (project_id, chapter);
