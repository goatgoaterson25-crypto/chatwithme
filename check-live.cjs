const fs = require('fs')
const SITE = 'https://chatwithme-app.pages.dev'
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '')
const cfg = read('src/config.ts')
const SUPA = (cfg.match(/SUPA_URL\s*=\s*["']([^"']+)["']/) || [])[1]
const KEY = (cfg.match(/SUPA_KEY\s*=\s*["']([^"']+)["']/) || [])[1]
let pass = 0
let fail = 0
function t(name, cond, hint) {
  if (cond) { pass++; console.log('PASS  ' + name) }
  else { fail++; console.log('FAIL  ' + name + (hint ? '\n      -> ' + hint : '')) }
}
const files = ['src/App.tsx', 'src/Auth.tsx', 'src/LabelPill.tsx', 'src/Broadcasts.tsx', 'src/Screens.tsx', 'src/common.tsx', 'src/main.tsx']
const src = {}
files.forEach((f) => { src[f] = read(f) })
const all = Object.values(src).join('\n')
const app = src['src/App.tsx']

files.forEach((f) => t('File present: ' + f, src[f].length > 100))
t('Realtime listens to ALL messages, not only the open chat', /table:\s*'messages'/.test(app) && /channel\('inbox-/.test(app))
t('Realtime listens for new conversations (sender auto-appears in Chats)', /table:\s*'conversations'/.test(app))
t('Backup refresh every few seconds so nothing is missed', /setInterval\(load, 8000\)/.test(app))
t('NEW badge', /NEW<\/span>/.test(app))
t('myHandle defined at the top of App()', /export default function App\(\)[\s\S]{0,1200}?const myHandle =/.test(app))
t('inviteLink built from myHandle', /const inviteLink = SITE \+ '\/' \+ myHandle/.test(app))
t('Copy button copies inviteLink', /navigator\.clipboard\.writeText\(inviteLink\)/.test(src['src/Screens.tsx']))
t('Send shows an error instead of vanishing', /Message not sent/.test(app))
t('Message appears only after the database confirms it', /\.insert\(\{ conversation_id: id, sender_id: me\.id, body \}\)\.select\(\)\.single\(\)/.test(app))
t('Direct chat starts through start_chat', /rpc\('start_chat'/.test(src['src/Screens.tsx']))
t('No Meta entity tags in code', !/\u3010entity/.test(all))
t('No fake users in code', !/\b(Leo|Mike|Sofia|Jay|Danny)\b/.test(all))
t('No Supabase / Termux wording in the UI', !/Supabase|Termux|git push/.test(all))
t('No email shown in the UI', !/user\.email|\.email\}/.test(all))

async function get(url, opts) {
  try { const r = await fetch(url, opts); return { s: r.status, text: await r.text() } }
  catch (e) { return { s: 0, text: String(e) } }
}
function summary(label) {
  console.log('')
  if (fail === 0) console.log('ALL PASS (' + pass + ' of ' + pass + ')' + (label ? ' ' + label : ''))
  else console.log('NOT ALL PASS: ' + pass + ' passed, ' + fail + ' failed')
  process.exit(fail ? 1 : 0)
}
async function main() {
  if (process.argv.includes('--static')) return summary('(code checks only)')
  let html = ''
  let deployed = false
  for (let i = 0; i < 18; i++) {
    const r = await get(SITE + '/?cb=' + Date.now())
    html = r.text
    const m = html.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/)
    if (m) {
      const b = await get(SITE + m[0] + '?cb=' + Date.now())
      if (b.text.includes('start_chat') && b.text.includes('public_profile')) { deployed = true; break }
    }
    if (i < 17) { console.log('      waiting for the new version to go live (' + (i + 1) + '/18)'); await new Promise((r2) => setTimeout(r2, 10000)) }
  }
  t('Live app loads (never a blank black or white screen)', html.includes('id="root"') && html.includes('chatwithme'))
  t('Newest version is live', deployed, 'Open GitHub > Actions and check the latest Deploy run is green.')
  const inv = await get(SITE + '/hailey')
  t('Invite page /hailey loads', inv.s === 200 && inv.text.includes('id="root"'))
  const H = { apikey: KEY, Authorization: 'Bearer ' + KEY }
  const st = await get(SUPA + '/auth/v1/settings', { headers: H })
  let auto = false
  try { auto = JSON.parse(st.text).mailer_autoconfirm === true } catch (e) {}
  t('Email confirmation is OFF (new friends are not stuck)', auto, 'Dashboard > Authentication > Sign In / Providers > Email > turn OFF Confirm email > Save')
  const rd = await get(SUPA + '/rest/v1/messages?select=id&limit=1', { headers: H })
  let leaked = false
  try { const j = JSON.parse(rd.text); leaked = Array.isArray(j) && j.length > 0 } catch (e) {}
  t('Private: a stranger cannot read messages', !leaked, 'Run the SQL from Step 1 again.')
  const pp = await get(SUPA + '/rest/v1/rpc/public_profile', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_handle: 'hailey' }) })
  let hp = false
  try { const j = JSON.parse(pp.text); hp = Array.isArray(j) && !!j[0] && j[0].handle === 'hailey' } catch (e) {}
  t('Hailey exists and her invite preview works', hp, 'Run the SQL from Step 1. If it still fails, run SEE PEOPLE below and check your handle.')
  summary()
}
main()
