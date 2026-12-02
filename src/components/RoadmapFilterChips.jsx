import { ROADMAPS } from '../constants/roadmaps';

const OPTIONS = [
  ['all', 'All roadmaps'],
  ...ROADMAPS.map((r) => [r.id, r.short]),
];

export function RoadmapFilterChips({ value, onChange }) {
  return (
    <div className="chips" role="group" aria-label="Roadmap">
      {OPTIONS.map(([id, label]) => {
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
  );
}
