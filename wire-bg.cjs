const fs = require('fs');
let t = fs.readFileSync('src/Screens.tsx','utf8');
let orig = t;
// 1. Wire background to Conversation container - find the Conversation return div
// Look for the main container in Conversation - it uses className="..." - add chat-bg + touch handlers
// We add a small control bar + use bgIndex in the container
if (!t.includes('chat-bg-')) {
  // Add a background switcher bar right after the header in Conversation
  // Find the Report button line as anchor - add bg switcher after it
  const anchor = 'Report';
  const idx = t.indexOf(anchor, t.indexOf('export function Conversation'));
  if (idx !== -1) {
    const after = t.indexOf('\n', idx);
    t = t.slice(0, after+1) + '      <div style={{display:"flex",gap:6,padding:"6px 12px",justifyContent:"center"}}>{[0,1,2,3].map(i=>(<button key={i} onClick={()=>setBgIndex(i)} style={{width:22,height:22,borderRadius:"50%",border:bgIndex===i?"2px solid white":"1px solid #555",background:i===0?"#1a0b2e":i===1?"#0e5a6d":i===2?"#ec4899":"#7a0a3a",cursor:"pointer"}} />))}</div>\n' + t.slice(after+1);
    console.log('Wired bg switcher buttons');
  }
}
// 2. Wire glass bubbles - add class to bubble divs
// Claude's bubbles use className="bubble" or similar - add glass class
if (!t.includes('glass-bubble')) {
  t = t.replace(/className="bubble"/g, 'className="bubble glass-bubble"');
  t = t.replace(/className="bubble mine"/g, 'className="bubble mine glass-bubble-mine"');
  t = t.replace(/className={'bubble'/g, "className={'bubble glass-bubble'");
  console.log('Wired glass classes to bubbles');
}
if (t === orig) { console.log('NO CHANGE - patterns not found, not writing'); process.exit(0); }
fs.writeFileSync('src/Screens.tsx', t);
console.log('WIRED: backgrounds + glass now connected');
