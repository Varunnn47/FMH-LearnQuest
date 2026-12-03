import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { RoadmapFilterChips } from '../components/RoadmapFilterChips';
import { StatusPill } from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { useApiQuery } from '../hooks/useApiQuery';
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
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => setSearchParams({}, { replace: true });
  const query = new URLSearchParams({ page: '1', page_size: '100' });
  if (rid !== 'all') query.set('rid', rid);
  if (diff !== 'all') query.set('diff', diff);
  if (status !== 'all') query.set('status', status);
  if (q) query.set('q', q);

  const { data, error, loading } = useApiQuery(`/projects?${query.toString()}`);
  const projects = useMemo(
    () =>
      (data?.items || []).map((project) => ({
        ...project,
        id: project.slug,
        rid: project.roadmap_slug,
        lv: project.stage_order,
        t: project.title,
        d: project.description,
        diff: project.difficulty,
        out: project.expected_outcome,
        ext: project.extensions,
        status: project.status,
        repo: project.repo_url,
      })),
    [data]
  );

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

      {loading && <p role="status">Loading projects...</p>}
      {error && (
        <p className="note" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && (
        <div className="pgrid">
          {projects.length === 0 ? (
            <div className="empty" style={{ gridColumn: '1 / -1' }}>
              <p>No projects match these filters.</p>
              <button type="button" className="btn btn-g btn-sm" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            projects.map((project) => {
              const projectStatus = pstatus(progress, project.id);
              return (
                <article key={project.id} className="card pcard">
                  <div className="between">
                    <span className="pill acc">
                      {project.roadmap_short}, Level {project.lv + 1}
                    </span>
                    <span className="pill warn">{project.diff}</span>
                  </div>
                  <h3>{project.t}</h3>
                  <p className="muted sm">{project.d}</p>
                  <div className="chips">
                    {project.skills.slice(0, 3).map((skill) => (
                      <span key={skill} className="chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                  <div className="between">
                    <StatusPill status={projectStatus} />
                    <button
                      type="button"
                      className="btn btn-g btn-sm"
                      onClick={(event) =>
                        openModal(
                          { type: 'project', id: project.id, project },
                          event.currentTarget
                        )
                      }
                    >
                      View details
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </>
  );
}
