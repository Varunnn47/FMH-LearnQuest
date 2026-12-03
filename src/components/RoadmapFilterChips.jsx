import { useApiQuery } from '../hooks/useApiQuery';

export function RoadmapFilterChips({ value, onChange }) {
  const { data: roadmaps, error } = useApiQuery('/roadmaps');
  const options = [
    ['all', 'All roadmaps'],
    ...(roadmaps || []).map((roadmap) => [roadmap.slug, roadmap.short_name]),
  ];

  return (
    <>
      <div className="chips" role="group" aria-label="Roadmap">
        {options.map(([id, label]) => {
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              className={`fchip${active ? ' on' : ''}`}
              aria-pressed={active}
              onClick={() => onChange(id)}
            >
              {label}
            </button>
          );
        })}
      </div>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
