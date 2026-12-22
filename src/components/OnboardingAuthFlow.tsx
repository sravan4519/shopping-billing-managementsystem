import React, { useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { ArrowLeft, Check, Globe, MailCheck, Phone, RefreshCw, ShieldCheck, Store } from 'lucide-react';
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

const PHONE_COPY: Record<
  AppLanguage,
  {
    continueWithMobile: string;
    mobileTitle: string;
    mobileSub: string;
    mobileLabel: string;
    mobilePlaceholder: string;
    mobileHint: string;
    sendOtp: string;
    sendingOtp: string;
    otpSentTo: string;
    otpLabel: string;
    verifyOtp: string;
    verifyingOtp: string;
    resendIn: string;
    resendOtp: string;
    changeNumber: string;
    backToEmail: string;
    invalidIndianPhone: string;
    invalidOtpDigits: string;
    otpSentSuccess: string;
  }
> = {
  en: {
    continueWithMobile: 'Continue with Mobile Number (OTP)',
    mobileTitle: 'Mobile Number Sign In',
    mobileSub: 'Enter your 10-digit Indian mobile number to receive a 6-digit SMS OTP.',
    mobileLabel: 'Mobile Number',
    mobilePlaceholder: '98765 43210',
    mobileHint: 'Supports Indian (+91) numbers starting with 6, 7, 8, or 9.',
    sendOtp: 'Send OTP',
    sendingOtp: 'Sending OTP...',
    otpSentTo: 'Enter the 6-digit OTP sent to',
    otpLabel: '6-Digit OTP',
    verifyOtp: 'Verify & Continue',
    verifyingOtp: 'Verifying...',
    resendIn: 'Resend OTP in',
    resendOtp: 'Resend OTP',
    changeNumber: 'Change Number',
    backToEmail: 'Back to Email / Google Sign In',
    invalidIndianPhone: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).',
    invalidOtpDigits: 'Please enter the full 6-digit OTP received via SMS.',
    otpSentSuccess: 'OTP sent successfully. Please check your SMS messages.',
  },
  te: {
    continueWithMobile: 'మొబైల్ నంబర్‌తో కొనసాగండి (OTP)',
    mobileTitle: 'మొబైల్ నంబర్ లాగిన్',
    mobileSub: '6 అంకెల SMS OTP పొందడానికి మీ 10 అంకెల భారతీయ మొబైల్ నంబర్‌ను నమోదు చేయండి.',
    mobileLabel: 'మొబైల్ నంబర్',
    mobilePlaceholder: '98765 43210',
    mobileHint: '6, 7, 8, లేదా 9 తో మొదలయ్యే +91 నంబర్లు.',
    sendOtp: 'OTP పంపండి',
    sendingOtp: 'OTP పంపుతోంది...',
    otpSentTo: 'ఈ నంబర్‌కు పంపిన 6 అంకెల OTP నమోదు చేయండి:',
    otpLabel: '6 అంకెల OTP',
    verifyOtp: 'ధృవీకరించి కొనసాగండి',
    verifyingOtp: 'ధృవీకరిస్తోంది...',
    resendIn: 'మళ్ళీ OTP పంపడానికి',
    resendOtp: 'OTP మళ్ళీ పంపండి',
    changeNumber: 'నంబర్ మార్చండి',
    backToEmail: 'ఈమెయిల్ / Google లాగిన్‌కు తిరిగి వెళ్ళండి',
    invalidIndianPhone: 'దయచేసి సరైన 10 అంకెల భారతీయ మొబైల్ నంబర్‌ను నమోదు చేయండి (6–9 తో మొదలవ్వాలి).',
    invalidOtpDigits: 'దయచేసి SMS లో వచ్చిన 6 అంకెల OTP పూర్తిగా నమోదు చేయండి.',
    otpSentSuccess: 'OTP విజయవంతంగా పంపబడింది. దయచేసి మీ SMS చూడండి.',
  },
  hi: {
    continueWithMobile: 'मोबाइल नंबर से जारी रखें (OTP)',
    mobileTitle: 'मोबाइल नंबर लॉगिन',
    mobileSub: '6 अंकों का SMS OTP पाने के लिए अपना 10 अंकों का भारतीय मोबाइल नंबर डालें।',
    mobileLabel: 'मोबाइल नंबर',
    mobilePlaceholder: '98765 43210',
    mobileHint: '6, 7, 8, या 9 से शुरू होने वाले +91 नंबर।',
    sendOtp: 'OTP भेजें',
    sendingOtp: 'OTP भेजा जा रहा है...',
    otpSentTo: 'इस नंबर पर भेजा गया 6 अंकों का OTP दर्ज करें:',
    otpLabel: '6 अंकों का OTP',
    verifyOtp: 'सत्यापित करें और आगे बढ़ें',
    verifyingOtp: 'सत्यापित हो रहा है...',
    resendIn: 'दोबारा OTP भेजें:',
    resendOtp: 'OTP दोबारा भेजें',
    changeNumber: 'नंबर बदलें',
    backToEmail: 'ईमेल / Google लॉगिन पर वापस जाएं',
    invalidIndianPhone: 'कृपया सही 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें (6–9 से शुरू)।',
    invalidOtpDigits: 'कृपया SMS में मिला पूरा 6 अंकों का OTP दर्ज करें।',
    otpSentSuccess: 'OTP सफलतापूर्वक भेज दिया गया है। कृपया अपना SMS जांचें।',
  },
};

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
  const pc = PHONE_COPY[language];

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot' | 'phone'>(initialAuthMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // Mobile Number + OTP state
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [phoneStep, setPhoneStep] = useState<'enter_phone' | 'enter_otp'>('enter_phone');
  const [sentPhoneDisplay, setSentPhoneDisplay] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // Shop type state
  const [selectedShopType, setSelectedShopType] = useState<ShopTypeId>('grocery');
  const [shopName, setShopName] = useState('');
  const [savingShop, setSavingShop] = useState(false);
  const [shopError, setShopError] = useState<string | null>(null);

  const clearRecaptcha = () => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore widget cleanup errors
      }
      recaptchaRef.current = null;
    }
    const container = document.getElementById('ds-recaptcha-container');
    if (container) container.innerHTML = '';
  };

  useEffect(() => {
    return () => {
      clearRecaptcha();
    };
  }, []);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      return authMode === 'phone'
        ? 'Phone OTP sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Phone). Please enable it or use Google Sign-In.'
        : 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can continue immediately with Google Sign-In.';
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
    if (code === 'auth/invalid-phone-number') {
      return pc.invalidIndianPhone;
    }
    if (code === 'auth/invalid-verification-code') {
      return 'Incorrect OTP entered. Please check the 6-digit SMS code and try again.';
    }
    if (code === 'auth/code-expired' || code === 'auth/session-expired') {
      return 'This OTP has expired. Please request a new OTP.';
    }
    if (code === 'auth/quota-exceeded') {
      return 'SMS OTP quota exceeded for today. Please try again later or sign in with Google/Email.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many OTP attempts from this device. Please wait a few minutes and try again.';
    }
    if (code === 'auth/captcha-check-failed') {
      return 'Security verification (reCAPTCHA) failed. Please refresh the page and try again.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'This domain is not yet added to Firebase Authorized Domains (Authentication → Settings → Authorized domains).';
    }
    if (code === 'auth/network-request-failed') {
      return 'Network error. Please check your internet connection and try again.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  const getOrCreateRecaptcha = (): RecaptchaVerifier => {
    clearRecaptcha();
    const verifier = new RecaptchaVerifier(auth, 'ds-recaptcha-container', {
      size: 'invisible',
      callback: () => {
        // Invisible reCAPTCHA solved automatically
      },
      'expired-callback': () => {
        clearRecaptcha();
      },
    });
    recaptchaRef.current = verifier;
    return verifier;
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    const digits = phoneDigits.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setAuthError(pc.invalidIndianPhone);
      return;
    }

    const e164 = `+91${digits}`;
    setAuthLoading(true);
    try {
      const verifier = getOrCreateRecaptcha();
      const confirmation = await signInWithPhoneNumber(auth, e164, verifier);
      confirmationRef.current = confirmation;
      setSentPhoneDisplay(`+91 ${digits.slice(0, 5)} ${digits.slice(5)}`);
      setPhoneStep('enter_otp');
      setOtpCode('');
      setResendSeconds(60);
      setAuthMessage(pc.otpSentSuccess);
    } catch (err) {
      clearRecaptcha();
      setAuthError(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    const cleanOtp = otpCode.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setAuthError(pc.invalidOtpDigits);
      return;
    }
    if (!confirmationRef.current) {
      setPhoneStep('enter_phone');
      setAuthError('OTP session expired. Please request a new OTP.');
      return;
    }

    setAuthLoading(true);
    try {
      await confirmationRef.current.confirm(cleanOtp);
      clearRecaptcha();
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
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
        displayName:
          user.displayName || user.email?.split('@')[0] || user.phoneNumber || 'Shop Owner',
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
          <div className="max-w-md w-full bg-white border border-[#D1D5DB] rounded-xl p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="space-y-1.5 text-center">
              <h1 className="text-2xl font-bold text-[#111827]">
                {authMode === 'phone'
                  ? pc.mobileTitle
                  : authMode === 'login'
                  ? t.signInTitle
                  : authMode === 'register'
                  ? t.registerTitle
                  : t.forgotTitle}
              </h1>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                {authMode === 'phone' ? pc.mobileSub : t.signInSub}
              </p>
            </div>

            {/* Dedicated invisible reCAPTCHA container for Firebase Phone Auth */}
            <div id="ds-recaptcha-container" />

            {authMode === 'phone' ? (
              <div className="space-y-4">
                {phoneStep === 'enter_phone' ? (
                  <form onSubmit={handleSendOtp} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                        {pc.mobileLabel}
                      </label>
                      <div className="flex items-stretch rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] focus-within:border-[#0F766E] overflow-hidden">
                        <span className="inline-flex items-center px-3 text-sm font-mono font-bold text-[#111827] bg-[#E5E7EB]/60 border-r border-[#D1D5DB] select-none">
                          +91
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          required
                          maxLength={12}
                          value={phoneDigits}
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/[^\d\s]/g, '');
                            setPhoneDigits(cleaned);
                          }}
                          placeholder={pc.mobilePlaceholder}
                          className="flex-1 min-h-[44px] px-3 py-2 text-base font-mono bg-transparent text-[#111827] focus:outline-none"
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#6B7280]">{pc.mobileHint}</p>
                    </div>

                    {authError && (
                      <div
                        role="alert"
                        className="p-3 text-xs font-medium text-[#DC2626] bg-red-50 border border-[#FCA5A5] rounded-lg"
                      >
                        {authError}
                      </div>
                    )}
                    {authMessage && (
                      <div className="p-3 text-xs font-medium text-[#15803D] bg-green-50 border border-[#86EFAC] rounded-lg">
                        {authMessage}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full min-h-[44px] py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4 shrink-0" />
                      <span>{authLoading ? pc.sendingOtp : pc.sendOtp}</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                    <div className="p-3 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] text-center space-y-1">
                      <p className="text-xs text-[#374151]">{pc.otpSentTo}</p>
                      <p className="text-sm font-mono font-bold text-[#0F766E]">{sentPhoneDisplay}</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                        {pc.otpLabel}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        required
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="• • • • • •"
                        className="w-full min-h-[48px] px-3 py-2 text-center text-xl font-mono font-bold tracking-[0.45em] bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg text-[#111827] focus:outline-none focus:border-[#0F766E]"
                      />
                    </div>

                    {authError && (
                      <div
                        role="alert"
                        className="p-3 text-xs font-medium text-[#DC2626] bg-red-50 border border-[#FCA5A5] rounded-lg"
                      >
                        {authError}
                      </div>
                    )}
                    {authMessage && (
                      <div className="p-3 text-xs font-medium text-[#15803D] bg-green-50 border border-[#86EFAC] rounded-lg">
                        {authMessage}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authLoading || otpCode.length !== 6}
                      className="w-full min-h-[44px] py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>{authLoading ? pc.verifyingOtp : pc.verifyOtp}</span>
                    </button>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setPhoneStep('enter_phone');
                          setOtpCode('');
                          setAuthError(null);
                          setAuthMessage(null);
                          clearRecaptcha();
                        }}
                        className="font-semibold text-[#4B5563] hover:text-[#111827] cursor-pointer"
                      >
                        {pc.changeNumber}
                      </button>

                      {resendSeconds > 0 ? (
                        <span className="font-mono text-[#6B7280]">
                          {pc.resendIn} {resendSeconds}s
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={authLoading}
                          onClick={() => void handleSendOtp()}
                          className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline cursor-pointer disabled:opacity-60"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{pc.resendOtp}</span>
                        </button>
                      )}
                    </div>
                  </form>
                )}

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setPhoneStep('enter_phone');
                      setOtpCode('');
                      setAuthError(null);
                      setAuthMessage(null);
                      clearRecaptcha();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{pc.backToEmail}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={authLoading}
                    className="w-full min-h-[44px] py-2.5 px-4 flex items-center justify-center gap-2.5 text-sm font-semibold text-[#111827] bg-white border border-[#D1D5DB] hover:bg-[#F4F6F8] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
                      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
                    </svg>
                    <span>{t.continueWithGoogle}</span>
                  </button>

                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => {
                      setAuthMode('phone');
                      setPhoneStep('enter_phone');
                      setOtpCode('');
                      setAuthError(null);
                      setAuthMessage(null);
                    }}
                    className="w-full min-h-[44px] py-2.5 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] hover:bg-[#CCFBF1] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{pc.continueWithMobile}</span>
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs text-[#6B7280]">
                  <div className="flex-1 h-px bg-[#E5E7EB]" />
                  <span>or</span>
                  <div className="flex-1 h-px bg-[#E5E7EB]" />
                </div>

                <form onSubmit={handleEmailAuthSubmit} className="space-y-3.5">
                  {authMode === 'register' && (
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        {t.fullName}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      {t.email}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>

                  {authMode !== 'forgot' && (
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        {t.password}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#0F766E]"
                      />
                    </div>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="p-3 text-xs font-medium text-[#DC2626] bg-red-50 border border-[#FCA5A5] rounded-lg"
                    >
                      {authError}
                    </div>
                  )}
                  {authMessage && (
                    <div className="p-3 text-xs font-medium text-[#15803D] bg-green-50 border border-[#86EFAC] rounded-lg">
                      {authMessage}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full min-h-[44px] py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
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
                        className="text-[#4B5563] hover:text-[#0F766E] cursor-pointer"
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
                        className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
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
                      className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      {t.haveAccount}
                    </button>
                  )}
                </div>
              </>
            )}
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
