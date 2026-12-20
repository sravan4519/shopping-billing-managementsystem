import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { ArrowLeft, Check, Globe, MailCheck, Store } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { completeShopOnboarding } from '../lib/shopService';
import { SHOP_TYPES } from '../data/shopTypes';
import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage, ShopTypeId } from '../types/shop';
import { ShopIcon } from './ShopIcon';

interface OnboardingAuthFlowProps {
  stage: 'language' | 'auth' | 'verify_email' | 'shop_type';
  initialAuthMode?: 'login' | 'register';
  language: AppLanguage;
  user: User | null;
  onSelectLanguage: (lang: AppLanguage) => void;
  onContinueFromLanguage: () => void;
  onBackToIntro?: () => void;
  onEmailVerifiedRefresh: () => Promise<void>;
  onOnboardingCompleted: () => Promise<void>;
}

const LANGUAGE_OPTIONS: { code: AppLanguage; native: string; label: string; hint: string }[] = [
  { code: 'en', native: 'English', label: 'English', hint: 'Simple English for daily shop use' },
  { code: 'te', native: 'తెలుగు', label: 'Telugu', hint: 'మీ షాప్ కోసం సులభమైన తెలుగు' },
  { code: 'hi', native: 'हिंदी', label: 'Hindi', hint: 'आपकी दुकान के लिए आसान हिंदी' },
];

export const OnboardingAuthFlow: React.FC<OnboardingAuthFlowProps> = ({
  stage,
  initialAuthMode = 'login',
  language,
  user,
  onSelectLanguage,
  onContinueFromLanguage,
  onBackToIntro,
  onEmailVerifiedRefresh,
  onOnboardingCompleted,
}) => {
  const t = TRANSLATIONS[language];

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>(initialAuthMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // Shop type state
  const [selectedShopType, setSelectedShopType] = useState<ShopTypeId>('grocery');
  const [shopName, setShopName] = useState('');
  const [savingShop, setSavingShop] = useState(false);
  const [shopError, setShopError] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can continue immediately with Google Sign-In.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please check and try again.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'This email is already registered. Please sign in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password should be at least 6 characters long.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in popup was closed. Please try again.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);
    try {
      if (authMode === 'forgot') {
        await sendPasswordResetEmail(auth, email.trim());
        setAuthMessage(t.resetEmailSent);
      } else if (authMode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        await sendEmailVerification(cred.user);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);
    try {
      await sendEmailVerification(user);
      setAuthMessage('Verification email sent again. Please check your inbox.');
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFinishShopSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setShopError(null);
    setSavingShop(true);
    try {
      await completeShopOnboarding({
        uid: user.uid,
        displayName: user.displayName || user.email?.split('@')[0] || 'Shop Owner',
        email: user.email || '',
        phone: user.phoneNumber || '',
        language,
        theme: 'light',
        shopType: selectedShopType,
        shopName: shopName.trim() || SHOP_TYPES.find((s) => s.id === selectedShopType)?.label[language] || 'My Shop',
      });
      await onOnboardingCompleted();
    } catch (err) {
      setShopError(err instanceof Error ? err.message : 'Unable to save shop setup.');
    } finally {
      setSavingShop(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#111827] flex flex-col">
      {/* Minimal Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-[#D1D5DB] bg-white">
        <div className="flex items-center gap-2.5">
          {stage === 'auth' && onBackToIntro && (
            <button
              type="button"
              onClick={onBackToIntro}
              className="p-1.5 mr-1 rounded-lg text-[#4B5563] hover:bg-[#F4F6F8] cursor-pointer"
              aria-label={t.back}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="w-9 h-9 rounded-lg bg-[#0F766E] text-white flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <span className="text-base font-bold tracking-tight whitespace-nowrap text-[#111827]">
            DukanSmart
          </span>
        </div>
        <div className="flex items-center gap-2">
          {stage !== 'language' && (
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg">
              {(['en', 'te', 'hi'] as AppLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onSelectLanguage(code)}
                  className={`px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                    language === code
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#374151]'
                  }`}
                >
                  {code === 'en' ? 'EN' : code === 'te' ? 'తె' : 'हि'}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        {/* STEP 1: LANGUAGE SELECTION */}
        {stage === 'language' && (
          <div className="max-w-2xl w-full space-y-8 text-center">
            <div className="space-y-2">
              <div className="w-12 h-12 mx-auto rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-[#0E7490] dark:text-cyan-400 flex items-center justify-center border border-cyan-200/70 dark:border-cyan-900">
                <Globe className="w-6 h-6" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.chooseLanguage}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t.chooseLanguageSub}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {LANGUAGE_OPTIONS.map((opt) => {
                const selected = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onSelectLanguage(opt.code)}
                    className={`relative p-6 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-white dark:bg-slate-900 border-[#0E7490] ring-2 ring-[#0E7490]/20'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#0E7490] text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">
                      {opt.native}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#0E7490] dark:text-cyan-400">
                      {opt.label}
                    </div>
                    <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onContinueFromLanguage}
              className="px-8 py-3 text-sm font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg transition-colors cursor-pointer"
            >
              {t.continueBtn}
            </button>
          </div>
        )}

        {/* STEP 2: AUTHENTICATION */}
        {stage === 'auth' && (
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5 text-center">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {authMode === 'login'
                  ? t.signInTitle
                  : authMode === 'register'
                  ? t.registerTitle
                  : t.forgotTitle}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.signInSub}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              className="w-full py-2.5 px-4 flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
              </svg>
              {t.continueWithGoogle}
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
              <span>or</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
            </div>

            <form onSubmit={handleEmailAuthSubmit} className="space-y-3.5">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.email}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
                />
              </div>

              {authMode !== 'forgot' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.password}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
                  />
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="p-3 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg"
                >
                  {authError}
                </div>
              )}
              {authMessage && (
                <div className="p-3 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg">
                  {authMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {authLoading
                  ? t.loading
                  : authMode === 'login'
                  ? t.signInBtn
                  : authMode === 'register'
                  ? t.registerBtn
                  : t.sendResetLink}
              </button>
            </form>

            <div className="flex flex-col items-center gap-2 text-xs">
              {authMode === 'login' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot');
                      setAuthError(null);
                      setAuthMessage(null);
                    }}
                    className="text-slate-500 hover:text-[#0E7490] cursor-pointer"
                  >
                    {t.forgotPasswordLink}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                      setAuthMessage(null);
                    }}
                    className="font-medium text-[#0E7490] hover:underline cursor-pointer"
                  >
                    {t.noAccount}
                  </button>
                </>
              )}
              {authMode !== 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                    setAuthMessage(null);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-[#0E7490] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t.haveAccount}
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 2B: VERIFY EMAIL GATE */}
        {stage === 'verify_email' && (
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-900">
              <MailCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                {t.verifyEmailTitle}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">{t.verifyEmailDesc}</p>
              <p className="text-xs font-mono text-slate-500">{user?.email}</p>
            </div>
            {authError && (
              <div className="p-2.5 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 rounded-lg border border-red-200 dark:border-red-900">
                {authError}
              </div>
            )}
            {authMessage && (
              <div className="p-2.5 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-900">
                {authMessage}
              </div>
            )}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onEmailVerifiedRefresh}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg cursor-pointer"
              >
                {t.iveVerified}
              </button>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={authLoading}
                className="w-full py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                {t.resendVerification}
              </button>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="text-xs text-slate-500 hover:text-red-600 cursor-pointer pt-1"
              >
                {t.logout}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SHOP TYPE SELECTION */}
        {stage === 'shop_type' && (
          <form onSubmit={handleFinishShopSetup} className="max-w-4xl w-full space-y-6">
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.whatShopType}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">{t.whatShopTypeSub}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {SHOP_TYPES.map((shop) => {
                const selected = selectedShopType === shop.id;
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => setSelectedShopType(shop.id)}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                      selected
                        ? 'bg-cyan-50/70 dark:bg-cyan-950/40 border-[#0E7490] ring-2 ring-[#0E7490]/20'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        selected
                          ? 'bg-[#0E7490] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <ShopIcon type={shop.id} className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                        {shop.label[language]}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {shop.description[language]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.enterShopName}
                </label>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder={t.shopNamePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0E7490]"
                />
              </div>

              {shopError && (
                <div className="p-2.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg">
                  {shopError}
                </div>
              )}

              <button
                type="submit"
                disabled={savingShop}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingShop ? t.loading : t.finishSetup}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};
