export default function Button({ variant = 'primary', small, ...props }) {
  return <button {...props} className={`btn ${variant === 'ghost' ? 'ghost' : ''} ${small ? 'small' : ''}`} />;
}
