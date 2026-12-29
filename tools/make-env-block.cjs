// Prints a ready-to-paste block of settings for Vercel. Run from the project folder:   node tools/make-env-block.cjs
// It makes NEW random secrets each time and prints them here only. Nothing is saved or sent anywhere.
const crypto = require('crypto')
const hex = (n) => crypto.randomBytes(n).toString('hex')
let vapid = { publicKey: 'RUN-npm-install-web-push-FIRST', privateKey: 'RUN-npm-install-web-push-FIRST' }
try { vapid = require('web-push').generateVAPIDKeys() } catch (e) { console.error('Note: web-push is not installed yet. Run   npm install web-push   then run this again.\n') }

console.log(`
=======================  COPY EVERYTHING BETWEEN THE LINES  =======================
CRON_SECRET=${hex(24)}
LEAD_WEBHOOK_SECRET=${hex(24)}
PUSH_WEBHOOK_SECRET=${hex(24)}
UNSUBSCRIBE_SECRET=${hex(24)}
NEXT_PUBLIC_VAPID_PUBLIC_KEY=${vapid.publicKey}
VAPID_PRIVATE_KEY=${vapid.privateKey}
VAPID_SUBJECT=mailto:CHANGE-ME@yourdomain.com
NEXT_PUBLIC_SITE_URL=https://matcha-home-app.vercel.app
ADMIN_EMAIL=CHANGE-ME@yourdomain.com
MAIL_FROM=Matcha Home <CHANGE-ME@yourdomain.com>
MAIL_ADDRESS=CHANGE-ME street address, city, state zip
RESEND_API_KEY=PASTE-YOUR-RESEND-KEY
===================================================================================

HOW TO USE IT
 1. Vercel > your project > Settings > Environment Variables.
 2. Click "Add Another" / paste area: paste the whole block above. Vercel fills one row per line.
 3. Replace every CHANGE-ME and PASTE-YOUR-RESEND-KEY with your real values. Delete a line you already have (for example UNSUBSCRIBE_SECRET or RESEND_API_KEY) so you do not overwrite it.
 4. Save, then Deployments > the latest one > Redeploy.

THEN, in Supabase > Database > Webhooks, use these SAME values as the header "x-webhook-secret":
   lead-welcome  -> LEAD_WEBHOOK_SECRET      push-alerts -> PUSH_WEBHOOK_SECRET
Keep this window open until you have pasted them. Close it afterwards; do not save the output in a file or chat.
`)
