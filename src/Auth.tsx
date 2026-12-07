import { useState } from 'react';
import { sb } from './supabase';
export function Auth({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [err, setErr] = useState('');
  const go = async () => {
    setErr('');
    if (mode === 'signup') {
      const { error } = await sb.auth.signUp({ email, password });
      if (error) return setErr(error.message);
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return setErr(error.message);
    }
    onDone();
  };
  return (
    <div style={{maxWidth:480,margin:'0 auto',padding:20,fontFamily:'system-ui',color:'#111',background:'#f8f8fa',minHeight:'100vh'}}>
      <h1 style={{fontSize:32,marginBottom:4}}>chatwithme</h1>
      <p style={{color:'#666'}}>Chat with your favorite creators. Sign in to continue.</p>
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" style={{width:'100%',padding:12,borderRadius:12,border:'1px solid #ddd',marginBottom:10,boxSizing:'border-box'}} />
      {err && <p style={{color:'red'}}>{err}</p>}
      <button onClick={go} style={{width:'100%',background:'#111',color:'white',border:0,padding:14,borderRadius:999,fontWeight:700}}>{mode==='signup' ? 'Create Account' : 'Log In'}</button>
      <button onClick={()=>setMode(mode==='signup'?'login':'signup')} style={{width:'100%',background:'none',border:0,padding:12,marginTop:8}}>{mode==='signup' ? 'Already have an account? Log in' : 'Need an account? Sign up'}</button>
    </div>
  );
}
