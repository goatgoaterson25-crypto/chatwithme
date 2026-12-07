export type Role = 'Creator' | 'Follower' | 'Fan' | 'Subscriber' | 'Friend';
export function LabelPill({ role }: { role: Role }) {
  const colors: Record<Role, string> = {
    Creator: 'linear-gradient(135deg,#a855f7,#3b82f6)',
    Follower: '#2563eb',
    Fan: '#ec4899',
    Subscriber: '#f59e0b',
    Friend: '#22c55e',
  };
  return <span style={{ background: colors[role], color: 'white', padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{role}</span>;
}
