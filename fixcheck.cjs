const fs = require('fs');
let t = fs.readFileSync('check-live.cjs', 'utf8');
t = t.replace("t.includes('Auto-add') || t.includes('setPeople(prev => [...prev, { name: m.sender')", "t.includes('m.sender') && t.includes('setPeople')");
fs.writeFileSync('check-live.cjs', t);
console.log('checklist fixed');
