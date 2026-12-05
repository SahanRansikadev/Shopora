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
    requiresEmailConfirmation?: boolean;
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
    signupText: 'Join Shopora as a customer or seller.',
    fullName: 'Full name',
    email: 'Email address',
    password: 'Password',
    role: 'I want to join as a',
    customer: 'Customer',
    seller: 'Seller',
    storeName: 'Store name',
    storeSlug: 'Store URL name',
    signinButton: 'Sign in',
    signupButton: 'Create account',
    noAccount: 'New to Shopora?',
    hasAccount: 'Already have an account?',
    signupLink: 'Create an account',
    signinLink: 'Sign in',
    signinSuccess: 'Signed in. Redirecting...',
    signupSuccess: 'Account created. Redirecting...',
    emailNotice: 'Account created. Check your email to confirm your address, then sign in.',
    emailRateLimit: 'Confirmation emails are temporarily rate-limited. Check your inbox and spam folder, then wait for the limit to reset before trying again.',
    emailNotConfirmed: 'Please confirm your email with the link sent during sign-up. If you have requested it repeatedly, wait for the email limit to reset.',
    authRateLimit: 'Too many attempts. Wait a while before trying again.',
    genericError: 'Something went wrong. Please try again.',
  },
  si: {
    back: 'Shopora මුල් පිටුවට',
    signinTitle: 'නැවත සාදරයෙන් පිළිගනිමු',
    signupTitle: 'ඔබගේ ගිණුම සාදන්න',
    signinText: 'Shopora වෙත පිවිසෙන්න.',
    signupText: 'පාරිභෝගිකයෙකු හෝ විකුණුම්කරුවෙකු ලෙස එක්වන්න.',
    fullName: 'සම්පූර්ණ නම',
    email: 'විද්‍යුත් තැපැල් ලිපිනය',
    password: 'මුරපදය',
    role: 'ඔබ එක්වන්නේ',
    customer: 'පාරිභෝගිකයෙකු ලෙස',
    seller: 'විකුණුම්කරුවෙකු ලෙස',
    storeName: 'වෙළඳසැලේ නම',
    storeSlug: 'වෙළඳසැලේ URL නම',
    signinButton: 'පිවිසෙන්න',
    signupButton: 'ගිණුම සාදන්න',
    noAccount: 'Shopora වෙත අලුත්ද?',
    hasAccount: 'දැනටමත් ගිණුමක් තිබේද?',
    signupLink: 'ගිණුමක් සාදන්න',
    signinLink: 'පිවිසෙන්න',
    signinSuccess: 'පිවිසීම සාර්ථකයි. පිටුවට යොමු කරමින්...',
    signupSuccess: 'ගිණුම සෑදුවා. පිටුවට යොමු කරමින්...',
    emailNotice: 'ගිණුම සෑදුවා. විද්‍යුත් තැපෑල තහවුරු කර පසුව පිවිසෙන්න.',
    emailRateLimit: 'තහවුරු කිරීමේ විද්‍යුත් තැපැල් යැවීම තාවකාලිකව සීමා කර ඇත. Inbox සහ spam පරීක්ෂා කර, නැවත උත්සාහ කිරීමට පෙර සීමාව ඉවත් වන තෙක් රැඳී සිටින්න.',
    emailNotConfirmed: 'ලියාපදිංචියේදී එවූ සබැඳියෙන් ඔබගේ විද්‍යුත් තැපෑල තහවුරු කරන්න. නැවත නැවත ඉල්ලීම් කළේ නම්, සීමාව ඉවත් වන තෙක් රැඳී සිටින්න.',
    authRateLimit: 'උත්සාහයන් වැඩියි. නැවත උත්සාහ කිරීමට ටික වේලාවක් රැඳී සිටින්න.',
    genericError: 'දෝෂයක් ඇතිවිය. නැවත උත්සාහ කරන්න.',
  },
} as const;

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [language, setLanguage] = useState<'en' | 'si'>('en');
  const [role, setRole] = useState<'CUSTOMER' | 'SELLER'>('CUSTOMER');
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
    if (isSignup) payload.role = role;

    try {
      const response = await fetch(`/api/auth/${isSignup ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as AuthResponse;

      if (!response.ok) {
        if (result.error?.code === 'EMAIL_NOT_CONFIRMED') {
          setNotice(labels.emailNotConfirmed);
          return;
        }
        if (result.error?.code === 'EMAIL_RATE_LIMITED') {
          setError(labels.emailRateLimit);
          return;
        }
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
        router.replace(result.data?.profile?.role === 'CUSTOMER' ? '/customer' : '/');
        return;
      }

      if (isSignup && result.data?.requiresEmailConfirmation) {
        setNotice(labels.emailNotice);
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
              <label>
                {labels.role}
                <select value={role} onChange={(event) => setRole(event.target.value === 'SELLER' ? 'SELLER' : 'CUSTOMER')}>
                  <option value="CUSTOMER">{labels.customer}</option>
                  <option value="SELLER">{labels.seller}</option>
                </select>
              </label>
              {role === 'SELLER' && (
                <>
                  <label>
                    {labels.storeName}
                    <input name="storeName" minLength={2} maxLength={120} required />
                  </label>
                  <label>
                    {labels.storeSlug}
                    <input name="storeSlug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={140} required />
                  </label>
                </>
              )}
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
