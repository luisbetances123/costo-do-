'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  createCatalogItem,
  createSupplier,
  deleteCatalogItem,
  deleteSupplier,
  updateCatalogItem,
  updateSupplier,
} from '@/app/actions'
import type { CatalogItem, Supplier } from '@/lib/catalog'

type Props = {
  workspaceName: string
  defaultItbisRate: number
  suppliers: Supplier[]
  items: CatalogItem[]
}

export function CatalogManager({
  workspaceName,
  defaultItbisRate,
  suppliers,
  items,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [supplierMsg, setSupplierMsg] = useState<string | null>(null)
  const [itemMsg, setItemMsg] = useState<string | null>(null)
  const [selectedSupplierFilter, setSelectedSupplierFilter] = useState<string | null>(
    null
  )

  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)

  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s.name])),
    [suppliers]
  )

  const visibleItems = useMemo(() => {
    if (!selectedSupplierFilter) return items
    return items.filter(
      (item) => item.preferred_supplier_id === selectedSupplierFilter
    )
  }, [items, selectedSupplierFilter])

  function handleSupplierSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSupplierMsg(null)
    const form = e.currentTarget
    const formData = new FormData(form)

    startTransition(async () => {
      const res = await createSupplier(formData)
      if (res?.error) {
        setSupplierMsg(res.error)
        return
      }
      form.reset()
      setSupplierMsg('Proveedor guardado.')
      router.refresh()
    })
  }

  function handleSupplierUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSupplierMsg(null)
    const formData = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await updateSupplier(formData)
      if (res?.error) {
        setSupplierMsg(res.error)
        return
      }
      setEditingSupplierId(null)
      setSupplierMsg('Proveedor actualizado.')
      router.refresh()
    })
  }

  function handleSupplierDelete(supplier: Supplier) {
    setSupplierMsg(null)
    const confirmed = window.confirm(
      `¿Eliminar el proveedor "${supplier.name}"? Los insumos asociados quedarán sin proveedor preferido.`
    )
    if (!confirmed) return

    startTransition(async () => {
      const res = await deleteSupplier(supplier.id)
      if (res?.error) {
        setSupplierMsg(res.error)
        return
      }
      if (selectedSupplierFilter === supplier.id) {
        setSelectedSupplierFilter(null)
      }
      if (editingSupplierId === supplier.id) {
        setEditingSupplierId(null)
      }
      setSupplierMsg('Proveedor eliminado.')
      router.refresh()
    })
  }

  function handleItemSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setItemMsg(null)
    const form = e.currentTarget
    const formData = new FormData(form)

    startTransition(async () => {
      const res = await createCatalogItem(formData)
      if (res?.error) {
        setItemMsg(res.error)
        return
      }
      form.reset()
      setItemMsg('Insumo agregado al catálogo.')
      router.refresh()
    })
  }

  function handleItemUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setItemMsg(null)
    const formData = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await updateCatalogItem(formData)
      if (res?.error) {
        setItemMsg(res.error)
        return
      }
      setEditingItemId(null)
      setItemMsg('Insumo actualizado.')
      router.refresh()
    })
  }

  function handleItemDelete(item: CatalogItem) {
    setItemMsg(null)
    const confirmed = window.confirm(`¿Eliminar el insumo "${item.name}"?`)
    if (!confirmed) return

    startTransition(async () => {
      const res = await deleteCatalogItem(item.id)
      if (res?.error) {
        setItemMsg(res.error)
        return
      }
      if (editingItemId === item.id) {
        setEditingItemId(null)
      }
      setItemMsg('Insumo eliminado.')
      router.refresh()
    })
  }

  const editingSupplier = suppliers.find((s) => s.id === editingSupplierId) ?? null
  const editingItem = items.find((i) => i.id === editingItemId) ?? null

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Nuevo proveedor
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Workspace: {workspaceName} · RNC opcional (RD).
          </p>

          <form onSubmit={handleSupplierSubmit} className="mt-4 space-y-3">
            <input
              type="text"
              name="name"
              required
              placeholder="Nombre o razón social *"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                name="rnc"
                placeholder="RNC (opcional)"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="text"
                name="phone"
                placeholder="Teléfono"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <input
              type="email"
              name="email"
              placeholder="Correo electrónico"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              type="text"
              name="notes"
              placeholder="Notas (crédito, despacho, zona)"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {isPending ? 'Guardando...' : 'Guardar proveedor'}
            </button>
            {supplierMsg ? (
              <p className="text-xs text-[var(--text-secondary)]">{supplierMsg}</p>
            ) : null}
          </form>
        </section>

        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Nuevo insumo de catálogo
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            ITBIS por defecto del workspace: {defaultItbisRate}%.
          </p>

          <form onSubmit={handleItemSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                name="sku"
                placeholder="SKU / Código"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="text"
                name="name"
                required
                placeholder="Descripción del insumo *"
                className="col-span-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                name="chapter"
                placeholder="Capítulo (ej. Hormigón, Terminación)"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <select
                name="preferred_supplier_id"
                defaultValue=""
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="">Proveedor preferido (opcional)</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                name="unit"
                defaultValue="ud"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="ud">ud</option>
                <option value="m²">m²</option>
                <option value="m³">m³</option>
                <option value="ml">ml</option>
                <option value="kg">kg</option>
                <option value="gl">gl</option>
              </select>
              <input
                type="number"
                step="0.01"
                min="0"
                name="default_unit_price"
                required
                placeholder="Precio base"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <select
                name="currency"
                defaultValue="DOP"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="DOP">DOP</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  name="itbis_exempt"
                  className="rounded border-[var(--border-strong)]"
                />
                Exento de ITBIS (0%)
              </label>
              <input
                type="hidden"
                name="itbis_rate"
                value={String(defaultItbisRate)}
              />
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {isPending ? 'Guardando...' : 'Agregar insumo'}
              </button>
            </div>
            {itemMsg ? (
              <p className="text-xs text-[var(--text-secondary)]">{itemMsg}</p>
            ) : null}
          </form>
        </section>
      </div>

      {editingItem ? (
        <section className="rounded-xl border border-[var(--accent-primary)]/50 bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Editar insumo: {editingItem.name}
            </h3>
            <button
              type="button"
              onClick={() => setEditingItemId(null)}
              className="text-xs text-[var(--text-secondary)] underline"
            >
              Cancelar
            </button>
          </div>
          <form onSubmit={handleItemUpdate} className="mt-4 space-y-3">
            <input type="hidden" name="id" value={editingItem.id} />
            <input
              type="hidden"
              name="itbis_rate"
              value={String(defaultItbisRate)}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                name="sku"
                defaultValue={editingItem.sku ?? ''}
                placeholder="SKU / Código"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="text"
                name="name"
                required
                defaultValue={editingItem.name}
                placeholder="Descripción *"
                className="sm:col-span-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                name="chapter"
                defaultValue={editingItem.chapter ?? ''}
                placeholder="Capítulo"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <select
                name="preferred_supplier_id"
                defaultValue={editingItem.preferred_supplier_id ?? ''}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="">Sin proveedor preferido</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                name="unit"
                defaultValue={editingItem.unit}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="ud">ud</option>
                <option value="m²">m²</option>
                <option value="m³">m³</option>
                <option value="ml">ml</option>
                <option value="kg">kg</option>
                <option value="gl">gl</option>
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="default_unit_price"
                  required
                  defaultValue={String(editingItem.default_unit_price)}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
                <select
                  name="currency"
                  defaultValue={editingItem.currency}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value="DOP">DOP</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  name="itbis_exempt"
                  defaultChecked={editingItem.itbis_exempt}
                  className="rounded border-[var(--border-strong)]"
                />
                Exento de ITBIS (0%)
              </label>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {isPending ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Catálogo de insumos ({visibleItems.length}
            {selectedSupplierFilter ? ` de ${items.length}` : ''})
          </h2>
          {selectedSupplierFilter ? (
            <button
              type="button"
              onClick={() => setSelectedSupplierFilter(null)}
              className="rounded-lg border border-[var(--border-strong)] px-3 py-1 text-xs text-[var(--text-primary)]"
            >
              Filtro: {supplierMap.get(selectedSupplierFilter) ?? 'Proveedor'} ×
            </button>
          ) : null}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <th className="py-2 pr-4">SKU</th>
                <th className="py-2 pr-4">Insumo</th>
                <th className="py-2 pr-4">Capítulo</th>
                <th className="py-2 pr-4">Unidad</th>
                <th className="py-2 pr-4">Precio base</th>
                <th className="py-2 pr-4">ITBIS</th>
                <th className="py-2 pr-4">Proveedor</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-4 text-xs text-[var(--text-secondary)]"
                  >
                    No hay insumos que coincidan con el filtro actual.
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-[var(--border-subtle)]/60"
                  >
                    <td className="py-2.5 pr-4 font-mono text-xs text-[var(--text-secondary)]">
                      {item.sku ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)]">
                      {item.name}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                      {item.chapter ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                      {item.unit}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-primary)]">
                      {item.currency}{' '}
                      {item.default_unit_price.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[var(--text-secondary)]">
                      {item.itbis_exempt ? 'Exento (0%)' : `${item.itbis_rate}%`}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                      {item.preferred_supplier_id
                        ? supplierMap.get(item.preferred_supplier_id) ?? '—'
                        : '—'}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingItemId(item.id)}
                        className="mr-2 text-xs font-medium text-[var(--accent-primary)] underline"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleItemDelete(item)}
                        disabled={isPending}
                        className="text-xs text-red-600 underline disabled:opacity-60"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editingSupplier ? (
        <section className="rounded-xl border border-[var(--accent-primary)]/50 bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Editar proveedor: {editingSupplier.name}
            </h3>
            <button
              type="button"
              onClick={() => setEditingSupplierId(null)}
              className="text-xs text-[var(--text-secondary)] underline"
            >
              Cancelar
            </button>
          </div>
          <form onSubmit={handleSupplierUpdate} className="mt-4 space-y-3">
            <input type="hidden" name="id" value={editingSupplier.id} />
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                name="name"
                required
                defaultValue={editingSupplier.name}
                placeholder="Nombre *"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="text"
                name="rnc"
                defaultValue={editingSupplier.rnc ?? ''}
                placeholder="RNC"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="text"
                name="phone"
                defaultValue={editingSupplier.phone ?? ''}
                placeholder="Teléfono"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="email"
                name="email"
                defaultValue={editingSupplier.email ?? ''}
                placeholder="Correo"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="text"
                name="notes"
                defaultValue={editingSupplier.notes ?? ''}
                placeholder="Notas"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {isPending ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </form>
        </section>
      ) : null}

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Proveedores ({suppliers.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <th className="py-2 pr-4">Nombre</th>
                <th className="py-2 pr-4">RNC</th>
                <th className="py-2 pr-4">Teléfono</th>
                <th className="py-2 pr-4">Correo</th>
                <th className="py-2 pr-4">Notas</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-4 text-xs text-[var(--text-secondary)]"
                  >
                    Aún no hay proveedores registrados.
                  </td>
                </tr>
              ) : (
                suppliers.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-[var(--border-subtle)]/60"
                  >
                    <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)]">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSupplierFilter((prev) =>
                            prev === s.id ? null : s.id
                          )
                        }
                        className="text-left underline decoration-dotted hover:text-[var(--accent-primary)]"
                        title="Filtrar insumos por este proveedor"
                      >
                        {s.name}
                      </button>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[var(--text-secondary)]">
                      {s.rnc ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                      {s.phone ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                      {s.email ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                      {s.notes ?? '—'}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingSupplierId(s.id)}
                        className="mr-2 text-xs font-medium text-[var(--accent-primary)] underline"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSupplierDelete(s)}
                        disabled={isPending}
                        className="text-xs text-red-600 underline disabled:opacity-60"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
