const BACKGROUNDS = [
  { name: 'Galaxy', css: 'linear-gradient(180deg,#0f0f0f,#1a0b2e,#2d1b4e)' },
  { name: 'Ocean', css: 'linear-gradient(180deg,#0a2e3e,#0e5a6d,#06b6d4)' },
  { name: 'Sunset', css: 'linear-gradient(180deg,#1a0f1e,#7c2d12,#ec4899)' },
  { name: 'Pink Heart', css: 'linear-gradient(180deg,#2e0a1e,#7a0a3a,#ec4899)' }
];
import { useCallback, useEffect, useRef, useState } from 'react'
import { sb } from './supabase'
import { LabelPill, LabelPicker, ALL_LABELS } from './LabelPill'
import { nav, parseHandle, shrink, copyText, I, Av, Splash, Card } from './common'

function StartChat({ p, me }: any) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!p) return <p className="mut center">We could not find that person. Check the handle and try again.</p>
  if (p.id === me.id) return <p className="mut center">That is you.</p>
  async function go() {
    setBusy(true); setErr('')
    const { data, error } = await sb.rpc('start_chat', { p_handle: p.handle, p_label: me.default_label || 'follower' })
    setBusy(false)
    if (error) { setErr('Could not start the chat (' + (error.code || 'error') + ')'); return }
    localStorage.removeItem('cwm_join')
    nav('/chat/' + data)
  }
  return (
    <>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy} onClick={go}>Message {p.display_name}</button>
    </>
  )
}

export function Invite({ handle, me }: any) {
  const [p, setP] = useState<any>(undefined)
  useEffect(() => {
    sb.rpc('public_profile', { p_handle: handle }).then(({ data }) => setP(data && data[0] ? data[0] : null))
  }, [handle])
  if (p === undefined) return <Splash />
  return (
    <div className="pad">
      <button className="ib" aria-label="Back" style={{ marginLeft: -12 }} onClick={() => nav('/')}><I d="back" /></button>
      {p ? <Card p={p} /> : null}
      <StartChat p={p} me={me} />
      <p className="lock" style={{ justifyContent: 'center', marginTop: 'auto' }}><I d="lock" s={14} />Private by design. Off other platforms.</p>
    </div>
  )
}

export function AddPerson({ me }: any) {
  const [v, setV] = useState('')
  const [found, setFound] = useState<any>(undefined)
  const [err, setErr] = useState('')
  async function find(e: any) {
    e.preventDefault(); setErr(''); setFound(undefined)
    const h = parseHandle(v)
    if (!h) return
    const { data, error } = await sb.rpc('public_profile', { p_handle: h })
    if (error) { setErr('Could not look that up. Try again.'); return }
    setFound(data && data[0] ? data[0] : null)
  }
  return (
    <div className="pad">
      <button className="ib" aria-label="Back" style={{ marginLeft: -12 }} onClick={() => nav('/')}><I d="back" /></button>
      <h1>Add Person</h1>
      <form onSubmit={find} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input className="fld" placeholder="Their handle or invite link" aria-label="Handle or invite link" autoCapitalize="none" autoCorrect="off" value={v} onChange={(e) => setV(e.target.value)} />
        <button className="btn ghost">Find</button>
      </form>
      {err && <p className="err">{err}</p>}
      {found !== undefined && (
        <>
          {found ? <Card p={found} /> : null}
          <StartChat p={found} me={me} />
        </>
      )}
    </div>
  )
}

export function People({ me }: any) {
  const [rows, setRows] = useState<any[] | null>(null)
  const [q, setQ] = useState('')
  const [pick, setPick] = useState<any>(null)
  const load = useCallback(async () => {
    const { data: ms } = await sb.from('memberships').select('member_id,label,blocked').eq('creator_id', me.id)
    if (!ms || !ms.length) { setRows([]); return }
    const ids = ms.map((m: any) => m.member_id)
    const [pr, cv]: any = await Promise.all([
      sb.from('profiles').select('id,display_name,handle,avatar_url').in('id', ids),
      sb.from('conversations').select('id,member_id').eq('creator_id', me.id),
    ])
    setRows(ms.map((m: any) => {
      const p = (pr.data || []).find((x: any) => x.id === m.member_id) || {}
      const c = (cv.data || []).find((x: any) => x.member_id === m.member_id)
      return { id: m.member_id, label: m.label, blocked: m.blocked, name: p.display_name || 'Someone', handle: p.handle || '', avatar: p.avatar_url, conv: c ? c.id : '' }
    }))
  }, [me.id])
  useEffect(() => {
    load()
    const t = setInterval(load, 10000)
    return () => clearInterval(t)
  }, [load])
  async function relabel(l: string) {
    const target = pick
    setPick(null)
    if (!target) return
    setRows((a: any) => a.map((r: any) => (r.id === target.id ? { ...r, label: l } : r)))
    await sb.from('memberships').update({ label: l }).eq('creator_id', me.id).eq('member_id', target.id)
  }
  async function block(r: any) {
    setRows((a: any) => a.map((x: any) => (x.id === r.id ? { ...x, blocked: !x.blocked } : x)))
    await sb.from('memberships').update({ blocked: !r.blocked }).eq('creator_id', me.id).eq('member_id', r.id)
  }
  const shown = (rows || []).filter((r) => !q || (r.name + ' ' + r.handle).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div className="head">
        <h1>People</h1>
        <button className="btn sm" onClick={() => nav('/add')}>+ Add Person</button>
      </div>
      <input className="search" type="search" placeholder="Search" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="list">
        {rows !== null && shown.length === 0 && (
          <div className="pad center">
            <p className="mut">{q ? 'No matches.' : 'Nobody has joined your link yet.'}</p>
            {!q && <button className="btn" onClick={() => nav('/me')}>Get my invite link</button>}
          </div>
        )}
        {shown.map((r) => (
          <div key={r.id} className="row" style={{ alignItems: 'flex-start' }}>
            <Av name={r.name} url={r.avatar} />
            <span className="mid">
              <span className="nm">{r.name}{r.blocked ? ' (blocked)' : ''}</span>
              <span className="ms">@{r.handle}</span>
              <span className="pick" style={{ marginTop: 6 }}>
                <LabelPill label={r.label} onClick={() => setPick(r)} />
                {r.conv && <button className="tag tagbtn" onClick={() => nav('/chat/' + r.conv)}>Message</button>}
                <button className="tag tagbtn" onClick={() => block(r)}>{r.blocked ? 'Unblock' : 'Block'}</button>
              </span>
            </span>
          </div>
        ))}
      </div>
      {pick && <LabelPicker current={pick.label} options={ALL_LABELS} onPick={relabel} onClose={() => setPick(null)} />}
    </>
  )
}

export function Profile({ me, reload, inviteLink }: any) {
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(me.display_name || '')
  const [bio, setBio] = useState(me.bio || '')
  const fileRef = useRef<HTMLInputElement>(null)
  async function copy() {
    try { await navigator.clipboard.writeText(inviteLink); setCopied(true) } catch (e) { setCopied(await copyText(inviteLink)) }
    setTimeout(() => setCopied(false), 1800)
  }
  async function share() {
    if ((navigator as any).share) {
      try { await (navigator as any).share({ title: 'Chat with ' + me.display_name, url: inviteLink }) } catch (e) {}
    } else copy()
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
  async function save() {
    const { error } = await sb.from('profiles').update({ display_name: name.trim() || me.display_name, bio: bio.trim() || null }).eq('id', me.id)
    if (error) { setMsg('Could not save.'); return }
    setEdit(false)
    await reload()
  }
  return (
    <div className="pad">
      <div className="center">
        <div className="ring"><Av name={me.display_name} size={96} url={me.avatar_url} /></div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickAvatar} />
        <button className="pill" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()}>{busy ? 'Uploading…' : 'Change photo'}</button>
        {msg && <p className="err">{msg}</p>}
        {edit ? (
          <>
            <input className="fld" aria-label="Name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            <textarea className="fld" aria-label="Bio" maxLength={160} value={bio} onChange={(e) => setBio(e.target.value)} />
            <div className="row2" style={{ width: '100%' }}>
              <button className="btn" onClick={save}>Save</button>
              <button className="btn ghost" onClick={() => setEdit(false)}>Cancel</button>
            </div>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 26, marginTop: 8 }}>{me.display_name} <span aria-hidden="true">💙</span></h1>
            <span className="mut">@{me.handle}</span>
            {me.role === 'creator' && <span className="tag">{me.creator_type ? me.creator_type + ' ' : ''}Creator</span>}
            {me.bio && <p className="mut">{me.bio}</p>}
            <button className="lnk" onClick={() => setEdit(true)}>Edit profile</button>
          </>
        )}
      </div>
      <div className="sec">YOUR INVITE LINK</div>
      <div className="card">
        <span className="link">{inviteLink}</span>
        <div className="row2">
          <button className="btn" onClick={share}>Share</button>
          <button className="btn ghost" onClick={copy}>{copied ? 'Copied' : 'Copy Invite Link'}</button>
        </div>
      </div>
      <div className="center">
        <span>
          <button className="lnk" onClick={() => nav('/terms')}>Terms</button>
          <button className="lnk" onClick={() => nav('/privacy')}>Privacy</button>
        </span>
      </div>
      <button className="btn ghost" onClick={() => sb.auth.signOut()}>Log Out</button>
    </div>
  )
}

export function Legal({ kind }: any) {
  const email = <span className="warn">[YOUR EMAIL]</span>
  return (
    <div className="legal">
      <button className="ib" aria-label="Back" style={{ marginLeft: -12 }} onClick={() => nav('/')}><I d="back" /></button>
      {kind === 'privacy' ? (
        <>
          <h1>Privacy Policy</h1>
          <p>Last updated December 2026. chatwithme lets people message each other privately.</p>
          <h2>What we collect</h2>
          <p>Your email, your password (stored in hashed form), your name, handle, bio, profile photo, and the messages and photos you send.</p>
          <h2>How we use it</h2>
          <p>Only to run the chat service. We do not sell your data and we do not show ads.</p>
          <h2>Security</h2>
          <p>Data is encrypted in transit. Only the people in a conversation can read its messages and photos. Messages are not yet end-to-end encrypted.</p>
          <h2>Your choices</h2>
          <p>You can ask us to delete your account and data by emailing {email}.</p>
          <h2>Age</h2>
          <p>You must be at least 13 years old to use chatwithme.</p>
          <h2>Contact</h2>
          <p>{email}</p>
        </>
      ) : (
        <>
          <h1>Terms of Use</h1>
          <p>Last updated December 2026. By using chatwithme you agree to these terms.</p>
          <h2>Be respectful</h2>
          <p>No harassment, threats, hate, spam, scams, or illegal content. Never share sexual or harmful content involving minors.</p>
          <h2>Labels and blocking</h2>
          <p>People can label and block those who join their link. You are responsible for what you send.</p>
          <h2>Accounts</h2>
          <p>Keep your password safe. We may remove accounts or content that break these terms.</p>
          <h2>The service</h2>
          <p>chatwithme is provided as is, without guarantees, and may change or be interrupted.</p>
          <h2>Contact</h2>
          <p>{email}</p>
        </>
      )}
    </div>
  )
}
