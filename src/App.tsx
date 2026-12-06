import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { sb } from './supabase'

const LABELS = ['follower', 'subscriber', 'friend', 'fan']
const PLURAL: any = { follower: 'Followers', subscriber: 'Subscribers', friend: 'Friends', fan: 'Fans' }
const TYPES = ['Lifestyle', 'Musician', 'Gamer', 'Fitness', 'Comedian', 'Artist', 'Writer', 'Educator', 'Other']
const COLORS = ['#3B2F8F', '#1F5F5B', '#8A3A52', '#7A5A12', '#2F4F8F', '#5A2F8F']
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '')
const colorFor = (s: string) => COLORS[[...(s || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]
const initials = (n: string) => (n || '?').trim().split(/\s+/).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('')
const fmt = (iso: string) => {
  const d = new Date(iso), n = new Date()
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if ((+n - +d) / 864e5 < 6) return d.toLocaleDateString([], { weekday: 'short' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}
const go = (p: string) => { location.hash = p }

const P: any = {
  back: 'M15 5l-7 7 7 7',
  chat: 'M4 5h16v11H9l-5 4z',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20c0-4 4-6 8-6s8 2 8 6',
  send: 'M12 19V5M5 12l7-7 7 7',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
}
const I = ({ d, s = 24 }: any) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[d]} /></svg>
)
const Av = ({ name, size = 52 }: any) => (
  <span className="av" style={{ width: size, height: size, borderRadius: size / 2, background: colorFor(name), fontSize: size * 0.36 }}>{initials(name)}</span>
)
const Tag = ({ t }: any) => <span className="tag">{cap(t)}</span>
const Splash = () => <div className="splash"><span className="logo">Chat With Me</span></div>

function useHash() {
  const read = () => location.hash.replace(/^#/, '') || '/'
  const [h, setH] = useState(read())
  useEffect(() => {
    const f = () => setH(read())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return h
}

export default function App() {
  const [session, setSession] = useState<any>(undefined)
  const [me, setMe] = useState<any>(undefined)
  const hash = useHash()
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
    const m = hash.match(/^\/join\/(.+)$/)
    if (m) localStorage.setItem('cwm_join', decodeURIComponent(m[1]))
  }, [hash])
  let body
  if (session === undefined) body = <Splash />
  else if (!session) body = <Auth />
  else if (me === undefined) body = <Splash />
  else if (me === null) body = <Onboard session={session} onDone={loadMe} />
  else body = <Shell me={me} hash={hash} reload={loadMe} />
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
    if (role === 'creator' && !/^[a-z0-9_]{3,20}$/.test(h)) { setErr('Handle: 3–20 letters, numbers or _'); return }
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

function Shell({ me, hash, reload }: any) {
  useEffect(() => {
    if (me.role === 'member') {
      const j = localStorage.getItem('cwm_join')
      if (j && (hash === '/' || hash === '')) go('/join/' + j)
    }
  }, [])
  const parts = hash.split('/').filter(Boolean)
  let view
  if (parts[0] === 'chat') view = <Conversation key={parts[1]} id={parts[1]} me={me} />
  else if (parts[0] === 'join') view = <Invite key={parts[1]} handle={decodeURIComponent(parts[1] || '')} me={me} />
  else if (parts[0] === 'me') view = <Me me={me} reload={reload} />
  else view = <ChatList me={me} />
  return (
    <>
      <main className="main">{view}</main>
      {parts[0] !== 'chat' && (
        <nav className="nav">
          <button className={'tab' + (parts[0] !== 'me' ? ' on' : '')} onClick={() => go('/')}><I d="chat" />Chats</button>
          <button className={'tab' + (parts[0] === 'me' ? ' on' : '')} onClick={() => go('/me')}><I d="user" />Profile</button>
        </nav>
      )}
    </>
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
      sb.from('profiles').select('id,display_name,creator_type').in('id', oids),
      isC ? sb.from('memberships').select('member_id,label').eq('creator_id', me.id) : Promise.resolve({ data: [] }),
      sb.from('messages').select('conversation_id,body,created_at,sender_id').in('conversation_id', ids).order('created_at', { ascending: false }).limit(300),
    ])
    setRows(convs.map((c: any) => {
      const oid = isC ? c.member_id : c.creator_id
      const p = (pr.data || []).find((x: any) => x.id === oid)
      const last = (gr.data || []).find((m: any) => m.conversation_id === c.id)
      const label = isC ? ((mr.data || []).find((m: any) => m.member_id === oid)?.label || 'follower') : (p?.creator_type || 'Creator')
      const seen = Number(localStorage.getItem('seen:' + c.id) || 0)
      return {
        id: c.id, name: p?.display_name || 'Member', label, last,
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
      {me.role === 'creator' && (
        <div className="chips">
          {['all', ...LABELS].map((k) => <button key={k} className={'chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{k === 'all' ? 'All' : PLURAL[k]}</button>)}
        </div>
      )}
      <div className="list">
        {rows !== null && shown.length === 0 && (
          <div className="pad center">
            <p className="mut">{me.role === 'creator' ? 'No chats yet. Share your invite link and your people can message you here.' : "No chats yet. Open a creator's invite link to start chatting."}</p>
            {me.role === 'creator' && <button className="btn" onClick={() => go('/me')}>Get my invite link</button>}
          </div>
        )}
        {shown.map((r) => (
          <button key={r.id} className="row" onClick={() => go('/chat/' + r.id)}>
            <Av name={r.name} />
            <span className="mid">
              <span className="nm">{r.name}<Tag t={r.label} /></span>
              <span className={'ms' + (r.unread ? ' new' : '')}>{r.last ? (r.mine ? 'You: ' : '') + r.last.body : 'Say hi'}</span>
            </span>
            <span className="rt"><span className="tm">{r.time}</span>{r.unread && <span className="dot" />}</span>
          </button>
        ))}
      </div>
    </>
  )
}

function Conversation({ id, me }: any) {
  const [other, setOther] = useState<any>(null)
  const [label, setLabel] = useState('')
  const [msgs, setMsgs] = useState<any[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    ;(async () => {
      const { data: c } = await sb.from('conversations').select('*').eq('id', id).maybeSingle()
      if (!c || !live) return
      const oid = me.role === 'creator' ? c.member_id : c.creator_id
      const { data: p } = await sb.from('profiles').select('id,display_name,creator_type').eq('id', oid).maybeSingle()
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
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
    localStorage.setItem('seen:' + id, String(Date.now()))
  }, [msgs])
  async function send(e: any) {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true); setText('')
    const { data, error } = await sb.from('messages').insert({ conversation_id: id, sender_id: me.id, body }).select().single()
    setSending(false)
    if (error) { setText(body); return }
    setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]))
  }
  const name = other?.display_name || ''
  return (
    <>
      <div className="chead">
        <button className="ib" aria-label="Back" onClick={() => go('/')}><I d="back" /></button>
        <Av name={name} size={40} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
          <span className="nm">{name}{label && <Tag t={label} />}</span>
          <span className="lock"><I d="lock" s={12} />Private chat</span>
        </div>
      </div>
      <div className="msgs">
        {msgs.map((m, i) => {
          const prev = msgs[i - 1]
          const gap = !prev || +new Date(m.created_at) - +new Date(prev.created_at) > 36e5
          return (
            <Fragment key={m.id}>
              {gap && <div className="stamp">{new Date(m.created_at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</div>}
              <div className={'b ' + (m.sender_id === me.id ? 'out' : 'in')}>{m.body}</div>
            </Fragment>
          )
        })}
        <div ref={end} />
      </div>
      <form className="compose" onSubmit={send}>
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
    go('/chat/' + data)
  }
  if (c === undefined) return <Splash />
  if (c === null) return (
    <div className="pad">
      <p className="mut">That invite link doesn't look right.</p>
      <button className="btn ghost" onClick={() => go('/')}>Back to chats</button>
    </div>
  )
  const mine = me.id === c.id
  return (
    <div className="pad">
      <button className="ib" aria-label="Back" style={{ marginLeft: -12 }} onClick={() => go('/')}><I d="back" /></button>
      <div className="center">
        <Av name={c.display_name} size={104} />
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

function Me({ me }: any) {
  const [mem, setMem] = useState<any[]>([])
  const [copied, setCopied] = useState(false)
  const link = location.origin + location.pathname + '#/join/' + me.handle
  const load = useCallback(async () => {
    if (me.role !== 'creator') return
    const { data: ms } = await sb.from('memberships').select('member_id,label').eq('creator_id', me.id)
    if (!ms || !ms.length) { setMem([]); return }
    const { data: ps } = await sb.from('profiles').select('id,display_name').in('id', ms.map((m: any) => m.member_id))
    setMem(ms.map((m: any) => ({ ...m, name: (ps || []).find((p: any) => p.id === m.member_id)?.display_name || 'Member' })))
  }, [me.id])
  useEffect(() => { load() }, [load])
  async function setLabel(mid: string, label: string) {
    setMem((a) => a.map((m) => (m.member_id === mid ? { ...m, label } : m)))
    await sb.from('memberships').update({ label }).eq('creator_id', me.id).eq('member_id', mid)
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
        <Av name={me.display_name} size={96} />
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
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" onClick={share}>Share</button>
              <button className="btn ghost" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
            </div>
          </div>
          <div className="sec">YOUR PEOPLE</div>
          {mem.length === 0 && <p className="mut">Nobody has joined yet. Share your link.</p>}
          {mem.map((m) => (
            <div className="card" key={m.member_id}>
              <span style={{ fontWeight: 600 }}>{m.name}</span>
              <div className="pick">
                {LABELS.map((l) => <button key={l} className={'pill' + (m.label === l ? ' on' : '')} onClick={() => setLabel(m.member_id, l)}>{cap(l)}</button>)}
              </div>
            </div>
          ))}
        </>
      )}
      <button className="btn ghost" onClick={() => sb.auth.signOut()}>Sign out</button>
    </div>
  )
}
