import { useState } from 'react';
import { LabelPill } from './LabelPill';
import { Broadcasts } from './Broadcasts';
export default function App() {
  const [tab, setTab] = useState('Chats');
  return (
    <div style={{maxWidth:480,margin:'0 auto',fontFamily:'system-ui',background:'#f8f8fa',color:'#111',minHeight:'100vh',paddingBottom:80}}>
      <div style={{background:'white',padding:16,display:'flex',justifyContent:'space-between'}}><b style={{fontSize:22}}>chatwithme</b><span>🔔</span></div>
      <div style={{padding:12}}>
        <div style={{background:'linear-gradient(135deg,#a855f7,#ec4899,#3b82f6)',borderRadius:20,padding:20,color:'white'}}>
          <h2 style={{margin:0}}>Hailey ✓</h2><p>@hailey • Gamer Creator</p><LabelPill role="Creator" />
        </div>
        <div style={{background:'white',color:'#111',borderRadius:16,padding:16,marginTop:12}}>
          <p><b>Mike</b> <LabelPill role="Follower" /> • from Instagram</p>
          <p><b>Danny</b> <LabelPill role="Fan" /> • from TikTok • Top Fan</p>
          <p><b>Sofia</b> <LabelPill role="Subscriber" /></p>
        </div>
        <div style={{marginTop:12}}><Broadcasts onSend={(t)=>alert('Sent: '+t)} /></div>
      </div>
    </div>
  );
}
