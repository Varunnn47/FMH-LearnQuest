import { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { RoadmapCard } from '../components/RoadmapCard';
import { useAuth } from '../context/AuthContext';
import { useApiQuery } from '../hooks/useApiQuery';

export default function ExplorePage() {
  const { progress, toggleVote } = useAuth();
  const roadmaps = useApiQuery('/roadmaps');
  const upcoming = useApiQuery('/roadmaps/upcoming');
  const [voteError, setVoteError] = useState('');

  const roadmapCards = (roadmaps.data || []).map((roadmap) => ({
    id: roadmap.slug,
    name: roadmap.name,
    short: roadmap.short_name,
    tag: roadmap.tagline,
    desc: roadmap.description,
    stage_count: roadmap.stage_count,
    milestone_count: roadmap.milestone_count,
    project_count: roadmap.project_count,
    progress_pct: roadmap.progress_pct,
    stages: Array.from({ length: roadmap.stage_count }, () => ({})),
    stage_states: roadmap.stage_states,
  }));

  const handleVote = async (slug) => {
    setVoteError('');
    const result = await toggleVote(slug);
    if (!result) setVoteError('Your vote could not be saved. Please try again.');
    else upcoming.refresh();
  };

  return (
    <>
      <PageHeader
        title="Explore roadmaps"
        subtitle="Pick a route. Each one has six levels and a project at every level."
      />
      {(roadmaps.loading || upcoming.loading) && <p role="status">Loading learning paths...</p>}
      {(roadmaps.error || upcoming.error || voteError) && (
        <p className="note" role="alert">
          {roadmaps.error || upcoming.error || voteError}
        </p>
      )}
      {!roadmaps.loading && (
        <div className="rm-grid bento" style={{ marginTop: 0 }}>
          {roadmapCards.map((roadmap) => (
            <RoadmapCard key={roadmap.id} roadmap={roadmap} progress={progress} />
          ))}
        </div>
      )}
      <h2 style={{ fontSize: 22, marginTop: 40 }}>Coming next</h2>
      <p className="muted" style={{ marginTop: 4 }}>
        Vote for the roadmap you want first.
      </p>
      <div className="soon">
        {(upcoming.data || []).map((roadmap) => (
          <div key={roadmap.slug} className="card">
            <h4>{roadmap.title}</h4>
            <p className="muted sm">{roadmap.description}</p>
            <p className="sm muted">{roadmap.votes_count} votes</p>
            <button
              type="button"
              className={`btn ${roadmap.voted ? 'btn-s' : 'btn-g'} btn-sm`}
              aria-pressed={roadmap.voted}
              onClick={() => handleVote(roadmap.slug)}
            >
              {roadmap.voted ? 'Voted' : 'Vote for this'}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
