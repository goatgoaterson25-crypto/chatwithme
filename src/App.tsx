import { useState, useEffect } from 'react';
import { sb } from './supabase';
import { LabelPill } from './LabelPill';
import { Broadcasts } from './Broadcasts';
import { Auth } from './Auth';
const norm = (s:any) => String(s||'').trim().toLowerCase();
const BACKGROUNDS = [
  { name: 'Galaxy', css: 'linear-gradient(180deg,#0f0f0f,#1a0b2e,#2d1b4e)' },
  { name: 'Ocean', css: 'linear-gradient(180deg,#0a2e3e,#0e5a6d,#06b6d4)' },
  { name: 'Sunset', css: 'linear-gradient(180deg,#1a0f1e,#7c2d12,#ec4899)' },
  { name: 'Pink Heart', css: 'linear-gradient(180deg,#2e0a1e,#7a0a3a,#ec4899)' }
];
export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Chats');
  const [openChat, setOpenChat] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [allMessages, setAllMessages] = useState<any[]>([]);
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [people, setPeople] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Follower');
  const [setupName, setSetupName] = useState('');
  const [setupHandle, setSetupHandle] = useState('');
  const [setupRole, setSetupRole] = useState('Follower');
  const [setupBio, setSetupBio] = useState('');
  const [bgIndex, setBgIndex] = useState(0);
  const [touchX, setTouchX] = useState<number|null>(null);
  const myName = user?.user_metadata?.name || '';
  const myHandle = user?.user_metadata?.handle || myName.toLowerCase() || 'hailey';
  const myRole = user?.user_metadata?.role || 'Follower';
  const inviteLink = 'https://chatwithme-app.pages.dev/' + myHandle;
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data: l } = sb.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => l.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) return;
    const loadAll = async () => {
      const { data } = await sb.from('messages').select('*').order('created_at', { ascending: true });
      if (data) {
        setAllMessages(data);
        const senders = [...new Set(data.filter((m:any)=> norm(m.recipient)===norm(myName)).map((m:any)=> m.sender))];
        const missing = senders.filter((n:any)=> !people.some((p:any)=> norm(p.name)===norm(n))).map((n:any)=> ({ name: n, handle: '@' + String(n).toLowerCase(), role: 'Follower', from: 'Invite', bio: 'Messaged you' }));
        if (missing.length>0) setPeople(prev=> [...prev, ...missing]);
      }
    };
    loadAll();
    const ch = sb.channel('all-messages').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
      const m = payload.new as any;
      setAllMessages(prev => [...prev, m]);
      if (norm(m.recipient)===norm(myName)) {
        setPeople(prev => prev.some((p:any)=> norm(p.name)===norm(m.sender)) ? prev : [...prev, { name: m.sender, handle: '@' + String(m.sender).toLowerCase(), role: 'Follower', from: 'Invite', bio: 'Messaged you' }]);
      }
    }).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [user, myName]);
  const myMessagesFor = (otherName:string) => allMessages.filter((m:any)=> (norm(m.sender)===norm(myName) && norm(m.recipient)===norm(otherName)) || (norm(m.sender)===norm(otherName) && norm(m.recipient)===norm(myName)));
  const conversations = people.map(p => {
    const msgs = myMessagesFor(p.name);
    const last = msgs[msgs.length-1];
    return { ...p, lastText: last ? last.text : '', lastTime: last ? last.created_at : '', hasUnread: last ? norm(last.sender)!==norm(myName) : false };
  }).sort((a,b)=> String(b.lastTime).localeCompare(String(a.lastTime)));
  const send = async () => {
    if (!msg.trim() || !openChat) return;
    const text = msg; setMsg('');
    const newMsg = { sender: myName || 'You', recipient: openChat.name, text, created_at: new Date().toISOString() };
    setAllMessages(prev => [...prev, newMsg]);
    const { error } = await sb.from('messages').insert({ sender: myName || 'You', recipient: openChat.name, text });
    if (error) setToast('Send failed: ' + error.message);
  };
  const onTouchStart = (e:any) => setTouchX(e.touches[0].clientX);
  const onTouchEnd = (e:any) => {
    if (touchX===null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (dx < -50) setBgIndex((bgIndex+1)%BACKGROUNDS.length);
    if (dx > 50) setBgIndex((bgIndex-1+BACKGROUNDS.length)%BACKGROUNDS.length);
    setTouchX(null);
  };
  if (loading) return <div style={{padding:20,fontFamily:'system-ui',color:'#fff',background:'#0f0f0f'}}>Loading chatwithme...</div>;
  if (!user) return <Auth onDone={() => window.location.reload()} />;
  if (!myName) {
    return (
      <div style={{maxWidth:480,margin:'0 auto',padding:20,fontFamily:'system-ui',color:'#111',background:'#f8f8fa',minHeight:'100vh'}}>
        <h1>Set Up Your Profile</h1><p style={{color:'#666'}}>Welcome to chatwithme. Tell us who you are.</p>
        <input value={setupName} onChange={e=>setSetupName(e.target.value)} placeholder="Your name" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
        <input value={setupHandle} onChange={e=>setSetupHandle(e.target.value)} placeholder="Handle - e.g. hailey" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
        <select value={setupRole} onChange={e=>setSetupRole(e.target.value)} style={{width:'100%',padding:12,borderRadius:12,marginBottom:10}}><option>Creator</option><option>Follower</option><option>Fan</option><option>Subscriber</option><option>Friend</option><option>Top Fan</option><option>VIP</option><option>Moderator</option></select>
        <input value={setupBio} onChange={e=>setSetupBio(e.target.value)} placeholder="Bio" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
        <button onClick={async()=>{ if(!setupName.trim()) return setToast('Please enter your name'); await sb.auth.updateUser({ data: { name: setupName, handle: setupHandle, role: setupRole, bio: setupBio } }); window.location.reload(); }} style={{width:'100%',background:'#111',color:'white',border:0,padding:14,borderRadius:999,fontWeight:700}}>Save & Continue</button>
        {toast && <p style={{textAlign:'center'}}>{toast}</p>}
      </div>
    );
  }
  if (openChat) {
    const msgs = myMessagesFor(openChat.name);
    const bg = BACKGROUNDS[bgIndex];
    return (
      <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:bg.css,color:'white',fontFamily:'system-ui',display:'flex',flexDirection:'column'}} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div style={{padding:12,display:'flex',gap:10,alignItems:'center',background:'rgba(0,0,0,0.3)',backdropFilter:'blur(12px)'}}><button onClick={()=>setOpenChat(null)} style={{border:0,background:'none',fontSize:22,color:'white'}}>←</button><div style={{width:36,height:36,borderRadius:'50%',background:'linear-gradient(135deg,#3b82f6,#06b6d4)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{openChat.name[0]}</div><div><b>{openChat.name}</b><div style={{fontSize:11,color:'#ccc'}}>{bg.name} • Swipe to change background</div></div></div>
        <div style={{flex:1,padding:16,display:'flex',flexDirection:'column',gap:10}}>{msgs.map((m,i)=>{
          const mine = norm(m.sender)===norm(myName);
          return <div key={i} style={{alignSelf: mine ? 'flex-end':'flex-start',background: mine ? 'rgba(168,85,247,0.55)' : 'rgba(255,255,255,0.25)',backdropFilter:'blur(12px)',border:'1px solid rgba(255,255,255,0.5)',boxShadow:'0 8px 32px rgba(0,0,0,0.2)',color:'white',padding:'10px 14px',borderRadius:18,maxWidth:'80%'}}>{m.text}</div>;
        })}{msgs.length===0 && <p style={{color:'rgba(255,255,255,0.7)',textAlign:'center'}}>No messages yet. Say hi • Swipe left/right to change background</p>}</div>
        <div style={{padding:12,display:'flex',gap:8,background:'rgba(0,0,0,0.3)',backdropFilter:'blur(12px)'}}><input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder={'Message ' + openChat.name + '...'} style={{flex:1,border:'1px solid rgba(255,255,255,0.3)',borderRadius:999,padding:'10px 14px',color:'white',background:'rgba(255,255,255,0.15)'}} /><button onClick={send} style={{background:'#a855f7',color:'white',border:0,borderRadius:'50%',width:44,height:44,fontWeight:700}}>↑</button></div>
      </div>
    );
  }
  const filtered = conversations.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:'#0f0f0f',color:'white',fontFamily:'system-ui',paddingBottom:80}}>
      <div style={{padding:14,display:'flex',justifyContent:'space-between',alignItems:'center'}}><b style={{fontSize:22}}>chatwithme</b><span style={{fontSize:14}}>{myName}</span></div>
      {toast && <div style={{margin:12,background:'#a855f7',color:'white',padding:10,borderRadius:12,textAlign:'center'}}>{toast}</div>}
      {tab==='Chats' && <div style={{padding:12,display:'grid',gap:10}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><h1 style={{margin:0,fontSize:28}}>Chats</h1><button onClick={()=>setTab('People')} style={{background:'#a855f7',color:'white',border:0,padding:'8px 16px',borderRadius:999,fontWeight:700}}>+ Add Person</button></div><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #333',boxSizing:'border-box',color:'white',background:'#1a1a1a'}} />{filtered.length===0 && <div style={{background:'#1a1a1a',borderRadius:16,padding:20,textAlign:'center',color:'#aaa'}}>No conversations yet. Share your invite link to get your first real message.</div>}{filtered.map((p:any)=><div key={p.name} onClick={()=>setOpenChat(p)} style={{background:'#1a1a1a',color:'white',borderRadius:16,padding:14,display:'flex',gap:12,cursor:'pointer'}}><div style={{width:48,height:48,borderRadius:'50%',background:'linear-gradient(135deg,#3b82f6,#06b6d4)',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{p.name[0]}</div><div style={{flex:1}}><div style={{display:'flex',gap:8,alignItems:'center'}}><b>{p.name}</b><LabelPill role={p.role} />{p.hasUnread && <span style={{background:'#ef4444',color:'white',fontSize:11,padding:'2px 8px',borderRadius:999}}>NEW</span>}</div><div style={{fontSize:13,color:'#aaa'}}>{p.handle} • from {p.from}</div><div style={{fontSize:13,color: p.hasUnread ? 'white' : '#888'}}>{p.lastText || 'No messages yet'}</div></div></div>)}</div>}
      {tab==='Broadcasts' && <div style={{padding:12}}><h2 style={{marginTop:0}}>Broadcasts</h2><Broadcasts onSend={async (t)=>{ for (const p of people) { await sb.from('messages').insert({ sender: myName, recipient: p.name, text: t }); } setToast('Broadcast sent to everyone'); }} /></div>}
      {tab==='People' && <div style={{padding:12,display:'grid',gap:10}}><button onClick={()=>setShowAdd(!showAdd)} style={{background:'#a855f7',color:'white',border:0,padding:12,borderRadius:999,fontWeight:700}}>{showAdd ? 'Close' : '+ Add Person'}</button>{showAdd && <div style={{background:'#1a1a1a',borderRadius:16,padding:14}}><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Name" style={{width:'100%',padding:10,borderRadius:10,border:'1px solid #333',marginBottom:8,boxSizing:'border-box',color:'white',background:'#0f0f0f'}} /><select value={newRole} onChange={e=>setNewRole(e.target.value)} style={{width:'100%',padding:10,borderRadius:10,marginBottom:8,background:'#0f0f0f',color:'white'}}><option>Creator</option><option>Follower</option><option>Fan</option><option>Subscriber</option><option>Friend</option><option>Top Fan</option><option>VIP</option><option>Moderator</option></select><button onClick={()=>{ if(!newName.trim()) return; setPeople([...people, { name: newName, handle: '@' + newName.toLowerCase(), role: newRole, from: 'Invite', bio: newRole }]); setNewName(''); setShowAdd(false); }} style={{width:'100%',background:'#a855f7',color:'white',border:0,padding:10,borderRadius:999}}>Add</button></div>}{people.length===0 && <div style={{background:'#1a1a1a',borderRadius:16,padding:20,textAlign:'center',color:'#aaa'}}>No real users yet. Share your invite link.</div>}{people.map((p:any)=><div key={p.name} style={{background:'#1a1a1a',color:'white',borderRadius:16,padding:14}}><b>{p.name}</b> <LabelPill role={p.role} /><div style={{fontSize:13,color:'#aaa'}}>{p.bio}</div><div style={{marginTop:8}}><span style={{fontSize:12,color:'#aaa'}}>Change label: </span><select value={p.role} onChange={(e)=>{ setPeople(people.map(x=> x.name===p.name ? {...x, role: e.target.value} : x)); }} style={{padding:6,borderRadius:999,border:'1px solid #333',background:'#0f0f0f',color:'white'}}><option>Follower</option><option>Fan</option><option>Subscriber</option><option>Friend</option><option>Top Fan</option><option>VIP</option><option>Moderator</option><option>Creator</option></select></div></div>)}</div>}
      {tab==='Profile' && <div style={{padding:12,background:'#0f0f0f',minHeight:'100vh'}}><div style={{display:'flex',flexDirection:'column',alignItems:'center',padding:'24px 0 12px'}}><div style={{width:110,height:110,borderRadius:'50%',padding:4,background:'linear-gradient(135deg,#3b82f6,#06b6d4,#22c55e)'}}><div style={{width:'100%',height:'100%',borderRadius:'50%',background:'#1a1a1a',display:'flex',alignItems:'center',justifyContent:'center',fontSize:48,fontWeight:800,color:'white',border:'3px solid #0f0f0f'}}>{myName ? myName[0] : 'H'}</div></div><h2 style={{margin:'12px 0 4px',color:'white',fontSize:22,fontWeight:800,textAlign:'center'}}>{myName} 💙</h2><p style={{margin:0,color:'#aaa',fontSize:14}}>@{myHandle} • {myRole}</p><button style={{marginTop:14,background:'white',color:'black',border:0,padding:'8px 20px',borderRadius:999,fontWeight:700,fontSize:14}}>▶ View Stories</button></div><div style={{background:'#1a1a1a',color:'white',borderRadius:16,padding:16,marginTop:12}}><b>Invite Link</b><div style={{background:'#0f0f0f',padding:10,borderRadius:10,margin:'10px 0',fontSize:14}}>{inviteLink}</div><button onClick={async()=>{ try{ await navigator.clipboard.writeText(inviteLink); }catch(e){} setToast('Link copied! Share it'); }} style={{background:'#a855f7',color:'white',border:0,padding:10,borderRadius:999,width:'100%'}}>Copy Invite Link</button></div><button onClick={async()=>{ await sb.auth.signOut(); window.location.reload(); }} style={{width:'100%',background:'#1a1a1a',color:'white',border:'1px solid #333',padding:12,borderRadius:999,marginTop:12,fontWeight:700}}>Log Out</button></div>}
      <div style={{position:'fixed',bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:480,background:'#1a1a1a',display:'flex',borderTop:'1px solid #333'}}>{(['Chats','Broadcasts','People','Profile'] as const).map(t=><button key={t} onClick={()=>setTab(t)} style={{flex:1,border:0,background:'none',padding:12,fontWeight:tab===t?800:500,color:'white'}}>{t}</button>)}</div>
    </div>
  );
}
