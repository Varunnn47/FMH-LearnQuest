import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon, Illustration } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { RoadmapFilterChips } from '../components/RoadmapFilterChips';
import { useAuth } from '../context/AuthContext';
import { useApiQuery } from '../hooks/useApiQuery';

const RESOURCE_TYPES = ['all', 'Docs', 'Tutorial', 'Course', 'Video', 'Interactive', 'Book'];

export default function ResourcesPage() {
  const { progress, toggleSavedResource } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const rid = searchParams.get('rid') || 'all';
  const ty = searchParams.get('ty') || 'all';
  const savedOnly = searchParams.get('saved') === '1';
  const q = searchParams.get('q') || '';

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === false) next.delete(key);
    else next.set(key, value === true ? '1' : value);
    setSearchParams(next, { replace: true });
  };
  const clearFilters = () => setSearchParams({}, { replace: true });

  const query = new URLSearchParams({ page: '1', page_size: '200' });
  if (rid !== 'all') query.set('rid', rid);
  if (ty !== 'all') query.set('ty', ty);
  if (savedOnly) query.set('saved', 'true');
  if (q) query.set('q', q);

  const { data, error, loading } = useApiQuery(`/resources?${query.toString()}`);
  const resources = useMemo(
    () =>
      (data?.items || []).map((resource) => ({
        ...resource,
        id: resource.slug,
        rid: resource.roadmap_slug,
        lv: resource.stage_order,
        t: resource.title,
        u: resource.url,
        ty: resource.resource_type,
      })),
    [data]
  );
  const noSavedAtAll = savedOnly && Object.keys(progress.saved).length === 0;

  return (
    <>
      <PageHeader
        title="Resources"
        subtitle={`Docs, tutorials and videos picked for each level. ${data?.meta.total ?? '...'} in total.`}
      />
      <div className="filters">
        <RoadmapFilterChips value={rid} onChange={(value) => updateFilter('rid', value)} />
        <div className="chips" role="group" aria-label="Type">
          {RESOURCE_TYPES.map((type) => {
            const active = ty === type;
            return (
              <button
                key={type}
                type="button"
                className={`fchip${active ? ' on' : ''}`}
                aria-pressed={active}
                onClick={() => updateFilter('ty', type)}
              >
                {type === 'all' ? 'All types' : type}
              </button>
            );
          })}
        </div>
        <div className="fbar">
          <input
            className="inp"
            type="search"
            placeholder="Search resources"
            aria-label="Search resources"
            value={q}
            onChange={(event) => updateFilter('q', event.target.value)}
          />
          <button
            type="button"
            className={`btn ${savedOnly ? 'btn-p' : 'btn-g'}`}
            aria-pressed={savedOnly}
            onClick={() => updateFilter('saved', !savedOnly)}
          >
            <Icon name="bookmark" /> Saved only
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: '6px 20px' }}>
        {loading && <p role="status">Loading resources...</p>}
        {error && (
          <p className="note" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && resources.length === 0 && (
          <div className="empty">
            <Illustration kind="saved" />
            <p>
              {noSavedAtAll
                ? 'You have not saved any resources yet. Tap the bookmark on a resource to keep it here.'
                : 'No resources match these filters.'}
            </p>
            <button type="button" className="btn btn-g btn-sm" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        )}
        {!loading &&
          !error &&
          resources.map((resource) => {
            const saved = Boolean(progress.saved[resource.id]);
            return (
              <div key={resource.id} className="rrow">
                <div>
                  <b>
                    <a
                      href={resource.u}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lnk"
                    >
                      {resource.t}
                    </a>
                  </b>
                  <span className="sm muted">
                    {resource.roadmap_short}, Level {resource.lv + 1}
                  </span>
                </div>
                <span className="pill">{resource.ty}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-pressed={saved}
                  aria-label={saved ? 'Remove from saved' : 'Save resource'}
                  onClick={() => toggleSavedResource(resource.id)}
                >
                  <Icon name="bookmark" />
                </button>
              </div>
            );
          })}
      </div>
    </>
  );
}
