import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { RoadmapFilterChips } from '../components/RoadmapFilterChips';
import { StatusPill } from '../components/StatusPill';
import { PROJECTS, RM } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { pstatus } from '../utils/progress';

export default function ProjectsPage() {
  const { progress } = useAuth();
  const { openModal } = useModal();
  const [searchParams, setSearchParams] = useSearchParams();

  const rid = searchParams.get('rid') || 'all';
  const diff = searchParams.get('diff') || 'all';
  const status = searchParams.get('status') || 'all';
  const q = searchParams.get('q') || '';

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const filteredProjects = useMemo(() => {
    const query = q.toLowerCase();
    return PROJECTS.filter(
      (x) =>
        (rid === 'all' || x.rid === rid) &&
        (diff === 'all' || x.diff === diff) &&
        (status === 'all' || pstatus(progress, x.id) === status) &&
        (!query || `${x.t} ${x.d} ${x.skills.join(' ')}`.toLowerCase().includes(query))
    );
  }, [progress, rid, diff, status, q]);

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle="Learning sticks when you build. Pick one that fits your level."
      />
      <div className="filters">
        <RoadmapFilterChips value={rid} onChange={(val) => updateFilter('rid', val)} />
        <div className="fbar">
          <input
            className="inp"
            type="search"
            placeholder="Search projects or skills"
            aria-label="Search projects"
            value={q}
            onChange={(e) => updateFilter('q', e.target.value)}
          />
          <select
            className="inp"
            aria-label="Difficulty"
            value={diff}
            onChange={(e) => updateFilter('diff', e.target.value)}
          >
            <option value="all">Any difficulty</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <select
            className="inp"
            aria-label="Status"
            value={status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="all">Any status</option>
            <option value="todo">Not started</option>
            <option value="progress">In progress</option>
            <option value="done">Completed</option>
          </select>
        </div>
      </div>

      <div className="pgrid">
        {filteredProjects.length === 0 ? (
          <div className="empty" style={{ gridColumn: '1 / -1' }}>
            <p>No projects match these filters.</p>
            <button type="button" className="btn btn-g btn-sm" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          filteredProjects.map((x) => {
            const s = pstatus(progress, x.id);
            return (
              <article key={x.id} className="card pcard">
                <div className="between">
                  <span className="pill acc">
                    {RM[x.rid].short}, Level {x.lv + 1}
                  </span>
                  <span className="pill warn">{x.diff}</span>
                </div>
                <h3>{x.t}</h3>
                <p className="muted sm">{x.d}</p>
                <div className="chips">
                  {x.skills.slice(0, 3).map((k) => (
                    <span key={k} className="chip">
                      {k}
                    </span>
                  ))}
                </div>
                <div className="between">
                  <StatusPill status={s} />
                  <button
                    type="button"
                    className="btn btn-g btn-sm"
                    onClick={(e) => openModal({ type: 'project', id: x.id }, e.currentTarget)}
                  >
                    View details
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </>
  );
}
