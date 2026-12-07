import { useState } from 'react';
export function Broadcasts({ onSend }: { onSend: (t: string) => void }) {
  const [t, setT] = useState('');
  const presets = ['Sneak peek 👀', 'Early access just for you', 'Sorry I haven\'t posted — new video soon', 'Christmas message 🎄'];
  return (
    <div style={{background:'white',borderRadius:16,padding:16}}>
      <textarea value={t} onChange={e=>setT(e.target.value)} placeholder="Write a broadcast to all your fans..." style={{width:'100%',minHeight:80,borderRadius:12,border:'1px solid #ddd',padding:10,boxSizing:'border-box',color:'#111'}} />
      <div style={{display:'flex',gap:6,flexWrap:'wrap',margin:'10px 0'}}>{presets.map(p=><button key={p} onClick={()=>setT(p)} style={{border:'1px solid #ddd',background:'#f5f5f5',borderRadius:999,padding:'6px 10px',color:'#111'}}>{p}</button>)}</div>
      <button onClick={()=>{ if(t.trim()){ onSend(t); setT(''); } }} style={{width:'100%',background:'#111',color:'white',border:0,padding:12,borderRadius:999,fontWeight:700}}>Send Broadcast</button>
    </div>
  );
}
