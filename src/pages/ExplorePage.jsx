import { PageHeader } from '../components/PageHeader';
import { RoadmapCard } from '../components/RoadmapCard';
import { COMING, ROADMAPS } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';

export default function ExplorePage() {
  const { progress, toggleVote } = useAuth();

  return (
    <>
      <PageHeader
        title="Explore roadmaps"
        subtitle="Pick a route. Each one has six levels and a project at every level."
      />
      <div className="rm-grid bento" style={{ marginTop: 0 }}>
        {ROADMAPS.map((r) => (
          <RoadmapCard key={r.id} roadmap={r} progress={progress} />
        ))}
      </div>
      <h2 style={{ fontSize: 22, marginTop: 40 }}>Coming next</h2>
      <p className="muted" style={{ marginTop: 4 }}>
        Vote for the roadmap you want first.
      </p>
      <div className="soon">
        {COMING.map(([id, title, desc]) => {
          const voted = Boolean(progress.votes[id]);
          return (
            <div key={id} className="card">
              <h4>{title}</h4>
              <p className="muted sm">{desc}</p>
              <button
                type="button"
                className={`btn ${voted ? 'btn-s' : 'btn-g'} btn-sm`}
                aria-pressed={voted}
                onClick={() => toggleVote(id)}
              >
                {voted ? 'Voted' : 'Vote for this'}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
