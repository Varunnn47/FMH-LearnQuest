import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useApiQuery } from '../hooks/useApiQuery';
import { AuthLayout } from '../layouts/AuthLayout';
import { EMAIL_REGEX } from '../services/authService';

function getPasswordStrength(value) {
  if (!value) {
    return { score: 0, color: 'var(--bad)', label: 'Use at least 8 characters.' };
  }
  const score = Math.max(
    1,
    (value.length >= 8 ? 1 : 0) +
      (value.length >= 12 ? 1 : 0) +
      (/[a-z]/.test(value) && /[A-Z]/.test(value) ? 1 : 0) +
      (/\d/.test(value) ? 1 : 0) +
      (/[^A-Za-z0-9]/.test(value) ? 1 : 0)
  );
  const color = score < 3 ? 'var(--bad)' : score < 4 ? 'var(--warn)' : 'var(--good)';
  const label = `${['', 'Weak', 'Weak', 'Fair', 'Good', 'Strong'][score]} password`;
  return { score, color, label };
}

function PasswordInput({ id, autoComplete, value, onChange, error, showMeter, inputRef }) {
  const [visible, setVisible] = useState(false);
  const strength = showMeter ? getPasswordStrength(value) : null;

  return (
    <div className="field">
      <label htmlFor={id}>Password</label>
      <div className="pw">
        <input
          ref={inputRef}
          id={id}
          name="password"
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          aria-describedby={`${id}-e`}
          aria-invalid={error ? 'true' : 'false'}
        />
        <button
          type="button"
          className="icon-btn"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          <Icon name="eye" />
        </button>
      </div>
      {showMeter && (
        <>
          <div className="meter" aria-hidden="true">
            <i style={{ width: `${strength.score * 20}%`, background: strength.color }} />
          </div>
          <p className="hint">{strength.label}</p>
        </>
      )}
      <p className="err" id={`${id}-e`}>
        {error || ''}
      </p>
    </div>
  );
}

export default function AuthPage({ mode }) {
  const { authNotice, redirectNext, login, signup, loginDemo, forgotPassword } = useAuth();
  const navigate = useNavigate();
  const { data: roadmaps, error: roadmapError } = useApiQuery('/roadmaps');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [interest, setInterest] = useState('web');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [forgotSentTo, setForgotSentTo] = useState('');

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    setErrors({});
    setBusy(false);
    setName('');
    setEmail('');
    setPassword('');
    if (mode !== 'forgot') {
      setForgotSentTo('');
    }
  }, [mode]);

  useEffect(() => {
    if (roadmaps?.length && !roadmaps.some((roadmap) => roadmap.slug === interest)) {
      setInterest(roadmaps[0].slug);
    }
  }, [interest, roadmaps]);

  const finishAuthNavigation = () => {
    const target = redirectNext || '/dashboard';
    navigate(target, { replace: true });
  };

  const handleDemo = async () => {
    setBusy(true);
    try {
      await loginDemo();
      finishAuthNavigation();
    } catch (error) {
      setBusy(false);
      setErrors({ password: error.message || 'Could not sign in to the demo account.' });
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const em = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(em)) {
      nextErrors.email = 'Enter a valid email address, like name@college.edu.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setBusy(true);
    void login(em, password)
      .then(() => finishAuthNavigation())
      .catch((error) => {
        setBusy(false);
        setErrors({ [error.field || 'password']: error.message || 'Could not log in.' });
        requestAnimationFrame(() => passwordRef.current?.focus());
      });
  };

  const handleSignupSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const nm = name.trim();
    const em = email.trim().toLowerCase();

    if (nm.length < 2) {
      nextErrors.name = 'Enter your full name.';
    }
    if (!EMAIL_REGEX.test(em)) {
      nextErrors.email = 'Enter a valid email address, like name@college.edu.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setBusy(true);
    void signup({ name: nm, email: em, password, interest })
      .then(() => finishAuthNavigation())
      .catch((error) => {
        setBusy(false);
        setErrors({ [error.field || 'email']: error.message || 'Could not create your account.' });
      });
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(em)) {
      setErrors({ email: 'Enter a valid email address, like name@college.edu.' });
      emailRef.current?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    void forgotPassword(em)
      .then(() => setForgotSentTo(em))
      .catch((error) =>
        setErrors({ email: error.message || 'Could not request a reset link.' })
      )
      .finally(() => setBusy(false));
  };

  if (mode === 'login') {
    return (
      <AuthLayout>
        <h1>Welcome back</h1>
        <p className="muted">Log in to pick up your roadmap where you left it.</p>
        {authNotice && (
          <p className="note" role="status">
            {authNotice}
          </p>
        )}
        <form onSubmit={handleLoginSubmit} noValidate>
          <div className="field">
            <label htmlFor="lg-email">Email</label>
            <input
              ref={emailRef}
              id="lg-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby="lg-email-e"
              aria-invalid={errors.email ? 'true' : 'false'}
            />
            <p className="err" id="lg-email-e">
              {errors.email || ''}
            </p>
          </div>
          <PasswordInput
            id="lg-pw"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            inputRef={passwordRef}
          />
          <div className="between" style={{ margin: '-4px 0 18px' }}>
            <span />
            <Link className="lnk sm" to="/forgot">
              Forgot password?
            </Link>
          </div>
          <button className="btn btn-p btn-block" type="submit" disabled={busy}>
            {busy ? 'Logging in...' : 'Log in'}
          </button>
        </form>
        <div className="or">or</div>
        <button className="btn btn-g btn-block" type="button" onClick={handleDemo} disabled={busy}>
          {busy ? 'Signing in...' : 'Try the demo account'}
        </button>
        <p className="hint" style={{ marginTop: 10, textAlign: 'center' }}>
          The demo account comes with sample progress.
        </p>
        <p className="alt-line">
          New to LearnQuest?{' '}
          <Link className="lnk" to="/signup">
            Create an account
          </Link>
        </p>
      </AuthLayout>
    );
  }

  if (mode === 'signup') {
    return (
      <AuthLayout>
        <h1>Create your account</h1>
        <p className="muted">Free, and it takes under a minute.</p>
        <form onSubmit={handleSignupSubmit} noValidate>
          <div className="field">
            <label htmlFor="su-name">Full name</label>
            <input
              ref={nameRef}
              id="su-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-describedby="su-name-e"
              aria-invalid={errors.name ? 'true' : 'false'}
            />
            <p className="err" id="su-name-e">
              {errors.name || ''}
            </p>
          </div>
          <div className="field">
            <label htmlFor="su-email">Email</label>
            <input
              ref={emailRef}
              id="su-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby="su-email-e"
              aria-invalid={errors.email ? 'true' : 'false'}
            />
            <p className="err" id="su-email-e">
              {errors.email || ''}
            </p>
          </div>
          <PasswordInput
            id="su-pw"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            showMeter
            inputRef={passwordRef}
          />
          <div className="field">
            <label htmlFor="su-rm">Which roadmap do you want to start with?</label>
            <select
              id="su-rm"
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
            {roadmapError && <p className="err">{roadmapError}</p>}
          </div>
          <button className="btn btn-p btn-block" type="submit" disabled={busy}>
            {busy ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <p className="alt-line">
          Already have an account?{' '}
          <Link className="lnk" to="/login">
            Log in
          </Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {forgotSentTo ? (
        <>
          <h1>Password reset unavailable</h1>
          <p className="muted" style={{ marginTop: 8 }}>
            Password reset email delivery is not configured, so no reset email was sent to{' '}
            <b>{forgotSentTo}</b>.
          </p>
          <p className="hint" style={{ marginTop: 10 }}>
            You can still log in with your existing password.
          </p>
          <Link className="btn btn-p btn-block" style={{ marginTop: 24 }} to="/login">
            Back to log in
          </Link>
        </>
      ) : (
        <>
          <h1>Reset your password</h1>
          <p className="muted">
            Enter your email to check whether password reset is available for your account.
          </p>
          <form onSubmit={handleForgotSubmit} noValidate>
            <div className="field">
              <label htmlFor="fg-email">Email</label>
              <input
                ref={emailRef}
                id="fg-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-describedby="fg-email-e"
                aria-invalid={errors.email ? 'true' : 'false'}
              />
              <p className="err" id="fg-email-e">
                {errors.email || ''}
              </p>
            </div>
            <button className="btn btn-p btn-block" type="submit" disabled={busy}>
              {busy ? 'Checking...' : 'Check reset availability'}
            </button>
          </form>
          <p className="alt-line">
            <Link className="lnk" to="/login">
              Back to log in
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
