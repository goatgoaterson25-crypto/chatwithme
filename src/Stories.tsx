import { useState, useEffect } from 'react';
export function StoryBar({ stories, onOpen }: { stories: any[], onOpen: (i:number)=>void }) {
  if (!stories.length) return null;
  return <div style={{display:'flex',gap:10,overflowX:'auto',padding:'10px 12px'}}>{stories.map((s,i)=>(<button key={s.id||i} onClick={()=>onOpen(i)} style={{border:0,background:'none',textAlign:'center',cursor:'pointer'}}><div style={{width:56,height:56,borderRadius:'50%',padding:3,background:'linear-gradient(135deg,#f59e0b,#ec4899,#a855f7)'}}><div style={{width:'100%',height:'100%',borderRadius:'50%',background:'#1a1a1a',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{s.author_name?.[0]||'S'}</div></div><div style={{fontSize:11,color:'white',maxWidth:60,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{s.author_name||'Story'}</div></button>))}</div>;
}
export function StoryViewer({ stories, start, onClose }: { stories: any[], start: number, onClose: ()=>void }) {
  const [idx, setIdx] = useState(start);
  useEffect(()=>{ const t = setTimeout(()=>{ if (idx < stories.length-1) setIdx(idx+1); else onClose(); }, 5000); return ()=>clearTimeout(t); }, [idx]);
  if (!stories[idx]) return null;
  const s = stories[idx];
  return <div onClick={()=>{ if (idx < stories.length-1) setIdx(idx+1); else onClose(); }} style={{position:'fixed',inset:0,background:'#000',zIndex:9999,display:'flex',flexDirection:'column',color:'white',cursor:'pointer'}}><div style={{display:'flex',gap:4,padding:12}}>{stories.map((_,i)=>(<div key={i} style={{flex:1,height:3,background:i<=idx?'white':'rgba(255,255,255,0.3)',borderRadius:999}} />))}</div><div style={{padding:'0 16px',fontWeight:700}}>{s.author_name||'Story'} • <button onClick={(e)=>{e.stopPropagation(); onClose();}} style={{background:'none',border:0,color:'white',fontSize:20}}>✕</button></div><div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:20,textAlign:'center',fontSize:22}}>{s.text||s.caption||'Story'}</div><div style={{padding:16,textAlign:'center',color:'#aaa',fontSize:12}}>Tap to next • Auto-advances in 5s</div></div>;
}
