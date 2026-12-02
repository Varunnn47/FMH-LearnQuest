import { Link, useNavigate } from 'react-router-dom';
import { Icon, Logo } from '../components/Icons';
import { ProgressBar } from '../components/ProgressBar';
import { RoadmapCard } from '../components/RoadmapCard';
import { RoadmapMap } from '../components/RoadmapMap';
import { ThemeButton } from '../components/ThemeButton';
import { FIVE, JOURNEY } from '../constants/landing';
import { COMING, ROADMAPS } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';

const BADGE_DEMO = [
  ['flag', 'First step', true],
  ['steps', 'Level clear', true],
  ['code', 'First build', true],
  ['grid', 'Portfolio', false],
];

export default function LandingPage() {
  const { isAuthenticated, progress, loginDemo, redirectNext, setRedirectNext } = useAuth();
  const navigate = useNavigate();

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleDemo = () => {
    loginDemo();
    const target = redirectNext || '/dashboard';
    setRedirectNext('');
    navigate(target);
  };

  return (
    <>
      <header className="lnav">
        <div className="wrap">
          <Link className="brand" to="/">
            <Logo size={34} />
            <span>LearnQuest</span>
          </Link>
          <nav aria-label="Sections">
            <button type="button" onClick={() => scrollToSection('how')}>
              How it works
            </button>
            <button type="button" onClick={() => scrollToSection('roadmaps')}>
              Roadmaps
            </button>
            <button type="button" onClick={() => scrollToSection('progress')}>
              Progress
            </button>
          </nav>
          <div className="grow" />
          <ThemeButton />
          {isAuthenticated ? (
            <Link className="btn btn-p btn-sm" to="/dashboard">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link className="btn btn-g btn-sm" to="/login">
                Log in
              </Link>
              <Link className="btn btn-p btn-sm" to="/signup">
                Get started
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="wrap hero2">
          <h1>Learn something. Build something. Show it.</h1>
          <p className="lead">
            LearnQuest turns self-learning into a guided route. Every level tells you what to
            learn, where to learn it, what to build and what comes next.
          </p>
          <div className="row">
            {isAuthenticated ? (
              <Link className="btn btn-p" to="/dashboard">
                Open your dashboard <Icon name="arrow" />
              </Link>
            ) : (
              <>
                <Link className="btn btn-p" to="/signup">
                  Start your quest <Icon name="arrow" />
                </Link>
                <button
                  type="button"
                  className="btn btn-g"
                  onClick={() => scrollToSection('roadmaps')}
                >
                  See the roadmaps
                </button>
              </>
            )}
          </div>
          <p className="tag">
            For college students, beginners and self-learners. Built by the Future Makers Hub
            design team.
          </p>

          <div className="shotwrap">
            <div className="shot">
              <div className="shot-bar">
                <i />
                <i />
                <i />
                <span className="url">learnquest.app/roadmap-web</span>
              </div>
              <div className="shot-body">
                <div className="shot-side">
                  <span className="brand">
                    <Logo size={26} />
                    LearnQuest
                  </span>
                  <span>Dashboard</span>
                  <span className="on">Explore</span>
                  <span>Projects</span>
                  <span>Resources</span>
                  <span>Challenges</span>
                </div>
                <div className="shot-main">
                  <div className="between" style={{ flexWrap: 'wrap', marginBottom: 6 }}>
                    <div>
                      <h2 style={{ fontSize: 24 }}>Web Development</h2>
                      <p className="muted sm">Level 3 of 6, React and frontend</p>
                    </div>
                    <div style={{ width: 230, maxWidth: '100%' }}>
                      <div className="between sm">
                        <span className="muted">Progress</span>
                        <b>33%</b>
                      </div>
                      <ProgressBar value={33} />
                    </div>
                  </div>
                  <RoadmapMap
                    states={['done', 'done', 'cur', 'lock', 'lock', 'lock']}
                    labels={JOURNEY.map((j) => j[0])}
                    selected={2}
                    live={false}
                  />
                  <div className="next-m">
                    <b>Next milestone</b>
                    <span className="muted">
                      Build components that take props and manage state with hooks
                    </span>
                    <span className="xp">+20 XP</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="float f1">
              <span className="badge-hex">
                <Icon name="code" />
              </span>
              <div>
                <b>Badge unlocked</b>
                <div className="sm muted">First build</div>
              </div>
            </div>

            <div className="float f2">
              <span style={{ color: '#f5820b' }}>
                <Icon name="flame" />
              </span>
              <div>
                <b>5 day streak</b>
                <div className="sm muted">Keep it going</div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec alt" id="how">
          <div className="wrap split">
            <div>
              <h2>Every level answers five questions</h2>
              <p className="sub">
                Most platforms hand you a course list. LearnQuest hands you a next step.
              </p>
            </div>
            <div>
              {FIVE.map(([q, a]) => (
                <div key={q} className="q">
                  <h3>{q}</h3>
                  <p>{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="sec" id="roadmaps">
          <div className="wrap">
            <h2>Three roadmaps to start</h2>
            <p className="sub">
              Each one runs six levels, from first steps to a project you can publish.
            </p>
            <div className="rm-grid bento">
              {ROADMAPS.map((r) => (
                <RoadmapCard key={r.id} roadmap={r} progress={progress} />
              ))}
            </div>
            <h3 style={{ marginTop: 44, fontSize: 20 }}>Coming next</h3>
            <div className="soon">
              {COMING.map(([id, title, desc]) => (
                <div key={id} className="card">
                  <h4>{title}</h4>
                  <p className="muted sm">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="sec alt" id="progress">
          <div className="wrap split">
            <div>
              <h2>Progress you can see</h2>
              <p className="sub">
                Finish a milestone for 20 XP. Clear a level for 50 more. Finishing every milestone
                in a level unlocks the next one.
              </p>
              <ul className="xl" style={{ marginTop: 20, color: 'var(--muted)' }}>
                <li>Levels that grow as your XP does</li>
                <li>Badges for projects, streaks and exploring</li>
                <li>A daily and a weekly challenge</li>
                <li>Locked levels that open as you progress</li>
              </ul>
            </div>
            <div className="demo">
              <div className="card">
                <div className="lv">
                  <b>Level 3</b>
                  <span className="muted">Tinkerer</span>
                </div>
                <div style={{ margin: '10px 0 0' }}>
                  <ProgressBar value={62} />
                </div>
                <p className="sm muted" style={{ marginTop: 8 }}>
                  95 XP to Level 4
                </p>
              </div>
              <div className="card">
                <div className="between">
                  <b>5 day streak</b>
                  <span style={{ color: '#f5820b' }}>
                    <Icon name="flame" />
                  </span>
                </div>
                <div className="strip">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                    <span key={i} className={i < 5 ? 'on' : ''}>
                      <i />
                      {d}
                    </span>
                  ))}
                </div>
              </div>
              <div className="badges">
                {BADGE_DEMO.map(([icon, label, unlocked]) => (
                  <div
                    key={label}
                    className={`badge${unlocked ? '' : ' off'}`}
                    style={{ padding: 12 }}
                  >
                    <span className="bi" style={{ width: 42, height: 42 }}>
                      <Icon name={unlocked ? icon : 'lock'} />
                    </span>
                    <b style={{ fontSize: 13.5 }}>{label}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="wrap">
            <div className="cta">
              <span className="mark">
                <Logo size={380} />
              </span>
              <h2>Pick a roadmap and build your first project this week.</h2>
              <div className="row">
                {isAuthenticated ? (
                  <Link className="btn btn-w" to="/dashboard">
                    Open dashboard
                  </Link>
                ) : (
                  <>
                    <Link className="btn btn-w" to="/signup">
                      Create a free account
                    </Link>
                    <button
                      type="button"
                      className="btn"
                      style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }}
                      onClick={handleDemo}
                    >
                      Try the demo
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <Link className="brand" to="/">
            <Logo size={28} />
            <span>LearnQuest</span>
          </Link>
          <span>Learn. Explore. Build. Grow.</span>
          <span className="sm">A Future Makers Hub project</span>
        </div>
      </footer>
    </>
  );
}
