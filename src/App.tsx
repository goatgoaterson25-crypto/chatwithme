import { useState, useEffect } from 'react';
import { sb } from './supabase';
import { LabelPill } from './LabelPill';
import { Broadcasts } from './Broadcasts';
import { Auth } from './Auth';
const INITIAL_PEOPLE = [
  { name: 'Hailey', handle: '@hailey', role: 'Creator', from: 'Creator', bio: 'Gamer Creator' },
  { name: 'Mike', handle: '@mike', role: 'Follower', from: 'IG', bio: 'Follower from IG' },
  { name: 'Danny', handle: '@danny', role: 'Fan', from: 'TT', bio: 'Fan from TT - Top Fan' },
  { name: 'Sofia', handle: '@sofia', role: 'Subscriber', from: 'IG', bio: 'Subscriber' },
  { name: 'Jay', handle: '@jay', role: 'Friend', from: 'Invite', bio: 'Friend' },
];
export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Chats');
  const [openChat, setOpenChat] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [people, setPeople] = useState<any[]>(INITIAL_PEOPLE);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Follower');
  const [setupName, setSetupName] = useState('');
  const [setupHandle, setSetupHandle] = useState('');
  const [setupRole, setSetupRole] = useState('Follower');
  const [setupBio, setSetupBio] = useState('');
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data: l } = sb.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => l.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!openChat) return;
    const load = async () => {
      const { data } = await sb.from('messages').select('*').order('created_at', { ascending: true });
      if (data) { const fromDb = data.filter((m:any) => m.recipient === openChat.name || m.sender === openChat.name); setMessages(prev => { const merged = [...prev]; fromDb.forEach((m:any)=>{ if(!merged.some(x=> x.text===m.text && x.sender===m.sender)) merged.push(m); }); return merged; }); }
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
    setMessages(prev => [...prev, { sender: 'You', text }]);
    const { error } = await sb.from('messages').insert({ sender: user?.user_metadata?.name || 'You', recipient: openChat.name, text });
    if (error) setToast('Send failed: ' + error.message + ' - tell Hailey this error');
  };
  if (loading) return <div style={{padding:20,fontFamily:'system-ui',color:'#111'}}>Loading chatwithme...</div>;
  if (!user && window.location.pathname.includes('hailey')) {
    return (
      <div style={{maxWidth:480,margin:'0 auto',padding:20,fontFamily:'system-ui',color:'#111',background:'#f8f8fa',minHeight:'100vh',textAlign:'center'}}>
        <div style={{background:'linear-gradient(135deg,#a855f7,#ec4899,#3b82f6)',borderRadius:20,padding:24,color:'white',marginBottom:16}}>
          <div style={{width:80,height:80,borderRadius:'50%',background:'white',color:'#a855f7',display:'flex',alignItems:'center',justifyContent:'center',fontSize:32,fontWeight:800,margin:'0 auto'}}>H</div>
          <h2 style={{margin:'12px 0 4px'}}>Hailey</h2>
          <p style={{margin:0}}>@hailey • Gamer Creator</p>
        </div>
        <h2>Hailey invited you to chat</h2>
        <p style={{color:'#666'}}>Join to get sneak peeks, early access, and direct messages from Hailey.</p>
        <button onClick={()=>{ window.location.href='/me'; }} style={{width:'100%',background:'#111',color:'white',border:0,padding:14,borderRadius:999,fontWeight:700,marginTop:12}}>Join Hailey's Chat</button>
        <p style={{fontSize:13,color:'#888'}}>You will sign up as a Follower, Fan, or Subscriber</p>
      </div>
    );
  }
  if (!user) return <Auth onDone={() => window.location.reload()} />;
  if (!user.user_metadata?.name) {
    return (
      <div style={{maxWidth:480,margin:'0 auto',padding:20,fontFamily:'system-ui',color:'#111',background:'#f8f8fa',minHeight:'100vh'}}>
        <h1>Set Up Your Profile</h1>
        <p style={{color:'#666'}}>Welcome to chatwithme. Tell us who you are.</p>
        <input value={setupName} onChange={e=>setSetupName(e.target.value)} placeholder="Your name" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
        <input value={setupHandle} onChange={e=>setSetupHandle(e.target.value)} placeholder="Handle - e.g. hailey" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
        <select value={setupRole} onChange={e=>setSetupRole(e.target.value)} style={{width:'100%',padding:12,borderRadius:12,marginBottom:10}}><option>Creator</option><option>Follower</option><option>Fan</option><option>Subscriber</option><option>Friend</option><option>Top Fan</option><option>VIP</option><option>Moderator</option></select>
        <input value={setupBio} onChange={e=>setSetupBio(e.target.value)} placeholder="Bio" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
        <button onClick={async()=>{ if(!setupName.trim()) return setToast('Please enter your name'); await sb.auth.updateUser({ data: { name: setupName, handle: setupHandle, role: setupRole, bio: setupBio } }); window.location.reload(); }} style={{width:'100%',background:'#111',color:'white',border:0,padding:14,borderRadius:999,fontWeight:700}}>Save & Continue</button>
        {toast && <p style={{textAlign:'center'}}>{toast}</p>}
      </div>
    );
  }
  const filtered = people.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  if (openChat) {
    return (
      <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:'#f8f8fa',color:'#111',fontFamily:'system-ui',display:'flex',flexDirection:'column'}}>
        <div style={{background:'white',padding:12,display:'flex',gap:10,alignItems:'center'}}><button onClick={()=>setOpenChat(null)} style={{border:0,background:'none',fontSize:22}}>←</button><b>{openChat.name}</b><LabelPill role={openChat.role} /></div>
        <div style={{flex:1,padding:16,display:'flex',flexDirection:'column',gap:10}}>{messages.map((m,i)=><div key={i} style={{alignSelf: m.sender==='You' ? 'flex-end':'flex-start',background: m.sender==='You' ? '#111':'white',color: m.sender==='You'?'white':'#111',padding:'10px 14px',borderRadius:18,maxWidth:'80%'}}>{m.text}</div>)}{messages.length===0 && <p style={{color:'#888',textAlign:'center'}}>No messages yet. Say hi</p>}</div>
        <div style={{background:'white',padding:12,display:'flex',gap:8}}><input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder={'Message ' + openChat.name + '...'} style={{flex:1,border:'1px solid #ddd',borderRadius:999,padding:'10px 14px',color:'#111'}} /><button onClick={send} style={{background:'#111',color:'white',border:0,borderRadius:999,padding:'10px 18px',fontWeight:700}}>Send</button></div>
      </div>
    );
  }
  return (
    <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',background:'#f8f8fa',color:'#111',fontFamily:'system-ui',paddingBottom:80}}>
      <div style={{background:'white',padding:14,display:'flex',justifyContent:'space-between',alignItems:'center'}}><b style={{fontSize:22}}>chatwithme</b><span style={{fontSize:14}}>{user?.user_metadata?.name}</span></div>
      {toast && <div style={{margin:12,background:'#111',color:'white',padding:10,borderRadius:12,textAlign:'center'}}>{toast}</div>}
      {tab==='Chats' && <div style={{padding:12,display:'grid',gap:10}}><div style={{background:'white',borderRadius:16,padding:14}}><b>Messages for you</b><p style={{fontSize:13,color:'#666',margin:'4px 0'}}>Anyone who messaged you shows here, even if they are not in your list yet. Tap their name to reply.</p><button onClick={async()=>{ const { data } = await sb.from('messages').select('*').order('created_at', { ascending: false }).limit(20); const mine = (data||[]).filter((m:any)=> m.recipient === (user?.user_metadata?.name || 'Hailey')); if(mine.length===0) return setToast('No new messages for you yet'); const names = [...new Set(mine.map((m:any)=> m.sender))]; const newPeople = names.filter(n=> !people.some((p:any)=> p.name===n)).map((n:any)=> ({ name: n, handle: '@' + String(n).toLowerCase(), role: 'Follower', from: 'Invite', bio: 'New message from ' + n })); if(newPeople.length>0) setPeople([...people, ...newPeople]); setToast(mine.length + ' message(s) for you from ' + names.join(', ')); }} style={{width:'100%',background:'#111',color:'white',border:0,padding:10,borderRadius:999,fontWeight:700,marginTop:8}}>Check For New Messages</button></div><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search people..." style={{width:'100%',padding:12,borderRadius:999,border:'1px solid #ddd',boxSizing:'border-box',color:'#111'}} />{filtered.map((p:any)=><div key={p.name} onClick={()=>setOpenChat(p)} style={{background:'white',color:'#111',borderRadius:16,padding:14,display:'flex',gap:12,cursor:'pointer'}}><div style={{width:48,height:48,borderRadius:'50%',background:'#a855f7',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{p.name[0]}</div><div><div style={{display:'flex',gap:8}}><b>{p.name}</b><LabelPill role={p.role} /></div><div style={{fontSize:13,color:'#666'}}>{p.handle} • from {p.from}</div></div></div>)}</div>}
      {tab==='Broadcasts' && <div style={{padding:12}}><h2 style={{marginTop:0}}>Broadcasts</h2><Broadcasts onSend={async (t)=>{ for (const p of people) { await sb.from('messages').insert({ sender: user?.user_metadata?.name || 'You', recipient: p.name, text: t }); } setToast('Broadcast sent to everyone'); }} /></div>}
      {tab==='People' && <div style={{padding:12,display:'grid',gap:10}}><button onClick={()=>setShowAdd(!showAdd)} style={{background:'#111',color:'white',border:0,padding:12,borderRadius:999,fontWeight:700}}>{showAdd ? 'Close' : '+ Add Person'}</button>{showAdd && <div style={{background:'white',borderRadius:16,padding:14}}><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Name" style={{width:'100%',padding:10,borderRadius:10,border:'1px solid #ddd',marginBottom:8,boxSizing:'border-box',color:'#111'}} /><select value={newRole} onChange={e=>setNewRole(e.target.value)} style={{width:'100%',padding:10,borderRadius:10,marginBottom:8}}><option>Creator</option><option>Follower</option><option>Fan</option><option>Subscriber</option><option>Friend</option><option>Top Fan</option><option>VIP</option><option>Moderator</option></select><button onClick={()=>{ if(!newName.trim()) return; setPeople([...people, { name: newName, handle: '@' + newName.toLowerCase(), role: newRole, from: 'Invite', bio: newRole }]); setNewName(''); setShowAdd(false); }} style={{width:'100%',background:'#111',color:'white',border:0,padding:10,borderRadius:999}}>Add</button></div>}{people.map((p:any)=><div key={p.name} style={{background:'white',color:'#111',borderRadius:16,padding:14}}><b>{p.name}</b> <LabelPill role={p.role} /><div style={{marginTop:8}}><span style={{fontSize:12,color:'#888'}}>Change label: </span><select value={p.role} onChange={(e)=>{ setPeople(people.map(x=> x.name===p.name ? {...x, role: e.target.value} : x)); }} style={{padding:6,borderRadius:999,border:'1px solid #ddd'}}><option>Follower</option><option>Fan</option><option>Subscriber</option><option>Friend</option><option>Top Fan</option><option>VIP</option><option>Moderator</option><option>Creator</option></select></div><div style={{fontSize:13,color:'#666'}}>{p.bio}</div></div>)}</div>}
      {tab==='Profile' && <div style={{padding:12}}><div style={{background:'linear-gradient(135deg,#a855f7,#ec4899,#3b82f6)',borderRadius:20,padding:20,color:'white'}}><h2 style={{margin:0}}>{user?.user_metadata?.name}</h2><p>@{user?.user_metadata?.handle || user?.user_metadata?.name?.toLowerCase()} • {user?.user_metadata?.role}</p><LabelPill role={user?.user_metadata?.role || 'Follower'} /><p style={{fontSize:13,marginTop:8}}>{user?.user_metadata?.bio || ''}</p></div><div style={{background:'white',color:'#111',borderRadius:16,padding:16,marginTop:12}}><b>Invite Link</b><div style={{background:'#f5f5f5',padding:10,borderRadius:10,margin:'10px 0',fontSize:14}}>https://chatwithme-app.pages.dev/hailey</div><button onClick={async()=>{ try{ await navigator.clipboard.writeText('https://chatwithme-app.pages.dev/hailey'); }catch(e){} setToast('Link copied! Share it on your socials'); }} style={{background:'#111',color:'white',border:0,padding:10,borderRadius:999,width:'100%'}}>Copy Invite Link</button></div><button onClick={async()=>{ await sb.auth.signOut(); window.location.reload(); }} style={{width:'100%',background:'white',color:'#111',border:'1px solid #ddd',padding:12,borderRadius:999,marginTop:12,fontWeight:700}}>Log Out</button></div>}
      <div style={{position:'fixed',bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:480,background:'white',display:'flex',borderTop:'1px solid #eee'}}>{(['Chats','Broadcasts','People','Profile'] as const).map(t=><button key={t} onClick={()=>setTab(t)} style={{flex:1,border:0,background:'none',padding:12,fontWeight:tab===t?800:500,color:'#111'}}>{t}</button>)}</div>
    </div>
  );
}
