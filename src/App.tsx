import { LabelPill } from './LabelPill';
import { Broadcasts } from './Broadcasts';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { sb } from './supabase'

const LABELS = ['follower', 'subscriber', 'friend', 'fan']
const PLURAL: any = { follower: 'Followers', subscriber: 'Subscribers', friend: 'Friends', fan: 'Fans' }
const TYPES = ['Lifestyle', 'Musician', 'Gamer', 'Fitness', 'Comedian', 'Artist', 'Writer', 'Educator', 'Other']
const COLORS = ['#3B2F8F', '#1F5F5B', '#8A3A52', '#7A5A12', '#2F4F8F', '#5A2F8F']
const RESERVED = ['me', 'chat', 'join', 'privacy', 'terms', 'install', 'login', 'signup', 'api', 'admin', 'help', 'support', 'settings', 'app', 'u']
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '')
const colorFor = (s: string) => COLORS[[...(s || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]
const initials = (n: string) => (n || '?').trim().split(/\s+/).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('')
const fmt = (iso: string) => {
  const d = new Date(iso), n = new Date()
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if ((+n - +d) / 864e5 < 6) return d.toLocaleDateString([], { weekday: 'short' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}
const uid = () => (typeof crypto !== 'undefined' && (crypto as any).randomUUID ? (crypto as any).randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))
const nav = (p: string) => { history.pushState(null, '', p); dispatchEvent(new Event('navchange')) }

function usePath() {
  const [p, setP] = useState(location.pathname)
  useEffect(() => {
    const f = () => setP(location.pathname)
    addEventListener('popstate', f)
    addEventListener('navchange', f)
    return () => { removeEventListener('popstate', f); removeEventListener('navchange', f) }
  }, [])
  return p
}

async function shrink(file: File, max: number, square: boolean): Promise<Blob> {
  const url = URL.createObjectURL(file)
  const img: HTMLImageElement = await new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = url
  })
  let w = img.naturalWidth, h = img.naturalHeight
  let sx = 0, sy = 0, sw = w, sh = h
  if (square) { const m = Math.min(w, h); sx = (w - m) / 2; sy = (h - m) / 2; sw = m; sh = m; w = m; h = m }
  const k = Math.min(1, max / Math.max(w, h))
  const cw = Math.round(w * k), ch = Math.round(h * k)
  const cv = document.createElement('canvas')
  cv.width = cw
  cv.height = ch
  cv.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch)
  URL.revokeObjectURL(url)
  return await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('Could not process photo'))), 'image/jpeg', 0.78))
}

const P: any = {
  back: 'M15 5l-7 7 7 7',
  chat: 'M4 5h16v11H9l-5 4z',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20c0-4 4-6 8-6s8 2 8 6',
  send: 'M12 19V5M5 12l7-7 7 7',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  photo: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 10a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM4 18l5-5 4 4 3-3 4 4',
}
const I = ({ d, s = 24 }: any) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[d]} /></svg>
)
const Av = ({ name, size = 52, url }: any) =>
  url ? (
    <img className="av" src={url} alt="" style={{ width: size, height: size, borderRadius: size / 2, objectFit: 'cover' }} />
  ) : (
    <span className="av" style={{ width: size, height: size, borderRadius: size / 2, background: colorFor(name), fontSize: size * 0.36 }}>{initials(name)}</span>
  )
const Tag = ({ t }: any) => <span className="tag">{cap(t)}</span>
const Splash = () => <div className="splash"><span className="logo">Chat With Me</span></div>

export default function App() {
  const path = usePath()
  const parts = path.split('/').filter(Boolean)
  const first = parts[0] || ''
  const inviteHandle = first === 'join'
    ? decodeURIComponent(parts[1] || '')
    : parts.length === 1 && !RESERVED.includes(first) ? decodeURIComponent(first) : ''
  const [session, setSession] = useState<any>(undefined)
  const [me, setMe] = useState<any>(undefined)
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: l } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => l.subscription.unsubscribe()
  }, [])
  const loadMe = useCallback(async () => {
    if (!session) { setMe(undefined); return }
    const { data } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
    setMe(data || null)
  }, [session])
  useEffect(() => { loadMe() }, [loadMe])
  useEffect(() => {
    if (inviteHandle) localStorage.setItem('cwm_join', inviteHandle.toLowerCase())
  }, [inviteHandle])
  if (first === 'privacy' || first === 'terms') return <div className="app"><Legal kind={first} /></div>
  let body
  if (session === undefined) body = <Splash />
  else if (!session) body = <Auth />
  else if (me === undefined) body = <Splash />
  else if (me === null) body = <Onboard session={session} onDone={loadMe} />
  else body = <Shell me={me} parts={parts} inviteHandle={inviteHandle} reload={loadMe} />
  return <div className="app">{body}</div>
}

function Auth() {
  const [mode, setMode] = useState('up')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const inv = localStorage.getItem('cwm_join')
  async function submit(e: any) {
    e.preventDefault(); setErr(''); setNote(''); setBusy(true)
    const r: any = mode === 'up'
      ? await sb.auth.signUp({ email, password: pw })
      : await sb.auth.signInWithPassword({ email, password: pw })
    setBusy(false)
    if (r.error) setErr(r.error.message)
    else if (mode === 'up' && !r.data.session) setNote('Check your email to confirm, then sign in.')
  }
  return (
    <form className="pad" onSubmit={submit} style={{ justifyContent: 'center' }}>
      <div className="center" style={{ marginBottom: 12 }}>
        <span className="logo">Chat With Me</span>
        <p className="mut">{inv ? 'You were invited to chat with @' + inv + '. Create an account to continue.' : 'Private chat between creators and their people.'}</p>
      </div>
      <input className="fld" type="email" placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className="fld" type="password" placeholder="Password (6+ characters)" aria-label="Password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} required />
      {err && <p className="err">{err}</p>}
      {note && <p className="mut">{note}</p>}
      <button className="btn" disabled={busy}>{mode === 'up' ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="btn ghost" onClick={() => setMode(mode === 'up' ? 'in' : 'up')}>{mode === 'up' ? 'I already have an account' : 'Create a new account'}</button>
      <p className="mut center" style={{ fontSize: 12 }}>
        By continuing you agree to the
        <button type="button" className="lnk" onClick={() => nav('/terms')}>Terms</button>
        and
        <button type="button" className="lnk" onClick={() => nav('/privacy')}>Privacy Policy</button>
      </p>
    </form>
  )
}

function Onboard({ session, onDone }: any) {
  const inv = localStorage.getItem('cwm_join')
  const [role, setRole] = useState(inv ? 'member' : 'creator')
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [type, setType] = useState('Lifestyle')
  const [bio, setBio] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(e: any) {
    e.preventDefault(); setErr('')
    const h = handle.toLowerCase().replace(/^@/, '')
    if (!name.trim()) { setErr('Add your name'); return }
    if (role === 'creator') {
      if (!/^[a-z0-9_]{3,20}$/.test(h)) { setErr('Handle: 3–20 letters, numbers or _'); return }
      if (RESERVED.includes(h)) { setErr('That handle is reserved. Try another.'); return }
    }
    setBusy(true)
    const row: any = { id: session.user.id, role, display_name: name.trim() }
    if (role === 'creator') { row.handle = h; row.creator_type = type; row.bio = bio.trim() || null }
    const { error } = await sb.from('profiles').insert(row)
    setBusy(false)
    if (error) { setErr(error.code === '23505' ? 'That handle is taken' : error.message); return }
    onDone()
  }
  return (
    <form className="pad" onSubmit={save}>
      <h1>Set up</h1>
      <div className="pick">
        <button type="button" className={'pill' + (role === 'creator' ? ' on' : '')} onClick={() => setRole('creator')}>I'm a creator</button>
        <button type="button" className={'pill' + (role === 'member' ? ' on' : '')} onClick={() => setRole('member')}>I'm a follower</button>
      </div>
      <input className="fld" placeholder="Your name" aria-label="Your name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      {role === 'creator' && (
        <>
          <input className="fld" placeholder="Handle (for example haily)" aria-label="Handle" autoCapitalize="none" value={handle} onChange={(e) => setHandle(e.target.value)} />
          <div className="sec">CREATOR TYPE</div>
          <div className="pick">{TYPES.map((t) => <button type="button" key={t} className={'pill' + (type === t ? ' on' : '')} onClick={() => setType(t)}>{t}</button>)}</div>
          <textarea className="fld" placeholder="Short bio (optional)" aria-label="Bio" maxLength={160} value={bio} onChange={(e) => setBio(e.target.value)} />
        </>
      )}
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>Continue</button>
      <button type="button" className="btn ghost" onClick={() => sb.auth.signOut()}>Sign out</button>
    </form>
  )
}

function Shell({ me, parts, inviteHandle, reload }: any) {
  const first = parts[0]
  useEffect(() => {
    if (me.role === 'member' && parts.length === 0) {
      const j = localStorage.getItem('cwm_join')
      if (j) { localStorage.removeItem('cwm_join'); nav('/' + j) }
    }
  }, [])
  let view
  if (first === 'chat') view = <Conversation key={parts[1]} id={parts[1]} me={me} />
  else if (inviteHandle) view = <Invite key={inviteHandle} handle={inviteHandle} me={me} />
  else if (first === 'me') view = <Me me={me} reload={reload} />
  else view = <ChatList me={me} />
  return (
    <>
      <main className="main">{view}</main>
      {first !== 'chat' && (
        <nav className="nav">
          <button className={'tab' + (first !== 'me' ? ' on' : '')} onClick={() => nav('/')}><I d="chat" />Chats</button>
          <button className={'tab' + (first === 'me' ? ' on' : '')} onClick={() => nav('/me')}><I d="user" />Profile</button>
        </nav>
      )}
    </>
  )
}

function InstallCard() {
  const [bip, setBip] = useState<any>((window as any).__bip || null)
  const [hide, setHide] = useState(localStorage.getItem('cwm_noinstall') === '1')
  useEffect(() => {
    const f = () => setBip((window as any).__bip || null)
    addEventListener('bipready', f)
    return () => removeEventListener('bipready', f)
  }, [])
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  if (standalone || hide || (!bip && !ios)) return null
  const close = () => { localStorage.setItem('cwm_noinstall', '1'); setHide(true) }
  async function install() {
    try { bip.prompt(); await bip.userChoice } catch (e) {}
    ;(window as any).__bip = null
    setBip(null)
  }
  return (
    <div className="install">
      <p><b>Install Chat With Me</b></p>
      {bip
        ? <p className="mut">Add it to your home screen to open it like an app.</p>
        : <p className="mut">Tap the Share button in Safari, then Add to Home Screen. Notifications only work once it's installed.</p>}
      <div className="row2">
        {bip && <button className="btn" onClick={install}>Install</button>}
        <button className="btn ghost" onClick={close}>Not now</button>
      </div>
    </div>
  )
}

function ChatList({ me }: any) {
  const [rows, setRows] = useState<any[] | null>(null)
  const [f, setF] = useState('all')
  const load = useCallback(async () => {
    const { data: convs } = await sb.from('conversations').select('*').order('last_message_at', { ascending: false })
    if (!convs || !convs.length) { setRows([]); return }
    const isC = me.role === 'creator'
    const oids = convs.map((c: any) => (isC ? c.member_id : c.creator_id))
    const ids = convs.map((c: any) => c.id)
    const [pr, mr, gr]: any = await Promise.all([
      sb.from('profiles').select('id,display_name,creator_type,avatar_url').in('id', oids),
      isC ? sb.from('memberships').select('member_id,label').eq('creator_id', me.id) : Promise.resolve({ data: [] }),
      sb.from('messages').select('conversation_id,body,photo_path,created_at,sender_id').in('conversation_id', ids).order('created_at', { ascending: false }).limit(300),
    ])
    setRows(convs.map((c: any) => {
      const oid = isC ? c.member_id : c.creator_id
      const p = (pr.data || []).find((x: any) => x.id === oid)
      const last = (gr.data || []).find((m: any) => m.conversation_id === c.id)
      const label = isC ? ((mr.data || []).find((m: any) => m.member_id === oid)?.label || 'follower') : (p?.creator_type || 'Creator')
      const seen = Number(localStorage.getItem('seen:' + c.id) || 0)
      return {
        id: c.id, name: p?.display_name || 'Member', avatar: p?.avatar_url, label, last,
        mine: last?.sender_id === me.id,
        time: fmt(last?.created_at || c.last_message_at),
        unread: !!last && last.sender_id !== me.id && +new Date(last.created_at) > seen,
      }
    }))
  }, [me.id, me.role])
  useEffect(() => {
    load()
    const ch = sb.channel('inbox-' + me.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => load())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversations' }, () => load())
      .subscribe()
    return () => { sb.removeChannel(ch) }
  }, [load])
  const shown = (rows || []).filter((r) => f === 'all' || r.label === f)
  return (
    <>
      <div className="head"><h1>Chats</h1></div>
      <InstallCard />
      {me.role === 'creator' && (
        <div className="chips">
          {['all', ...LABELS].map((k) => <button key={k} className={'chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{k === 'all' ? 'All' : PLURAL[k]}</button>)}
        </div>
      )}
      <div className="list">
        {rows !== null && shown.length === 0 && (
          <div className="pad center">
            <p className="mut">{me.role === 'creator' ? 'No chats yet. Share your invite link and your people can message you here.' : "No chats yet. Open a creator's invite link to start chatting."}</p>
            {me.role === 'creator' && <button className="btn" onClick={() => nav('/me')}>Get my invite link</button>}
          </div>
        )}
        {shown.map((r) => (
          <button key={r.id} className="row" onClick={() => nav('/chat/' + r.id)}>
            <Av name={r.name} url={r.avatar} />
            <span className="mid">
              <span className="nm">{r.name}<Tag t={r.label} /></span>
              <span className={'ms' + (r.unread ? ' new' : '')}>{r.last ? (r.mine ? 'You: ' : '') + (r.last.body || 'Photo') : 'Say hi'}</span>
            </span>
            <span className="rt"><span className="tm">{r.time}</span>{r.unread && <span className="dot" />}</span>
          </button>
        ))}
      </div>
    </>
  )
}

function Photo({ path, side, onLoaded }: any) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let on = true
    sb.storage.from('chat-photos').createSignedUrl(path, 3600).then(({ data }) => { if (on && data) setSrc(data.signedUrl) })
    return () => { on = false }
  }, [path])
  if (!src) return <div className={'ph ph0 ' + side} />
  return <img className={'ph ' + side} src={src} alt="Photo" onLoad={onLoaded} onClick={() => window.open(src, '_blank')} />
}

function Conversation({ id, me }: any) {
  const [other, setOther] = useState<any>(null)
  const [label, setLabel] = useState('')
  const [msgs, setMsgs] = useState<any[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    let live = true
    ;(async () => {
      const { data: c } = await sb.from('conversations').select('*').eq('id', id).maybeSingle()
      if (!c || !live) return
      const oid = me.role === 'creator' ? c.member_id : c.creator_id
      const { data: p } = await sb.from('profiles').select('id,display_name,creator_type,avatar_url').eq('id', oid).maybeSingle()
      if (live) setOther(p)
      if (me.role === 'creator') {
        const { data: m } = await sb.from('memberships').select('label').eq('creator_id', me.id).eq('member_id', oid).maybeSingle()
        if (live) setLabel(m?.label || 'follower')
      } else if (live) setLabel(p?.creator_type || 'Creator')
      const { data: ms } = await sb.from('messages').select('*').eq('conversation_id', id).order('created_at').limit(300)
      if (live) setMsgs(ms || [])
    })()
    const ch = sb.channel('chat-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'conversation_id=eq.' + id },
        (p: any) => setMsgs((m) => (m.some((x) => x.id === p.new.id) ? m : [...m, p.new])))
      .subscribe()
    return () => { live = false; sb.removeChannel(ch) }
  }, [id])
  const toEnd = () => end.current?.scrollIntoView({ block: 'end' })
  useEffect(() => {
    toEnd()
    localStorage.setItem('seen:' + id, String(Date.now()))
  }, [msgs])
  async function send(e: any) {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setErr(''); setSending(true); setText('')
    const { data, error } = await sb.from('messages').insert({ conversation_id: id, sender_id: me.id, body }).select().single()
    setSending(false)
    if (error) { setText(body); setErr('Message not delivered.'); return }
    setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]))
  }
  async function sendPhoto(e: any) {
    const f = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!f) return
    setErr(''); setSending(true)
    try {
      const blob = await shrink(f, 1280, false)
      const path = id + '/' + uid() + '.jpg'
      const up = await sb.storage.from('chat-photos').upload(path, blob, { contentType: 'image/jpeg' })
      if (up.error) throw up.error
      const { data, error } = await sb.from('messages').insert({ conversation_id: id, sender_id: me.id, photo_path: path }).select().single()
      if (error) throw error
      setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]))
    } catch (er: any) {
      setErr('Photo not delivered.')
    }
    setSending(false)
  }
  const name = other?.display_name || ''
  return (
    <>
      <div className="chead">
        <button className="ib" aria-label="Back" onClick={() => nav('/')}><I d="back" /></button>
        <Av name={name} size={40} url={other?.avatar_url} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
          <span className="nm">{name}{label && <Tag t={label} />}</span>
          <span className="lock"><I d="lock" s={12} />Private chat</span>
        </div>
      </div>
      <div className="msgs">
        {msgs.map((m, i) => {
          const prev = msgs[i - 1]
          const gap = !prev || +new Date(m.created_at) - +new Date(prev.created_at) > 36e5
          const side = m.sender_id === me.id ? 'out' : 'in'
          return (
            <Fragment key={m.id}>
              {gap && <div className="stamp">{new Date(m.created_at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</div>}
              {m.photo_path && <Photo path={m.photo_path} side={side} onLoaded={toEnd} />}
              {m.body && <div className={'b ' + side}>{m.body}</div>}
            </Fragment>
          )
        })}
        <div ref={end} />
      </div>
      {err && <p className="err" style={{ padding: '0 16px 6px' }}>{err}</p>}
      <form className="compose" onSubmit={send}>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={sendPhoto} />
        <button type="button" className="ib" style={{ background: 'var(--sf)', color: '#C5C9D6' }} aria-label="Attach photo" onClick={() => fileRef.current?.click()}><I d="photo" s={22} /></button>
        <input aria-label="Message" placeholder={'Message ' + name} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="ib" style={{ background: 'var(--ac)', color: '#fff' }} aria-label="Send"><I d="send" s={22} /></button>
      </form>
    </>
  )
}

function Invite({ handle, me }: any) {
  const [c, setC] = useState<any>(undefined)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    sb.from('profiles').select('*').eq('handle', handle.toLowerCase()).eq('role', 'creator').maybeSingle().then(({ data }) => setC(data || null))
  }, [handle])
  async function join() {
    setBusy(true); setErr('')
    const { data, error } = await sb.rpc('join_creator', { p_handle: handle })
    setBusy(false)
    if (error) { setErr(error.message); return }
    localStorage.removeItem('cwm_join')
    nav('/chat/' + data)
  }
  if (c === undefined) return <Splash />
  if (c === null) return (
    <div className="pad">
      <p className="mut">That invite link doesn't look right.</p>
      <button className="btn ghost" onClick={() => nav('/')}>Back to chats</button>
    </div>
  )
  const mine = me.id === c.id
  return (
    <div className="pad">
      <button className="ib" aria-label="Back" style={{ marginLeft: -12 }} onClick={() => nav('/')}><I d="back" /></button>
      <div className="center">
        <Av name={c.display_name} size={104} url={c.avatar_url} />
        <h1 style={{ fontSize: 28, marginTop: 8 }}>{c.display_name}</h1>
        <span className="mut">@{c.handle}</span>
        {c.creator_type && <span className="tag">{c.creator_type} Creator</span>}
        {c.bio && <p className="mut" style={{ maxWidth: 300 }}>{c.bio}</p>}
      </div>
      {err && <p className="err">{err}</p>}
      {mine ? <p className="mut center">This is your own invite link.</p>
        : me.role === 'creator' ? <p className="mut center">Join with a follower account to message {c.display_name}.</p>
        : <button className="btn" disabled={busy} onClick={join}>Message {c.display_name}</button>}
      <p className="lock" style={{ justifyContent: 'center', marginTop: 'auto' }}><I d="lock" s={14} />Private by design. Off other platforms.</p>
    </div>
  )
}

function Me({ me, reload }: any) {
  const [mem, setMem] = useState<any[]>([])
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const link = location.origin + '/' + me.handle
  const load = useCallback(async () => {
    if (me.role !== 'creator') return
    const { data: ms } = await sb.from('memberships').select('member_id,label,blocked').eq('creator_id', me.id)
    if (!ms || !ms.length) { setMem([]); return }
    const { data: ps } = await sb.from('profiles').select('id,display_name').in('id', ms.map((m: any) => m.member_id))
    setMem(ms.map((m: any) => ({ ...m, name: (ps || []).find((p: any) => p.id === m.member_id)?.display_name || 'Member' })))
  }, [me.id])
  useEffect(() => { load() }, [load])
  async function setLabel(mid: string, label: string) {
    setMem((a) => a.map((m) => (m.member_id === mid ? { ...m, label } : m)))
    await sb.from('memberships').update({ label }).eq('creator_id', me.id).eq('member_id', mid)
  }
  async function setBlocked(mid: string, blocked: boolean) {
    setMem((a) => a.map((m) => (m.member_id === mid ? { ...m, blocked } : m)))
    await sb.from('memberships').update({ blocked }).eq('creator_id', me.id).eq('member_id', mid)
  }
  async function pickAvatar(e: any) {
    const f = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!f) return
    setBusy(true); setMsg('')
    try {
      const blob = await shrink(f, 320, true)
      const p = me.id + '/avatar.jpg'
      const up = await sb.storage.from('avatars').upload(p, blob, { contentType: 'image/jpeg', upsert: true })
      if (up.error) throw up.error
      const url = sb.storage.from('avatars').getPublicUrl(p).data.publicUrl + '?v=' + Date.now()
      const { error } = await sb.from('profiles').update({ avatar_url: url }).eq('id', me.id)
      if (error) throw error
      await reload()
    } catch (er: any) {
      setMsg('Photo upload failed. Try again.')
    }
    setBusy(false)
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch (e) {}
  }
  async function share() {
    if ((navigator as any).share) {
      try { await (navigator as any).share({ title: 'Chat with ' + me.display_name, url: link }) } catch (e) {}
    } else copy()
  }
  return (
    <div className="pad">
      <div className="center">
        <Av name={me.display_name} size={96} url={me.avatar_url} />
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickAvatar} />
        <button className="pill" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? 'Uploading…' : 'Change photo'}</button>
        {msg && <p className="err">{msg}</p>}
        <h1 style={{ fontSize: 26, marginTop: 8 }}>{me.display_name}</h1>
        {me.handle && <span className="mut">@{me.handle}</span>}
        {me.creator_type && <span className="tag">{me.creator_type} Creator</span>}
        {me.bio && <p className="mut">{me.bio}</p>}
      </div>
      {me.role === 'creator' && (
        <>
          <div className="sec">YOUR INVITE LINK</div>
          <div className="card">
            <span className="link">{link}</span>
            <div className="row2">
              <button className="btn" onClick={share}>Share</button>
              <button className="btn ghost" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
            </div>
          </div>
          <div className="sec">YOUR PEOPLE</div>
          {mem.length === 0 && <p className="mut">Nobody has joined yet. Share your link.</p>}
          {mem.map((m) => (
            <div className="card" key={m.member_id}>
              <span style={{ fontWeight: 600 }}>{m.name}{m.blocked ? ' (blocked)' : ''}</span>
              <div className="pick">
                {LABELS.map((l) => <button key={l} className={'pill' + (m.label === l ? ' on' : '')} onClick={() => setLabel(m.member_id, l)}>{cap(l)}</button>)}
                <button className="pill bad" onClick={() => setBlocked(m.member_id, !m.blocked)}>{m.blocked ? 'Unblock' : 'Block'}</button>
              </div>
            </div>
          ))}
        </>
      )}
      <div className="center">
        <span>
          <button className="lnk" onClick={() => nav('/terms')}>Terms</button>
          <button className="lnk" onClick={() => nav('/privacy')}>Privacy</button>
        </span>
      </div>
      <button className="btn ghost" onClick={() => sb.auth.signOut()}>Sign out</button>
    </div>
  )
}

function Legal({ kind }: any) {
  const email = <span className="warn">[YOUR EMAIL]</span>
  return (
    <div className="legal">
      <button className="ib" aria-label="Back" style={{ marginLeft: -12 }} onClick={() => nav('/')}><I d="back" /></button>
      {kind === 'privacy' ? (
        <>
          <h1>Privacy Policy</h1>
          <p>Last updated December 2026. Chat With Me lets creators and their followers message each other privately.</p>
          <h2>What we collect</h2>
          <p>Your email, your password (stored in hashed form by our sign-in provider), your name, handle, creator type, bio, profile photo, and the messages and photos you send.</p>
          <h2>How we use it</h2>
          <p>Only to run the chat service. We do not sell your data and we do not show ads.</p>
          <h2>Where it is stored</h2>
          <p>Your data is stored with Supabase (database, sign-in and file storage). The app is hosted by Cloudflare.</p>
          <h2>Security</h2>
          <p>Data is encrypted in transit. Only the people in a conversation can read its messages and photos. Messages are not yet end-to-end encrypted.</p>
          <h2>Your choices</h2>
          <p>You can ask us to delete your account and data by emailing {email}.</p>
          <h2>Age</h2>
          <p>You must be at least 13 years old to use Chat With Me.</p>
          <h2>Contact</h2>
          <p>{email}</p>
        </>
      ) : (
        <>
          <h1>Terms of Use</h1>
          <p>Last updated December 2026. By using Chat With Me you agree to these terms.</p>
          <h2>Be respectful</h2>
          <p>No harassment, threats, hate, spam, scams, or illegal content. Do not share content involving minors that is sexual or harmful.</p>
          <h2>Creators and followers</h2>
          <p>Creators can label and block people in their community. You are responsible for what you send.</p>
          <h2>Accounts</h2>
          <p>Keep your password safe. We may remove accounts or content that break these terms.</p>
          <h2>The service</h2>
          <p>Chat With Me is provided as is, without guarantees, and may change or be interrupted.</p>
          <h2>Contact</h2>
          <p>{email}</p>
        </>
      )}
    </div>
  )
}
