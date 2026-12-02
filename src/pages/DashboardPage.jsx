import { Link } from 'react-router-dom';
import { Icon, Illustration } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { ProgressBar } from '../components/ProgressBar';
import { BADGES, BICON, XP } from '../constants/gamification';
import { PROJECTS, RM, ROADMAPS } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { rel, today, ymd } from '../utils/date';
import {
  currentStage,
  dailyC,
  lvl,
  msKey,
  pstatus,
  rmPct,
  streak,
} from '../utils/progress';

export default function DashboardPage() {
  const { user, progress, completeChallenge } = useAuth();
  const { openModal } = useModal();

  const levelInfo = lvl(progress.xp);
  const firstName = user.name.split(' ')[0];
  const curId =
    progress.lastRm && RM[progress.lastRm]
      ? progress.lastRm
      : user.interest && RM[user.interest]
        ? user.interest
        : 'web';
  const curRoadmap = RM[curId];
  const cs = currentStage(progress, curId);
  const stage = curRoadmap.stages[cs];
  const pct = rmPct(progress, curId);
  const nextMilestoneIdx = stage.m.findIndex((_, j) => !progress.done[msKey(curId, cs, j)]);

  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push([ymd(d), 'SMTWTFS'[d.getDay()], i === 0]);
  }

  const dc = dailyC();
  const dk = `d-${today()}`;
  const dailyDone = Boolean(progress.ch[dk]);
  const ongoing = PROJECTS.filter((x) => pstatus(progress, x.id) === 'progress');
  const earnedBadges = BADGES.filter((b) => progress.badges[b[0]])
    .sort((a, b) => progress.badges[b[0]] - progress.badges[a[0]])
    .slice(0, 4);

  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <>
      <PageHeader title={`Welcome back, ${firstName}`} subtitle={dateLabel} />
      <div className="dash">
        <div className="stack">
          {pct === 100 ? (
            <section className="card go">
              <p className="meta">Roadmap complete</p>
              <h2>You finished {curRoadmap.name}</h2>
              <p className="meta">Pick another roadmap to keep your streak going.</p>
              <div style={{ marginTop: 18 }}>
                <Link className="btn btn-w" to="/explore">
                  Explore roadmaps
                </Link>
              </div>
            </section>
          ) : (
            <section className="card go">
              <p className="meta">Continue where you left off</p>
              <h2>{stage.m[nextMilestoneIdx]}</h2>
              <p className="meta">
                {curRoadmap.name}, Level {cs + 1}: {stage.t}
              </p>
              <ProgressBar value={pct} />
              <div className="between">
                <span className="meta">{pct}% of roadmap</span>
                <Link className="btn btn-w btn-sm" to={`/roadmap/${curId}`}>
                  Continue <Icon name="arrow" />
                </Link>
              </div>
            </section>
          )}

          <section className="card">
            <h3>Your roadmaps</h3>
            {ROADMAPS.map((r) => {
              const q = rmPct(progress, r.id);
              return (
                <div key={r.id} className="lrow">
                  <div>
                    <b>{r.name}</b>
                    <ProgressBar value={q} />
                  </div>
                  <span className="sm muted" style={{ width: 38, textAlign: 'right' }}>
                    {q}%
                  </span>
                  <Link className="btn btn-s btn-sm" to={`/roadmap/${r.id}`}>
                    {q > 0 ? 'Open' : 'Start'}
                  </Link>
                </div>
              );
            })}
          </section>

          <section className="card">
            <div className="between">
              <h3>Projects in progress</h3>
              <Link className="lnk sm" to="/projects">
                All projects
              </Link>
            </div>
            {ongoing.length > 0 ? (
              ongoing.map((x) => (
                <div key={x.id} className="lrow">
                  <div>
                    <b>{x.t}</b>
                    <span className="sm muted">
                      {RM[x.rid].short}, Level {x.lv + 1}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    onClick={(e) => openModal({ type: 'project', id: x.id }, e.currentTarget)}
                  >
                    Open
                  </button>
                </div>
              ))
            ) : (
              <div className="empty">
                <Illustration kind="build" />
                <p>No projects in progress yet.</p>
                <Link className="btn btn-g btn-sm" to="/projects">
                  Pick a project
                </Link>
              </div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <div className="lv">
              <b>Level {levelInfo.n}</b>
              <span className="muted">{levelInfo.title}</span>
            </div>
            <div style={{ margin: '10px 0 8px' }}>
              <ProgressBar value={levelInfo.pct} />
            </div>
            <p className="sm muted">
              {progress.xp} XP total, {levelInfo.next} XP to Level {levelInfo.n + 1}
            </p>
          </section>

          <section className="card">
            <div className="between">
              <h3 style={{ margin: 0 }}>{streak(progress)} day streak</h3>
              <span style={{ color: '#f5820b' }}>
                <Icon name="flame" />
              </span>
            </div>
            <div className="strip">
              {days.map(([key, dayChar, isToday]) => (
                <span
                  key={key}
                  className={`${progress.days[key] ? 'on ' : ''}${isToday ? 'td' : ''}`}
                >
                  <i />
                  {dayChar}
                </span>
              ))}
            </div>
          </section>

          <section className="card">
            <h3>Today&apos;s challenge</h3>
            <b>{dc[0]}</b>
            <p className="sm muted" style={{ margin: '4px 0 14px' }}>
              {dc[1]}
            </p>
            {dailyDone ? (
              <span className="pill good">
                <Icon name="check" /> Completed, +{XP.daily} XP
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-p btn-sm"
                onClick={() => completeChallenge(dk, XP.daily, 'the daily challenge')}
              >
                Mark complete, +{XP.daily} XP
              </button>
            )}
          </section>

          <section className="card">
            <div className="between">
              <h3>Badges</h3>
              <Link className="lnk sm" to="/profile">
                All
              </Link>
            </div>
            {earnedBadges.length > 0 ? (
              <div className="badges">
                {earnedBadges.map((b) => (
                  <span key={b[0]} className="pill acc">
                    <Icon name={BICON[b[0]]} />
                    {b[1]}
                  </span>
                ))}
              </div>
            ) : (
              <p className="muted sm">Complete one milestone to earn First step.</p>
            )}
          </section>

          <section className="card">
            <h3>Recent activity</h3>
            {progress.log.length > 0 ? (
              progress.log.slice(0, 5).map((a, idx) => (
                <div key={`${a.t}-${idx}`} className="lrow">
                  <div>
                    <span>{a.m}</span>
                  </div>
                  <span className="sm muted">{rel(a.t)}</span>
                </div>
              ))
            ) : (
              <p className="muted sm">Your activity shows up here.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
