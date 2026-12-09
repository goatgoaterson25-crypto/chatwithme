const fs = require('fs');
let safe = fs.readFileSync('src/safe.tsx','utf8');
console.log('BEFORE safe.tsx has SafeImg:', safe.includes('SafeImg'), 'has SafePhoto:', safe.includes('SafePhoto'));
if (!safe.includes('SafePhoto')) {
  safe += "\nexport const SafePhoto = SafeImg;\n";
  fs.writeFileSync('src/safe.tsx', safe);
  console.log('OK added SafePhoto export to safe.tsx');
}
let chatbg = fs.readFileSync('src/ChatBg.tsx','utf8');
console.log('BEFORE ChatBg.tsx has ChatBg:', chatbg.includes('export') && chatbg.includes('ChatBg'));
if (!chatbg.includes('export const ChatBg') && !chatbg.includes('export function ChatBg')) {
  chatbg += "\nexport const ChatBg = CwmBgExtras;\n";
  fs.writeFileSync('src/ChatBg.tsx', chatbg);
  console.log('OK added ChatBg export to ChatBg.tsx');
}
let stories = fs.readFileSync('src/Stories.tsx','utf8');
console.log('Stories.tsx has StoryBar:', stories.includes('StoryBar'), 'StoryViewer:', stories.includes('StoryViewer'));
let app = fs.readFileSync('src/App.tsx','utf8');
console.log('App.tsx imports SafePhoto:', app.includes('SafePhoto'), 'ChatBg:', app.includes('ChatBg'));
console.log('FIX EXPORT OK');
