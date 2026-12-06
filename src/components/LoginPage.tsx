import { useState } from 'react';
import type { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
  auth,
  fetchUserProfile,
  googleProvider,
  syncUserProfileToFirestore,
} from '../firebase';
import { exchangeFirebaseToken } from '../services/commerceApi';
import type { PortalRole } from '../types/commerce';
import { isValidCorporateEmail, sanitizeSingleLine } from '../utils/validation';
import { useFirebaseAuth } from './FirebaseProvider';

interface LoginPageProps {
  onBackHome: () => void;
  onAuthenticated: (session: {
    token: string;
    role: PortalRole;
    email: string;
    company?: string;
    emailVerified?: boolean;
  }) => Promise<void> | void;
}

const ROLE_OPTIONS: {
  id: PortalRole;
  num: string;
  label: string;
  desc: string;
}[] = [
  {
    id: 'customer',
    num: '01',
    label: 'Enterprise Buyer',
    desc: 'Landed quotes, escrow milestones, and multimodal shipment tracking.',
  },
  {
    id: 'wholesaler',
    num: '02',
    label: 'Regional Wholesaler',
    desc: 'Bonded stock reservations and split container allocations.',
  },
  {
    id: 'supplier',
    num: '03',
    label: 'Verified Manufacturer',
    desc: 'Direct SKU publishing, RFQ bidding, and dispatch manifests.',
  },
];

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as FirebaseError).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console yet. Enable it under Authentication → Sign-in method, or use Continue with Google above.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Double-check your credentials or use Continue with Google.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Choose at least 8 characters with letters and numbers.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Please wait a moment before trying again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication settings.';
    default:
      return err instanceof Error ? err.message : 'Firebase authentication failed.';
  }
}

export function LoginPage({ onBackHome, onAuthenticated }: LoginPageProps) {
  const { firebaseUser } = useFirebaseAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [selectedRole, setSelectedRole] = useState<PortalRole>('customer');

  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const busy = submitting || googleLoading;

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setErrorMsg('');
  };

  const handleSelectRole = (role: PortalRole) => {
    setSelectedRole(role);
    if (errorMsg) setErrorMsg('');
  };

  const completeFirebaseSession = async (preferredCompany?: string) => {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error('Firebase account did not provide an email address.');
    }

    // Never restrict an account to a prior role; always enter the role chosen by the user.
    const resolvedRole: PortalRole = selectedRole;
    let resolvedCompany =
      sanitizeSingleLine(preferredCompany || user.displayName || '', 140) ||
      'KUNTIX Trade Partner';

    if (user.emailVerified) {
      try {
        const existingProfile = await fetchUserProfile(user.uid);
        if (!preferredCompany && existingProfile?.company) {
          resolvedCompany = existingProfile.company;
        }
        await syncUserProfileToFirestore({
          uid: user.uid,
          email: user.email,
          company: resolvedCompany,
          workspaceRole: resolvedRole,
        });
      } catch {
        // Proceed with Firebase ID token exchange even if secondary Firestore sync is deferred
      }
    }

    const idToken = await user.getIdToken();
    const session = await exchangeFirebaseToken({
      idToken,
      role: resolvedRole,
      company: resolvedCompany,
      email: user.email,
      emailVerified: user.emailVerified,
    });

    await onAuthenticated(session);
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      await completeFirebaseSession(sanitizeSingleLine(company, 140) || undefined);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleResumeExistingSession = async () => {
    if (busy || !firebaseUser) return;
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      await completeFirebaseSession(sanitizeSingleLine(company, 140) || undefined);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSwitchFirebaseAccount = async () => {
    if (busy) return;
    setErrorMsg('');
    await signOut(auth).catch(() => {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    const cleanEmail = sanitizeSingleLine(email, 254).toLowerCase();
    const cleanCompany = sanitizeSingleLine(company, 140);

    if (!isValidCorporateEmail(cleanEmail)) {
      setErrorMsg('Enter a valid corporate email address.');
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setErrorMsg('Password must be at least 8 characters.');
      return;
    }
    if (mode === 'register') {
      if (!cleanCompany) {
        setErrorMsg('Enter your company or legal entity name.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setErrorMsg('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        await completeFirebaseSession(cleanCompany || undefined);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanCompany }).catch(() => {});
        await sendEmailVerification(cred.user).catch(() => {});
        await completeFirebaseSession(cleanCompany);
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1519] text-[#f5f3ec] flex flex-col">
      <header className="h-[70px] px-[4vw] border-b border-white/10 bg-[#0b1519]/95 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={onBackHome}
          className="brand text-left focus-visible:outline-2 focus-visible:outline-[#ff6b22]"
        >
          KUNT<i>I</i>X LTD
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="navbtn inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Return to Marketplace</span>
        </button>
      </header>

      <main className="flex-1 flex items-center py-10 px-[4vw]">
        <div className="w-full max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <section className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <div className="eyebrow mb-3">Firebase Trade Portal</div>
              <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-white leading-[0.95] text-balance">
                Sign In to Global Trade Operations.
              </h1>
              <p className="text-sm sm:text-[15px] text-neutral-300 leading-relaxed mt-5 max-w-md">
                Authenticate with Google or email credentials, select any trade workspace role,
                and access factory-direct allocations across 48 international corridors.
              </p>

              <div className="mt-8 border-t border-white/10">
                {ROLE_OPTIONS.map((item) => (
                  <div
                    key={item.id}
                    className="py-4 border-b border-white/10 flex items-start gap-4"
                  >
                    <span className="font-mono-num text-xs text-[#ff6b22] pt-0.5 shrink-0">
                      {item.num}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">{item.label}</div>
                      <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between gap-4 text-xs text-neutral-400 font-mono-num">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={15} className="text-[#ff6b22]" aria-hidden="true" />
                <span>Any account can sign in under any workspace role</span>
              </span>
            </div>
          </section>

          <section className="lg:col-span-7 bg-[#10191e] border border-white/12 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    {mode === 'login' ? 'Portal Sign In' : 'Create Trade Account'}
                  </h2>
                  <p className="text-xs text-neutral-400 mt-1">
                    {mode === 'login'
                      ? 'Pick any workspace role and sign in with Google or email.'
                      : 'Pick any workspace role and register your trade account.'}
                  </p>
                </div>

                <div
                  className="inline-flex p-1 bg-[#0b1317] border border-white/12 shrink-0"
                  role="tablist"
                  aria-label="Authentication mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => switchMode('login')}
                    className={`px-3.5 py-2 text-xs font-mono-num whitespace-nowrap transition-colors ${
                      mode === 'login'
                        ? 'bg-[#ff6b22] text-[#0b1519] font-bold'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => switchMode('register')}
                    className={`px-3.5 py-2 text-xs font-mono-num whitespace-nowrap transition-colors ${
                      mode === 'register'
                        ? 'bg-[#ff6b22] text-[#0b1519] font-bold'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-neutral-300">
                    Select Workspace Role
                  </span>
                  <span className="font-mono-num text-[11px] text-[#ff6b22]">
                    {ROLE_OPTIONS.find((r) => r.id === selectedRole)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {ROLE_OPTIONS.map((role) => {
                    const active = selectedRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectRole(role.id)}
                        className={`min-h-[52px] px-3 py-2.5 text-left border transition-colors ${
                          active
                            ? 'border-[#ff6b22] bg-[#ff6b22]/15 text-white'
                            : 'border-white/18 bg-[#0b1317] text-neutral-300 hover:border-white/35'
                        }`}
                      >
                        <div className="font-mono-num text-[10px] text-[#ff6b22] mb-0.5">
                          {role.num}
                        </div>
                        <div className="font-semibold text-xs leading-snug">{role.label}</div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-neutral-400 mt-2">
                  Open role access: any verified account can enter any selected workspace role.
                </p>
              </div>

              {firebaseUser?.email && (
                <div className="mt-4 border border-white/15 bg-[#0b1317] p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-neutral-300">
                    Signed in as <span className="font-mono-num text-white">{firebaseUser.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSwitchFirebaseAccount}
                      className="px-3 py-2 min-h-[40px] border border-white/15 text-[11px] font-mono-num text-neutral-300 hover:text-white hover:border-white/30 whitespace-nowrap disabled:opacity-60"
                    >
                      Sign Out
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleResumeExistingSession}
                      className="btn ghost min-h-[40px] px-4 py-2 text-[11px] whitespace-nowrap disabled:opacity-60"
                    >
                      {googleLoading ? 'Opening Portal...' : 'Continue to Portal'}
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[48px] px-4 py-2.5 bg-[#f5f3ec] text-[#0b1519] hover:bg-white font-semibold text-sm inline-flex items-center justify-center gap-3 transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.73-2.47 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.21 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.03 14.02A7.18 7.18 0 0 1 4.65 12c0-.7.13-1.38.38-2.02V6.84H1.02A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.02 5.16l4.01-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.02 6.84l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75z"
                    />
                  </svg>
                  <span>
                    {googleLoading
                      ? 'Connecting Google Account...'
                      : mode === 'login'
                        ? 'Continue with Google'
                        : 'Sign Up with Google'}
                  </span>
                </button>
              </div>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/12" />
                <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                  Or with Email &amp; Password
                </span>
                <div className="h-px flex-1 bg-white/12" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="login-company"
                      className="block font-mono-num text-[11px] text-neutral-300 mb-1.5"
                    >
                      Company / Legal Entity
                    </label>
                    <input
                      id="login-company"
                      type="text"
                      required
                      maxLength={140}
                      autoComplete="organization"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Nordic Grid Storage AB"
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#0b1317] border border-white/20 text-white text-sm font-mono-num focus:outline-none focus:border-[#ff6b22]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block font-mono-num text-[11px] text-neutral-300 mb-1.5"
                  >
                    Work Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="procurement@company.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#0b1317] border border-white/20 text-white text-sm font-mono-num focus:outline-none focus:border-[#ff6b22]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block font-mono-num text-[11px] text-neutral-300 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      maxLength={128}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="Minimum 8 characters"
                      className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 bg-[#0b1317] border border-white/20 text-white text-sm font-mono-num focus:outline-none focus:border-[#ff6b22]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0 top-0 h-full w-11 flex items-center justify-center text-neutral-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="login-confirm-password"
                      className="block font-mono-num text-[11px] text-neutral-300 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="login-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="Re-enter password"
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#0b1317] border border-white/20 text-white text-sm font-mono-num focus:outline-none focus:border-[#ff6b22]"
                    />
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="border border-[#ff6b22]/50 bg-[#ff6b22]/10 px-3.5 py-2.5 text-xs font-mono-num text-[#ffb08f] leading-relaxed"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="btn orange w-full min-h-[48px] mt-2 whitespace-nowrap disabled:opacity-60"
                >
                  <Lock size={14} aria-hidden="true" />
                  <span>
                    {submitting
                      ? mode === 'login'
                        ? 'Signing In...'
                        : 'Creating Account...'
                      : mode === 'login'
                        ? 'Sign In with Email'
                        : 'Create Account & Enter Portal'}
                  </span>
                </button>
              </form>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400">
              <span>
                {mode === 'login'
                  ? 'New to KUNTIX Trade Portal?'
                  : 'Already have a verified trade account?'}
              </span>
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                className="font-mono-num text-[#ff6b22] hover:underline whitespace-nowrap"
              >
                {mode === 'login' ? 'Create Trade Account' : 'Sign In Instead'}
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
