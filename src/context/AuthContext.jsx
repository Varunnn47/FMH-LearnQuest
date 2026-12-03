import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { PBY, RM } from '../constants/roadmaps';
import { PXP, XP } from '../constants/gamification';
import { createDemoUserRecord } from '../services/authService';
import { supabase } from '../services/supabaseClient';
import {
  appendLog,
  blankProgress,
  cloneProgress,
  evaluateBadges,
  msKey,
  normalizeProgress,
  pstatus,
  stageComplete,
  stageUnlocked,
  touchStreak,
} from '../utils/progress';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [users, setUsers] = useState({});
  const [email, setEmail] = useState(null);
  const [authNotice, setAuthNotice] = useState('');
  const [redirectNext, setRedirectNext] = useState('');
  const [authLoading, setAuthLoading] = useState(() => Boolean(supabase));

  const badgeTimersRef = useRef([]);
  const usersRef = useRef(users);
  usersRef.current = users;
  const loggingOutRef = useRef(false);
  const authUserIdRef = useRef(null);
  const demoModeRef = useRef(false);
  const writeChainRef = useRef(Promise.resolve());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      badgeTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  const loadUserData = useCallback(async (authUser) => {
    if (!authUser) {
      if (demoModeRef.current) return false;
      if (mountedRef.current) {
        usersRef.current = {};
        setUsers({});
        setEmail(null);
        authUserIdRef.current = null;
        setAuthLoading(false);
      }
      return false;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    const { data: progressData, error: progressError } = await supabase
      .from('user_progress')
      .select('progress')
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (!mountedRef.current || demoModeRef.current) return false;

    if (profileError || progressError || !profile) {
      console.error(
        'Error loading user data:',
        profileError || progressError || 'Profile not found'
      );
      setAuthNotice('Could not load your account profile. Please try logging in again.');
      setAuthLoading(false);
      return false;
    }

    const normalizedEmail = (authUser.email || '').toLowerCase();
    const displayName =
      profile.full_name ||
      authUser.user_metadata?.full_name ||
      normalizedEmail.split('@')[0] ||
      'Student';

    const userRecord = {
      name: displayName,
      interest: profile.interest || 'web',
      bio: profile.bio || '',
      gh: profile.github_url || '',
      joinedAt: profile.created_at,
      p: normalizeProgress(progressData?.progress),
    };

    authUserIdRef.current = authUser.id;
    const nextUsers = { [normalizedEmail]: userRecord };
    usersRef.current = nextUsers;
    setUsers(nextUsers);
    setEmail(normalizedEmail);
    setAuthLoading(false);
    return true;
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        loadUserData(session?.user || null);
      } else if (event === 'SIGNED_IN' && session?.user && authUserIdRef.current !== session.user.id) {
        loadUserData(session.user);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadUserData]);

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

  const persistProgress = useCallback(
    (userId, nextProgress) => {
      if (!supabase || !userId) return;
      writeChainRef.current = writeChainRef.current
        .then(async () => {
          if (demoModeRef.current || authUserIdRef.current !== userId) return;
          const { error } = await supabase.from('user_progress').upsert(
            {
              user_id: userId,
              progress: nextProgress,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );
          if (error) {
            console.error('Progress save failed:', error);
            showToast('Could not save progress. Please try again.');
          }
        })
        .catch((err) => {
          console.error('Progress save failed:', err);
          showToast('Could not save progress. Please try again.');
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
      setUsers(nextUsers);

      if (!demoModeRef.current && authUserIdRef.current) {
        persistProgress(authUserIdRef.current, nextUser.p);
      }

      if (unlocked.length) {
        scheduleBadgeToasts(unlocked);
      }
    },
    [email, persistProgress, scheduleBadgeToasts]
  );

  const login = useCallback(
    async (rawEmail, password) => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase is not configured. Add your keys in .env or try the demo account.',
        };
      }
      loggingOutRef.current = false;
      demoModeRef.current = false;
      const normalized = rawEmail.trim().toLowerCase();

      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalized,
        password,
      });

      if (error || !data?.user) {
        return {
          ok: false,
          error: 'Email or password is incorrect. Check both and try again.',
        };
      }

      const loaded = await loadUserData(data.user);
      if (!loaded) {
        return {
          ok: false,
          error: 'Signed in, but could not load your user profile.',
        };
      }

      setAuthNotice('');
      const firstName = data.user.user_metadata?.full_name?.split(' ')[0] || 'back';
      showToast(`Welcome, ${firstName}`);

      return { ok: true, targetEmail: normalized };
    },
    [loadUserData, showToast]
  );

  const signup = useCallback(
    async ({ name, email: rawEmail, password, interest }) => {
      if (!supabase) {
        return {
          ok: false,
          field: 'email',
          error: 'Supabase is not configured. Add your keys in .env or try the demo account.',
        };
      }
      loggingOutRef.current = false;
      demoModeRef.current = false;
      const normalized = rawEmail.trim().toLowerCase();

      const { data, error } = await supabase.auth.signUp({
        email: normalized,
        password,
        options: {
          data: {
            full_name: name.trim(),
            interest,
          },
        },
      });

      if (error) {
        return {
          ok: false,
          field: 'email',
          error: error.message,
        };
      }

      if (!data.session || !data.user) {
        return {
          ok: false,
          notice: 'Account created. Please check your email to confirm and log in.',
        };
      }

      const loaded = await loadUserData(data.user);
      if (!loaded) {
        return {
          ok: false,
          notice: 'Account created. Please log in to continue.',
        };
      }

      setAuthNotice('');
      showToast(`Welcome, ${name.trim().split(' ')[0]}`);

      return { ok: true, targetEmail: normalized };
    },
    [loadUserData, showToast]
  );

  const requestPasswordReset = useCallback(async (rawEmail) => {
    const normalized = rawEmail.trim().toLowerCase();
    if (!supabase) {
      return { ok: true, prototype: true };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(normalized, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, prototype: false };
  }, []);

  const loginDemo = useCallback(async () => {
    loggingOutRef.current = false;
    demoModeRef.current = true;

    if (supabase) {
      await supabase.auth.signOut();
    }

    const demoEmail = 'demo@learnquest.app';
    const demoUser = usersRef.current[demoEmail] || createDemoUserRecord();

    authUserIdRef.current = null;
    const nextUsers = { [demoEmail]: demoUser };

    usersRef.current = nextUsers;
    setUsers(nextUsers);
    setEmail(demoEmail);
    setAuthNotice('');

    showToast(`Welcome, ${demoUser.name.split(' ')[0]}`);

    return demoEmail;
  }, [showToast]);

  const logout = useCallback(async () => {
    loggingOutRef.current = true;

    if (!demoModeRef.current && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        loggingOutRef.current = false;
        console.error('Logout failed:', error);
        showToast('Could not log out. Please try again.');
        return false;
      }
    }

    demoModeRef.current = false;
    authUserIdRef.current = null;
    usersRef.current = {};
    setUsers({});
    setEmail(null);

    showToast('You are logged out');
    return true;
  }, [showToast]);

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
    async ({ name, bio, interest, gh }) => {
      if (!demoModeRef.current && authUserIdRef.current && supabase) {
        const { error } = await supabase
          .from('profiles')
          .update({
            full_name: name,
            bio,
            interest,
            github_url: gh,
          })
          .eq('id', authUserIdRef.current);

        if (error) {
          console.error('Profile save failed:', error);
          showToast('Could not save profile. Please try again.');
          return false;
        }
      }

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
      return true;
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
        authLoading,
        isAuthenticated: Boolean(user),
        loggingOutRef,
        authNotice,
        setAuthNotice,
        redirectNext,
        setRedirectNext,
        login,
        signup,
        requestPasswordReset,
        loginDemo,
        logout,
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
