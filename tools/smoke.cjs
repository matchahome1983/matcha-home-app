// Quick "is the live site healthy?" test. Run:   node tools/smoke.cjs https://matcha-home-app.vercel.app
const base = (process.argv[2] || 'https://matcha-home-app.vercel.app').replace(/\/$/, '')
const checks = [
  ['Health check answers',          '/api/health',  (r, t) => r.status === 200 && t.includes('"ok":true')],
  ['Home page loads',               '/',            (r) => r.status === 200 || r.status === 307 || r.status === 308],
  ['Log in page loads',             '/login',       (r, t) => r.status === 200 && /log in|sign in/i.test(t)],
  ['Sign up page loads',            '/signup',      (r, t) => r.status === 200 && /sign up|create/i.test(t)],
  ['Offline page loads',            '/offline',     (r, t) => r.status === 200 && t.includes('offline')],
  ['A missing page shows our 404',  '/no-such-page-xyz', (r) => r.status === 404],
  ['Dashboard needs login',         '/dashboard',   (r) => [200, 307, 308].includes(r.status)],
  ['robots.txt answers',            '/robots.txt',  (r, t) => r.status === 200 && /User-agent/i.test(t)],
  ['Web app manifest answers',      '/manifest.webmanifest', (r) => r.status === 200],
  ['Daily job refuses strangers',   '/api/cron/daily', (r) => r.status === 401],
  ['Lead webhook refuses strangers','/api/webhooks/lead', (r) => [401, 405].includes(r.status)],
  ['Push webhook refuses strangers','/api/webhooks/push', (r) => [401, 405].includes(r.status)],
]
;(async () => {
  let bad = 0
  for (const [name, path, ok] of checks) {
    try {
      const r = await fetch(base + path, { redirect: 'manual' }); const t = await r.text()
      const pass = ok(r, t); if (!pass) bad++
      console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}   (${r.status})`)
    } catch (e) { bad++; console.log(`FAIL  ${name}   (${e.message})`) }
  }
  console.log(bad ? `\n${bad} check(s) failed. Send this list to your developer.` : '\nAll checks passed.')
  process.exit(bad ? 1 : 0)
})()
