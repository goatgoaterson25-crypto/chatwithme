import { useState, useEffect } from 'react';
import { sb } from './supabase';
import { LabelPill } from './LabelPill';
import { Broadcasts } from './Broadcasts';

type Role = 'Creator' | 'Follower' | 'Fan' | 'Subscriber' | 'Friend';
type Person = { id: string; name: string; handle: string; role: Role; from: string; bio: string; badge?: string };

const PEOPLE: Person[] = [
  { id: 'hailey', name: 'Hailey', handle: '@hailey', role: 'Creator', from: 'Creator', bio: 'Creator - Gaming + lifestyle.', badge: 'Gamer Creator' },
  { id: 'mike', name: 'Mike', handle: '@mike', role: 'Follower', from: 'Instagram', bio: 'Follower from Instagram.' },
  { id: 'danny', name: 'Danny', handle: '@danny', role: 'Fan', from: 'TikTok', bio: 'Fan from TikTok.', badge: 'Top Fan' },
  { id: 'sofia', name: 'Sofia', handle: '@sofia', role: 'Subscriber', from: 'Instagram', bio: 'Subscriber. Early access.' },
  { id: 'jay', name: 'Jay', handle: '@jay', role: 'Friend', from: 'Friend Invite', bio: 'Friend. Inner circle.' },
];

export default function App() {
  const [tab, setTab] = useState('Chats');
  const [openChat, setOpenChat] = useState<Person | null>(null);
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState<Record<string, string[]>>({ mike: ["Heyy, sorry I haven't posted in so long"], danny: ["Merry Christmas my loves"] });
  const [toast, setToast] = useState('');
  const [user, setUser] = useState<any>(null);

  // KEEP YOUR BACKEND - Supabase auth + fetch
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);

  const send = () => {
    if (!msg.trim() || !openChat) return;
    setMessages(prev => ({ ...prev, [openChat.id]: [...(prev[openChat.id] || []), msg] }));
    // Try Supabase backend if table exists, don't break if it doesn't
    sb.from('messages').insert({ sender: 'Hailey', recipient: openChat.name, text: msg }).then(() => {});
    setMsg('');
  };

  if (openChat) {
    return (
      <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:'#f8f8fa',color:'#111',fontFamily:'system-ui',display:'flex',flexDirection:'column'}}>
        <div style={{background:'white',padding:12,display:'flex',gap:12,alignItems:'center'}}><button onClick={()=>setOpenChat(null)} style={{border:0,background:'none',fontSize:22}}>←</button><b>{openChat.name}</b><LabelPill role={openChat.role} /><span style={{fontSize:12,color:'#888'}}>from {openChat.from}</span></div>
        <div style={{flex:1,padding:16,display:'flex',flexDirection:'column',gap:10}}>{(messages[openChat.id]||[]).map((m,i)=><div key={i} style={{alignSelf:'flex-end',background:'#111',color:'white',padding:'10px 14px',borderRadius:18,maxWidth:'80%'}}>{m}</div>)}</div>
        <div style={{background:'white',padding:12,display:'flex',gap:8}}><input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder={`Message ${openChat.name}...`} style={{flex:1,border:'1px solid #ddd',borderRadius:999,padding:'10px 14px',color:'#111'}} /><button onClick={send} style={{background:'#111',color:'white',border:0,borderRadius:999,padding:'10px 18px',fontWeight:700}}>Send</button></div>
      </div>
    );
  }

  return (
    <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:'#f8f8fa',color:'#111',fontFamily:'system-ui',paddingBottom:80}}>
      <div style={{background:'white',padding:14,display:'flex',justifyContent:'space-between'}}><b style={{fontSize:22}}>chatwithme</b><span>{user ? '● Online' : '🔔'}</span></div>
      {toast && <div style={{margin:12,background:'#111',color:'white',padding:10,borderRadius:12,textAlign:'center'}}>{toast}</div>}
      {tab==='Chats' && <div style={{padding:12,display:'grid',gap:10}}>{PEOPLE.map(p=><div key={p.id} onClick={()=>setOpenChat(p)} style={{background:'white',color:'#111',borderRadius:16,padding:14,display:'flex',gap:12,cursor:'pointer'}}><div style={{width:48,height:48,borderRadius:'50%',background:'#a855f7',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{p.name[0]}</div><div><div style={{display:'flex',gap:8,alignItems:'center'}}><b>{p.name}</b><LabelPill role={p.role} /></div><div style={{fontSize:13,color:'#666'}}>{p.handle} • from {p.from} • {p.bio}</div></div></div>)}</div>}
      {tab==='Broadcasts' && <div style={{padding:12}}><h2>Broadcasts</h2><Broadcasts onSend={(t)=>{setToast('Broadcast sent: '+t.slice(0,30)); setMessages(prev=>{const n={...prev}; PEOPLE.forEach(p=>{n[p.id]=[...(n[p.id]||[]), t]}); return n;});}} /></div>}
      {tab==='People' && <div style={{padding:12,display:'grid',gap:10}}>{PEOPLE.map(p=><div key={p.id} onClick={()=>setOpenChat(p)} style={{background:'white',color:'#111',borderRadius:16,padding:14}}><b>{p.name}</b> <LabelPill role={p.role} /><div style={{fontSize:13,color:'#666'}}>{p.bio}</div></div>)}</div>}
      {tab==='Profile' && <div style={{padding:12}}><div style={{background:'linear-gradient(135deg,#a855f7,#ec4899,#3b82f6)',borderRadius:20,padding:20,color:'white'}}><h2 style={{margin:0}}>Hailey ✓</h2><p>@hailey • Gamer Creator</p><LabelPill role="Creator" /></div><div style={{background:'white',color:'#111',borderRadius:16,padding:16,marginTop:12}}><b>Invite Link</b><div style={{background:'#f5f5f5',padding:10,borderRadius:10,margin:'10px 0',fontSize:14}}>https://chatwithme-app.pages.dev/hailey</div><button onClick={()=>setToast('Link copied!')} style={{background:'#111',color:'white',border:0,padding:10,borderRadius:999,flex:1}}>Copy Link</button></div></div>}
      <div style={{position:'fixed',bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:480,background:'white',display:'flex',borderTop:'1px solid #eee'}}>{(['Chats','Broadcasts','People','Profile'] as const).map(t=><button key={t} onClick={()=>setTab(t)} style={{flex:1,border:0,background:'none',padding:12,fontWeight:tab===t?800:500,color:'#111'}}>{t}</button>)}</div>
    </div>
  );
}
