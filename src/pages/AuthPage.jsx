import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { ROADMAPS } from '../constants/roadmaps';
import { useAuth } from '../context/AuthContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { EMAIL_REGEX } from '../services/authService';
import { isSupabaseConfigured } from '../services/supabaseClient';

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
  const { authNotice, redirectNext, login, signup, requestPasswordReset, loginDemo } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [interest, setInterest] = useState(ROADMAPS[0].id);
  const [errors, setErrors] = useState({});
  const [signupNotice, setSignupNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgotSentTo, setForgotSentTo] = useState('');

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    setErrors({});
    setSignupNotice('');
    setBusy(false);
    setName('');
    setEmail('');
    setPassword('');

    if (mode !== 'forgot') {
      setForgotSentTo('');
    }
  }, [mode]);

  const finishAuthNavigation = () => {
    const target = redirectNext || '/dashboard';
    navigate(target, { replace: true });
  };

  const handleDemo = async () => {
    await loginDemo();
    finishAuthNavigation();
  };

  const handleLoginSubmit = async (e) => {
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

    const res = await login(em, password);

    if (!res.ok) {
      setBusy(false);
      setErrors({ password: res.error });

      requestAnimationFrame(() => passwordRef.current?.focus());
      return;
    }

    finishAuthNavigation();
  };

  const handleSignupSubmit = async (e) => {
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
    setSignupNotice('');

    const res = await signup({
      name: nm,
      email: em,
      password,
      interest,
    });

    if (!res.ok) {
      setBusy(false);
      if (res.notice) {
        setSignupNotice(res.notice);
      } else {
        setErrors({ [res.field || 'email']: res.error });
      }
      return;
    }

    finishAuthNavigation();
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(em)) {
      setErrors({ email: 'Enter a valid email address, like name@college.edu.' });
      emailRef.current?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    const res = await requestPasswordReset(em);
    setBusy(false);
    if (!res.ok) {
      setErrors({ email: res.error });
      return;
    }
    setForgotSentTo(em);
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
        <button className="btn btn-g btn-block" type="button" onClick={handleDemo}>
          Try the demo account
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
        {signupNotice && (
          <p className="note" role="status">
            {signupNotice}
          </p>
        )}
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
              {ROADMAPS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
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
          <h1>Check your inbox</h1>
          <p className="muted" style={{ marginTop: 8 }}>
            If an account exists for <b>{forgotSentTo}</b>, a reset link is on its way.
          </p>
          {!isSupabaseConfigured && (
            <p className="hint" style={{ marginTop: 10 }}>
              Supabase is not configured in .env, so no email is actually sent.
            </p>
          )}
          <Link className="btn btn-p btn-block" style={{ marginTop: 24 }} to="/login">
            Back to log in
          </Link>
        </>
      ) : (
        <>
          <h1>Reset your password</h1>
          <p className="muted">Enter your email and we will send you a reset link.</p>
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
              {busy ? 'Sending...' : 'Send reset link'}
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
