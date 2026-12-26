import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  Calculator,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  Users,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { auth, db, testConnection } from './lib/firebase';
import {
  ensureUserAndShop,
  sendWelcomeEmailOnce,
  updateShopProfile,
  updateUserPreferences,
} from './lib/shopService';
import { TRANSLATIONS } from './i18n/translations';
import { COMMERCE_I18N } from './i18n/commerceTranslations';
import { CUSTOMER_I18N } from './i18n/customerTranslations';
import {
  AppLanguage,
  CategoryDoc,
  CustomerDoc,
  ExtraExpenseDoc,
  MainNavSection,
  MonthlyExpenseDoc,
  NotificationDoc,
  PurchaseDoc,
  SaleDoc,
  ShopDoc,
  ShopProductDoc,
  StockMovementDoc,
  SupplierDoc,
  UdhaarDoc,
  UserProfileDoc,
} from './types/shop';
import { LandingIntro } from './components/LandingIntro';
import { OnboardingAuthFlow } from './components/OnboardingAuthFlow';
import { ShopDashboardView } from './components/ShopDashboardView';
import { ShopInventoryView } from './components/ShopInventoryView';
import { ShopSalesView } from './components/ShopSalesView';
import { ShopCustomersView } from './components/ShopCustomersView';
import { ShopUdhaarView } from './components/ShopUdhaarView';
import { ShopPurchasesView } from './components/ShopPurchasesView';
import { ShopProfitExpensesView } from './components/ShopProfitExpensesView';
import { ShopAlertsView } from './components/ShopAlertsView';
import { ShopExpiryView } from './components/ShopExpiryView';
import { ShopReportsView } from './components/ShopReportsView';
import { ShopSettingsView } from './components/ShopSettingsView';
import { SmartShopAssistant } from './components/SmartShopAssistant';
import { SplashIntro } from './components/SplashIntro';

const LANG_KEY = 'dukansmart_lang';

function isAccountVerified(u: User | null): boolean {
  if (!u) return false;
  if (u.emailVerified) return true;
  if (u.phoneNumber) return true;
  return u.providerData.some((p) => p.providerId === 'phone');
}

export default function App() {
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'te' || saved === 'hi' ? saved : 'en';
  });

  // Auth & pre-login landing state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAccountReady, setIsAccountReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [shop, setShop] = useState<ShopDoc | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [preAuthScreen, setPreAuthScreen] = useState<'intro' | 'auth'>('intro');
  const [initialAuthMode, setInitialAuthMode] = useState<'login' | 'register'>('login');
  const welcomeAttemptedRef = useRef<Set<string>>(new Set());

  // Live Firestore collections
  const [products, setProducts] = useState<ShopProductDoc[]>([]);
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierDoc[]>([]);
  const [sales, setSales] = useState<SaleDoc[]>([]);
  const [purchases, setPurchases] = useState<PurchaseDoc[]>([]);
  const [movements, setMovements] = useState<StockMovementDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [monthlyExpenses, setMonthlyExpenses] = useState<MonthlyExpenseDoc[]>([]);
  const [extraExpenses, setExtraExpenses] = useState<ExtraExpenseDoc[]>([]);
  const [udhaarEntries, setUdhaarEntries] = useState<UdhaarDoc[]>([]);
  const [customers, setCustomers] = useState<CustomerDoc[]>([]);

  // Navigation & UI state
  const [activeSection, setActiveSection] = useState<MainNavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [autoOpenAddProduct, setAutoOpenAddProduct] = useState(false);
  const [addProductPrefill, setAddProductPrefill] = useState<{
    barcode?: string;
    name?: string;
    imageUrl?: string;
  } | null>(null);
  const [billCustomerPrefill, setBillCustomerPrefill] = useState<{
    name: string;
    phone: string;
  } | null>(null);

  // Toast / non-repeating alert popup state
  const [toast, setToast] = useState<{
    msg: string;
    tone: 'success' | 'error' | 'info' | 'alert';
  } | null>(null);
  const seenAlertKeysRef = useRef<Set<string>>(new Set());
  const [splashDone, setSplashDone] = useState(false);
  const handleSplashFinish = useCallback(() => setSplashDone(true), []);
  const [syncStatus, setSyncStatus] = useState<'online' | 'offline' | 'syncing'>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online'
  );

  const t = TRANSLATIONS[language];
  const c = COMMERCE_I18N[language];

  const showToast = useCallback(
    (msg: string, tone: 'success' | 'error' | 'info' | 'alert' = 'info') => {
      setToast({ msg, tone });
    },
    []
  );

  // Always enforce crisp Light Mode
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    localStorage.setItem('dukansmart_theme', 'light');
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.tone === 'alert' ? 6000 : 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, language);
  }, [language]);

  // Test Firestore connectivity once on startup
  useEffect(() => {
    void testConnection();
  }, []);

  // Live online / offline / re-syncing indicator (never blocks billing)
  useEffect(() => {
    let settleTimer: number | undefined;
    const handleOnline = () => {
      setSyncStatus('syncing');
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        setSyncStatus(navigator.onLine ? 'online' : 'offline');
      }, 1500);
    };
    const handleOffline = () => {
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
    };
  }, []);

  const loadUserAndShop = useCallback(
    async (firebaseUser: User) => {
      if (!isAccountVerified(firebaseUser)) {
        setUserProfile(null);
        setShop(null);
        setProfileError(null);
        return;
      }
      setLoadingProfile(true);
      setProfileError(null);
      try {
        const safeName =
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          firebaseUser.phoneNumber ||
          'Shop Owner';
        const res = await ensureUserAndShop(
          firebaseUser.uid,
          safeName,
          firebaseUser.email || '',
          language,
          'light'
        );
        setUserProfile(res.profile);
        setShop(res.shop);
        const resolvedLang = res.profile?.preferredLanguage || language;
        if (res.profile?.preferredLanguage) {
          setLanguage(res.profile.preferredLanguage);
        }

        // One-time Welcome / Partnership email for verified Google & Email users
        if (
          res.profile?.onboardingComplete &&
          res.shop &&
          firebaseUser.email &&
          !res.profile.welcomeEmailSent &&
          !welcomeAttemptedRef.current.has(firebaseUser.uid)
        ) {
          welcomeAttemptedRef.current.add(firebaseUser.uid);
          void sendWelcomeEmailOnce({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: res.profile.displayName || safeName,
            shopName: res.shop.name,
            language: resolvedLang,
            alreadyMarkedSent: Boolean(res.profile.welcomeEmailSent),
          }).then((mailRes) => {
            if (mailRes.triggered) {
              setUserProfile((prev) => (prev ? { ...prev, welcomeEmailSent: true } : prev));
              const welcomeMsg =
                resolvedLang === 'te'
                  ? 'DukanSmart కు స్వాగతం! మాతో భాగస్వామ్యం అయినందుకు ధన్యవాదాలు.'
                  : resolvedLang === 'hi'
                  ? 'DukanSmart में आपका स्वागत है! हमारे साथ जुड़ने के लिए धन्यवाद।'
                  : 'Welcome to DukanSmart! Thanks for partnering with us.';
              showToast(welcomeMsg, 'success');
            }
          });
        }
      } catch (err) {
        console.error('Failed to load shop profile:', err);
        setProfileError('Unable to load your shop profile. Please check your connection and retry.');
        showToast('Unable to load your shop profile. Please retry.', 'error');
      } finally {
        setLoadingProfile(false);
      }
    },
    [language, showToast]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setIsAccountReady(isAccountVerified(nextUser));
      setAuthReady(true);
      if (nextUser) {
        await loadUserAndShop(nextUser);
      } else {
        setUserProfile(null);
        setShop(null);
        setProducts([]);
        setCategories([]);
        setSuppliers([]);
        setSales([]);
        setPurchases([]);
        setMovements([]);
        setNotifications([]);
        setMonthlyExpenses([]);
        setExtraExpenses([]);
        setUdhaarEntries([]);
        setCustomers([]);
        setBillCustomerPrefill(null);
        setActiveSection('dashboard');
        setPreAuthScreen('intro');
        setMobileMenuOpen(false);
        seenAlertKeysRef.current.clear();
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to Firestore shop subcollections (strictly gated & bounded)
  const canSubscribe = Boolean(
    authReady && user && isAccountReady && userProfile?.onboardingComplete && shop
  );

  useEffect(() => {
    if (!canSubscribe || !user) return;
    const uid = user.uid;

    const makeSub = <T extends { id: string }>(
      subName: string,
      maxDocs: number,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      sortFn?: (a: T, b: T) => number
    ) => {
      const path = `shops/${uid}/${subName}`;
      const q = query(collection(db, path), where('ownerId', '==', uid), limit(maxDocs));
      return onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<T, 'id'>),
          })) as T[];
          if (sortFn) rows.sort(sortFn);
          setter(rows);
        },
        (error) => {
          console.error(`Firestore listener error (${path}):`, error.message);
          showToast(`Unable to sync ${subName}. Check your connection or permissions.`, 'error');
        }
      );
    };

    const byCreatedDesc = (
      a: { createdAt?: { toMillis?: () => number } },
      b: { createdAt?: { toMillis?: () => number } }
    ) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);

    const unsubs = [
      makeSub<ShopProductDoc>('products', 500, setProducts, (a, b) => a.name.localeCompare(b.name)),
      makeSub<CategoryDoc>('categories', 100, setCategories, (a, b) => a.name.localeCompare(b.name)),
      makeSub<SupplierDoc>('suppliers', 150, setSuppliers, (a, b) => a.name.localeCompare(b.name)),
      makeSub<SaleDoc>('sales', 200, setSales, byCreatedDesc),
      makeSub<PurchaseDoc>('purchases', 200, setPurchases, byCreatedDesc),
      makeSub<StockMovementDoc>('stockMovements', 100, setMovements, byCreatedDesc),
      makeSub<NotificationDoc>('notifications', 200, setNotifications, byCreatedDesc),
      makeSub<MonthlyExpenseDoc>('monthlyExpenses', 36, setMonthlyExpenses),
      makeSub<ExtraExpenseDoc>('extraExpenses', 200, setExtraExpenses, byCreatedDesc),
      makeSub<UdhaarDoc>('udhaar', 200, setUdhaarEntries, byCreatedDesc),
      makeSub<CustomerDoc>('customers', 300, setCustomers, (a, b) => a.name.localeCompare(b.name)),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [canSubscribe, user]);

  // Non-repeating popup notification for newly unread alerts
  useEffect(() => {
    if (!canSubscribe || notifications.length === 0) return;
    const unread = notifications.filter((n) => !n.isRead);
    for (const n of unread) {
      const key = `${n.id}_${n.quantity}_${n.type}_${n.expiryDate}`;
      if (!seenAlertKeysRef.current.has(key)) {
        seenAlertKeysRef.current.add(key);
        const prefix =
          n.type === 'out_of_stock'
            ? t.outOfStockAlertHeading
            : n.type === 'low_stock'
            ? t.lowStockAlertHeading
            : n.type === 'expired'
            ? t.expiredLabel
            : t.expiringSoonLabel;
        showToast(
          `${prefix} ${n.productName} (${t.availableLabel}: ${n.quantity})`,
          'alert'
        );
        break;
      }
    }
  }, [notifications, canSubscribe, t, showToast]);

  const unreadAlertsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const pendingUdhaarCount = useMemo(
    () => udhaarEntries.filter((u) => u.status === 'pending').length,
    [udhaarEntries]
  );

  const handleSelectLanguage = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    localStorage.setItem(LANG_KEY, nextLang);
  };

  const handleChangeLanguagePersisted = async (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    localStorage.setItem(LANG_KEY, nextLang);
    if (user && isAccountReady && userProfile?.onboardingComplete) {
      try {
        await Promise.all([
          updateUserPreferences(user.uid, { preferredLanguage: nextLang }),
          updateShopProfile(user.uid, { language: nextLang }),
        ]);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to save language.', 'error');
      }
    }
  };

  const handleEmailVerifiedRefresh = async () => {
    if (!auth.currentUser) return;
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const verified = isAccountVerified(auth.currentUser);
      setIsAccountReady(verified);
      setUser(auth.currentUser);
      if (verified) {
        await loadUserAndShop(auth.currentUser);
      } else {
        showToast('Email is not verified yet. Please click the link in your inbox.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to verify email status.', 'error');
    }
  };

  const handleOnboardingCompleted = async () => {
    if (auth.currentUser) {
      await loadUserAndShop(auth.currentUser);
      setActiveSection('dashboard');
    }
  };

  const navigate = (section: MainNavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  // Loading gate
  if (!authReady || (user && isAccountReady && loadingProfile && !shop)) {
    return (
      <>
        {!splashDone && <SplashIntro language={language} onFinish={handleSplashFinish} />}
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8] text-[#111827]">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 mx-auto rounded-lg bg-[#0F766E] text-white flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold">{t.loading}</p>
          </div>
        </div>
      </>
    );
  }

  // Profile load error retry gate (prevents getting stuck in onboarding on transient network failures)
  if (user && isAccountReady && profileError && !shop) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8] text-[#111827] p-4">
        <div className="max-w-sm w-full bg-white border border-[#D1D5DB] rounded-xl p-6 text-center space-y-4">
          <div className="w-11 h-11 mx-auto rounded-lg bg-red-50 text-[#DC2626] flex items-center justify-center border border-[#FCA5A5]">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-[#374151]">{profileError}</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void loadUserAndShop(user)}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="w-full py-2 text-xs font-semibold text-[#4B5563] hover:text-[#DC2626] cursor-pointer"
            >
              {t.logout}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Commercial Landing Intro (before Login / Sign Up)
  if (!user && preAuthScreen === 'intro') {
    return (
      <>
        {!splashDone && <SplashIntro language={language} onFinish={handleSplashFinish} />}
        <LandingIntro
          language={language}
          onSelectLanguage={handleSelectLanguage}
          onSignUp={() => {
            setInitialAuthMode('register');
            setPreAuthScreen('auth');
          }}
          onLogin={() => {
            setInitialAuthMode('login');
            setPreAuthScreen('auth');
          }}
        />
      </>
    );
  }

  // Auth / Email Verification / Shop Type Setup
  if (!user) {
    return (
      <OnboardingAuthFlow
        stage="auth"
        initialAuthMode={initialAuthMode}
        language={language}
        user={null}
        onSelectLanguage={handleSelectLanguage}
        onContinueFromLanguage={() => {}}
        onBackToIntro={() => setPreAuthScreen('intro')}
        onEmailVerifiedRefresh={handleEmailVerifiedRefresh}
        onOnboardingCompleted={handleOnboardingCompleted}
      />
    );
  }

  if (!isAccountReady) {
    return (
      <OnboardingAuthFlow
        stage="verify_email"
        language={language}
        user={user}
        onSelectLanguage={handleSelectLanguage}
        onContinueFromLanguage={() => {}}
        onEmailVerifiedRefresh={handleEmailVerifiedRefresh}
        onOnboardingCompleted={handleOnboardingCompleted}
      />
    );
  }

  if (!userProfile?.onboardingComplete || !shop) {
    return (
      <OnboardingAuthFlow
        stage="shop_type"
        language={language}
        user={user}
        onSelectLanguage={handleSelectLanguage}
        onContinueFromLanguage={() => {}}
        onEmailVerifiedRefresh={handleEmailVerifiedRefresh}
        onOnboardingCompleted={handleOnboardingCompleted}
      />
    );
  }

  const udhaarLabel =
    language === 'te' ? 'ఉధార్ (అప్పు)' : language === 'hi' ? 'उधार खाता' : 'Udhaar (Credit)';
  const profitLabel =
    language === 'te'
      ? 'లాభం & ఖర్చులు'
      : language === 'hi'
      ? 'लाभ और खर्च'
      : 'Profit & Expenses';

  const mainNavItems: {
    id: MainNavSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
    badgeTone?: 'red' | 'teal';
  }[] = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'inventory', label: t.navInventory, icon: Package },
    { id: 'sales', label: t.navSales, icon: ShoppingCart },
    { id: 'customers', label: CUSTOMER_I18N[language].navCustomers, icon: Users },
    {
      id: 'udhaar',
      label: udhaarLabel,
      icon: Wallet,
      badge: pendingUdhaarCount > 0 ? pendingUdhaarCount : undefined,
      badgeTone: 'teal',
    },
    { id: 'purchases', label: t.navPurchases, icon: ShoppingBag },
    { id: 'profit', label: profitLabel, icon: Calculator },
    {
      id: 'alerts',
      label: t.navAlerts,
      icon: AlertTriangle,
      badge: unreadAlertsCount > 0 ? unreadAlertsCount : undefined,
      badgeTone: 'red',
    },
    { id: 'expiry', label: t.navExpiry, icon: CalendarClock },
    { id: 'reports', label: t.navReports, icon: BarChart3 },
    { id: 'assistant', label: t.navAssistant, icon: Bot },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  const currentNavLabel =
    mainNavItems.find((n) => n.id === activeSection)?.label || t.navDashboard;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#D1D5DB]">
      <div className="px-4 h-16 flex items-center justify-between border-b border-[#D1D5DB] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-[#111827] truncate leading-tight">
              DukanSmart
            </div>
            <div className="text-xs text-[#4B5563] truncate">{shop.name}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-2 rounded-lg text-[#4B5563] hover:bg-[#F4F6F8] cursor-pointer"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                  : 'text-[#1F2937] border-transparent hover:bg-[#F4F6F8]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`px-2 py-0.5 text-xs font-bold font-mono rounded-full text-white shrink-0 ${
                    item.badgeTone === 'teal' ? 'bg-[#0F766E]' : 'bg-[#DC2626]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#D1D5DB] shrink-0">
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-[#374151] hover:text-[#DC2626] hover:bg-red-50 rounded-lg cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#111827] flex">
      {!splashDone && <SplashIntro language={language} onFinish={handleSplashFinish} />}
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 ds-modal-backdrop"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 ds-drawer-enter">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (Light Mode Only, No Dark Toggle) */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white border-b border-[#D1D5DB] flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#111827] border border-[#D1D5DB] hover:bg-[#F4F6F8] cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-base font-bold text-[#111827] truncate">
                {currentNavLabel}
              </div>
              <div className="hidden sm:block text-xs text-[#4B5563] truncate">
                {shop.name}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Online / Sync / Offline Status Indicator */}
            <div
              role="status"
              aria-live="polite"
              title={
                syncStatus === 'offline'
                  ? c.syncOffline
                  : syncStatus === 'syncing'
                  ? c.syncSyncing
                  : c.syncOnline
              }
              className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                syncStatus === 'offline'
                  ? 'bg-amber-50 text-[#B45309] border-[#FCD34D]'
                  : syncStatus === 'syncing'
                  ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                  : 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
              }`}
            >
              {syncStatus === 'offline' ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">{c.syncOffline}</span>
                  <span className="hidden sm:inline md:hidden">{c.syncOfflineShort}</span>
                </>
              ) : syncStatus === 'syncing' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span className="hidden sm:inline">{c.syncSyncing}</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] shrink-0" />
                  <span className="hidden md:inline">{c.syncOnline}</span>
                </>
              )}
            </div>

            {/* Language Switcher */}
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg">
              {(['en', 'te', 'hi'] as AppLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => void handleChangeLanguagePersisted(code)}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    language === code
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#374151] hover:text-[#111827]'
                  }`}
                >
                  {code === 'en' ? 'EN' : code === 'te' ? 'తె' : 'हि'}
                </button>
              ))}
            </div>

            {/* Compact Smart Shop Assistant Icon Button */}
            <button
              type="button"
              onClick={() => navigate('assistant')}
              aria-label={t.assistantName}
              title={t.assistantName}
              className={`ds-btn p-2 rounded-lg border cursor-pointer shrink-0 ${
                activeSection === 'assistant'
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4] hover:bg-[#CCFBF1]'
              }`}
            >
              <Bot className="w-4 h-4" />
            </button>

            {/* Alerts Bell */}
            <button
              type="button"
              onClick={() => navigate('alerts')}
              aria-label={t.navAlerts}
              title={t.navAlerts}
              className="ds-btn relative p-2 rounded-lg text-[#111827] border border-[#D1D5DB] hover:bg-[#F4F6F8] cursor-pointer shrink-0"
            >
              <Bell className="w-4 h-4" />
              {unreadAlertsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-[#DC2626] text-[10px] font-bold text-white">
                  {unreadAlertsCount > 9 ? '9+' : unreadAlertsCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Active Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto pb-20 sm:pb-24">
          <div key={activeSection} className="ds-view-enter">
          {activeSection === 'dashboard' && (
            <ShopDashboardView
              language={language}
              shop={shop}
              products={products}
              sales={sales}
              movements={movements}
              notifications={notifications}
              onNavigate={navigate}
              onQuickAddProduct={() => {
                setAutoOpenAddProduct(true);
                navigate('inventory');
              }}
            />
          )}

          {activeSection === 'inventory' && (
            <ShopInventoryView
              shopId={user.uid}
              language={language}
              shop={shop}
              products={products}
              categories={categories}
              suppliers={suppliers}
              notifications={notifications}
              autoOpenAdd={autoOpenAddProduct}
              onAutoOpenConsumed={() => setAutoOpenAddProduct(false)}
              initialAddPrefill={addProductPrefill}
              onInitialPrefillConsumed={() => setAddProductPrefill(null)}
              onNotify={(msg) => showToast(msg, 'success')}
            />
          )}

          {activeSection === 'sales' && (
            <ShopSalesView
              shopId={user.uid}
              language={language}
              shop={shop}
              products={products}
              sales={sales}
              notifications={notifications}
              customers={customers}
              udhaarEntries={udhaarEntries}
              prefillCustomer={billCustomerPrefill}
              onPrefillCustomerConsumed={() => setBillCustomerPrefill(null)}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
              onGoToInventory={() => navigate('inventory')}
              onGoToSettings={() => navigate('settings')}
              onAddMissingProduct={(prefill) => {
                setAddProductPrefill(prefill);
                navigate('inventory');
              }}
            />
          )}

          {activeSection === 'customers' && (
            <ShopCustomersView
              shopId={user.uid}
              language={language}
              shop={shop}
              customers={customers}
              sales={sales}
              udhaarEntries={udhaarEntries}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
              onNewBillForCustomer={(cust) => {
                setBillCustomerPrefill(cust);
                navigate('sales');
              }}
            />
          )}

          {activeSection === 'udhaar' && (
            <ShopUdhaarView
              shopId={user.uid}
              shopName={shop.name}
              language={language}
              entries={udhaarEntries}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
            />
          )}

          {activeSection === 'purchases' && (
            <ShopPurchasesView
              shopId={user.uid}
              language={language}
              products={products}
              suppliers={suppliers}
              purchases={purchases}
              notifications={notifications}
              onNotify={(msg) => showToast(msg, 'success')}
              onGoToInventory={() => navigate('inventory')}
            />
          )}

          {activeSection === 'profit' && (
            <ShopProfitExpensesView
              shopId={user.uid}
              language={language}
              sales={sales}
              purchases={purchases}
              monthlyExpenses={monthlyExpenses}
              extraExpenses={extraExpenses}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
            />
          )}

          {activeSection === 'alerts' && (
            <ShopAlertsView
              shopId={user.uid}
              language={language}
              notifications={notifications}
              products={products}
              onNavigate={navigate}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
            />
          )}

          {activeSection === 'expiry' && (
            <ShopExpiryView
              language={language}
              products={products}
              onNavigate={navigate}
            />
          )}

          {activeSection === 'reports' && (
            <ShopReportsView
              shopId={user.uid}
              language={language}
              shop={shop}
              products={products}
              sales={sales}
              purchases={purchases}
              udhaarEntries={udhaarEntries}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
            />
          )}

          {activeSection === 'assistant' && (
            <SmartShopAssistant
              variant="page"
              shopId={user.uid}
              language={language}
              shop={shop}
              products={products}
              sales={sales}
              purchases={purchases}
              notifications={notifications}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
            />
          )}

          {activeSection === 'settings' && (
            <ShopSettingsView
              shopId={user.uid}
              language={language}
              shop={shop}
              categories={categories}
              suppliers={suppliers}
              products={products}
              sales={sales}
              purchases={purchases}
              notifications={notifications}
              udhaarEntries={udhaarEntries}
              onChangeLanguage={handleChangeLanguagePersisted}
              onNotify={(msg, tone) => showToast(msg, tone ?? 'info')}
            />
          )}
          </div>
        </main>
      </div>

      {/* Toast / Non-repeating Alert Popup */}
      {toast && (
        <div
          role={toast.tone === 'error' || toast.tone === 'alert' ? 'alert' : 'status'}
          className={`ds-toast-enter fixed top-20 right-4 z-50 max-w-sm px-4 py-3 rounded-lg border text-sm font-medium flex items-start gap-2.5 print:hidden ${
            toast.tone === 'error'
              ? 'bg-red-50 text-[#DC2626] border-[#FCA5A5]'
              : toast.tone === 'alert'
              ? 'bg-red-50 text-[#991B1B] border-[#DC2626]'
              : toast.tone === 'success'
              ? 'bg-green-50 text-[#15803D] border-[#86EFAC]'
              : 'bg-white text-[#111827] border-[#D1D5DB]'
          }`}
        >
          {toast.tone === 'alert' && (
            <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug">{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
