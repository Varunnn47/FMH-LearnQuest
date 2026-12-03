import { Link } from 'react-router-dom';
import { rmPct } from '../utils/progress';
import { MiniRoute } from './MiniRoute';
import { ProgressBar } from './ProgressBar';

export function RoadmapCard({ roadmap, progress }) {
  const total =
    roadmap.milestone_count ??
    roadmap.stages.reduce((acc, s) => acc + (s.m?.length || 0), 0);
  const pct = roadmap.progress_pct ?? (progress ? rmPct(progress, roadmap.id) : 0);

  return (
    <article className="card rmc">
      <MiniRoute roadmap={roadmap} progress={progress} />
      <h3>{roadmap.name}</h3>
      <p className="muted">{roadmap.tag}</p>
      <p>{roadmap.desc}</p>
      <div className="stats">
        <div>
          <b>{roadmap.stage_count ?? roadmap.stages.length}</b>
          <span>Levels</span>
        </div>
        <div>
          <b>{total}</b>
          <span>Milestones</span>
        </div>
        <div>
          <b>{roadmap.project_count ?? roadmap.stages.length}</b>
          <span>Projects</span>
        </div>
      </div>
      {progress && (
        <div>
          <div className="between sm">
            <span className="muted">Progress</span>
            <b>{pct}%</b>
          </div>
          <ProgressBar value={pct} />
        </div>
      )}
      {progress ? (
        <Link
          className={`btn ${pct > 0 ? 'btn-p' : 'btn-g'} btn-block`}
          to={`/roadmap/${roadmap.id}`}
        >
          {pct === 100 ? 'Review roadmap' : pct > 0 ? 'Continue' : 'Start roadmap'}
        </Link>
      ) : (
        <Link className="btn btn-g btn-block" to="/signup">
          Start this roadmap
        </Link>
      )}
    </article>
  );
}
