export default function StatusMessage({ message, error }) {
  if (!message) return null;
  return <div className={`card note ${error ? 'bad' : ''}`} role="status">{message}</div>;
}
