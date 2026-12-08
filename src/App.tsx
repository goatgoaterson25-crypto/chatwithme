import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { sb } from './supabase'
import { Auth, Onboard } from './Auth'
import { LabelPill, LabelPicker, ALL_LABELS, SELF_LABELS } from './LabelPill'
import { Broadcasts } from './Broadcasts'
import { People, AddPerson, Invite, Profile, Legal } from './Screens'
import { SITE, RESERVED, nav, usePath, fmt, uid, shrink, I, Av, Splash } from './common'

export default function App() {
  const path = usePath()
  const parts = path.split('/').filter(Boolean)
  const first = (parts[0] || '').toLowerCase()
  const inviteHandle = first === 'join'
    ? decodeURIComponent(parts[1] || '').toLowerCase()
    : parts.length === 1 && !RESERVED.includes(first) ? decodeURIComponent(first).toLowerCase() : ''
  const [session, setSession] = useState<any>(undefined)
  const [me, setMe] = useState<any>(undefined)
  const myHandle = me && me.handle ? String(me.handle).toLowerCase() : ''
  const inviteLink = SITE + '/' + myHandle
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
    if (inviteHandle) localStorage.setItem('cwm_join', inviteHandle)
  }, [inviteHandle])
  if (first === 'privacy' || first === 'terms') return <div className="app"><Legal kind={first} /></div>
  let body
  if (session === undefined) body = <Splash />
  else if (!session) body = <Auth handle={inviteHandle} />
  else if (me === undefined) body = <Splash />
  else if (me === null) body = <Onboard session={session} onDone={loadMe} />
  else if (!me.handle) body = <Onboard session={session} existing={me} onDone={loadMe} />
  else body = <Shell me={me} parts={parts} inviteHandle={inviteHandle} reload={loadMe} myHandle={myHandle} inviteLink={inviteLink} />
  return <div className="app">{body}</div>
}

function Shell({ me, parts, inviteHandle, reload, myHandle, inviteLink }: any) {
  const first = parts[0] || ''
  useEffect(() => {
    if (parts.length === 0) {
      const j = localStorage.getItem('cwm_join')
      if (j) { localStorage.removeItem('cwm_join'); if (j !== myHandle) nav('/' + j) }
    }
  }, [])
  let view
  if (first === 'chat') view = <Conversation key={parts[1]} id={parts[1]} me={me} />
  else if (inviteHandle) view = <Invite key={inviteHandle} handle={inviteHandle} me={me} />
  else if (first === 'broadcasts') view = <Broadcasts me={me} />
  else if (first === 'people') view = <People me={me} />
  else if (first === 'add') view = <AddPerson me={me} />
  else if (first === 'me') view = <Profile me={me} reload={reload} inviteLink={inviteLink} />
  else view = <ChatList me={me} />
  const tab = first === 'broadcasts' ? 'b' : first === 'people' || first === 'add' ? 'p' : first === 'me' ? 'm' : 'c'
  return (
    <>
      <main className="main">{view}</main>
      {first !== 'chat' && (
        <nav className="nav">
          <button className={'tab' + (tab === 'c' ? ' on' : '')} onClick={() => nav('/')}><I d="chat" />Chats</button>
          <button className={'tab' + (tab === 'b' ? ' on' : '')} onClick={() => nav('/broadcasts')}><I d="cast" />Broadcasts</button>
          <button className={'tab' + (tab === 'p' ? ' on' : '')} onClick={() => nav('/people')}><I d="people" />People</button>
          <button className={'tab' + (tab === 'm' ? ' on' : '')} onClick={() => nav('/me')}><I d="user" />Profile</button>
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
      <p><b>Install chatwithme</b></p>
      {bip
        ? <p className="mut">Add it to your home screen to open it like an app.</p>
        : <p className="mut">Tap the Share button in Safari, then Add to Home Screen.</p>}
      <div className="row2">
        {bip && <button className="btn" onClick={install}>Install</button>}
        <button className="btn ghost" onClick={close}>Not now</button>
      </div>
    </div>
  )
}

function ChatList({ me }: any) {
  const [rows, setRows] = useState<any[] | null>(null)
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const load = useCallback(async () => {
    const { data: convs, error } = await sb.from('conversations').select('*').order('last_message_at', { ascending: false })
    if (error) { setErr('Could not load chats (' + (error.code || 'network') + ')'); return }
    setErr('')
    if (!convs || !convs.length) { setRows([]); return }
    const oids = convs.map((c: any) => (c.creator_id === me.id ? c.member_id : c.creator_id))
    const ids = convs.map((c: any) => c.id)
    const [pr, mr, gr]: any = await Promise.all([
      sb.from('profiles').select('id,display_name,handle,role,avatar_url').in('id', oids),
      sb.from('memberships').select('creator_id,member_id,label').or('creator_id.eq.' + me.id + ',member_id.eq.' + me.id),
      sb.from('messages').select('conversation_id,body,photo_path,created_at,sender_id').in('conversation_id', ids).order('created_at', { ascending: false }).limit(400),
    ])
    setRows(convs.map((c: any) => {
      const host = c.creator_id === me.id
      const oid = host ? c.member_id : c.creator_id
      const p = (pr.data || []).find((x: any) => x.id === oid) || {}
      const ms = (mr.data || []).find((x: any) => x.creator_id === c.creator_id && x.member_id === c.member_id)
      const last = (gr.data || []).find((m: any) => m.conversation_id === c.id)
      const seenRaw = localStorage.getItem('seen:' + c.id)
      const seen = Number(seenRaw || 0)
      const unread = last ? (last.sender_id !== me.id && +new Date(last.created_at) > seen) : (host && !seenRaw)
      let preview = host ? 'Just joined your link' : 'Say hi'
      if (last) preview = (last.sender_id === me.id ? 'You: ' : '') + (last.body || 'Photo')
      return {
        id: c.id, name: p.display_name || 'Someone', handle: p.handle || '', avatar: p.avatar_url,
        label: host && ms ? ms.label : '', text: !host && p.role === 'creator' ? 'Creator' : '',
        preview, unread, time: fmt(last ? last.created_at : c.last_message_at),
      }
    }))
  }, [me.id])
  useEffect(() => {
    load()
    const ch = sb.channel('inbox-' + me.id + '-' + uid())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => load())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversations' }, () => load())
      .subscribe()
    const t = setInterval(load, 8000)
    const v = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', v)
    return () => { sb.removeChannel(ch); clearInterval(t); document.removeEventListener('visibilitychange', v) }
  }, [load])
  const shown = (rows || []).filter((r) => !q || (r.name + ' ' + r.handle + ' ' + r.preview).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div className="head">
        <h1>Chats</h1>
        <button className="btn sm" onClick={() => nav('/add')}>+ Add Person</button>
      </div>
      <InstallCard />
      <input className="search" type="search" placeholder="Search" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <p className="err" style={{ padding: '0 20px' }}>{err}</p>}
      <div className="list">
        {rows !== null && shown.length === 0 && (
          <div className="pad center">
            <p className="mut">{q ? 'No matches.' : 'No chats yet. Share your invite link, or tap + Add Person.'}</p>
            {!q && <button className="btn" onClick={() => nav('/me')}>Get my invite link</button>}
          </div>
        )}
        {shown.map((r) => (
          <button key={r.id} className="row" onClick={() => nav('/chat/' + r.id)}>
            <Av name={r.name} url={r.avatar} />
            <span className="mid">
              <span className="nm">{r.name}{r.label ? <LabelPill label={r.label} /> : r.text ? <span className="tag">{r.text}</span> : null}</span>
              <span className={'ms' + (r.unread ? ' new' : '')}>{r.preview}</span>
            </span>
            <span className="rt"><span className="tm">{r.time}</span>{r.unread && <span className="newb">NEW</span>}</span>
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

function ReportSheet({ me, other, onClose }: any) {
  const [done, setDone] = useState(false)
  async function send(reason: string) {
    await sb.from('reports').insert({ reporter_id: me.id, reported_id: other.id, reason })
    setDone(true)
  }
  return (
    <div className="sheet" onClick={onClose}>
      <div className="sheetbox" onClick={(e) => e.stopPropagation()}>
        {done ? <p className="mut">Thanks. We will review this.</p> : (
          <>
            <div className="sec">REPORT {String(other && other.display_name ? other.display_name : '').toUpperCase()}</div>
            <div className="pick">
              {['Spam', 'Harassment', 'Fake account', 'Something else'].map((r) => (
                <button key={r} type="button" className="pill" onClick={() => send(r)}>{r}</button>
              ))}
            </div>
          </>
        )}
        <button type="button" className="btn ghost" onClick={onClose}>{done ? 'Close' : 'Cancel'}</button>
      </div>
    </div>
  )
}

function Conversation({ id, me }: any) {
  const [conv, setConv] = useState<any>(null)
  const [other, setOther] = useState<any>(null)
  const [mship, setMship] = useState<any>(null)
  const [msgs, setMsgs] = useState<any[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const [pick, setPick] = useState(false)
  const [report, setReport] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const iAmHost = conv ? conv.creator_id === me.id : false
  const loadMsgs = useCallback(async () => {
    const { data } = await sb.from('messages').select('*').eq('conversation_id', id).order('created_at').limit(300)
    if (data) setMsgs((cur) => (cur.length && cur.length === data.length && cur[cur.length - 1].id === data[data.length - 1].id ? cur : data))
  }, [id])
  useEffect(() => {
    let live = true
    ;(async () => {
      const { data: c } = await sb.from('conversations').select('*').eq('id', id).maybeSingle()
      if (!c || !live) return
      setConv(c)
      const oid = c.creator_id === me.id ? c.member_id : c.creator_id
      const { data: p } = await sb.from('profiles').select('id,display_name,handle,role,avatar_url').eq('id', oid).maybeSingle()
      if (live) setOther(p)
      const { data: m } = await sb.from('memberships').select('*').eq('creator_id', c.creator_id).eq('member_id', c.member_id).maybeSingle()
      if (live) setMship(m)
      loadMsgs()
    })()
    const ch = sb.channel('chat-' + id + '-' + uid())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'conversation_id=eq.' + id },
        (p: any) => setMsgs((cur) => (cur.some((x) => x.id === p.new.id) ? cur : [...cur, p.new])))
      .subscribe()
    const t = setInterval(loadMsgs, 5000)
    return () => { live = false; sb.removeChannel(ch); clearInterval(t) }
  }, [id])
  const toEnd = () => end.current && end.current.scrollIntoView({ block: 'end' })
  useEffect(() => {
    toEnd()
    localStorage.setItem('seen:' + id, String(Date.now()))
  }, [msgs])
  async function send(e: any) {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setErr(''); setSending(true)
    const { data, error } = await sb.from('messages').insert({ conversation_id: id, sender_id: me.id, body }).select().single()
    setSending(false)
    if (error) { console.error(error); setErr('Message not sent (' + (error.code || 'network') + '). Tap send to try again.'); return }
    setText('')
    setMsgs((cur) => (cur.some((x) => x.id === data.id) ? cur : [...cur, data]))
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
      setMsgs((cur) => (cur.some((x) => x.id === data.id) ? cur : [...cur, data]))
    } catch (er: any) {
      setErr('Photo not sent. Try again.')
    }
    setSending(false)
  }
  async function choose(l: string) {
    setPick(false)
    if (!other || !conv) return
    if (iAmHost) {
      const { error } = await sb.from('memberships').update({ label: l }).eq('creator_id', me.id).eq('member_id', other.id)
      if (!error) setMship((m: any) => ({ ...m, label: l }))
    } else {
      const { error } = await sb.rpc('set_my_label', { p_host: conv.creator_id, p_label: l })
      if (!error) setMship((m: any) => ({ ...m, label: l }))
    }
  }
  const name = other && other.display_name ? other.display_name : ''
  const canPick = !!mship && (iAmHost || SELF_LABELS.includes(mship.label))
  return (
    <>
      <div className="chead">
        <button className="ib" aria-label="Back" onClick={() => nav('/')}><I d="back" /></button>
        <Av name={name} size={40} url={other && other.avatar_url} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
          <span className="nm">{name}{iAmHost && mship ? <LabelPill label={mship.label} onClick={canPick ? () => setPick(true) : undefined} /> : null}</span>
          <span className="lock">
            <I d="lock" s={12} />Private chat
            {!iAmHost && mship ? <LabelPill label={mship.label} onClick={canPick ? () => setPick(true) : undefined} /> : null}
          </span>
        </div>
        <button className="lnk" onClick={() => setReport(true)}>Report</button>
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
      {mship && mship.blocked && <p className="err" style={{ padding: '0 16px 6px' }}>Messaging is turned off in this chat.</p>}
      {err && <p className="err" style={{ padding: '0 16px 6px' }}>{err}</p>}
      <form className="compose" onSubmit={send}>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={sendPhoto} />
        <button type="button" className="ib" style={{ background: 'var(--sf)', color: '#C5C9D6' }} aria-label="Attach photo" onClick={() => fileRef.current && fileRef.current.click()}><I d="photo" s={22} /></button>
        <input aria-label="Message" placeholder={'Message ' + name} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="ib" style={{ background: 'var(--ac)', color: '#fff' }} aria-label="Send" disabled={sending}><I d="send" s={22} /></button>
      </form>
      {pick && <LabelPicker current={mship && mship.label} options={iAmHost ? ALL_LABELS : SELF_LABELS} onPick={choose} onClose={() => setPick(false)} />}
      {report && other && <ReportSheet me={me} other={other} onClose={() => setReport(false)} />}
    </>
  )
}
