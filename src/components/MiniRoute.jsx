import { Fragment } from 'react';
import { stageComplete, stageUnlocked } from '../utils/progress';

export function MiniRoute({ roadmap, progress }) {
  return (
    <div className="mini" aria-hidden="true">
      {roadmap.stages.map((_, i) => {
        let cls = '';
        if (roadmap.stage_states) {
          cls = roadmap.stage_states[i] === 'done' ? 'done' : roadmap.stage_states[i] === 'cur' ? 'cur' : '';
        } else if (progress) {
          cls = stageComplete(progress, roadmap.id, i)
            ? 'done'
            : stageUnlocked(progress, roadmap.id, i)
              ? 'cur'
              : '';
        }
        return (
          <Fragment key={i}>
            {i > 0 && <b />}
            <i className={cls} />
          </Fragment>
        );
      })}
    </div>
  );
}
