export function StatusPill({ status }) {
  if (status === 'done') return <span className="pill good">Completed</span>;
  if (status === 'progress') return <span className="pill acc">In progress</span>;
  return <span className="pill">Not started</span>;
}
