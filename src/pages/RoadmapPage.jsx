import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { ProgressBar } from '../components/ProgressBar';
import { ProjectActions } from '../components/ProjectActions';
import { RoadmapMap } from '../components/RoadmapMap';
import { StatusPill } from '../components/StatusPill';
import { XP } from '../constants/gamification';
import { PBY, RM } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { useToast } from '../context/ToastContext';
import {
  currentStage,
  msKey,
  pstatus,
  rmPct,
  stageComplete,
  stageDone,
  stageUnlocked,
} from '../utils/progress';
import NotFoundPage from './NotFoundPage';

export default function RoadmapPage() {
  const { id } = useParams();
  const { progress, markRoadmapVisited, toggleMilestone, toggleSavedResource } = useAuth();
  const { openModal } = useModal();
  const { showToast } = useToast();

  const roadmap = RM[id];
  const [openStage, setOpenStage] = useState(() =>
    roadmap && progress ? currentStage(progress, roadmap.id) : 0
  );

  useEffect(() => {
    if (!roadmap || !progress) return;
    setOpenStage(currentStage(progress, roadmap.id));
    markRoadmapVisited(roadmap.id);
    // Only reset stage selection and mark visited when roadmap id changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!roadmap) {
    return <NotFoundPage />;
  }

  const pct = rmPct(progress, id);
  const totalMilestones = roadmap.stages.reduce((acc, s) => acc + s.m.length, 0);
  const completedCount = Object.keys(progress.done).filter(
    (k) => k.indexOf(`${id}-`) === 0
  ).length;

  const states = roadmap.stages.map((_, i) =>
    stageComplete(progress, id, i) ? 'done' : stageUnlocked(progress, id, i) ? 'cur' : 'lock'
  );

  const selected =
    openStage != null && stageUnlocked(progress, id, openStage)
      ? openStage
      : currentStage(progress, id);

  const handleSelectStage = (i) => {
    if (!stageUnlocked(progress, id, i)) {
      showToast(`Finish all Level ${i} milestones to unlock Level ${i + 1}.`);
      return;
    }
    setOpenStage(i);
  };

  const stage = roadmap.stages[selected];
  const doneInStage = stageDone(progress, id, selected);
  const totalInStage = stage.m.length;
  const project = PBY[`${id}-${selected}`];
  const projStatus = pstatus(progress, project.id);

  return (
    <>
      <Link className="back" to="/explore">
        <Icon name="arrow" /> Explore
      </Link>
      <header className="rm-head">
        <h1>{roadmap.name}</h1>
        <p className="muted" style={{ maxWidth: '62ch' }}>
          {roadmap.desc}
        </p>
        <div style={{ maxWidth: 520 }}>
          <div className="between sm">
            <span className="muted">
              {completedCount} of {totalMilestones} milestones
            </span>
            <b>{pct}%</b>
          </div>
          <ProgressBar value={pct} />
        </div>
      </header>

      <div className="card" style={{ padding: '14px 10px 6px' }}>
        <RoadmapMap
          states={states}
          labels={roadmap.stages.map((s) => s.t)}
          selected={selected}
          live
          onSelectStage={handleSelectStage}
        />
      </div>

      <section className="card" style={{ padding: 0, marginTop: 20 }}>
        <div className="between" style={{ padding: '22px 22px 0', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ fontSize: 24 }}>
              Level {selected + 1}: {stage.t}
            </h2>
            <p className="muted">{stage.focus}</p>
          </div>
          <span className={`pill ${doneInStage === totalInStage ? 'good' : 'acc'}`}>
            {doneInStage} of {totalInStage} milestones
          </span>
        </div>

        <div className="st-body" style={{ marginTop: 18 }}>
          <section>
            <h4>What should I learn?</h4>
            <ul>
              {stage.m.map((text, j) => {
                const k = msKey(id, selected, j);
                const checked = Boolean(progress.done[k]);
                return (
                  <li key={k}>
                    <button
                      type="button"
                      className="ms"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleMilestone(id, selected, j)}
                    >
                      <span className="box">
                        <Icon name="check" />
                      </span>
                      <span>{text}</span>
                      <span className="xp">+{XP.ms} XP</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h4>Where can I learn it?</h4>
            <ul>
              {stage.r.map((res, j) => {
                const resId = `${id}-${selected}-${j}`;
                const saved = Boolean(progress.saved[resId]);
                return (
                  <li key={resId} className="res">
                    <a href={res.u} target="_blank" rel="noopener noreferrer">
                      <span className="pill">{res.ty}</span>
                      {res.t}
                      <Icon name="ext" />
                    </a>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-pressed={saved}
                      aria-label={saved ? 'Remove from saved' : 'Save resource'}
                      onClick={() => toggleSavedResource(resId)}
                    >
                      <Icon name="bookmark" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h4>What should I explore?</h4>
            <div className="chips">
              {stage.tools.map((tool) => (
                <span key={tool} className="chip">
                  {tool}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h4>What&apos;s next?</h4>
            <p className="muted">{stage.next}</p>
            {selected < roadmap.stages.length - 1 &&
              (stageComplete(progress, id, selected) ? (
                <button
                  type="button"
                  className="btn btn-p btn-sm"
                  style={{ marginTop: 12 }}
                  onClick={() => handleSelectStage(selected + 1)}
                >
                  Go to Level {selected + 2} <Icon name="arrow" />
                </button>
              ) : (
                <p className="hint" style={{ marginTop: 8 }}>
                  Finish all {totalInStage} milestones to unlock Level {selected + 2}.
                </p>
              ))}
          </section>

          <section className="wide">
            <h4>What should I build?</h4>
            <div className="pj">
              <div className="between">
                <h5>{project.t}</h5>
                <StatusPill status={projStatus} />
              </div>
              <p className="muted">{project.d}</p>
              <div className="row">
                <span className="pill warn">{project.diff}</span>
                {project.skills.map((sk) => (
                  <span key={sk} className="chip">
                    {sk}
                  </span>
                ))}
              </div>
              <div className="row">
                <ProjectActions project={project} status={projStatus} />
                <button
                  type="button"
                  className="btn btn-g btn-sm"
                  onClick={(e) => openModal({ type: 'project', id: project.id }, e.currentTarget)}
                >
                  View details
                </button>
              </div>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}
