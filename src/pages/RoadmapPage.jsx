import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { ProgressBar } from '../components/ProgressBar';
import { ProjectActions } from '../components/ProjectActions';
import { RoadmapMap } from '../components/RoadmapMap';
import { StatusPill } from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { useToast } from '../context/ToastContext';
import { useApiQuery } from '../hooks/useApiQuery';
import { pstatus } from '../utils/progress';
import NotFoundPage from './NotFoundPage';

function adaptRoadmap(data) {
  return {
    id: data.slug,
    name: data.name,
    short: data.short_name,
    desc: data.description,
    stages: data.stages.map((stage) => ({
      t: stage.title,
      focus: stage.focus,
      m: stage.milestones.map((milestone) => milestone.title),
      milestoneKeys: stage.milestones.map((milestone) => milestone.key),
      milestoneRewards: stage.milestones.map((milestone) => milestone.xp_reward),
      r: stage.resources.map((resource) => ({
        id: resource.slug,
        t: resource.title,
        u: resource.url,
        ty: resource.resource_type,
      })),
      tools: stage.tools,
      p: {
        id: stage.project.slug,
        rid: stage.project.roadmap_slug,
        lv: stage.project.stage_order,
        t: stage.project.title,
        d: stage.project.description,
        diff: stage.project.difficulty,
        skills: stage.project.skills,
        out: stage.project.expected_outcome,
        ext: stage.project.extensions,
        tools: stage.project.tools,
        xp_reward: stage.project.xp_reward,
      },
      next: stage.next_text,
    })),
  };
}

export default function RoadmapPage() {
  const { id } = useParams();
  const { progress, markRoadmapVisited, toggleMilestone, toggleSavedResource } = useAuth();
  const { openModal } = useModal();
  const { showToast } = useToast();
  const { data, error, loading } = useApiQuery(`/roadmaps/${encodeURIComponent(id || '')}`);
  const [openStage, setOpenStage] = useState(0);

  const roadmap = useMemo(() => (data ? adaptRoadmap(data) : null), [data]);

  useEffect(() => {
    if (!data || !id) return;
    setOpenStage(data.current_stage_order);
    void markRoadmapVisited(id);
  }, [data, id, markRoadmapVisited]);

  if (loading) return <p role="status">Loading roadmap...</p>;
  if (error) {
    return (
      <>
        <p className="note" role="alert">
          {error}
        </p>
        <Link className="btn btn-g btn-sm" to="/explore">
          Back to explore
        </Link>
      </>
    );
  }
  if (!roadmap) return <NotFoundPage />;

  const milestoneDone = (stageIndex, milestoneIndex) =>
    Boolean(progress.done[roadmap.stages[stageIndex].milestoneKeys[milestoneIndex]]);
  const stageDone = (stageIndex) =>
    roadmap.stages[stageIndex].milestoneKeys.filter((key) => progress.done[key]).length;
  const stageComplete = (stageIndex) =>
    stageDone(stageIndex) === roadmap.stages[stageIndex].m.length;
  const stageUnlocked = (stageIndex) => stageIndex === 0 || stageComplete(stageIndex - 1);
  const firstIncomplete = roadmap.stages.findIndex((_stage, index) => !stageComplete(index));
  const currentStage = firstIncomplete < 0 ? roadmap.stages.length - 1 : firstIncomplete;
  const selected = stageUnlocked(openStage) ? openStage : currentStage;
  const totalMilestones = roadmap.stages.reduce((total, stage) => total + stage.m.length, 0);
  const completedCount = roadmap.stages.reduce((total, stage, stageIndex) => {
    return total + stage.m.filter((_item, index) => milestoneDone(stageIndex, index)).length;
  }, 0);
  const pct = totalMilestones ? Math.round((completedCount / totalMilestones) * 100) : 0;
  const states = roadmap.stages.map((_stage, index) =>
    stageComplete(index) ? 'done' : stageUnlocked(index) ? 'cur' : 'lock'
  );

  const handleSelectStage = (stageIndex) => {
    if (!stageUnlocked(stageIndex)) {
      showToast(`Finish all Level ${stageIndex} milestones to unlock Level ${stageIndex + 1}.`);
      return;
    }
    setOpenStage(stageIndex);
  };

  const stage = roadmap.stages[selected];
  const doneInStage = stageDone(selected);
  const project = stage.p;
  const projectStatus = pstatus(progress, project.id);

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
          labels={roadmap.stages.map((item) => item.t)}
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
          <span className={`pill ${doneInStage === stage.m.length ? 'good' : 'acc'}`}>
            {doneInStage} of {stage.m.length} milestones
          </span>
        </div>

        <div className="st-body" style={{ marginTop: 18 }}>
          <section>
            <h4>What should I learn?</h4>
            <ul>
              {stage.m.map((text, milestoneIndex) => {
                const checked = milestoneDone(selected, milestoneIndex);
                return (
                  <li key={stage.milestoneKeys[milestoneIndex]}>
                    <button
                      type="button"
                      className="ms"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleMilestone(id, selected, milestoneIndex)}
                    >
                      <span className="box">
                        <Icon name="check" />
                      </span>
                      <span>{text}</span>
                      <span className="xp">+{stage.milestoneRewards[milestoneIndex]} XP</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <h4>Where can I learn it?</h4>
            <ul>
              {stage.r.map((resource) => {
                const saved = Boolean(progress.saved[resource.id]);
                return (
                  <li key={resource.id} className="res">
                    <a href={resource.u} target="_blank" rel="noopener noreferrer">
                      <span className="pill">{resource.ty}</span>
                      {resource.t}
                      <Icon name="ext" />
                    </a>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-pressed={saved}
                      aria-label={saved ? 'Remove from saved' : 'Save resource'}
                      onClick={() => toggleSavedResource(resource.id)}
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
              (stageComplete(selected) ? (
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
                  Finish all {stage.m.length} milestones to unlock Level {selected + 2}.
                </p>
              ))}
          </section>

          <section className="wide">
            <h4>What should I build?</h4>
            <div className="pj">
              <div className="between">
                <h5>{project.t}</h5>
                <StatusPill status={projectStatus} />
              </div>
              <p className="muted">{project.d}</p>
              <div className="row">
                <span className="pill warn">{project.diff}</span>
                {project.skills.map((skill) => (
                  <span key={skill} className="chip">
                    {skill}
                  </span>
                ))}
              </div>
              <div className="row">
                <ProjectActions project={project} status={projectStatus} />
                <button
                  type="button"
                  className="btn btn-g btn-sm"
                  onClick={(event) =>
                    openModal({ type: 'project', id: project.id, project }, event.currentTarget)
                  }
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
