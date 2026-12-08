export function LabelPill({ role }: { role: string }) {
  const colors: any = { Creator: '#a855f7', Follower: '#3b82f6', Fan: '#ec4899', Subscriber: '#f59e0b', Friend: '#22c55e', 'Top Fan': '#ef4444', VIP: '#111', Moderator: '#0ea5e9' };
  return <span style={{background: colors[role] || '#888', color: 'white', fontSize: 11, padding: '2px 8px', borderRadius: 999, fontWeight: 700}}>{role}</span>;
}
