import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RM } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { pstatus } from '../utils/progress';
import { useApiQuery } from '../hooks/useApiQuery';
import { Icon } from './Icons';
import { ProjectActions } from './ProjectActions';
import { StatusPill } from './StatusPill';

function ProfileEditBody({ onClose }) {
  const { user, updateProfile } = useAuth();
  const { data: roadmaps } = useApiQuery('/roadmaps');
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [interest, setInterest] = useState(user?.interest || 'web');
  const [gh, setGh] = useState(user?.gh || '');
  const [errors, setErrors] = useState({});
  const nameRef = useRef(null);
  const ghRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const nm = name.trim();
    const ghTrim = gh.trim();
    if (nm.length < 2) {
      nextErrors.name = 'Enter your name.';
    }
    if (ghTrim && ghTrim.indexOf('https://') !== 0) {
      nextErrors.gh = 'Start the link with https://';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.gh) ghRef.current?.focus();
      return;
    }
    const updated = await updateProfile({
      name: nm,
      bio: bio.trim().slice(0, 160),
      interest,
      gh: ghTrim,
    });
    if (updated) onClose();
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="ep-name">Full name</label>
        <input
          ref={nameRef}
          id="ep-name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          aria-invalid={errors.name ? 'true' : 'false'}
        />
        <p className="err">{errors.name || ''}</p>
      </div>
      <div className="field">
        <label htmlFor="ep-bio">Short bio</label>
        <textarea
          id="ep-bio"
          name="bio"
          maxLength={160}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
        <p className="hint">Up to 160 characters.</p>
      </div>
      <div className="field">
        <label htmlFor="ep-rm">Starting roadmap</label>
        <select
          id="ep-rm"
          name="interest"
          value={interest}
          onChange={(e) => setInterest(e.target.value)}
        >
          {(roadmaps || []).map((roadmap) => (
            <option key={roadmap.slug} value={roadmap.slug}>
              {roadmap.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="ep-gh">GitHub profile link</label>
        <input
          ref={ghRef}
          id="ep-gh"
          name="gh"
          type="url"
          value={gh}
          onChange={(e) => setGh(e.target.value)}
          placeholder="https://github.com/yourname"
          aria-invalid={errors.gh ? 'true' : 'false'}
        />
        <p className="err">{errors.gh || ''}</p>
      </div>
      <div className="mfoot">
        <button type="button" className="btn btn-g" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-p" type="submit">
          Save changes
        </button>
      </div>
    </form>
  );
}

function ProjectDetailBody({ projectId, project: serverProject, onClose }) {
  const { progress, saveProjectRepo } = useAuth();
  const { data, error, loading } = useApiQuery(
    `/projects/${encodeURIComponent(projectId)}`,
    !serverProject
  );
  const apiProject = data
    ? {
        id: data.slug,
        rid: data.roadmap_slug,
        lv: data.stage_order,
        t: data.title,
        d: data.description,
        diff: data.difficulty,
        skills: data.skills,
        out: data.expected_outcome,
        ext: data.extensions,
        tools: data.tools,
        xp_reward: data.xp_reward,
        roadmap_name: data.roadmap_name,
        roadmap_short: data.roadmap_short,
      }
    : null;
  const x = serverProject || apiProject;
  const projectIdValue = x?.id || projectId;
  const roadmapId = x?.rid;
  const stageOrder = x?.lv;
  const roadmap = RM[roadmapId];
  const s = pstatus(progress, projectIdValue);
  const existingRepo =
    (progress.proj[projectIdValue] && progress.proj[projectIdValue].repo) || '';
  const [repo, setRepo] = useState(existingRepo);
  const [repoError, setRepoError] = useState('');
  const repoInputRef = useRef(null);

  useEffect(() => {
    setRepo(existingRepo);
    setRepoError('');
  }, [projectIdValue, existingRepo]);

  const handleRepoSubmit = (e) => {
    e.preventDefault();
    const v = repo.trim();
    if (v && v.indexOf('https://') !== 0) {
      setRepoError('Start the link with https://');
      repoInputRef.current?.focus();
      return;
    }
    setRepoError('');
    saveProjectRepo(projectIdValue, v);
  };

  if (loading && !x) return <p role="status">Loading project...</p>;
  if (error && !x) {
    return (
      <p className="note" role="alert">
        {error}
      </p>
    );
  }
  if (!x) return null;

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="pill acc">
          {x.roadmap_name || roadmap?.name || x.roadmap_short || roadmapId}, Level {stageOrder + 1}
        </span>
        <span className="pill warn">{x.diff}</span>
        <StatusPill status={s} />
      </div>
      <p>{x.d}</p>
      <h4 style={{ margin: '18px 0 6px', fontSize: 15 }}>Expected outcome</h4>
      <p className="muted">{x.out || x.expected_outcome}</p>
      <h4 style={{ margin: '18px 0 8px', fontSize: 15 }}>Skills you will use</h4>
      <div className="chips">
        {x.skills.map((k) => (
          <span key={k} className="chip">
            {k}
          </span>
        ))}
      </div>
      <h4 style={{ margin: '18px 0 8px', fontSize: 15 }}>Recommended tools</h4>
      <div className="chips">
        {(x.tools || roadmap?.stages[stageOrder]?.tools || []).map((k) => (
          <span key={k} className="chip">
            {k}
          </span>
        ))}
      </div>
      <h4 style={{ margin: '18px 0 8px', fontSize: 15 }}>Additional challenges</h4>
      <ul className="muted">
        {x.ext.map((k) => (
          <li key={k} style={{ padding: '4px 0' }}>
            {k}
          </li>
        ))}
      </ul>
      {s !== 'todo' && (
        <form onSubmit={handleRepoSubmit} noValidate style={{ marginTop: 18 }}>
          <label htmlFor="repo" style={{ fontWeight: 600, fontSize: 14 }}>
            Repository link (optional)
          </label>
          <div className="row" style={{ marginTop: 6, flexWrap: 'nowrap' }}>
            <input
              ref={repoInputRef}
              id="repo"
              name="repo"
              className="inp"
              type="url"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="https://github.com/you/project"
              aria-invalid={repoError ? 'true' : 'false'}
            />
            <button className="btn btn-s" type="submit">
              Save
            </button>
          </div>
          <p className="err" style={{ marginTop: 6 }}>
            {repoError}
          </p>
        </form>
      )}
      <div className="mfoot" style={{ justifyContent: 'space-between' }}>
        <Link className="btn btn-g btn-sm" to={`/roadmap/${roadmapId}`} onClick={onClose}>
          Open in roadmap
        </Link>
        <div className="row">
          <ProjectActions project={x} status={s} full />
        </div>
      </div>
    </>
  );
}

export function ModalHost({ onConfirmLogout }) {
  const { modal, closeModal } = useModal();
  const { resetProgress } = useAuth();
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!modal) {
      document.documentElement.style.overflow = '';
      return undefined;
    }

    document.documentElement.style.overflow = 'hidden';

    const dlg = dialogRef.current;
    if (dlg) {
      const firstTarget =
        dlg.querySelector('input,textarea,select') ||
        dlg.querySelector('.btn-p,.btn-d') ||
        dlg;
      firstTarget.focus({ preventScroll: true });
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll(
            'a[href],button:not([disabled]),input,select,textarea'
          )
        ).filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement?.classList.contains('mdlg'))
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [modal, closeModal]);

  if (!modal) return null;

  let title = '';
  let wide = false;
  let content = null;

  if (modal.type === 'logout') {
    title = 'Log out of LearnQuest?';
    content = (
      <>
        <p className="muted">Your progress is saved to your account. You can log back in any time.</p>
        <div className="mfoot">
          <button type="button" className="btn btn-g" onClick={closeModal}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-p"
            onClick={() => {
              closeModal();
              onConfirmLogout();
            }}
          >
            Log out
          </button>
        </div>
      </>
    );
  } else if (modal.type === 'reset') {
    title = 'Reset all progress?';
    content = (
      <>
        <p className="muted">
          This clears your XP, milestones, projects, badges and streaks. It cannot be undone.
        </p>
        <div className="mfoot">
          <button type="button" className="btn btn-g" onClick={closeModal}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-d"
            onClick={() => {
              resetProgress();
              closeModal();
            }}
          >
            Reset progress
          </button>
        </div>
      </>
    );
  } else if (modal.type === 'profile') {
    title = 'Edit profile';
    content = <ProfileEditBody onClose={closeModal} />;
  } else if (modal.type === 'project' && modal.id) {
    const project = modal.project;
    title = project?.t || project?.title || 'Project details';
    wide = true;
    content = (
      <ProjectDetailBody projectId={modal.id} project={modal.project} onClose={closeModal} />
    );
  }

  return (
    <div
      className="mback"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        ref={dialogRef}
        className={`mdlg${wide ? ' wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mt"
        tabIndex={-1}
      >
        <div className="mhead">
          <h3 id="mt">{title}</h3>
          <button
            type="button"
            className="icon-btn"
            onClick={closeModal}
            aria-label="Close"
          >
            <Icon name="x" />
          </button>
        </div>
        {content}
      </div>
    </div>
  );
}
