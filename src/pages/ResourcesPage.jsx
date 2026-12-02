import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon, Illustration } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { RoadmapFilterChips } from '../components/RoadmapFilterChips';
import { RESOURCES, RM } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';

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
    if (!value || value === 'all' || value === false) {
      next.delete(key);
    } else {
      next.set(key, value === true ? '1' : value);
    }
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const filteredResources = useMemo(() => {
    const query = q.toLowerCase();
    return RESOURCES.filter(
      (x) =>
        (rid === 'all' || x.rid === rid) &&
        (ty === 'all' || x.ty === ty) &&
        (!savedOnly || Boolean(progress.saved[x.id])) &&
        (!query || x.t.toLowerCase().includes(query))
    );
  }, [progress, rid, ty, savedOnly, q]);

  const noSavedAtAll = savedOnly && Object.keys(progress.saved).length === 0;

  return (
    <>
      <PageHeader
        title="Resources"
        subtitle={`Docs, tutorials and videos picked for each level. ${RESOURCES.length} in total.`}
      />
      <div className="filters">
        <RoadmapFilterChips value={rid} onChange={(val) => updateFilter('rid', val)} />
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
            onChange={(e) => updateFilter('q', e.target.value)}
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
        {filteredResources.length === 0 ? (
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
        ) : (
          filteredResources.map((x) => {
            const saved = Boolean(progress.saved[x.id]);
            return (
              <div key={x.id} className="rrow">
                <div>
                  <b>
                    <a
                      href={x.u}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lnk"
                    >
                      {x.t}
                    </a>
                  </b>
                  <span className="sm muted">
                    {RM[x.rid].short}, Level {x.lv + 1}
                  </span>
                </div>
                <span className="pill">{x.ty}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-pressed={saved}
                  aria-label={saved ? 'Remove from saved' : 'Save resource'}
                  onClick={() => toggleSavedResource(x.id)}
                >
                  <Icon name="bookmark" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
