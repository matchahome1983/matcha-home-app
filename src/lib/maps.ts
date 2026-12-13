// Turn an address into "open in my navigation app" links.
const enc = encodeURIComponent
export const mapLinks = (address: string, lat?: number | null, lng?: number | null) => {
  const q = lat != null && lng != null ? `${lat},${lng}` : address
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${enc(q)}&travelmode=driving`,
    waze: lat != null && lng != null ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes` : `https://waze.com/ul?q=${enc(address)}&navigate=yes`,
    apple: `https://maps.apple.com/?daddr=${enc(q)}&dirflg=d`,
  }
}
