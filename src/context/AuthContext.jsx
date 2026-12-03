import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  apiRequest,
  clearSession,
  discardPrototypeAuthData,
  establishSession,
  getRefreshToken,
  refreshAuthSession,
} from '../services/apiClient';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

function adaptProgress(snapshot) {
  return {
    ...snapshot,
    lastDay: snapshot.last_day ?? snapshot.lastDay ?? '',
    lastRm: snapshot.last_rm ?? snapshot.lastRm ?? '',
  };
}

function adaptUser(user) {
  return { ...user, demo: user.is_demo ?? user.demo ?? false };
}

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [progress, setProgress] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState('');
  const [redirectNext, setRedirectNext] = useState('');
  const [email, setEmail] = useState(null);
  const badgeTimersRef = useRef([]);
  const loggingOutRef = useRef(false);

  const applySession = useCallback((session) => {
    setUser(adaptUser(session.user));
    setEmail(session.user.email);
    setProgress(adaptProgress(session.progress));
  }, []);

  useEffect(() => {
    discardPrototypeAuthData();
    let active = true;
    const hydrate = async () => {
      if (!getRefreshToken()) {
        if (active) setAuthLoading(false);
        return;
      }
      try {
        const session = await refreshAuthSession();
        if (active) applySession(session);
      } catch (error) {
        if (error.status === 401) {
          clearSession();
        } else if (active) {
          setAuthNotice(error.message || 'Could not restore your session.');
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [applySession]);

  useEffect(() => {
    const onSessionRefresh = (event) => applySession(event.detail);
    const onSessionExpired = () => {
      setUser(null);
      setEmail(null);
      setProgress(null);
      setAuthNotice('Your session expired. Please log in again.');
    };
    window.addEventListener('lq:session-refreshed', onSessionRefresh);
    window.addEventListener('lq:session-expired', onSessionExpired);
    return () => {
      window.removeEventListener('lq:session-refreshed', onSessionRefresh);
      window.removeEventListener('lq:session-expired', onSessionExpired);
    };
  }, [applySession]);

  useEffect(
    () => () => {
      badgeTimersRef.current.forEach(clearTimeout);
    },
    []
  );

  const announceBadges = useCallback(
    (names = []) => {
      names.forEach((name) => {
        const timer = setTimeout(() => showToast(`Badge unlocked: ${name}`), 350);
        badgeTimersRef.current.push(timer);
      });
    },
    [showToast]
  );

  const runMutation = useCallback(
    async (request, { successMessage, xpMessage } = {}) => {
      try {
        const result = await request();
        if (result?.progress) setProgress(adaptProgress(result.progress));
        if (result?.user) {
          setUser(adaptUser(result.user));
          setEmail(result.user.email);
        }
        announceBadges(result?.newly_unlocked_badges);
        if (xpMessage && result?.xp_delta) {
          showToast(result.xp_delta > 0 ? `+${result.xp_delta} XP` : `${result.xp_delta} XP`);
        }
        else if (successMessage) showToast(successMessage);
        return result;
      } catch (error) {
        showToast(error.message || 'The request could not be completed.');
        return null;
      }
    },
    [announceBadges, showToast]
  );

  const authenticate = useCallback(
    async (path, body) => {
      const session = await apiRequest(path, {
        method: 'POST',
        body,
        auth: false,
      });
      establishSession(session);
      applySession(session);
      setAuthNotice('');
      loggingOutRef.current = false;
      showToast(`Welcome, ${session.user.name.split(' ')[0]}`);
      return session;
    },
    [applySession, showToast]
  );

  const login = useCallback(
    (rawEmail, password) => authenticate('/auth/login', { email: rawEmail, password }),
    [authenticate]
  );

  const signup = useCallback(
    ({ name, email: rawEmail, password, interest }) =>
      authenticate('/auth/register', { name, email: rawEmail, password, interest }),
    [authenticate]
  );

  const loginDemo = useCallback(
    () => authenticate('/auth/demo', {}),
    [authenticate]
  );

  const forgotPassword = useCallback(
    (rawEmail) =>
      apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email: rawEmail },
        auth: false,
      }),
    []
  );

  const logout = useCallback(async () => {
    loggingOutRef.current = true;
    try {
      await apiRequest(
        '/auth/logout',
        {
          method: 'POST',
          body: { refresh_token: getRefreshToken() },
          auth: false,
        }
      );
    } catch (error) {
      showToast(error.message || 'Could not revoke the server session.');
    } finally {
      clearSession();
      setUser(null);
      setEmail(null);
      setProgress(null);
      showToast('You are logged out');
    }
  }, [showToast]);

  const markRoadmapVisited = useCallback(
    (rid) =>
      runMutation(() =>
        apiRequest(`/roadmaps/${encodeURIComponent(rid)}/visit`, { method: 'POST', body: {} })
      ),
    [runMutation]
  );

  const toggleMilestone = useCallback(
    (rid, stageIndex, msIndex) =>
      runMutation(
        () =>
          apiRequest(
            `/roadmaps/${encodeURIComponent(rid)}/stages/${stageIndex}/milestones/${msIndex}/toggle`,
            { method: 'POST', body: {} }
          ),
        { xpMessage: 'XP change:' }
      ),
    [runMutation]
  );

  const setProjectStatus = useCallback(
    (id, nextStatus) => {
      return runMutation(
        () =>
          apiRequest(`/projects/${encodeURIComponent(id)}/progress`, {
            method: 'PATCH',
            body: { status: nextStatus },
          }),
        { xpMessage: nextStatus === 'done' ? 'Project XP:' : null }
      );
    },
    [runMutation]
  );

  const saveProjectRepo = useCallback(
    (id, repoUrl) =>
      runMutation(
        () =>
          apiRequest(`/projects/${encodeURIComponent(id)}/progress`, {
            method: 'PATCH',
            body: { repo_url: repoUrl },
          }),
        { successMessage: 'Link saved' }
      ),
    [runMutation]
  );

  const toggleSavedResource = useCallback(
    (id) =>
      runMutation(
        () => apiRequest(`/resources/${encodeURIComponent(id)}/bookmark`, { method: 'POST', body: {} }),
        {
          successMessage: 'Bookmark updated',
        }
      ),
    [runMutation]
  );

  const completeChallenge = useCallback(
    (periodKey, _xpAmount, labelMessage) =>
      runMutation(
        () =>
          apiRequest('/challenges/complete', {
            method: 'POST',
            body: { period_key: periodKey },
          }),
        { xpMessage: `XP for ${labelMessage}:` }
      ),
    [runMutation]
  );

  const toggleVote = useCallback(
    (id) =>
      runMutation(
        () =>
          apiRequest(`/roadmaps/upcoming/${encodeURIComponent(id)}/vote`, {
            method: 'POST',
            body: {},
          }),
        { successMessage: 'Vote updated' }
      ),
    [runMutation]
  );

  const updateProfile = useCallback(
    (profile) =>
      runMutation(
        () =>
          apiRequest('/users/me/profile', {
            method: 'PATCH',
            body: profile,
          }),
        { successMessage: 'Profile saved' }
      ),
    [runMutation]
  );

  const resetProgress = useCallback(
    () =>
      runMutation(
        async () => ({
          progress: await apiRequest('/users/me/reset-progress', {
            method: 'POST',
            body: {},
          }),
        }),
        { successMessage: 'Progress reset' }
      ),
    [runMutation]
  );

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
        loginDemo,
        logout,
        forgotPassword,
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
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
