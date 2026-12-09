const fs = require('fs');
let css = fs.readFileSync('src/styles.css','utf8');
if (!css.includes('glass-bubble')) {
  css += "\n/* Chat backgrounds + Apple Glass - added, App.tsx untouched */\n.chat-bg-0 { background: linear-gradient(180deg,#0f0f0f,#1a0b2e,#2d1b4e) !important; }\n.chat-bg-1 { background: linear-gradient(180deg,#0a2e3e,#0e5a6d,#06b6d4) !important; }\n.chat-bg-2 { background: linear-gradient(180deg,#1a0f1e,#7c2d12,#ec4899) !important; }\n.chat-bg-3 { background: linear-gradient(180deg,#2e0a1e,#7a0a3a,#ec4899) !important; }\n.glass-bubble { background: rgba(255,255,255,0.25) !important; backdrop-filter: blur(12px) !important; border: 1px solid rgba(255,255,255,0.5) !important; box-shadow: 0 8px 32px rgba(0,0,0,0.2) !important; }\n.glass-bubble-mine { background: rgba(168,85,247,0.55) !important; backdrop-filter: blur(12px) !important; border: 1px solid rgba(255,255,255,0.5) !important; box-shadow: 0 8px 32px rgba(0,0,0,0.2) !important; }\n";
  fs.writeFileSync('src/styles.css', css);
  console.log('styles.css PATCHED: backgrounds + glass classes added');
} else { console.log('styles.css already patched, skipping'); }
let t = fs.readFileSync('src/Screens.tsx','utf8');
if (!t.includes('bgIndex')) {
  // Add bgIndex state in Conversation - find Conversation function
  const idx = t.indexOf('export function Conversation');
  const snippet = t.slice(idx, idx+3000);
  const m = snippet.match(/const \[.*?\] = useState.*?\n/);
  if (m) {
    const pos = idx + snippet.indexOf(m[0]) + m[0].length;
    t = t.slice(0,pos) + "  const [bgIndex, setBgIndex] = useState(0);\n" + t.slice(pos);
    fs.writeFileSync('src/Screens.tsx', t);
    console.log('Screens.tsx PATCHED: bgIndex added in Conversation');
  } else { console.log('Could not find Conversation useState, NOT writing Screens.tsx'); }
} else { console.log('Screens.tsx already has bgIndex'); }
