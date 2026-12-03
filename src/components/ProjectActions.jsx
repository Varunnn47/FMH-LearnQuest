import { PXP } from '../constants/gamification';
import { useAuth } from '../context/AuthContext';

export function ProjectActions({ project, status, full = false }) {
  const { setProjectStatus } = useAuth();
  const xpReward = project.xp_reward ?? PXP[project.diff];

  if (status === 'todo') {
    return (
      <button
        type="button"
        className="btn btn-p btn-sm"
        onClick={() => setProjectStatus(project.id, 'progress')}
      >
        Start project
      </button>
    );
  }

  if (status === 'progress') {
    return (
      <>
        <button
          type="button"
          className="btn btn-p btn-sm"
          onClick={() => setProjectStatus(project.id, 'done')}
        >
          Mark complete, +{xpReward} XP
        </button>
        {full && (
          <button
            type="button"
            className="btn btn-g btn-sm"
            onClick={() => setProjectStatus(project.id, 'todo')}
          >
            Stop
          </button>
        )}
      </>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-g btn-sm"
      onClick={() => setProjectStatus(project.id, 'progress')}
    >
      Reopen
    </button>
  );
}
