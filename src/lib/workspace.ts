import type { createClient } from '@/lib/supabase/server'

export type WorkspaceRole = 'owner' | 'estimator' | 'purchasing' | 'viewer'

export type ActiveWorkspace = {
  id: string
  name: string
  slug: string
  default_itbis_rate: number
  role: WorkspaceRole
}

export async function getOrCreateActiveWorkspace(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<ActiveWorkspace | null> {
  const { data: memberships, error: memError } = await supabase
    .from('workspace_members')
    .select('workspace_id, role, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)

  if (memError) {
    return null
  }

  const workspaceId = memberships?.[0]?.workspace_id as string | undefined
  const role = (memberships?.[0]?.role as WorkspaceRole | undefined) ?? 'owner'

  if (!workspaceId) {
    const slug = `ws-${userId.replace(/-/g, '').slice(0, 8)}`
    const { data: createdWs, error: wsError } = await supabase
      .from('workspaces')
      .insert({
        name: 'Workspace principal',
        slug,
        created_by: userId,
      })
      .select('id, name, slug, default_itbis_rate')
      .single()

    if (wsError || !createdWs) {
      return null
    }

    await supabase.from('workspace_members').insert({
      workspace_id: createdWs.id,
      user_id: userId,
      role: 'owner',
    })

    return {
      id: createdWs.id,
      name: createdWs.name,
      slug: createdWs.slug,
      default_itbis_rate: Number(createdWs.default_itbis_rate ?? 18),
      role: 'owner',
    }
  }

  const { data: ws, error: wsFetchError } = await supabase
    .from('workspaces')
    .select('id, name, slug, default_itbis_rate')
    .eq('id', workspaceId)
    .single()

  if (wsFetchError || !ws) {
    return null
  }

  return {
    id: ws.id,
    name: ws.name,
    slug: ws.slug,
    default_itbis_rate: Number(ws.default_itbis_rate ?? 18),
    role,
  }
}
