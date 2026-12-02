import { ICON_PATHS } from './Icons';

function wrap2(text) {
  const w = text.split(' ');
  if (w.length < 2) return [text, ''];
  let best = 1;
  let bd = 1e9;
  for (let k = 1; k < w.length; k += 1) {
    const a = w.slice(0, k).join(' ').length;
    const b = w.slice(k).join(' ').length;
    const df = Math.abs(a - b);
    if (df < bd) {
      bd = df;
      best = k;
    }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

export function RoadmapMap({ states, labels, selected, live = false, onSelectStage }) {
  const n = states.length;
  const W = 980;
  const H = 290;
  const xs = [];
  const ys = [];

  for (let i = 0; i < n; i += 1) {
    xs.push(95 + (i * (W - 190)) / (n - 1));
    ys.push(i % 2 ? 176 : 92);
  }

  return (
    <div className="map">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Roadmap with ${n} levels`}>
        {Array.from({ length: n - 1 }, (_, idx) => {
          const i = idx + 1;
          const mx = (xs[i - 1] + xs[i]) / 2;
          const on = states[i - 1] === 'done';
          const dash = states[i] === 'lock' && !on;
          return (
            <path
              key={`seg-${i}`}
              className={`mseg${on ? ' on' : ''}${dash ? ' dash' : ''}`}
              d={`M${xs[i - 1]} ${ys[i - 1]}C${mx} ${ys[i - 1]} ${mx} ${ys[i]} ${xs[i]} ${ys[i]}`}
            />
          );
        })}
        {states.map((s, i) => {
          const l = wrap2(labels[i]);
          const x = xs[i];
          const y = ys[i];
          const stateLabel = s === 'done' ? 'completed' : s === 'cur' ? 'current' : 'locked';
          const ariaLabel = `Level ${i + 1}: ${labels[i]}, ${stateLabel}`;
          const tr = `translate(${x - 14} ${y - 14}) scale(1.17)`;

          const handleKeyDown = (e) => {
            if (!live) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectStage?.(i);
            }
          };

          return (
            <g
              key={`node-${i}`}
              className={`mn ${s}${selected === i ? ' sel' : ''}`}
              data-live={live ? 'true' : undefined}
              role={live ? 'button' : undefined}
              tabIndex={live ? 0 : undefined}
              aria-label={live ? ariaLabel : undefined}
              onClick={live ? () => onSelectStage?.(i) : undefined}
              onKeyDown={live ? handleKeyDown : undefined}
            >
              <circle className="h" cx={x} cy={y} r="38" />
              <circle className="c" cx={x} cy={y} r="30" />
              {s === 'done' ? (
                <g className="ico" transform={tr}>
                  {ICON_PATHS.check}
                </g>
              ) : s === 'lock' ? (
                <g className="ico" transform={tr}>
                  {ICON_PATHS.lock}
                </g>
              ) : (
                <text className="num" x={x} y={y}>
                  {i + 1}
                </text>
              )}
              <text className="s" x={x} y={y + 54}>
                Level {i + 1}
              </text>
              <text className="t" x={x} y={y + 72}>
                {l[0]}
              </text>
              {l[1] && (
                <text className="t" x={x} y={y + 88}>
                  {l[1]}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
