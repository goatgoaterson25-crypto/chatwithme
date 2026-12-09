export const CWM_BG_LIST = [
  { id: 'cwm_bg_galaxy', name: 'Galaxy', css: 'linear-gradient(180deg,#0f0f0f,#1a0b2e,#2d1b4e)', extra: 'orbs' },
  { id: 'cwm_bg_ocean', name: 'Ocean', css: 'linear-gradient(180deg,#0a2e3e,#0e5a6d,#06b6d4)', extra: 'waves' },
  { id: 'cwm_bg_sunset', name: 'Sunset', css: 'linear-gradient(180deg,#1a0f1e,#7c2d12,#ec4899)', extra: 'sun' },
  { id: 'cwm_bg_pink', name: 'Pink Heart', css: 'linear-gradient(180deg,#2e0a1e,#7a0a3a,#ec4899)', extra: 'hearts' },
  { id: 'cwm_bg_black', name: 'Black', css: '#000000', extra: 'none' },
  { id: 'cwm_bg_white', name: 'White', css: '#ffffff', extra: 'none' },
];
export function CwmBgExtras({ extra }: { extra: string }) {
  if (extra === 'orbs') return <div aria-hidden="true" style={{position:'absolute',inset:0,overflow:'hidden',pointerEvents:'none'}}><div style={{position:'absolute',width:120,height:120,borderRadius:'50%',background:'radial-gradient(circle,#a855f7,transparent)',top:'10%',left:'10%',opacity:0.6}} /><div style={{position:'absolute',width:80,height:80,borderRadius:'50%',background:'radial-gradient(circle,#ec4899,transparent)',bottom:'15%',right:'12%',opacity:0.5}} /></div>;
  if (extra === 'waves') return <div aria-hidden="true" style={{position:'absolute',inset:0,overflow:'hidden',pointerEvents:'none'}}><div style={{position:'absolute',bottom:-20,left:0,right:0,height:90,background:'rgba(255,255,255,0.12)',borderRadius:'50% 50% 0 0'}} /><div style={{position:'absolute',bottom:-40,left:0,right:0,height:90,background:'rgba(255,255,255,0.08)',borderRadius:'50% 50% 0 0'}} /></div>;
  if (extra === 'hearts') return <div aria-hidden="true" style={{position:'absolute',inset:0,overflow:'hidden',pointerEvents:'none',fontSize:28,opacity:0.5}}><span style={{position:'absolute',top:'12%',left:'15%'}}>💖</span><span style={{position:'absolute',top:'30%',right:'14%'}}>💗</span><span style={{position:'absolute',bottom:'20%',left:'20%'}}>💓</span></div>;
  return null;
}

export const ChatBg = CwmBgExtras;
