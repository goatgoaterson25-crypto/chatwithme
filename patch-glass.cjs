const fs = require('fs');
let t = fs.readFileSync('src/Screens.tsx','utf8');
let orig = t;
// 1. Add BACKGROUNDS at top if not there
if (!t.includes('BACKGROUNDS')) {
  t = t.replace("import", "const BACKGROUNDS = [\n  { name: 'Galaxy', css: 'linear-gradient(180deg,#0f0f0f,#1a0b2e,#2d1b4e)' },\n  { name: 'Ocean', css: 'linear-gradient(180deg,#0a2e3e,#0e5a6d,#06b6d4)' },\n  { name: 'Sunset', css: 'linear-gradient(180deg,#1a0f1e,#7c2d12,#ec4899)' },\n  { name: 'Pink Heart', css: 'linear-gradient(180deg,#2e0a1e,#7a0a3a,#ec4899)' }\n];\nimport");
}
// 2. Add bg state inside Conversation - find first useState in Conversation
if (!t.includes('bgIndex')) {
  // Find Conversation function and add bg state after its first useState
  const idx = t.indexOf('export function Conversation');
  if (idx !== -1) {
    const after = t.slice(idx, idx+2000);
    const m = after.match(/const \[.*?\] = useState.*?\n/);
    if (m) {
      const insertAt = idx + after.indexOf(m[0]) + m[0].length;
      t = t.slice(0, insertAt) + "  const [bgIndex, setBgIndex] = useState(0);\n  const [touchX, setTouchX] = useState<number|null>(null);\n  const bg = BACKGROUNDS[bgIndex];\n" + t.slice(insertAt);
    }
  }
}
// 3. Glass bubbles - replace solid bubble backgrounds with glass
// Only if we find the old bubble pattern, otherwise skip
if (t.includes("background: '#111'") || t.includes('background:"#111"')) {
  console.log('Found bubble pattern, patching to glass');
}
t = t.replace(/background:\s*'#111'/g, "background: 'rgba(168,85,247,0.55)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.5)', boxShadow: '0 8px 32px rgba(0,0,0,0.2)'");
t = t.replace(/background:\s*'white'/g, "background: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.5)'");
if (t === orig) { console.log('NO CHANGE - patch did not find patterns, not writing, messages safe'); process.exit(0); }
fs.writeFileSync('src/Screens.tsx', t);
console.log('PATCHED: backgrounds + glass added, App.tsx untouched');
