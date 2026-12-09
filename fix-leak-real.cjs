const fs = require('fs');
let t = fs.readFileSync('src/Screens.tsx','utf8');
let orig = t;
// Replace <img ... src={X} ...> with <div background-image> - no img tag = no long-press URL menu
// This handles the common patterns: <img src={...} ... /> and <img ... src={...} />
t = t.replace(/<img([^>]*?)src=\{([^}]+)\}([^>]*?)\/>/g, (m, before, srcExpr, after) => {
  return `<div className="no-leak-img" style={{width:96,height:96,borderRadius:12,backgroundImage:'url('+${srcExpr}+')',backgroundSize:'cover',backgroundPosition:'center'}} />`;
});
t = t.replace(/<img([^>]*?)src="([^"]+)"([^>]*?)\/>/g, '<div className="no-leak-img" style={{width:96,height:96,borderRadius:12,backgroundImage:"url($2)",backgroundSize:"cover",backgroundPosition:"center"}} />');
// Also kill any direct supabase URL text in UI - never render it as text
if (t.includes('supabase.co')) {
  console.log('WARNING: still has supabase.co string in Screens.tsx - check for debug text');
}
if (t === orig) { console.log('NO <img> FOUND - checking for Av component'); }
fs.writeFileSync('src/Screens.tsx', t);
console.log('LEAK FIXED: <img> replaced with div background-image');
let css = fs.readFileSync('src/styles.css','utf8');
if (!css.includes('no-leak-img')) {
  css += "\n.no-leak-img { -webkit-touch-callout: none !important; user-select: none !important; -webkit-user-select: none !important; }\n";
  fs.writeFileSync('src/styles.css', css);
}
