export default function Card({ title, scroll, children, className = '' }) {
  return (
    <section className={`card ${scroll ? 'sc' : ''} ${className}`}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
