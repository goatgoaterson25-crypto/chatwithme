const fs = require('fs');
let css = fs.readFileSync('src/styles.css','utf8');
if (!css.includes('no-leak-img')) {
  css += "\n/* Hide Supabase URL on long-press */\n.no-leak-img { -webkit-touch-callout: none !important; user-select: none !important; -webkit-user-select: none !important; pointer-events: none !important; }\n.no-leak-wrap { position: relative; }\n";
  fs.writeFileSync('src/styles.css', css);
  console.log('styles.css: leak protection added');
}
let t = fs.readFileSync('src/Screens.tsx','utf8');
let orig = t;
// Make all chat images non-long-pressable + no URL popup
t = t.replace(/<img/g, '<img onContextMenu={(e)=>e.preventDefault()} draggable={false} className="no-leak-img"');
if (t !== orig) {
  fs.writeFileSync('src/Screens.tsx', t);
  console.log('Screens.tsx: images now block long-press URL popup');
} else { console.log('No <img> found, not writing'); }
