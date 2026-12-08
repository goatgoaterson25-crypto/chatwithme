export const SELF_LABELS = ['follower', 'fan', 'subscriber', 'friend']
export const ALL_LABELS = ['follower', 'fan', 'subscriber', 'friend', 'top_fan', 'vip', 'moderator']
const NAMES: any = { follower: 'Follower', fan: 'Fan', subscriber: 'Subscriber', friend: 'Friend', top_fan: 'Top Fan', vip: 'VIP', moderator: 'Moderator' }
export const labelName = (l: string) => NAMES[l] || (l ? l[0].toUpperCase() + l.slice(1) : '')

export function LabelPill({ label, onClick }: any) {
  const gold = label === 'top_fan' || label === 'vip' || label === 'moderator'
  const cls = 'tag' + (gold ? ' gold' : '')
  if (onClick) {
    return (
      <button type="button" className={cls + ' tagbtn'} onClick={onClick} aria-label={'Change label, now ' + labelName(label)}>
        {labelName(label)} ▾
      </button>
    )
  }
  return <span className={cls}>{labelName(label)}</span>
}

export function LabelPicker({ current, options, onPick, onClose }: any) {
  return (
    <div className="sheet" onClick={onClose}>
      <div className="sheetbox" onClick={(e) => e.stopPropagation()}>
        <div className="sec">CHOOSE A LABEL</div>
        <div className="pick">
          {options.map((l: string) => (
            <button key={l} type="button" className={'pill' + (current === l ? ' on' : '')} onClick={() => onPick(l)}>{labelName(l)}</button>
          ))}
        </div>
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </div>
  )
}
