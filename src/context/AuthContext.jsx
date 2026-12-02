import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { PBY, RM } from '../constants/roadmaps';
import { PXP, XP } from '../constants/gamification';
import {
  createDemoUserRecord,
  createUserRecord,
  hashPassword,
  loadSessionEmail,
  loadUsers,
  saveSessionEmail,
  saveUsers,
} from '../services/authService';
import {
  appendLog,
  blankProgress,
  cloneProgress,
  evaluateBadges,
  msKey,
  pstatus,
  stageComplete,
  stageUnlocked,
  touchStreak,
} from '../utils/progress';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [users, setUsers] = useState(() => loadUsers());
  const [email, setEmail] = useState(() => loadSessionEmail(users));
  const [authNotice, setAuthNotice] = useState('');
  const [redirectNext, setRedirectNext] = useState('');
  const badgeTimersRef = useRef([]);
  const usersRef = useRef(users);
  usersRef.current = users;
  const loggingOutRef = useRef(false);

  useEffect(() => {
    return () => {
      badgeTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  const user = email ? users[email] || null : null;
  const progress = user ? user.p : null;

  const scheduleBadgeToasts = useCallback(
    (unlockedNames) => {
      unlockedNames.forEach((name) => {
        const timer = setTimeout(() => {
          showToast(`Badge unlocked: ${name}`);
        }, 350);
        badgeTimersRef.current.push(timer);
      });
    },
    [showToast]
  );

  const commitUserUpdate = useCallback(
    (updater, { checkBadges = true } = {}) => {
      if (!email) return;
      const prev = usersRef.current;
      const current = prev[email];
      if (!current) return;

      const nextUser = { ...current, p: cloneProgress(current.p) };
      updater(nextUser, nextUser.p);
      const unlocked = checkBadges ? evaluateBadges(nextUser.p) : [];

      const nextUsers = { ...prev, [email]: nextUser };
      usersRef.current = nextUsers;
      saveUsers(nextUsers);
      setUsers(nextUsers);

      if (unlocked.length) {
        scheduleBadgeToasts(unlocked);
      }
    },
    [email, scheduleBadgeToasts]
  );

  const login = useCallback(
    (rawEmail, password) => {
      loggingOutRef.current = false;
      const normalized = rawEmail.trim().toLowerCase();
      const target = users[normalized];
      if (!target || target.pw !== hashPassword(password)) {
        return { ok: false, error: 'Email or password is incorrect. Check both and try again.' };
      }
      saveSessionEmail(normalized);
      setEmail(normalized);
      setAuthNotice('');
      showToast(`Welcome, ${target.name.split(' ')[0]}`);
      return { ok: true, targetEmail: normalized };
    },
    [users, showToast]
  );

  const signup = useCallback(
    ({ name, email: rawEmail, password, interest }) => {
      loggingOutRef.current = false;
      const normalized = rawEmail.trim().toLowerCase();
      if (users[normalized]) {
        return {
          ok: false,
          field: 'email',
          error: 'An account with this email already exists. Log in instead.',
        };
      }
      const record = createUserRecord({ name: name.trim(), password, interest });
      const nextUsers = { ...users, [normalized]: record };
      saveUsers(nextUsers);
      setUsers(nextUsers);
      saveSessionEmail(normalized);
      setEmail(normalized);
      setAuthNotice('');
      showToast(`Welcome, ${record.name.split(' ')[0]}`);
      return { ok: true, targetEmail: normalized };
    },
    [users, showToast]
  );

  const loginDemo = useCallback(() => {
    loggingOutRef.current = false;
    const demoEmail = 'demo@learnquest.app';
    let nextUsers = users;
    if (!users[demoEmail]) {
      nextUsers = { ...users, [demoEmail]: createDemoUserRecord() };
      saveUsers(nextUsers);
      setUsers(nextUsers);
    }
    saveSessionEmail(demoEmail);
    setEmail(demoEmail);
    setAuthNotice('');
    showToast(`Welcome, ${nextUsers[demoEmail].name.split(' ')[0]}`);
    return demoEmail;
  }, [users, showToast]);

  const logout = useCallback(() => {
    loggingOutRef.current = true;
    saveSessionEmail(null);
    setEmail(null);
    showToast('You are logged out');
  }, [showToast]);

  const emailExists = useCallback(
    (rawEmail) => Boolean(users[rawEmail.trim().toLowerCase()]),
    [users]
  );

  const markRoadmapVisited = useCallback(
    (rid) => {
      if (!email || !RM[rid]) return;
      commitUserUpdate((_u, p) => {
        p.lastRm = rid;
        if (!p.started[rid]) {
          p.started[rid] = 1;
        }
      });
    },
    [email, commitUserUpdate]
  );

  const toggleMilestone = useCallback(
    (rid, stageIndex, msIndex) => {
      if (!progress || !RM[rid] || !stageUnlocked(progress, rid, stageIndex)) return;
      const k = msKey(rid, stageIndex, msIndex);
      const sid = `${rid}-${stageIndex}`;
      const wasDone = Boolean(progress.done[k]);
      const toastMessages = [];

      commitUserUpdate((_u, p) => {
        p.lastRm = rid;
        if (p.done[k]) {
          delete p.done[k];
          p.xp = Math.max(0, p.xp - XP.ms);
          if (p.cleared[sid]) {
            delete p.cleared[sid];
            p.xp = Math.max(0, p.xp - XP.clear);
          }
        } else {
          p.done[k] = 1;
          p.xp = Math.max(0, p.xp + XP.ms);
          touchStreak(p);
          appendLog(p, `Completed a milestone in ${RM[rid].short} Level ${stageIndex + 1}`);
          toastMessages.push(`+${XP.ms} XP`);
          if (stageComplete(p, rid, stageIndex) && !p.cleared[sid]) {
            p.cleared[sid] = 1;
            p.xp = Math.max(0, p.xp + XP.clear);
            appendLog(p, `Cleared ${RM[rid].short} Level ${stageIndex + 1}`);
            toastMessages.push(`Level ${stageIndex + 1} cleared, +${XP.clear} XP`);
          }
        }
      });

      if (!wasDone) {
        toastMessages.forEach((msg) => showToast(msg));
      }
    },
    [progress, commitUserUpdate, showToast]
  );

  const setProjectStatus = useCallback(
    (id, nextStatus) => {
      if (!progress) return;
      const x = PBY[id];
      if (!x) return;
      const prevStatus = pstatus(progress, id);
      if (prevStatus === nextStatus) return;

      commitUserUpdate((_u, p) => {
        const rp = (p.proj[id] && p.proj[id].repo) || '';
        if (prevStatus === 'done') {
          p.xp = Math.max(0, p.xp - PXP[x.diff]);
        }
        if (nextStatus === 'todo') {
          delete p.proj[id];
        } else {
          p.proj[id] = { s: nextStatus, repo: rp };
        }
        if (nextStatus === 'done') {
          p.xp = Math.max(0, p.xp + PXP[x.diff]);
          touchStreak(p);
          appendLog(p, `Completed project: ${x.t}`);
        } else if (nextStatus === 'progress') {
          touchStreak(p);
          appendLog(p, `Started project: ${x.t}`);
        }
      });

      if (nextStatus === 'done') {
        showToast(`Project complete, +${PXP[x.diff]} XP`);
      } else if (nextStatus === 'progress') {
        showToast('Project started');
      }
    },
    [progress, commitUserUpdate, showToast]
  );

  const saveProjectRepo = useCallback(
    (id, repoUrl) => {
      commitUserUpdate(
        (_u, p) => {
          if (p.proj[id]) {
            p.proj[id].repo = repoUrl;
          }
        },
        { checkBadges: false }
      );
      showToast('Link saved');
    },
    [commitUserUpdate, showToast]
  );

  const toggleSavedResource = useCallback(
    (id) => {
      if (!progress) return;
      const wasSaved = Boolean(progress.saved[id]);
      commitUserUpdate((_u, p) => {
        if (p.saved[id]) {
          delete p.saved[id];
        } else {
          p.saved[id] = 1;
        }
      });
      showToast(wasSaved ? 'Removed from saved' : 'Saved');
    },
    [progress, commitUserUpdate, showToast]
  );

  const completeChallenge = useCallback(
    (key, xpAmount, labelMessage) => {
      if (!progress || progress.ch[key]) return;
      commitUserUpdate((_u, p) => {
        if (!p.ch[key]) {
          p.ch[key] = 1;
          p.xp = Math.max(0, p.xp + xpAmount);
          touchStreak(p);
          appendLog(p, `Completed ${labelMessage}`);
        }
      });
      showToast(`+${xpAmount} XP`);
    },
    [progress, commitUserUpdate, showToast]
  );

  const toggleVote = useCallback(
    (id) => {
      if (!progress) return;
      const alreadyVoted = Boolean(progress.votes[id]);
      commitUserUpdate(
        (_u, p) => {
          if (p.votes[id]) {
            delete p.votes[id];
          } else {
            p.votes[id] = 1;
          }
        },
        { checkBadges: false }
      );
      if (!alreadyVoted) {
        showToast('Thanks, vote recorded');
      }
    },
    [progress, commitUserUpdate, showToast]
  );

  const updateProfile = useCallback(
    ({ name, bio, interest, gh }) => {
      commitUserUpdate(
        (u) => {
          u.name = name;
          u.bio = bio;
          u.interest = interest;
          u.gh = gh;
        },
        { checkBadges: false }
      );
      showToast('Profile saved');
    },
    [commitUserUpdate, showToast]
  );

  const resetProgress = useCallback(() => {
    commitUserUpdate(
      (u) => {
        u.p = blankProgress();
      },
      { checkBadges: false }
    );
    showToast('Progress reset');
  }, [commitUserUpdate, showToast]);

  return (
    <AuthContext.Provider
      value={{
        email,
        user,
        progress,
        isAuthenticated: Boolean(user),
        loggingOutRef,
        authNotice,
        setAuthNotice,
        redirectNext,
        setRedirectNext,
        login,
        signup,
        loginDemo,
        logout,
        emailExists,
        markRoadmapVisited,
        toggleMilestone,
        setProjectStatus,
        saveProjectRepo,
        toggleSavedResource,
        completeChallenge,
        toggleVote,
        updateProfile,
        resetProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
