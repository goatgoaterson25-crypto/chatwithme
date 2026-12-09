const fs = require('fs');
let t = fs.readFileSync('src/common.tsx','utf8');
let orig = t;
console.log('Before, has <img>:', t.includes('<img'));
// Replace <img> in Av with div background-image - no img tag = no long-press URL menu
t = t.replace(/<img([^>]*?)src=\{([^}]+)\}([^>]*?)\/>/g, (m, before, srcExpr, after) => {
  return `<div aria-hidden="true" style={{width:'100%',height:'100%',borderRadius:'50%',backgroundImage:'url('+${srcExpr}+')',backgroundSize:'cover',backgroundPosition:'center'}} />`;
});
t = t.replace(/<img([^>]*?)src="([^"]+)"([^>]*?)\/>/g, '<div aria-hidden="true" style={{width:"100%",height:"100%",borderRadius:"50%",backgroundImage:"url($2)",backgroundSize:"cover",backgroundPosition:"center"}} />');
console.log('After, has <img>:', t.includes('<img'));
if (t === orig) { console.log('NO CHANGE - Av does not use <img>, check for backgroundImage or url'); }
else {
  fs.writeFileSync('src/common.tsx', t);
  console.log('LEAK FIXED FOR REAL: Av in common.tsx patched');
}
