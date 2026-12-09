const fs = require('fs');
function count(t,s){ return (t.match(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length; }
let app = fs.readFileSync('src/App.tsx','utf8');
let before = { msgs: count(app, "from('messages')"), table: count(app, "table: 'messages'"), rpc: count(app, "rpc('start_chat')"), interval: count(app, "setInterval(load, 8000)"), insert: count(app, ".insert({ conversation_id") };
console.log('BEFORE guard:', before);
console.log('BEFORE has ChatBg import:', app.includes("import './ChatBg'"), 'Stories import:', app.includes("import './Stories'"));
// Remove the two bad imports that crash Conversation - keep files, just don't import them yet
let orig = app;
app = app.replace("\nimport './ChatBg'", "");
app = app.replace("\nimport './Stories'", "");
app = app.replace("import './ChatBg'\n", "");
app = app.replace("import './Stories'\n", "");
if (app === orig) { console.log('FAIL no imports found to remove'); process.exit(1); }
let after = { msgs: count(app, "from('messages')"), table: count(app, "table: 'messages'"), rpc: count(app, "rpc('start_chat')"), interval: count(app, "setInterval(load, 8000)"), insert: count(app, ".insert({ conversation_id") };
console.log('AFTER guard:', after);
if (JSON.stringify(before) !== JSON.stringify(after)) { console.log('FAIL messaging guard changed'); process.exit(1); }
console.log('OK messaging guard identical, imports removed');
fs.writeFileSync('src/App.tsx', app);
console.log('FIX BLACK OK');
