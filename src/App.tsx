import { useState, useEffect } from 'react';
import { sb } from './supabase';
import { LabelPill } from './LabelPill';
import { Broadcasts } from './Broadcasts';
import { Auth } from './Auth';
export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Chats');
  const [openChat, setOpenChat] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [toast, setToast] = useState('');
  const PEOPLE = [
    { name: 'Hailey', handle: '@hailey', role: 'Creator', from: 'Creator', bio: 'Gamer Creator' },
    { name: 'Mike', handle: '@mike', role: 'Follower', from: '【entity-Instagram¦canonical_name=Instagram】', bio: 'Follower from 【entity-Instagram¦canonical_name=Instagram】' },
    { name: 'Danny', handle: '@danny', role: 'Fan', from: 'TikTok', bio: 'Fan from TikTok - Top Fan' },
    { name: 'Sofia', handle: '@sofia', role: 'Subscriber', from: '【entity-Instagram¦canonical_name=Instagram】', bio: 'Subscriber' },
    { name: 'Jay', handle: '@jay', role: 'Friend', from: 'Friend Invite', bio: 'Friend' },
  ];
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data: l } = sb.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => l.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!openChat) return;
    const load = async () => {
      const { data } = await sb.from('messages').select('*').or(`recipient.eq.${openChat.name},sender.eq.${openChat.name}`).order('created_at', { ascending: true });
      if (data) setMessages(data);
    };
    load();
    const ch = sb.channel('messages-live').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
      const m = payload.new as any;
      if (m.recipient === openChat.name || m.sender === openChat.name) setMessages(prev => [...prev, m]);
    }).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [openChat]);
  const send = async () => {
    if (!msg.trim() || !openChat) return;
    const text = msg; setMsg('');
    setMessages(prev => [...prev, { sender: 'You', text, created_at: new Date().toISOString() }]);
    const { error } = await sb.from('messages').insert({ sender: user?.user_metadata?.name || 'Hailey', recipient: openChat.name, text });
    if (error) setToast('Supabase error: ' + error.message);
  };
  if (loading) return <div style={{padding:20}}>Loading chatwithme...</div>;
  if (!user) return <Auth onDone={() => window.location.reload()} />;
  if (openChat) {
    return (
      <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:'#f8f8fa',color:'#111',fontFamily:'system-ui',display:'flex',flexDirection:'column'}}>
        <div style={{background:'white',padding:12,display:'flex',gap:10,alignItems:'center'}}><button onClick={()=>setOpenChat(null)} style={{border:0,background:'none',fontSize:22}}>←</button><b>{openChat.name}</b><LabelPill role={openChat.role} /><span style={{fontSize:12,color:'#888'}}>LIVE via Supabase</span></div>
        <div style={{flex:1,padding:16,display:'flex',flexDirection:'column',gap:10}}>{messages.map((m,i)=><div key={i} style={{alignSelf: m.sender==='You' ? 'flex-end':'flex-start',background: m.sender==='You' ? '#111':'white',color: m.sender==='You'?'white':'#111',padding:'10px 14px',borderRadius:18,maxWidth:'80%'}}>{m.text}</div>)}{messages.length===0 && <p style={{color:'#888',textAlign:'center'}}>No messages yet. Say hi 👋</p>}</div>
        <div style={{background:'white',padding:12,display:'flex',gap:8}}><input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder={`Message ${openChat.name}...`} style={{flex:1,border:'1px solid #ddd',borderRadius:999,padding:'10px 14px',color:'#111'}} /><button onClick={send} style={{background:'#111',color:'white',border:0,borderRadius:999,padding:'10px 18px',fontWeight:700}}>Send</button></div>
      </div>
    );
  }
  return (
    <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:'#f8f8fa',color:'#111',fontFamily:'system-ui',paddingBottom:80}}>
      <div style={{background:'white',padding:14,display:'flex',justifyContent:'space-between'}}><b style={{fontSize:22}}>chatwithme</b><span style={{fontSize:13}}>● {user?.user_metadata?.name || user.email} • LIVE</span></div>
      {toast && <div style={{margin:12,background:'#111',color:'white',padding:10,borderRadius:12,textAlign:'center'}}>{toast}</div>}
      {tab==='Chats' && <div style={{padding:12,display:'grid',gap:10}}>{PEOPLE.map((p:any)=><div key={p.name} onClick={()=>setOpenChat(p)} style={{background:'white',color:'#111',borderRadius:16,padding:14,display:'flex',gap:12,cursor:'pointer'}}><div style={{width:48,height:48,borderRadius:'50%',background:'#a855f7',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{p.name[0]}</div><div><div style={{display:'flex',gap:8}}><b>{p.name}</b><LabelPill role={p.role} /></div><div style={{fontSize:13,color:'#666'}}>{p.handle} • from {p.from}</div></div></div>)}</div>}
      {tab==='Broadcasts' && <div style={{padding:12}}><h2>Broadcasts 📣</h2><Broadcasts onSend={async (t)=>{ for (const p of PEOPLE) { await sb.from('messages').insert({ sender: user?.user_metadata?.name || 'Hailey', recipient: p.name, text: t }); } setToast('Broadcast sent to everyone via Supabase ✅'); }} /></div>}
      {tab==='People' && <div style={{padding:12,display:'grid',gap:10}}>{PEOPLE.map((p:any)=><div key={p.name} style={{background:'white',color:'#111',borderRadius:16,padding:14}}><b>{p.name}</b> <LabelPill role={p.role} /><div style={{fontSize:13,color:'#666'}}>{p.bio}</div></div>)}</div>}
      {tab==='Profile' && <div style={{padding:12}}><div style={{background:'linear-gradient(135deg,#a855f7,#ec4899,#3b82f6)',borderRadius:20,padding:20,color:'white'}}><h2 style={{margin:0}}>Hailey ✓</h2><p>@hailey • Gamer Creator</p><LabelPill role="Creator" /></div></div>}
      <div style={{position:'fixed',bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:480,background:'white',display:'flex',borderTop:'1px solid #eee'}}>{(['Chats','Broadcasts','People','Profile'] as const).map(t=><button key={t} onClick={()=>setTab(t)} style={{flex:1,border:0,background:'none',padding:12,fontWeight:tab===t?800:500,color:'#111'}}>{t}</button>)}</div>
    </div>
  );
}
