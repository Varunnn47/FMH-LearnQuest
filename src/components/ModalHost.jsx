import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PBY, RM, ROADMAPS } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { pstatus } from '../utils/progress';
import { Icon } from './Icons';
import { ProjectActions } from './ProjectActions';
import { StatusPill } from './StatusPill';

function ProfileEditBody({ onClose }) {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [interest, setInterest] = useState(user?.interest || 'web');
  const [gh, setGh] = useState(user?.gh || '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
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
    setSaving(true);
    const ok = await updateProfile({
      name: nm,
      bio: bio.trim().slice(0, 160),
      interest,
      gh: ghTrim,
    });
    setSaving(false);
    if (ok !== false) {
      onClose();
    }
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
          {ROADMAPS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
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
        <button type="button" className="btn btn-g" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button className="btn btn-p" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

function ProjectDetailBody({ projectId, onClose }) {
  const { progress, saveProjectRepo } = useAuth();
  const x = PBY[projectId];
  const s = pstatus(progress, x.id);
  const existingRepo = (progress.proj[x.id] && progress.proj[x.id].repo) || '';
  const [repo, setRepo] = useState(existingRepo);
  const [repoError, setRepoError] = useState('');
  const repoInputRef = useRef(null);

  useEffect(() => {
    setRepo(existingRepo);
    setRepoError('');
  }, [projectId, existingRepo]);

  const handleRepoSubmit = (e) => {
    e.preventDefault();
    const v = repo.trim();
    if (v && v.indexOf('https://') !== 0) {
      setRepoError('Start the link with https://');
      repoInputRef.current?.focus();
      return;
    }
    setRepoError('');
    saveProjectRepo(x.id, v);
  };

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="pill acc">
          {RM[x.rid].name}, Level {x.lv + 1}
        </span>
        <span className="pill warn">{x.diff}</span>
        <StatusPill status={s} />
      </div>
      <p>{x.d}</p>
      <h4 style={{ margin: '18px 0 6px', fontSize: 15 }}>Expected outcome</h4>
      <p className="muted">{x.out}</p>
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
        {RM[x.rid].stages[x.lv].tools.map((k) => (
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
        <Link className="btn btn-g btn-sm" to={`/roadmap/${x.rid}`} onClick={onClose}>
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
        <p className="muted">
          Your progress is saved on this device. You can log back in any time.
        </p>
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
  } else if (modal.type === 'project' && PBY[modal.id]) {
    title = PBY[modal.id].t;
    wide = true;
    content = <ProjectDetailBody projectId={modal.id} onClose={closeModal} />;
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
