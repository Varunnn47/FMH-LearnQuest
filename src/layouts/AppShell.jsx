import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Icon, Logo } from '../components/Icons';
import { ProgressBar } from '../components/ProgressBar';
import { ThemeButton } from '../components/ThemeButton';
import { NAV } from '../constants/landing';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { initials, lvl, streak } from '../utils/progress';

export function AppShell() {
  const { user, email, progress } = useAuth();
  const { openModal } = useModal();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef(null);

  const path = location.pathname;
  const activeKey = path.startsWith('/roadmap')
    ? 'explore'
    : path.replace(/^\//, '') || 'dashboard';

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleDocClick = (e) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('click', handleDocClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleDocClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  if (!user || !progress) return null;

  const levelInfo = lvl(progress.xp);
  const currentStreak = streak(progress);
  const userInitials = initials(user.name);

  const handleLogoutClick = (e) => {
    setMenuOpen(false);
    openModal({ type: 'logout' }, e.currentTarget);
  };

  return (
    <div className="shell">
      <aside className="side">
        <Link className="brand" to="/dashboard">
          <Logo size={34} />
          <span>LearnQuest</span>
        </Link>
        <nav aria-label="Main">
          {NAV.map(([key, label, icon]) => {
            const isActive = activeKey === key;
            return (
              <Link
                key={key}
                className={`nav-i${isActive ? ' on' : ''}`}
                to={`/${key}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon name={icon} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="side-foot">
          <div className="side-user">
            <span className="av">{userInitials}</span>
            <div>
              <b>{user.name}</b>
              <span className="muted sm">{email}</span>
            </div>
          </div>
          <button type="button" className="nav-i" onClick={handleLogoutClick}>
            <Icon name="logout" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-in">
            <Link className="brand" to="/dashboard">
              <Logo size={28} />
              <span>LearnQuest</span>
            </Link>
            <div className="grow" />
            <div
              className="xp-chip"
              title={`${levelInfo.next} XP to Level ${levelInfo.n + 1}`}
            >
              <Icon name="bolt" />
              <span>
                <span className="lbl">Level </span>
                {levelInfo.n}
              </span>
              <ProgressBar value={levelInfo.pct} />
              <span>{progress.xp} XP</span>
            </div>
            <div className="st-chip" title="Day streak">
              <Icon name="flame" />
              <span>{currentStreak}</span>
            </div>
            <ThemeButton />
            <div className="menu-wrap" ref={menuWrapRef}>
              <button
                type="button"
                className="av"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Account menu"
                onClick={() => setMenuOpen((o) => !o)}
              >
                {userInitials}
              </button>
              {menuOpen && (
                <div className="menu" role="menu">
                  <div className="who">
                    <b>{user.name}</b>
                    <div className="muted sm">{email}</div>
                  </div>
                  <Link to="/profile" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <Icon name="user" />
                    Your profile
                  </Link>
                  <button type="button" role="menuitem" onClick={handleLogoutClick}>
                    <Icon name="logout" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page" id="main">
          <Outlet />
        </main>
      </div>

      <nav className="bnav" aria-label="Main">
        {NAV.map(([key, label, icon]) => {
          const isActive = activeKey === key;
          return (
            <Link
              key={key}
              className={isActive ? 'on' : ''}
              to={`/${key}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon name={icon} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
