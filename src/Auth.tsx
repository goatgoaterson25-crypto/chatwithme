import { useEffect, useState } from 'react'
import { sb } from './supabase'
import { RESERVED, nav, Card } from './common'

const ROLES = ['Creator', 'Fan', 'Follower', 'Subscriber', 'Friend']
const TYPES = ['Lifestyle', 'Musician', 'Gamer', 'Fitness', 'Comedian', 'Artist', 'Writer', 'Educator', 'Other']

export function Auth({ handle }: any) {
  const [mode, setMode] = useState(handle ? 'up' : 'in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [prev, setPrev] = useState<any>(null)
  useEffect(() => {
    if (!handle) return
    sb.rpc('public_profile', { p_handle: handle }).then(({ data }) => setPrev(data && data[0] ? data[0] : null))
  }, [handle])
  async function submit(e: any) {
    e.preventDefault(); setErr(''); setNote(''); setBusy(true)
    const r: any = mode === 'up'
      ? await sb.auth.signUp({ email: email.trim(), password: pw })
      : await sb.auth.signInWithPassword({ email: email.trim(), password: pw })
    setBusy(false)
    if (r.error) setErr(r.error.message)
    else if (mode === 'up' && !r.data.session) setNote('Almost there. Check your inbox to confirm your account, then log in.')
  }
  return (
    <form className="pad" onSubmit={submit} style={{ justifyContent: 'center' }}>
      <div className="center" style={{ marginBottom: 8 }}>
        <span className="logo">chatwithme</span>
        {prev
          ? <p className="mut">{prev.display_name} invited you to chat. Create an account to continue.</p>
          : <p className="mut">Private chat between creators and their people.</p>}
      </div>
      {prev && <div className="card"><Card p={prev} /></div>}
      <input className="fld" type="email" placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className="fld" type="password" placeholder="Password (6+ characters)" aria-label="Password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} required />
      {err && <p className="err">{err}</p>}
      {note && <p className="mut">{note}</p>}
      <button className="btn" disabled={busy}>{mode === 'up' ? 'Sign Up' : 'Log In'}</button>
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

export function Onboard({ session, existing, onDone }: any) {
  const inv = localStorage.getItem('cwm_join')
  const [role, setRole] = useState(inv ? 'Fan' : 'Creator')
  const [name, setName] = useState(existing ? existing.display_name || '' : '')
  const [handle, setHandle] = useState('')
  const [type, setType] = useState('Lifestyle')
  const [bio, setBio] = useState(existing ? existing.bio || '' : '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(e: any) {
    e.preventDefault(); setErr('')
    const h = handle.toLowerCase().replace(/^@/, '')
    if (!name.trim()) { setErr('Add your name'); return }
    if (!/^[a-z0-9_]{3,20}$/.test(h)) { setErr('Handle: 3 to 20 letters, numbers or _'); return }
    if (RESERVED.includes(h)) { setErr('That handle is reserved. Try another.'); return }
    setBusy(true)
    let error: any = null
    if (existing) {
      const r = await sb.from('profiles').update({ handle: h, display_name: name.trim(), bio: bio.trim() || null }).eq('id', session.user.id)
      error = r.error
    } else {
      const isC = role === 'Creator'
      const row: any = { id: session.user.id, role: isC ? 'creator' : 'member', display_name: name.trim(), handle: h, bio: bio.trim() || null }
      if (isC) row.creator_type = type
      else row.default_label = role.toLowerCase()
      const r = await sb.from('profiles').insert(row)
      error = r.error
    }
    setBusy(false)
    if (error) { setErr(/handle/i.test(error.message || '') ? 'That handle is taken' : 'Could not save (' + (error.code || 'error') + ')'); return }
    onDone()
  }
  return (
    <form className="pad" onSubmit={save}>
      <h1>Set Up Profile</h1>
      {existing && <p className="mut">Pick a handle. It becomes your personal invite link.</p>}
      <input className="fld" placeholder="Name" aria-label="Name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      <input className="fld" placeholder="Handle (for example hailey)" aria-label="Handle" autoCapitalize="none" autoCorrect="off" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} />
      {!existing && (
        <>
          <div className="sec">ROLE</div>
          <div className="pick">{ROLES.map((r) => <button type="button" key={r} className={'pill' + (role === r ? ' on' : '')} onClick={() => setRole(r)}>{r}</button>)}</div>
          {role === 'Creator' && (
            <>
              <div className="sec">CREATOR TYPE</div>
              <div className="pick">{TYPES.map((t) => <button type="button" key={t} className={'pill' + (type === t ? ' on' : '')} onClick={() => setType(t)}>{t}</button>)}</div>
            </>
          )}
        </>
      )}
      <textarea className="fld" placeholder="Bio (optional)" aria-label="Bio" maxLength={160} value={bio} onChange={(e) => setBio(e.target.value)} />
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>Continue</button>
      <button type="button" className="btn ghost" onClick={() => sb.auth.signOut()}>Log Out</button>
    </form>
  )
}
