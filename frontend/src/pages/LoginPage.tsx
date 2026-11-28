import { useState, type FormEvent, type MouseEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  RotateCw,
  UserPlus,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { NineWardsLogo } from '../components/NineWardsLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { BackgroundPaths } from '../components/visuals/BackgroundPaths';
import { useAuth } from '../context/useAuth';

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return '/lobby';
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  return '/lobby';
}

const AGE_OPTIONS = Array.from({ length: 108 }, (_, idx) => String(idx + 13));

export function LoginPage() {
  const { user, isLoading, login, register } = useAuth();
  const [searchParams] = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get('next'));

  const [isFlipped, setIsFlipped] = useState(false);

  // Login fields
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register fields
  const [username, setUsername] = useState('');
  const [age, setAge] = useState('22');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isLoading && user) {
    return <Navigate to={nextPath} replace />;
  }

  function flipTo(registerSide: boolean) {
    setIsFlipped(registerSide);
    setError(null);
    setLoginUsername('');
    setLoginPassword('');
    setShowLoginPassword(false);
    setUsername('');
    setAge('22');
    setRegisterEmail('');
    setRegisterPassword('');
    setShowRegisterPassword(false);
    setConfirmPassword('');
    setShowConfirmPassword(false);
  }

  function handleCardSurfaceClick(
    event: MouseEvent<HTMLElement>,
    targetSide: boolean,
  ) {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('input, select, textarea, button, a, label')) {
      return;
    }
    flipTo(targetSide);
  }

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedUser = loginUsername.trim();
    if (!trimmedUser) {
      setError('Please enter your username.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);

    try {
      await login(trimmedUser, loginPassword);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Unable to reach the server. Please verify your connection.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedUsername = username.trim();
    const trimmedEmail = registerEmail.trim();
    if (trimmedUsername.length < 2) {
      setError('Username must be at least 2 characters.');
      return;
    }

    const parsedAge = Number.parseInt(age, 10);
    if (!Number.isFinite(parsedAge) || parsedAge < 13 || parsedAge > 120) {
      setError('Please select a valid age between 13 and 120.');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (registerPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (registerPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        username: trimmedUsername,
        email: trimmedEmail,
        age: parsedAge,
        password: registerPassword,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Unable to reach the server. Please verify your connection.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative min-h-screen bg-canvas bg-halftone-grain text-cream flex flex-col items-center justify-center px-4 py-10 overflow-hidden">
      <BackgroundPaths />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted hover:text-brass transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Home
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="font-dots text-[11px] text-muted">
              NINE WARDS · AUTH
            </span>
            <ThemeToggle />
          </div>
        </div>

        {/* Masthead */}
        <header className="text-center border-b-2 halftone-border border-brass/55 pb-4 mb-6">
          <div className="font-dots flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-brass mb-1.5">
            <NineWardsLogo className="w-5 h-5 shrink-0" />
            <span>Nine Wards</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-cream">
            {isFlipped ? 'Register Account' : 'Sign In to Play'}
          </h1>
          <p className="text-xs text-muted mt-1">
            Turn-Based Personal Finance &amp; Urban Economics Board Game
          </p>
        </header>

        {/* 3D Flip Card */}
        <div className="perspective-1200">
          <div
            className={`relative w-full min-h-[540px] preserve-3d transition-transform duration-700 ease-out ${
              isFlipped ? 'rotate-y-180' : ''
            }`}
          >
            {/* FRONT FACE: Sign In */}
            <section
              aria-label="Sign In"
              aria-hidden={isFlipped}
              onClick={(e) => handleCardSurfaceClick(e, true)}
              title="Click card margin to flip to Register"
              className="absolute inset-0 backface-hidden halftone-surface border-2 halftone-border border-cream/25 shadow-2xl p-6 sm:p-7 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between border-b halftone-border border-cream/20 pb-3 mb-5">
                  <span className="font-dots inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-accent">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Sign In
                  </span>
                  <span className="font-dots text-[10px] text-muted">
                    CARD #01 · CLICK TO FLIP
                  </span>
                </div>

                {!isFlipped && error && (
                  <div
                    role="alert"
                    className="mb-4 border halftone-border border-crimson/60 bg-crimson/15 px-3.5 py-2.5 text-xs font-medium text-crimson"
                  >
                    {error}
                  </div>
                )}

                <form noValidate onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                    >
                      Username
                    </label>
                    <input
                      id="login-username"
                      type="text"
                      required
                      tabIndex={isFlipped ? -1 : 0}
                      autoComplete="username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="alex_mercer"
                      className="w-full bg-canvas border halftone-border border-cream/25 px-3 py-2.5 text-sm text-cream placeholder:text-muted/50 focus:outline-none focus:border-brass"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        tabIndex={isFlipped ? -1 : 0}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-canvas border halftone-border border-cream/25 pl-3 pr-10 py-2.5 text-sm text-cream placeholder:text-muted/50 focus:outline-none focus:border-brass"
                      />
                      <button
                        type="button"
                        tabIndex={isFlipped ? -1 : 0}
                        onClick={() => setShowLoginPassword((v) => !v)}
                        aria-label={
                          showLoginPassword ? 'Hide password' : 'Show password'
                        }
                        className="absolute inset-y-0 right-0 px-3 text-muted hover:text-brass transition-colors cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    tabIndex={isFlipped ? -1 : 0}
                    disabled={submitting}
                    className="halftone-btn w-full mt-2 bg-primary border border-primary-hover text-on-primary py-2.5 px-4 text-sm font-semibold tracking-wide hover:bg-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {submitting ? 'Signing In…' : 'Enter Player Hub'}
                  </button>
                </form>
              </div>

              <div className="pt-4 border-t halftone-border border-cream/20 flex items-center justify-between text-xs">
                <span className="text-muted">New to Nine Wards?</span>
                <button
                  type="button"
                  tabIndex={isFlipped ? -1 : 0}
                  onClick={() => flipTo(true)}
                  className="font-dots font-bold text-brass hover:text-brass-light inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Register
                </button>
              </div>
            </section>

            {/* BACK FACE: Register */}
            <section
              aria-label="Register"
              aria-hidden={!isFlipped}
              onClick={(e) => handleCardSurfaceClick(e, false)}
              title="Click card margin to flip to Sign In"
              className="absolute inset-0 backface-hidden rotate-y-180 halftone-surface border-2 halftone-border border-brass/55 shadow-2xl p-6 sm:p-7 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between border-b halftone-border border-cream/20 pb-3 mb-4">
                  <span className="font-dots inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brass">
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    Register
                  </span>
                  <span className="font-dots text-[10px] text-muted">
                    CARD #02 · CLICK TO FLIP
                  </span>
                </div>

                {isFlipped && error && (
                  <div
                    role="alert"
                    className="mb-3 border halftone-border border-crimson/60 bg-crimson/15 px-3.5 py-2 text-xs font-medium text-crimson"
                  >
                    {error}
                  </div>
                )}

                <form noValidate onSubmit={handleRegisterSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="reg-username"
                        className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                      >
                        Username
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        required
                        minLength={2}
                        tabIndex={isFlipped ? 0 : -1}
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="alex_mercer"
                        className="w-full bg-canvas border halftone-border border-cream/25 px-3 py-2 text-sm text-cream placeholder:text-muted/50 focus:outline-none focus:border-brass"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-age"
                        className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                      >
                        Age
                      </label>
                      <select
                        id="reg-age"
                        required
                        tabIndex={isFlipped ? 0 : -1}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="money w-full bg-canvas border halftone-border border-cream/25 px-2.5 py-2 text-sm text-cream focus:outline-none focus:border-brass cursor-pointer"
                      >
                        {AGE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-surface">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      tabIndex={isFlipped ? 0 : -1}
                      autoComplete="email"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      placeholder="player@metropolis.edu"
                      className="w-full bg-canvas border halftone-border border-cream/25 px-3 py-2 text-sm text-cream placeholder:text-muted/50 focus:outline-none focus:border-brass"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showRegisterPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        tabIndex={isFlipped ? 0 : -1}
                        autoComplete="new-password"
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full bg-canvas border halftone-border border-cream/25 pl-3 pr-10 py-2 text-sm text-cream placeholder:text-muted/50 focus:outline-none focus:border-brass"
                      />
                      <button
                        type="button"
                        tabIndex={isFlipped ? 0 : -1}
                        onClick={() => setShowRegisterPassword((v) => !v)}
                        aria-label={
                          showRegisterPassword
                            ? 'Hide password'
                            : 'Show password'
                        }
                        className="absolute inset-y-0 right-0 px-3 text-muted hover:text-brass transition-colors cursor-pointer"
                      >
                        {showRegisterPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <p className="text-[10px] text-muted mt-1">
                      Min 8 chars · 1 uppercase · 1 number · 1 symbol
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-confirm-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        tabIndex={isFlipped ? 0 : -1}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full bg-canvas border halftone-border border-cream/25 pl-3 pr-10 py-2 text-sm text-cream placeholder:text-muted/50 focus:outline-none focus:border-brass"
                      />
                      <button
                        type="button"
                        tabIndex={isFlipped ? 0 : -1}
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                        className="absolute inset-y-0 right-0 px-3 text-muted hover:text-brass transition-colors cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    tabIndex={isFlipped ? 0 : -1}
                    disabled={submitting}
                    className="halftone-btn w-full mt-1 bg-primary border border-primary-hover text-on-primary py-2.5 px-4 text-sm font-semibold tracking-wide hover:bg-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {submitting ? 'Registering…' : 'Register & Enter Hub'}
                  </button>
                </form>
              </div>

              <div className="pt-3 border-t halftone-border border-cream/20 flex items-center justify-between text-xs">
                <span className="text-muted">Already registered?</span>
                <button
                  type="button"
                  tabIndex={isFlipped ? 0 : -1}
                  onClick={() => flipTo(false)}
                  className="font-dots font-bold text-emerald-accent hover:text-cream inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Back to Sign In
                </button>
              </div>
            </section>
          </div>
        </div>

        <footer className="mt-5 text-center text-[11px] text-muted leading-relaxed">
          Educational financial simulation — not investment, tax, or legal
          advice.
        </footer>
      </div>
    </main>
  );
}
