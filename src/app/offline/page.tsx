export const metadata = { title: 'You are offline | Matcha Home' }

// Inline styles on purpose: this page is stored on the phone and must look right with no connection.
export default function Offline() {
  return (
    <main style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center', background: '#fafaf8', color: '#1c2b22', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 360 }}>
        <p style={{ fontSize: 40, margin: '0 0 12px' }} aria-hidden>📡</p>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: 0 }}>You are offline</h1>
        <p style={{ color: '#5f6b64', marginTop: 8, lineHeight: 1.5 }}>Matcha Home needs a connection to show your bookings. Check your signal, then try again.</p>
        <a href="/dashboard" style={{ display: 'inline-block', marginTop: 20, background: '#2f6b45', color: '#fff', fontWeight: 600, padding: '12px 24px', borderRadius: 999, textDecoration: 'none' }}>Try again</a>
      </div>
    </main>
  )
}
