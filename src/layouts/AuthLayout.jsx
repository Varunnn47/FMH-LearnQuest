import { Link } from 'react-router-dom';
import { Logo } from '../components/Icons';

export function AuthLayout({ children }) {
  return (
    <div className="auth">
      <div className="auth-main">
        <Link className="brand" to="/">
          <Logo size={34} />
          <span>LearnQuest</span>
        </Link>
        <div className="auth-card">{children}</div>
      </div>
      <aside className="auth-panel">
        <span className="mark">
          <Logo size={620} />
        </span>
        <blockquote>Learn something, build something and show what you can do.</blockquote>
        <p>Don&apos;t just consume tutorials. Don&apos;t just collect certificates.</p>
      </aside>
    </div>
  );
}
