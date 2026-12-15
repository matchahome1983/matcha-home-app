// Saves a review whether your reviews table calls the author column reviewer_id or client_id.
export async function submitReview(supabase: any, r: { bookingId: string; proId: string; userId: string; rating: number; comment: string }) {
  for (const col of ['reviewer_id', 'client_id']) {
    const { error } = await supabase.from('reviews').insert({ booking_id: r.bookingId, pro_id: r.proId, [col]: r.userId, rating: r.rating, comment: r.comment })
    if (!error) return { error: null }
    const missingColumn = error.code === 'PGRST204' || error.code === '42703' || /column/i.test(error.message || '')
    if (!missingColumn) return { error }
  }
  return { error: { message: 'Could not save the review.' } }
}
