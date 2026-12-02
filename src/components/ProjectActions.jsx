import { PXP } from '../constants/gamification';
import { useAuth } from '../context/AuthContext';

export function ProjectActions({ project, status, full = false }) {
  const { setProjectStatus } = useAuth();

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
          Mark complete, +{PXP[project.diff]} XP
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
