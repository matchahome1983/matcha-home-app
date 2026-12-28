// Saves the details a person typed at signup. They travel with the account (user_metadata), so this works
// even when email confirmation is on and there was no session at signup time.
export async function applyProfileFromMetadata(supabase: any, user: any, avatarUrl?: string | null) {
  const m = user?.user_metadata || {}
  if (!m.full_name) return false
  const update: Record<string, any> = {
    role: m.role === 'pro' ? 'pro' : 'client',
    full_name: m.full_name, city: m.city || null, phone: m.phone || null,
  }
  if (avatarUrl) update.avatar_url = avatarUrl
  const { error } = await supabase.from('profiles').update(update).eq('id', user.id)
  if (error) return false
  const code = String(m.referral_code || '').trim().toUpperCase()
  if (code) {
    const { data: refId } = await supabase.rpc('referrer_for_code', { p_code: code })
    if (refId && refId !== user.id) await supabase.from('profiles').update({ referred_by: refId }).eq('id', user.id)
  }
  return true
}
