import { Link } from 'react-router-dom';
import { Icon, Illustration } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { BADGES, BICON } from '../constants/gamification';
import { PROJECTS, RM } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { initials, lvl, pstatus, streak } from '../utils/progress';

export default function ProfilePage() {
  const { user, email, progress } = useAuth();
  const { openModal } = useModal();

  const levelInfo = lvl(progress.xp);
  const completedProjects = PROJECTS.filter((x) => pstatus(progress, x.id) === 'done');
  const joinedSource = user.joinedAt || user.joined;
  const joinedLabel = joinedSource
    ? new Date(joinedSource).toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      })
    : 'Recently';

  return (
    <>
      <PageHeader title="Profile" />
      <section className="card">
        <div className="prof">
          <span className="av lg">{initials(user.name)}</span>
          <div>
            <h2 style={{ fontSize: 26 }}>{user.name}</h2>
            <p className="muted">{email}</p>
            <p style={{ marginTop: 8 }}>
              {user.bio ? (
                user.bio
              ) : (
                <span className="muted">
                  Add a short bio so others know what you are building.
                </span>
              )}
            </p>
            <div className="row" style={{ marginTop: 10 }}>
              <span className="pill acc">Joined {joinedLabel}</span>
              <span className="pill">
                Starting with {(RM[user.interest] || RM.web).short}
              </span>
              {user.gh && (
                <a
                  className="pill acc"
                  href={user.gh}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub <Icon name="ext" />
                </a>
              )}
              {Boolean(user.demo) && <span className="pill warn">Demo account</span>}
            </div>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn btn-g btn-sm"
              onClick={(e) => openModal({ type: 'profile' }, e.currentTarget)}
            >
              Edit profile
            </button>
            <button
              type="button"
              className="btn btn-g btn-sm"
              onClick={(e) => openModal({ type: 'logout' }, e.currentTarget)}
            >
              Log out
            </button>
          </div>
        </div>
      </section>

      <div className="pstats">
        <div>
          <b>{levelInfo.n}</b>
          <span>Level, {levelInfo.title}</span>
        </div>
        <div>
          <b>{progress.xp}</b>
          <span>Total XP</span>
        </div>
        <div>
          <b>{streak(progress)}</b>
          <span>Day streak</span>
        </div>
        <div>
          <b>{Object.keys(progress.done).length}</b>
          <span>Milestones</span>
        </div>
        <div>
          <b>{completedProjects.length}</b>
          <span>Projects done</span>
        </div>
      </div>

      <h2 style={{ fontSize: 22, marginBottom: 14 }}>Badges</h2>
      <div className="bgrid">
        {BADGES.map(([id, title, desc]) => {
          const unlocked = Boolean(progress.badges[id]);
          return (
            <div key={id} className={`badge${unlocked ? '' : ' off'}`}>
              <span className="bi">
                <Icon name={unlocked ? BICON[id] : 'lock'} />
              </span>
              <b>{title}</b>
              <span>{desc}</span>
            </div>
          );
        })}
      </div>

      <h2 style={{ fontSize: 22, margin: '32px 0 14px' }}>Completed projects</h2>
      {completedProjects.length > 0 ? (
        <div className="card">
          {completedProjects.map((x) => {
            const repo = progress.proj[x.id]?.repo;
            return (
              <div key={x.id} className="lrow">
                <div>
                  <b>{x.t}</b>
                  <span className="sm muted">
                    {RM[x.rid].short}, Level {x.lv + 1}
                  </span>
                </div>
                {repo && repo.indexOf('https://') === 0 ? (
                  <a
                    className="btn btn-s btn-sm"
                    href={repo}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Repository <Icon name="ext" />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    onClick={(e) => openModal({ type: 'project', id: x.id }, e.currentTarget)}
                  >
                    Add repo link
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <Illustration kind="path" />
          <p>Finish a project and it appears here, ready to show.</p>
          <Link className="btn btn-g btn-sm" to="/projects">
            Browse projects
          </Link>
        </div>
      )}

      <div
        className="card"
        style={{
          marginTop: 32,
          display: 'flex',
          gap: 16,
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <b>Reset progress</b>
          <p className="muted sm">
            Clears XP, milestones, projects, badges and streaks for this account.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-d btn-sm"
          onClick={(e) => openModal({ type: 'reset' }, e.currentTarget)}
        >
          Reset progress
        </button>
      </div>
    </>
  );
}
