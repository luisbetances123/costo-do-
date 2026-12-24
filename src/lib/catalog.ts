import type { createClient } from '@/lib/supabase/server'

export type CatalogUnit = 'ud' | 'm²' | 'm³' | 'ml' | 'kg' | 'gl'
export type CatalogCurrency = 'DOP' | 'USD'

export type Supplier = {
  id: string
  workspace_id: string
  name: string
  rnc: string | null
  phone: string | null
  email: string | null
  notes: string | null
}

export type CatalogItem = {
  id: string
  workspace_id: string
  preferred_supplier_id: string | null
  sku: string | null
  name: string
  chapter: string | null
  unit: CatalogUnit
  default_unit_price: number
  currency: CatalogCurrency
  itbis_rate: number
  itbis_exempt: boolean
}

type ServerSupabase = Awaited<ReturnType<typeof createClient>>

export async function listSuppliers(
  supabase: ServerSupabase,
  workspaceId: string
): Promise<Supplier[]> {
  const { data, error } = await supabase
    .from('suppliers')
    .select('id, workspace_id, name, rnc, phone, email, notes')
    .eq('workspace_id', workspaceId)
    .order('name', { ascending: true })

  if (error || !data) {
    return []
  }

  return data.map((row) => ({
    id: String(row.id),
    workspace_id: String(row.workspace_id),
    name: String(row.name),
    rnc: row.rnc ? String(row.rnc) : null,
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    notes: row.notes ? String(row.notes) : null,
  }))
}

export async function listCatalogItems(
  supabase: ServerSupabase,
  workspaceId: string
): Promise<CatalogItem[]> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select(
      'id, workspace_id, preferred_supplier_id, sku, name, chapter, unit, default_unit_price, currency, itbis_rate, itbis_exempt'
    )
    .eq('workspace_id', workspaceId)
    .order('name', { ascending: true })

  if (error || !data) {
    return []
  }

  const allowedUnits = new Set<CatalogUnit>(['ud', 'm²', 'm³', 'ml', 'kg', 'gl'])

  return data.map((row) => {
    const unitCandidate = String(row.unit ?? 'ud') as CatalogUnit
    return {
      id: String(row.id),
      workspace_id: String(row.workspace_id),
      preferred_supplier_id: row.preferred_supplier_id
        ? String(row.preferred_supplier_id)
        : null,
      sku: row.sku ? String(row.sku) : null,
      name: String(row.name),
      chapter: row.chapter ? String(row.chapter) : null,
      unit: allowedUnits.has(unitCandidate) ? unitCandidate : 'ud',
      default_unit_price: Number(row.default_unit_price ?? 0),
      currency: row.currency === 'USD' ? 'USD' : 'DOP',
      itbis_rate: Number(row.itbis_rate ?? 18),
      itbis_exempt: Boolean(row.itbis_exempt),
    }
  })
}
