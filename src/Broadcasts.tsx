export const BROADCASTS = [
  { id: 'sorry', title: "Sorry I haven't posted", text: "Heyy, sorry I haven't posted in so long 💕 Missed you, I'm back now", to: 'All' },
  { id: 'sneak', title: 'Sneak Peek', text: 'Sneak peek for you only - my next post drops Friday 👀', to: 'Fans' },
  { id: 'early', title: 'Early Access', text: 'Early access link just for my inner circle ✨', to: 'Subscribers' },
  { id: 'christmas', title: 'Merry Christmas', text: 'Merry Christmas my loves, thank you for sticking with me 🎄', to: 'All' },
  { id: 'newpost', title: 'New Post Alert', text: 'New post is live! Go show it some love 💕', to: 'Followers' },
];
export function Broadcasts({ onSend }: { onSend: (text: string) => void }) {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {BROADCASTS.map(b => (
        <div key={b.id} style={{ background: 'white', borderRadius: 16, padding: 16, boxShadow: '0 2px 10px rgba(0,0,0,.06)' }}>
          <div style={{ fontWeight: 700 }}>{b.title} <span style={{ fontSize: 11, opacity: .6 }}>• To: {b.to}</span></div>
          <div style={{ fontSize: 14, margin: '6px 0 12px' }}>{b.text}</div>
          <button onClick={() => onSend(b.text)} style={{ background: 'black', color: 'white', border: 0, padding: '8px 16px', borderRadius: 999, fontWeight: 600 }}>Send Broadcast</button>
        </div>
      ))}
    </div>
  );
}
