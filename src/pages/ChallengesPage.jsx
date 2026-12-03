import { Icon } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useApiQuery } from '../hooks/useApiQuery';

function ChallengeCard({ challenge, label, completeChallenge }) {
  const done = challenge.completed;

  return (
    <section className="card">
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="pill acc">{label}</span>
        <span className="pill">{challenge.roadmap_short}</span>
        <span className="pill warn">
          <Icon name="bolt" /> {challenge.xp_reward} XP
        </span>
      </div>
      <h3 style={{ marginBottom: 6 }}>{challenge.title}</h3>
      <p className="muted" style={{ marginBottom: 16 }}>
        {challenge.description}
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
            completeChallenge(
              challenge.period_key,
              challenge.xp_reward,
              `the ${label.toLowerCase()} challenge`
            )
          }
        >
          Mark complete
        </button>
      )}
      <p className="hint" style={{ marginTop: 12 }}>
        A new {label.toLowerCase()} challenge appears {label === 'Daily' ? 'tomorrow' : 'on Monday'}.
      </p>
    </section>
  );
}

export default function ChallengesPage() {
  const { progress, completeChallenge } = useAuth();
  const { data, error, loading } = useApiQuery('/challenges');

  if (loading) return <p role="status">Loading challenges...</p>;
  if (error) {
    return (
      <>
        <PageHeader title="Challenges" subtitle="Small tasks that keep your streak alive." />
        <p className="note" role="alert">
          {error}
        </p>
      </>
    );
  }

  const dailyDoneCount = data.daily_completed_count;
  const weeklyDoneCount = data.weekly_completed_count;
  const projectXp = data.xp_rules.projects;

  return (
    <>
      <PageHeader title="Challenges" subtitle="Small tasks that keep your streak alive." />
      <div className="two">
        <ChallengeCard
          challenge={{
            ...data.daily,
            completed: data.daily.completed || Boolean(progress.ch[data.daily.period_key]),
          }}
          completeChallenge={completeChallenge}
          label="Daily"
        />
        <ChallengeCard
          challenge={{
            ...data.weekly,
            completed: data.weekly.completed || Boolean(progress.ch[data.weekly.period_key]),
          }}
          completeChallenge={completeChallenge}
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
                <td>+{data.xp_rules.milestone}</td>
              </tr>
              <tr>
                <td>Clear a level</td>
                <td>+{data.xp_rules.stage_clear}</td>
              </tr>
              <tr>
                <td>Finish a Beginner project</td>
                <td>+{projectXp.Beginner}</td>
              </tr>
              <tr>
                <td>Finish an Intermediate project</td>
                <td>+{projectXp.Intermediate}</td>
              </tr>
              <tr>
                <td>Finish an Advanced project</td>
                <td>+{projectXp.Advanced}</td>
              </tr>
              <tr>
                <td>Daily challenge</td>
                <td>+{data.xp_rules.daily}</td>
              </tr>
              <tr>
                <td>Weekly challenge</td>
                <td>+{data.xp_rules.weekly}</td>
              </tr>
            </tbody>
          </table>
          <p className="hint" style={{ marginTop: 10 }}>
            Every {data.xp_rules.level_step} XP is a new level.
          </p>
        </section>

        <section className="card">
          <h3>Your record</h3>
          <table className="xtab">
            <tbody>
              <tr>
                <td>Current streak</td>
                <td>{data.current_streak} days</td>
              </tr>
              <tr>
                <td>Best streak</td>
                <td>{data.best_streak} days</td>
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
