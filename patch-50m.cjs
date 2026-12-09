const fs = require('fs');
function count(t, s){ return (t.match(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length; }
let app = fs.readFileSync('src/App.tsx','utf8');
let before = { msgs: count(app, "from('messages')"), table: count(app, "table: 'messages'"), rpc: count(app, "rpc('start_chat')"), interval: count(app, "setInterval(load, 8000)"), insert: count(app, ".insert({ conversation_id") };
console.log('BEFORE guard:', before);
let screens = fs.readFileSync('src/Screens.tsx','utf8');
// Anchor 1: Profile must exist in Screens.tsx (Invite, People, Profile, Legal live here)
if (!screens.includes('export function Profile')) { console.log('FAIL anchor Profile not in Screens.tsx'); process.exit(1); }
console.log('OK anchor Profile in Screens.tsx');
// Anchor 2: Conversation must exist in App.tsx (Conversation, ChatList, Photo live here)
if (!app.includes('export function Conversation') && !app.includes('function Conversation')) { console.log('FAIL anchor Conversation not in App.tsx'); process.exit(1); }
console.log('OK anchor Conversation in App.tsx');
// Anchor 3: No <img> in new files
let chatbg = fs.readFileSync('src/ChatBg.tsx','utf8');
let stories = fs.readFileSync('src/Stories.tsx','utf8');
if (chatbg.includes('<img') || stories.includes('<img')) { console.log('FAIL new files contain <img>'); process.exit(1); }
console.log('OK new files have no <img>');
// Small anchor edit: import ChatBg + Stories in App.tsx ONLY if import line exists
if (!app.includes('ChatBg')) {
  if (!app.includes('from \'./')) { console.log('FAIL no import anchor in App.tsx'); process.exit(1); }
  app = app.replace("from './supabase'", "from './supabase'\nimport './ChatBg'\nimport './Stories'");
  console.log('OK added imports to App.tsx');
}
let after = { msgs: count(app, "from('messages')"), table: count(app, "table: 'messages'"), rpc: count(app, "rpc('start_chat')"), interval: count(app, "setInterval(load, 8000)"), insert: count(app, ".insert({ conversation_id") };
console.log('AFTER guard:', after);
if (JSON.stringify(before) !== JSON.stringify(after)) { console.log('FAIL messaging guard changed - ABORT'); process.exit(1); }
console.log('OK messaging guard identical');
fs.writeFileSync('src/App.tsx', app);
let css = fs.readFileSync('src/styles.css','utf8');
if (!css.includes('cwm_bg_')) {
  css += "\n.cwm_bg_black { background:#000 !important; color:white !important; }\n.cwm_bg_white { background:#fff !important; color:black !important; }\n.cwm_glass { backdrop-filter: blur(12px) !important; border:1px solid rgba(255,255,255,0.5) !important; }\n.no-leak-img { -webkit-touch-callout:none !important; user-select:none !important; }\n";
  fs.writeFileSync('src/styles.css', css);
  console.log('OK styles.css cwm_bg_ added');
}
console.log('PATCH 50M OK - all anchors passed');
