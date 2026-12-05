'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react';

type AuthMode = 'signin' | 'signup';

type AuthResponse = {
  data?: {
    profile?: { role?: string };
    session?: {
      accessToken?: string;
      refreshToken?: string;
    } | null;
    message?: string;
  };
  error?: { code?: string; message?: string };
};

const text = {
  en: {
    back: 'Back to Shopora',
    signinTitle: 'Welcome back',
    signupTitle: 'Create your account',
    signinText: 'Sign in to continue to Shopora.',
    signupText: 'Create your Shopora customer account.',
    fullName: 'Full name',
    email: 'Email address',
    password: 'Password',
    signinButton: 'Sign in',
    signupButton: 'Create account',
    noAccount: 'New to Shopora?',
    hasAccount: 'Already have an account?',
    signupLink: 'Create an account',
    signinLink: 'Sign in',
    signinSuccess: 'Signed in. Redirecting...',
    signupSuccess: 'Account created. Redirecting...',
    authRateLimit: 'Too many attempts. Wait a while before trying again.',
    genericError: 'Something went wrong. Please try again.',
  },
  si: {
    back: 'Shopora මුල් පිටුවට',
    signinTitle: 'නැවත සාදරයෙන් පිළිගනිමු',
    signupTitle: 'ඔබගේ ගිණුම සාදන්න',
    signinText: 'Shopora වෙත පිවිසෙන්න.',
    signupText: 'ඔබගේ Shopora පාරිභෝගික ගිණුම සාදන්න.',
    fullName: 'සම්පූර්ණ නම',
    email: 'විද්‍යුත් තැපැල් ලිපිනය',
    password: 'මුරපදය',
    signinButton: 'පිවිසෙන්න',
    signupButton: 'ගිණුම සාදන්න',
    noAccount: 'Shopora වෙත අලුත්ද?',
    hasAccount: 'දැනටමත් ගිණුමක් තිබේද?',
    signupLink: 'ගිණුමක් සාදන්න',
    signinLink: 'පිවිසෙන්න',
    signinSuccess: 'පිවිසීම සාර්ථකයි. පිටුවට යොමු කරමින්...',
    signupSuccess: 'ගිණුම සෑදුවා. පිටුවට යොමු කරමින්...',
    authRateLimit: 'උත්සාහයන් වැඩියි. නැවත උත්සාහ කිරීමට ටික වේලාවක් රැඳී සිටින්න.',
    genericError: 'දෝෂයක් ඇතිවිය. නැවත උත්සාහ කරන්න.',
  },
} as const;

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [language, setLanguage] = useState<'en' | 'si'>('en');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const labels = text[language];
  const isSignup = mode === 'signup';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    if (isSignup) payload.role = 'CUSTOMER';

    try {
      const response = await fetch(`/api/auth/${isSignup ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as AuthResponse;

      if (!response.ok) {
        if (result.error?.code === 'AUTH_RATE_LIMITED') {
          setError(labels.authRateLimit);
          return;
        }
        setError(result.error?.message ?? labels.genericError);
        return;
      }

      const session = result.data?.session;
      if (session?.accessToken && session.refreshToken) {
        sessionStorage.setItem('shopora-session', JSON.stringify(session));
        setNotice(isSignup ? labels.signupSuccess : labels.signinSuccess);
        const role = result.data?.profile?.role;
        router.replace(role === 'CUSTOMER' ? '/customer' : role === 'ADMIN' ? '/admin' : role === 'SELLER' ? '/seller' : '/');
        return;
      }

      if (isSignup && result.data?.message) {
        setNotice(result.data.message);
        return;
      }

      setError(result.data?.message ?? labels.genericError);
    } catch {
      setError(labels.genericError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-topbar">
        <Link className="brand-mark" href="/" aria-label="Shopora home">
          <span className="brand-symbol"><ShoppingBag size={21} strokeWidth={2.4} /></span>
          <span>shopora<span className="brand-dot">.</span></span>
        </Link>
        <button className="auth-language" type="button" onClick={() => setLanguage(language === 'en' ? 'si' : 'en')}>
          {language === 'en' ? 'සිංහල' : 'English'}
        </button>
      </div>

      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="auth-back" href="/"><ArrowLeft size={16} />{labels.back}</Link>
        <span className="eyebrow">{isSignup ? 'JOIN SHOPORA' : 'SHOPORA ACCOUNT'}</span>
        <h1 id="auth-title">{isSignup ? labels.signupTitle : labels.signinTitle}</h1>
        <p className="auth-description">{isSignup ? labels.signupText : labels.signinText}</p>

        <form className="auth-form" onSubmit={submit}>
          {isSignup && (
            <>
              <label>
                {labels.fullName}
                <input name="fullName" autoComplete="name" minLength={2} maxLength={120} required />
              </label>
            </>
          )}
          <label>
            {labels.email}
            <input name="email" type="email" autoComplete="email" maxLength={320} required />
          </label>
          <label>
            {labels.password}
            <input name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={isSignup ? 8 : 1} maxLength={72} required />
          </label>
          {error && <p className="auth-message auth-error" role="alert">{error}</p>}
          {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={loading}>
            {loading ? '…' : isSignup ? labels.signupButton : labels.signinButton}
            <ArrowRight size={17} />
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? labels.hasAccount : labels.noAccount}{' '}
          <Link href={isSignup ? '/signin' : '/signup'}>{isSignup ? labels.signinLink : labels.signupLink}</Link>
        </p>
      </section>
      <p className="auth-footer">© {new Date().getFullYear()} Shopora</p>
    </main>
  );
}
