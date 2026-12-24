export type CostBookCurrency = 'DOP' | 'USD'

export function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function validateCostItemMutationInput(input: {
  id: string
  projectId: string
  concept: string
  currency: string
  amount: number
}): { ok: true; currency: CostBookCurrency; concept: string } | { ok: false; error: string } {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (!uuidRegex.test(input.id) || !uuidRegex.test(input.projectId)) {
    return { ok: false, error: 'Identificadores de partida o proyecto inválidos.' }
  }

  const concept = input.concept.trim()
  if (!concept || concept.length > 240) {
    return { ok: false, error: 'El concepto debe tener entre 1 y 240 caracteres.' }
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 1e13) {
    return { ok: false, error: 'El monto debe ser un número finito mayor a 0.' }
  }

  const currency = input.currency.trim().toUpperCase()
  if (currency !== 'DOP' && currency !== 'USD') {
    return { ok: false, error: 'Moneda no válida (solo DOP o USD).' }
  }

  return { ok: true, currency, concept }
}

export function buildCostItemTraceDigest(payload: Record<string, unknown>): string {
  return fnv1aHash(JSON.stringify(payload))
}
