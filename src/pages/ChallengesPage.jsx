import { Icon } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { LVL, XP, PXP } from '../constants/gamification';
import { RM } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { today, weekKey } from '../utils/date';
import { dailyC, streak, weeklyC } from '../utils/progress';

function ChallengeCard({ challenge, challengeKey, xp, note, label }) {
  const { progress, completeChallenge } = useAuth();
  const done = Boolean(progress.ch[challengeKey]);
  const roadmapId = challenge[2];

  return (
    <section className="card">
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="pill acc">{label}</span>
        <span className="pill">{roadmapId ? RM[roadmapId].short : 'Any roadmap'}</span>
        <span className="pill warn">
          <Icon name="bolt" /> {xp} XP
        </span>
      </div>
      <h3 style={{ marginBottom: 6 }}>{challenge[0]}</h3>
      <p className="muted" style={{ marginBottom: 16 }}>
        {challenge[1]}
      </p>
      {done ? (
        <span className="pill good">
          <Icon name="check" /> Completed
        </span>
      ) : (
        <button
          type="button"
          className="btn btn-p"
          onClick={() =>
            completeChallenge(challengeKey, xp, `the ${label.toLowerCase()} challenge`)
          }
        >
          Mark complete
        </button>
      )}
      <p className="hint" style={{ marginTop: 12 }}>
        {note}
      </p>
    </section>
  );
}

export default function ChallengesPage() {
  const { progress } = useAuth();
  const dailyDoneCount = Object.keys(progress.ch).filter((k) => k[0] === 'd').length;
  const weeklyDoneCount = Object.keys(progress.ch).filter((k) => k[0] === 'w').length;

  return (
    <>
      <PageHeader title="Challenges" subtitle="Small tasks that keep your streak alive." />
      <div className="two">
        <ChallengeCard
          challenge={dailyC()}
          challengeKey={`d-${today()}`}
          xp={XP.daily}
          note="A new daily challenge appears tomorrow."
          label="Daily"
        />
        <ChallengeCard
          challenge={weeklyC()}
          challengeKey={`w-${weekKey()}`}
          xp={XP.weekly}
          note="A new weekly challenge appears on Monday."
          label="Weekly"
        />
      </div>

      <div className="two" style={{ marginTop: 20 }}>
        <section className="card">
          <h3>How XP works</h3>
          <table className="xtab">
            <tbody>
              <tr>
                <td>Complete a milestone</td>
                <td>+{XP.ms}</td>
              </tr>
              <tr>
                <td>Clear a level</td>
                <td>+{XP.clear}</td>
              </tr>
              <tr>
                <td>Finish a Beginner project</td>
                <td>+{PXP.Beginner}</td>
              </tr>
              <tr>
                <td>Finish an Intermediate project</td>
                <td>+{PXP.Intermediate}</td>
              </tr>
              <tr>
                <td>Finish an Advanced project</td>
                <td>+{PXP.Advanced}</td>
              </tr>
              <tr>
                <td>Daily challenge</td>
                <td>+{XP.daily}</td>
              </tr>
              <tr>
                <td>Weekly challenge</td>
                <td>+{XP.weekly}</td>
              </tr>
            </tbody>
          </table>
          <p className="hint" style={{ marginTop: 10 }}>
            Every {LVL} XP is a new level.
          </p>
        </section>

        <section className="card">
          <h3>Your record</h3>
          <table className="xtab">
            <tbody>
              <tr>
                <td>Current streak</td>
                <td>{streak(progress)} days</td>
              </tr>
              <tr>
                <td>Best streak</td>
                <td>{progress.best} days</td>
              </tr>
              <tr>
                <td>Daily challenges done</td>
                <td>{dailyDoneCount}</td>
              </tr>
              <tr>
                <td>Weekly challenges done</td>
                <td>{weeklyDoneCount}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
