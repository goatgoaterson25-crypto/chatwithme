import { useCallback, useEffect, useState } from 'react'
import { sb } from './supabase'
import { ALL_LABELS, labelName } from './LabelPill'

const PRESETS = [
  { t: 'Sneak peek', m: 'Sneak peek: something new is coming soon. Stay tuned!' },
  { t: 'Early access just for you', m: 'Early access just for you. I wanted you to see this first.' },
  { t: "Sorry I haven't posted - new video soon", m: "Sorry I haven't posted lately. A new video is coming soon!" },
  { t: 'Christmas message', m: 'Merry Christmas! Thank you for being here. Sending you so much love.' },
]

export function Broadcasts({ me }: any) {
  const [aud, setAud] = useState('all')
  const [people, setPeople] = useState<any[] | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const load = useCallback(async () => {
    const [ms, cv]: any = await Promise.all([
      sb.from('memberships').select('member_id,label,blocked').eq('creator_id', me.id),
      sb.from('conversations').select('id,member_id').eq('creator_id', me.id),
    ])
    const map: any = {}
    ;(cv.data || []).forEach((c: any) => { map[c.member_id] = c.id })
    setPeople((ms.data || []).filter((m: any) => !m.blocked && map[m.member_id]).map((m: any) => ({ conv: map[m.member_id], label: m.label })))
  }, [me.id])
  useEffect(() => { load() }, [load])
  const targets = (people || []).filter((p) => aud === 'all' || p.label === aud)
  async function send() {
    const body = text.trim()
    if (!body || !targets.length || busy) return
    setBusy(true); setNote('')
    const rows = targets.map((p) => ({ conversation_id: p.conv, sender_id: me.id, body }))
    const { error } = await sb.from('messages').insert(rows)
    setBusy(false)
    if (error) { setNote('Not sent (' + (error.code || 'network') + '). Try again.'); return }
    setNote('Sent to ' + rows.length + (rows.length === 1 ? ' person.' : ' people.'))
    setText('')
  }
  return (
    <div className="pad">
      <h1>Broadcasts</h1>
      <p className="mut">Send one message to everyone who joined your link.</p>
      <div className="sec">WHO GETS IT</div>
      <div className="pick">
        <button className={'pill' + (aud === 'all' ? ' on' : '')} onClick={() => setAud('all')}>Everyone</button>
        {ALL_LABELS.map((l) => <button key={l} className={'pill' + (aud === l ? ' on' : '')} onClick={() => setAud(l)}>{labelName(l)}</button>)}
      </div>
      <div className="sec">QUICK MESSAGES</div>
      <div className="pick">
        {PRESETS.map((p) => <button key={p.t} className="pill" onClick={() => setText(p.m)}>{p.t}</button>)}
      </div>
      <textarea className="fld" placeholder="Write a message" aria-label="Broadcast message" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="mut">{people === null ? 'Loading…' : 'Will send to ' + targets.length + (targets.length === 1 ? ' person.' : ' people.')}</p>
      {note && <p className="mut">{note}</p>}
      <button className="btn" disabled={busy || !text.trim() || !targets.length} onClick={send}>Send Broadcast</button>
    </div>
  )
}
