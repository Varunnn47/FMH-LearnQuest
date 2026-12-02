import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="empty" style={{ margin: '80px auto', maxWidth: 420 }}>
      <h1 style={{ fontSize: 28 }}>Page not found</h1>
      <p>That address does not match anything in LearnQuest.</p>
      <Link className="btn btn-p" to={isAuthenticated ? '/dashboard' : '/'}>
        {isAuthenticated ? 'Back to dashboard' : 'Back to home'}
      </Link>
    </div>
  );
}
