// Saves a review. Your reviews table has BOTH reviewer_id and client_id, so we fill both.
// If a differently built database is missing one of them, it falls back to whichever exists.
export async function submitReview(supabase: any, r: { bookingId: string; proId: string; userId: string; rating: number; comment: string }) {
  const base = { booking_id: r.bookingId, pro_id: r.proId, rating: r.rating, comment: r.comment }
  const attempts: Record<string, string>[] = [
    { reviewer_id: r.userId, client_id: r.userId },
    { reviewer_id: r.userId },
    { client_id: r.userId },
  ]
  for (const who of attempts) {
    const { error } = await supabase.from('reviews').insert({ ...base, ...who })
    if (!error) return { error: null }
    const missingColumn = error.code === 'PGRST204' || error.code === '42703' || /column/i.test(error.message || '')
    if (!missingColumn) return { error }
  }
  return { error: { message: 'Could not save the review.' } }
}
