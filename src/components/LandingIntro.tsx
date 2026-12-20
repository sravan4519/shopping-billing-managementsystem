import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Building2,
  CalendarClock,
  Calculator,
  Check,
  Croissant,
  Minus,
  Package,
  Pill,
  ReceiptIndianRupee,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';

interface LandingIntroProps {
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  onSignUp: () => void;
  onLogin: () => void;
}

const ScrollReveal: React.FC<{ children: React.ReactNode; className?: string; delayMs?: number }> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={delayMs > 0 && !visible ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`ds-reveal ${visible ? 'ds-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

interface StepCopy {
  num: string;
  label: string;
  title: string;
  desc: string;
  points: string[];
}

interface LandingCopy {
  brand: string;
  kicker: string;
  headline: string;
  subhead: string;
  signUp: string;
  startShort: string;
  login: string;
  assurance: string;
  guideLink: string;
  exampleLabel: string;
  featuresHeading: string;
  features: { index: string; title: string; desc: string }[];
  guideHeading: string;
  guideSub: string;
  steps: StepCopy[];
  mock1: {
    langHeading: string;
    shopHeading: string;
    shops: string[];
  };
  mock2: {
    emptyTitle: string;
    emptySub: string;
    headers: string[];
    fields: { label: string; value: string }[];
  };
  mock3: {
    billHeading: string;
    modes: string[];
    udhaarHeading: string;
    udhaarDesc: string;
    receiptHeading: string;
    subtotal: string;
    gst: string;
    total: string;
  };
  mock4: {
    sales: string;
    purchases: string;
    expensesTitle: string;
    rent: string;
    power: string;
    salary: string;
    result: string;
    resultNote: string;
  };
  mock5: {
    lowHeading: string;
    lowSub: string;
    outHeading: string;
    outSub: string;
    expiryHeading: string;
    expirySub: string;
  };
  bottomCtaTitle: string;
  bottomCtaSub: string;
  footerNote: string;
}

const COPY: Record<AppLanguage, LandingCopy> = {
  en: {
    brand: 'DukanSmart',
    kicker: 'Built for Indian retail shops · English · తెలుగు · हिंदी',
    headline: 'Simple Billing, Stock & Profit Management for Your Shop',
    subhead:
      'Replace paper notebooks with a clean, easy app. Add your own items, record daily Cash, UPI, or Card sales, track udhaar, and see your real monthly profit.',
    signUp: 'Start Free / Sign Up',
    startShort: 'Start Free',
    login: 'Login',
    assurance: 'Every new shop starts empty with zero fake data · Works on phone & computer',
    guideLink: 'See how it works',
    exampleLabel: 'Example View',
    featuresHeading: 'What DukanSmart helps you handle every day',
    features: [
      {
        index: '01',
        title: 'Track Stock',
        desc: 'Keep exact counts, buy/sell prices, supplier names, and expiry dates in one clean list.',
      },
      {
        index: '02',
        title: 'Record Daily Sales',
        desc: 'Fast bills with Cash, UPI, and Card totals, udhaar credit tracking, and printable GST receipts.',
      },
      {
        index: '03',
        title: 'Calculate Real Profit & Expenses',
        desc: 'Save shop rent, current bill, and staff salary to know your true monthly profit or loss.',
      },
    ],
    guideHeading: 'How to use DukanSmart',
    guideSub: 'Five clear steps to go from paper registers to organized daily shop records.',
    steps: [
      {
        num: 'Step 1',
        label: 'Setup in under 2 minutes',
        title: 'Choose your language and shop type',
        desc: 'Start by picking English, తెలుగు, or हिंदी—every menu, button, and alert switches right away. Sign up, enter your shop name, and pick the type of shop you run.',
        points: [
          'Change language anytime from the top header bar',
          'Supports Kirana, Medical, Electronics, Clothing, Bakery & more',
          'Categories are tailored automatically for your shop type',
        ],
      },
      {
        num: 'Step 2',
        label: 'Your own real inventory',
        title: 'Add your own products and stock',
        desc: 'Every new shop starts completely empty—no fake or random items. Add products one by one or upload a CSV sheet when you are ready.',
        points: [
          'Save item name, buy price, sell price, GST %, and stock count',
          'Set a minimum alert level so you know when to reorder',
          'Optional supplier name, barcode, and expiry date fields',
        ],
      },
      {
        num: 'Step 3',
        label: 'Fast daily counter billing',
        title: 'Record daily sales, udhaar and GST receipts',
        desc: 'Select items from your stock to make a bill—inventory updates automatically. Track Cash, UPI, and Card totals separately, note customer credit (udhaar), and print or download GST bills.',
        points: [
          'Daily cash closing summary for Cash, UPI, and Card',
          'One-click "Mark Paid" when a customer settles udhaar',
          'Clean printable & downloadable GST receipt with CGST/SGST',
        ],
      },
      {
        num: 'Step 4',
        label: 'Saved month by month',
        title: 'Track monthly profit, rent and expenses',
        desc: 'Enter fixed monthly bills like shop rent, electricity, staff salary, transport, and any custom costs. DukanSmart automatically pulls your sales and purchases to show your real profit or loss.',
        points: [
          'Simple formula anyone can verify at a glance',
          'Switch months anytime to compare past performance',
          'Built-in What-If calculator to plan future purchases',
        ],
      },
      {
        num: 'Step 5',
        label: 'Prevent stockouts & waste',
        title: 'Low-stock and expiry alerts',
        desc: 'Get clear amber and red alert notices inside your shop dashboard before fast-moving items run out or medicines and food products pass their expiry date.',
        points: [
          'Instant Low Stock and Out of Stock warnings',
          'Dedicated Expiry Tracker for expired and expiring-soon items',
          'Mark alerts as viewed or jump straight to record a purchase',
        ],
      },
    ],
    mock1: {
      langHeading: '1. Select language',
      shopHeading: '2. Select your shop type',
      shops: ['Kirana / Grocery', 'Medical Store', 'Electronics', 'Clothing', 'Bakery', 'General Store'],
    },
    mock2: {
      emptyTitle: 'New shop starts empty',
      emptySub: 'No fake or random products added',
      headers: ['Product', 'Buy', 'Sell', 'Qty', 'Min Alert'],
      fields: [
        { label: 'Name', value: 'Your item name' },
        { label: 'Buy Price', value: 'Cost ₹' },
        { label: 'Sell Price', value: 'Rate ₹' },
        { label: 'Stock Qty', value: 'Count' },
        { label: 'Min Alert', value: 'Reorder at' },
      ],
    },
    mock3: {
      billHeading: 'Payment mode',
      modes: ['Cash', 'UPI', 'Card'],
      udhaarHeading: 'Udhaar (Credit) Tracker',
      udhaarDesc: 'Customer balance · Mark Paid anytime',
      receiptHeading: 'GST Receipt Preview',
      subtotal: 'Item Subtotal',
      gst: 'CGST + SGST',
      total: 'Grand Total',
    },
    mock4: {
      sales: 'Monthly Sales Revenue',
      purchases: 'Stock Purchases',
      expensesTitle: 'Monthly Shop Expenses',
      rent: 'Shop Rent',
      power: 'Current Bill',
      salary: 'Staff Salary',
      result: 'Real Profit / Loss',
      resultNote: 'Calculated automatically for the selected month',
    },
    mock5: {
      lowHeading: 'Low Stock Warning',
      lowSub: 'Quantity reached minimum alert level — time to reorder',
      outHeading: 'Out of Stock Alert',
      outSub: '0 units remaining — restock from Purchases',
      expiryHeading: 'Expiring Soon Reminder',
      expirySub: 'Items nearing expiry date listed in Expiry Tracker',
    },
    bottomCtaTitle: 'Ready to organize your shop?',
    bottomCtaSub: 'Create your free shop account in under two minutes using your own products and language.',
    footerNote: 'Works on mobile, tablet, and desktop · Available in English, తెలుగు, and हिंदी',
  },
  te: {
    brand: 'DukanSmart',
    kicker: 'భారతీయ షాప్ యజమానుల కోసం · English · తెలుగు · हिंदी',
    headline: 'మీ షాప్ కోసం సులభమైన బిల్లింగ్, స్టాక్ & లాభాల నిర్వహణ',
    subhead:
      'కాగితం పుస్తకాలకు బదులు సులభమైన యాప్ వాడండి. మీ స్వంత వస్తువులు జోడించండి, రోజువారీ Cash, UPI, Card అమ్మకాలు, ఉధార్ మరియు నెలవారీ నికర లాభాన్ని చూడండి.',
    signUp: 'ఉచితంగా ప్రారంభించండి / సైన్ అప్',
    startShort: 'ప్రారంభించండి',
    login: 'లాగిన్',
    assurance: 'ప్రతి కొత్త షాప్ ఖాళీగా ప్రారంభమవుతుంది (ఫేక్ డేటా ఉండదు) · మొబైల్ & కంప్యూటర్‌లో పనిచేస్తుంది',
    guideLink: 'ఎలా పనిచేస్తుందో చూడండి',
    exampleLabel: 'నమూనా చిత్రం',
    featuresHeading: 'ప్రతిరోజూ DukanSmart మీకు ఎలా సహాయపడుతుంది',
    features: [
      {
        index: '01',
        title: 'స్టాక్ ట్రాక్ చేయండి',
        desc: 'వస్తువుల సంఖ్య, కొనుగోలు/అమ్మకపు ధరలు, సప్లయర్ పేర్లు మరియు గడువు తేదీలను ఒకే చోట ఉంచండి.',
      },
      {
        index: '02',
        title: 'రోజువారీ అమ్మకాలు నమోదు చేయండి',
        desc: 'Cash, UPI, Card బిల్లులు, ఉధార్ లెక్కలు మరియు ప్రింట్ చేయగల GST రసీదులు సులభంగా పొందండి.',
      },
      {
        index: '03',
        title: 'నిజమైన లాభం & ఖర్చులు లెక్కించండి',
        desc: 'షాప్ అద్దె, కరెంట్ బిల్లు, జీతాలు నమోదు చేసి నెలవారీ నిజమైన లాభం/నష్టం తెలుసుకోండి.',
      },
    ],
    guideHeading: 'DukanSmart ఎలా వాడాలి',
    guideSub: 'కాగితం ఖాతాల నుండి సులభమైన డిజిటల్ షాప్ రికార్డులకు 5 స్పష్టమైన దశలు.',
    steps: [
      {
        num: 'దశ 1',
        label: '2 నిమిషాల్లో సెటప్',
        title: 'భాష మరియు షాప్ రకాన్ని ఎంచుకోండి',
        desc: 'ముందుగా English, తెలుగు, లేదా हिंदी ఎంచుకోండి—మొత్తం మెనూలు, బటన్లు మరియు అలర్ట్స్ వెంటనే మారుతాయి. సైన్ అప్ చేసి మీ షాప్ పేరు మరియు రకాన్ని ఎంచుకోండి.',
        points: [
          'పై బార్ నుండి ఎప్పుడైనా భాషను మార్చుకోవచ్చు',
          'కిరాణా, మెడికల్, ఎలక్ట్రానిక్స్, బట్టల షాప్, బేకరీ & మరిన్ని',
          'మీ షాప్ రకాన్ని బట్టి వర్గాలు (Categories) సిద్ధమవుతాయి',
        ],
      },
      {
        num: 'దశ 2',
        label: 'మీ స్వంత అసలైన స్టాక్',
        title: 'మీ ఉత్పత్తులు మరియు స్టాక్ జోడించండి',
        desc: 'ప్రతి కొత్త షాప్ పూర్తిగా ఖాళీగా మొదలవుతుంది—ఫేక్ లేదా రాండమ్ వస్తువులు ఉండవు. మీ వస్తువులను ఒక్కొక్కటిగా లేదా CSV ఫైల్ ద్వారా జోడించండి.',
        points: [
          'పేరు, కొనుగోలు ధర, అమ్మకపు ధర, GST % మరియు స్టాక్ నమోదు చేయండి',
          'మళ్లీ ఎప్పుడు కొనాలో తెలియడానికి కనీస అలర్ట్ స్థాయి సెట్ చేయండి',
          'సప్లయర్ పేరు, బార్‌కోడ్ మరియు గడువు తేదీ (ఐచ్ఛికం)',
        ],
      },
      {
        num: 'దశ 3',
        label: 'వేగవంతమైన బిల్లింగ్',
        title: 'రోజువారీ అమ్మకాలు, ఉధార్ & GST రసీదులు',
        desc: 'మీ స్టాక్ నుండి వస్తువులు ఎంచుకుని బిల్ వేయండి—స్టాక్ ఆటోమేటిక్‌గా తగ్గుతుంది. Cash, UPI, Card మొత్తాలను వేరువేరుగా చూడండి, ఉధార్ నమోదు చేయండి మరియు GST రసీదు ప్రింట్ చేయండి.',
        points: [
          'రోజు ముగింపులో Cash, UPI మరియు Card లెక్కలు సులభం',
          'కస్టమర్ బాకీ చెల్లించినప్పుడు ఒక్క క్లిక్‌లో "Mark Paid"',
          'CGST/SGST వివరాలతో ప్రింట్/డౌన్‌లోడ్ GST రసీదు',
        ],
      },
      {
        num: 'దశ 4',
        label: 'ప్రతి నెలా సేవ్ అవుతుంది',
        title: 'నెలవారీ లాభం, అద్దె & ఖర్చుల లెక్క',
        desc: 'షాప్ అద్దె, కరెంట్ బిల్లు, జీతాలు, రవాణా మరియు ఇతర ఖర్చులను నమోదు చేయండి. మీ అమ్మకాలు మరియు కొనుగోళ్లతో కలిపి నిజమైన లాభం/నష్టం ఆటోమేటిక్‌గా లెక్కించబడుతుంది.',
        points: [
          'ఎవరికైనా సులభంగా అర్థమయ్యే లాభ-నష్ట సూత్రం',
          'పాత నెలలను ఎప్పుడైనా మార్చి పోల్చి చూడవచ్చు',
          'ముందుగా అంచనా వేయడానికి What-If కాలిక్యులేటర్',
        ],
      },
      {
        num: 'దశ 5',
        label: 'నష్టం & స్టాక్ కొరత నివారణ',
        title: 'తక్కువ స్టాక్ & గడువు ముగింపు హెచ్చరికలు',
        desc: 'వస్తువులు పూర్తిగా అయిపోకముందే లేదా మందులు/ఆహార పదార్థాల గడువు ముగియకముందే స్పష్టమైన పసుపు మరియు ఎరుపు హెచ్చరికలు పొందండి.',
        points: [
          'తక్కువ స్టాక్ & స్టాక్ లేదు అలర్ట్స్ వెంటనే కనిపిస్తాయి',
          'గడువు ముగిసిన మరియు త్వరలో ముగిసే వస్తువుల ప్రత్యేక ట్రాకర్',
          'అలర్ట్ చూసినట్లు గుర్తించండి లేదా నేరుగా కొనుగోలు నమోదు చేయండి',
        ],
      },
    ],
    mock1: {
      langHeading: '1. భాషను ఎంచుకోండి',
      shopHeading: '2. షాప్ రకాన్ని ఎంచుకోండి',
      shops: ['కిరాణా / గ్రోసరీ', 'మెడికల్ స్టోర్', 'ఎలక్ట్రానిక్స్', 'బట్టల షాప్', 'బేకరీ', 'జనరల్ స్టోర్'],
    },
    mock2: {
      emptyTitle: 'కొత్త షాప్ ఖాళీగా ఉంటుంది',
      emptySub: 'ఫేక్ లేదా రాండమ్ వస్తువులు ఉండవు',
      headers: ['ఉత్పత్తి', 'కొనుగోలు', 'అమ్మకం', 'స్టాక్', 'అలర్ట్'],
      fields: [
        { label: 'పేరు', value: 'మీ వస్తువు పేరు' },
        { label: 'కొనుగోలు ధర', value: 'ధర ₹' },
        { label: 'అమ్మకపు ధర', value: 'ధర ₹' },
        { label: 'స్టాక్ సంఖ్య', value: 'పరిమాణం' },
        { label: 'కనీస అలర్ట్', value: 'రీఆర్డర్ స్థాయి' },
      ],
    },
    mock3: {
      billHeading: 'చెల్లింపు విధానం',
      modes: ['Cash', 'UPI', 'Card'],
      udhaarHeading: 'ఉధార్ (అప్పు) పుస్తకం',
      udhaarDesc: 'కస్టమర్ బాకీ · ఎప్పుడైనా Paid చేయండి',
      receiptHeading: 'GST రసీదు ప్రివ్యూ',
      subtotal: 'వస్తువుల మొత్తం',
      gst: 'CGST + SGST',
      total: 'మొత్తం బిల్లు',
    },
    mock4: {
      sales: 'నెలవారీ అమ్మకాలు',
      purchases: 'స్టాక్ కొనుగోళ్లు',
      expensesTitle: 'నెలవారీ షాప్ ఖర్చులు',
      rent: 'షాప్ అద్దె',
      power: 'కరెంట్ బిల్లు',
      salary: 'జీతాలు',
      result: 'నిజమైన లాభం / నష్టం',
      resultNote: 'ఎంచుకున్న నెలకు ఆటోమేటిక్‌గా లెక్కించబడుతుంది',
    },
    mock5: {
      lowHeading: 'తక్కువ స్టాక్ హెచ్చరిక',
      lowSub: 'కనీస అలర్ట్ స్థాయికి చేరింది — మళ్లీ ఆర్డర్ చేయండి',
      outHeading: 'స్టాక్ అయిపోయింది',
      outSub: '0 యూనిట్లు ఉన్నాయి — Purchases లో రీస్టాక్ చేయండి',
      expiryHeading: 'గడువు ముగిసే వస్తువు',
      expirySub: 'త్వరలో గడువు ముగిసే వస్తువులు Expiry Tracker లో ఉంటాయి',
    },
    bottomCtaTitle: 'మీ షాప్‌ను సులభంగా నిర్వహించడానికి సిద్ధమా?',
    bottomCtaSub: 'మీ స్వంత వస్తువులు మరియు భాషతో రెండు నిమిషాల్లో ఉచితంగా ప్రారంభించండి.',
    footerNote: 'మొబైల్, టాబ్లెట్ మరియు కంప్యూటర్‌లో పనిచేస్తుంది · English, తెలుగు, हिंदी లో అందుబాటులో',
  },
  hi: {
    brand: 'DukanSmart',
    kicker: 'भारतीय दुकानदारों के लिए · English · తెలుగు · हिंदी',
    headline: 'आपकी दुकान के लिए आसान बिलिंग, स्टॉक और मुनाफ़ा प्रबंधन',
    subhead:
      'काग़ज़ के रजिस्टर की जगह आसान ऐप अपनाएं। अपना सामान जोड़ें, रोज़ की Cash, UPI, Card बिक्री और उधार दर्ज करें, तथा महीने का असली मुनाफ़ा जानें।',
    signUp: 'मुफ़्त शुरू करें / साइन अप',
    startShort: 'शुरू करें',
    login: 'लॉगिन',
    assurance: 'हर नई दुकान पूरी तरह खाली शुरू होती है (कोई नक़ली डेटा नहीं) · मोबाइल और कंप्यूटर पर चलता है',
    guideLink: 'कैसे काम करता है देखें',
    exampleLabel: 'उदाहरण दृश्य',
    featuresHeading: 'DukanSmart रोज़ाना आपकी कैसे मदद करता है',
    features: [
      {
        index: '01',
        title: 'स्टॉक ट्रैक करें',
        desc: 'हर सामान की मात्रा, खरीद/बिक्री कीमत, सप्लायर और एक्सपायरी तारीख एक ही साफ़ लिस्ट में रखें।',
      },
      {
        index: '02',
        title: 'दैनिक बिक्री दर्ज करें',
        desc: 'Cash, UPI और Card बिलिंग, उधार खाता और प्रिंट/डाउनलोड GST रसीद तुरंत बनाएं।',
      },
      {
        index: '03',
        title: 'असली मुनाफ़ा और खर्च जोड़ें',
        desc: 'दुकान का किराया, बिजली बिल और वेतन जोड़कर महीने का असली लाभ या हानि जानें।',
      },
    ],
    guideHeading: 'DukanSmart कैसे उपयोग करें',
    guideSub: 'काग़ज़ की कॉपियों से साफ़ डिजिटल दुकान रिकॉर्ड तक 5 आसान चरण।',
    steps: [
      {
        num: 'चरण 1',
        label: '2 मिनट से कम में सेटअप',
        title: 'अपनी भाषा और दुकान का प्रकार चुनें',
        desc: 'शुरुआत में English, తెలుగు, या हिंदी चुनें—हर मेन्यू, बटन और अलर्ट तुरंत बदल जाता है। साइन अप करें, दुकान का नाम लिखें और अपनी दुकान का प्रकार चुनें।',
        points: [
          'ऊपरी बार से कभी भी भाषा बदलें',
          'किराना, मेडिकल, इलेक्ट्रॉनिक्स, कपड़ा, बेकरी और अन्य दुकानें',
          'आपकी दुकान के अनुसार श्रेणियां (Categories) तैयार होती हैं',
        ],
      },
      {
        num: 'चरण 2',
        label: 'आपका अपना असली स्टॉक',
        title: 'अपने सामान और स्टॉक जोड़ें',
        desc: 'हर नई दुकान पूरी तरह खाली शुरू होती है—कोई नक़ली या रैंडम सामान नहीं। सामान एक-एक करके जोड़ें या तैयार होने पर CSV से अपलोड करें।',
        points: [
          'नाम, खरीद कीमत, बिक्री कीमत, GST % और स्टॉक मात्रा दर्ज करें',
          'दोबारा ऑर्डर के लिए न्यूनतम अलर्ट सीमा सेट करें',
          'सप्लायर नाम, बारकोड और एक्सपायरी तारीख के वैकल्पिक बॉक्स',
        ],
      },
      {
        num: 'चरण 3',
        label: 'तेज़ दैनिक बिलिंग',
        title: 'रोज़ की बिक्री, उधार और GST रसीदें',
        desc: 'अपने स्टॉक से सामान चुनकर बिल बनाएं—स्टॉक अपने-आप कम हो जाता है। Cash, UPI और Card टोटल अलग-अलग देखें, उधार लिखें और GST रसीद प्रिंट करें।',
        points: [
          'शाम को मिलान के लिए Cash, UPI और Card दैनिक टोटल',
          'पैसा मिलने पर एक क्लिक में "Mark Paid" करें',
          'CGST/SGST के साथ प्रिंट और डाउनलोड GST रसीद',
        ],
      },
      {
        num: 'चरण 4',
        label: 'हर महीने का डेटा सेव',
        title: 'मासिक मुनाफ़ा, किराया और खर्च जोड़ें',
        desc: 'किराया, बिजली बिल, वेतन, ट्रांसपोर्ट और अन्य खर्च दर्ज करें। आपकी बिक्री और खरीद से असली लाभ या हानि अपने-आप निकल आता है।',
        points: [
          'आसान फ़ॉर्मूला जिसे कोई भी तुरंत समझ सके',
          'पुराने महीनों से तुलना करने के लिए महीना बदलें',
          'योजना बनाने के लिए What-If लाभ कैलकुलेटर',
        ],
      },
      {
        num: 'चरण 5',
        label: 'नुक़सान और कमी से बचाव',
        title: 'कम-स्टॉक और एक्सपायरी अलर्ट',
        desc: 'सामान खत्म होने या दवाइयों व खाद्य उत्पादों की एक्सपायरी निकलने से पहले साफ़ पीले और लाल अलर्ट देखें।',
        points: [
          'तुरंत Low Stock और Out of Stock चेतावनी',
          'एक्सपायर और जल्द एक्सपायर होने वाले सामान का अलग ट्रैकर',
          'अलर्ट को पढ़ा हुआ चिह्नित करें या सीधे खरीद दर्ज करें',
        ],
      },
    ],
    mock1: {
      langHeading: '1. भाषा चुनें',
      shopHeading: '2. दुकान का प्रकार चुनें',
      shops: ['किराना / ग्रोसरी', 'मेडिकल स्टोर', 'इलेक्ट्रॉनिक्स', 'कपड़ा दुकान', 'बेकरी', 'जनरल स्टोर'],
    },
    mock2: {
      emptyTitle: 'नई दुकान खाली शुरू होती है',
      emptySub: 'कोई नक़ली या रैंडम सामान नहीं',
      headers: ['सामान', 'खरीद', 'बिक्री', 'मात्रा', 'अलर्ट'],
      fields: [
        { label: 'नाम', value: 'आपके सामान का नाम' },
        { label: 'खरीद कीमत', value: 'लागत ₹' },
        { label: 'बिक्री कीमत', value: 'रेट ₹' },
        { label: 'स्टॉक मात्रा', value: 'गिनती' },
        { label: 'न्यूनतम अलर्ट', value: 'रीऑर्डर सीमा' },
      ],
    },
    mock3: {
      billHeading: 'भुगतान का तरीका',
      modes: ['Cash', 'UPI', 'Card'],
      udhaarHeading: 'उधार खाता (Credit)',
      udhaarDesc: 'ग्राहक बकाया · कभी भी Paid करें',
      receiptHeading: 'GST रसीद प्रीव्यू',
      subtotal: 'सामान कुल',
      gst: 'CGST + SGST',
      total: 'कुल बिल',
    },
    mock4: {
      sales: 'मासिक बिक्री आय',
      purchases: 'स्टॉक खरीद',
      expensesTitle: 'मासिक दुकान खर्च',
      rent: 'दुकान किराया',
      power: 'बिजली बिल',
      salary: 'स्टाफ वेतन',
      result: 'असली मुनाफ़ा / हानि',
      resultNote: 'चुने हुए महीने के लिए अपने-आप गणना',
    },
    mock5: {
      lowHeading: 'कम-स्टॉक चेतावनी',
      lowSub: 'मात्रा न्यूनतम सीमा पर पहुंची — दोबारा ऑर्डर करें',
      outHeading: 'स्टॉक खत्म अलर्ट',
      outSub: '0 इकाई बची — Purchases में स्टॉक जोड़ें',
      expiryHeading: 'जल्द एक्सपायर होने वाला सामान',
      expirySub: 'आगामी एक्सपायरी वाले सामान Expiry Tracker में दिखते हैं',
    },
    bottomCtaTitle: 'अपनी दुकान को आसान बनाने के लिए तैयार हैं?',
    bottomCtaSub: 'अपने सामान और भाषा के साथ दो मिनट से कम में मुफ़्त खाता बनाएं।',
    footerNote: 'मोबाइल, टैबलेट और डेस्कटॉप पर चलता है · English, తెలుగు और हिंदी में उपलब्ध',
  },
};

export const LandingIntro: React.FC<LandingIntroProps> = ({
  language,
  onSelectLanguage,
  onSignUp,
  onLogin,
}) => {
  const c = COPY[language];

  const renderStepVisual = (idx: number) => {
    const labelBar = (
      <div className="px-4 py-2.5 border-b border-[#E5E7EB] bg-[#F9FAFB] flex items-center justify-between text-xs font-medium text-[#6B7280]">
        <span>{c.brand}</span>
        <span>{c.exampleLabel}</span>
      </div>
    );

    if (idx === 0) {
      const shopIcons = [
        ShoppingBasket,
        Pill,
        Smartphone,
        Shirt,
        Croissant,
        Building2,
      ];
      return (
        <div className="bg-white border border-[#D1D5DB] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          {labelBar}
          <div className="p-5 sm:p-6 space-y-5">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#4B5563]">{c.mock1.langHeading}</div>
              <div className="grid grid-cols-3 gap-2">
                {['English', 'తెలుగు', 'हिंदी'].map((lbl, i) => {
                  const selected =
                    (language === 'en' && i === 0) ||
                    (language === 'te' && i === 1) ||
                    (language === 'hi' && i === 2);
                  return (
                    <div
                      key={lbl}
                      className={`py-2.5 px-2 text-center text-sm font-bold rounded-lg border ${
                        selected
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-[#F4F6F8] text-[#111827] border-[#D1D5DB]'
                      }`}
                    >
                      {lbl}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#4B5563]">{c.mock1.shopHeading}</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {c.mock1.shops.map((label, i) => {
                  const Icon = shopIcons[i];
                  const active = i === 0;
                  return (
                    <div
                      key={label}
                      className={`p-3 rounded-lg border flex items-center gap-2 text-xs font-semibold ${
                        active
                          ? 'bg-[#F0FDFA] text-[#0F766E] border-[#0F766E]'
                          : 'bg-[#F9FAFB] text-[#374151] border-[#E5E7EB]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (idx === 1) {
      return (
        <div className="bg-white border border-[#D1D5DB] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          {labelBar}
          <div className="p-5 sm:p-6 space-y-4">
            {/* Empty initial state */}
            <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white border border-[#D1D5DB] text-[#4B5563] flex items-center justify-center shrink-0">
                <Package className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#111827]">{c.mock2.emptyTitle}</div>
                <div className="text-xs text-[#6B7280]">{c.mock2.emptySub}</div>
              </div>
            </div>

            <div className="flex justify-center text-[#0F766E]">
              <ArrowDown className="w-4 h-4" />
            </div>

            {/* Product row schema template */}
            <div className="rounded-lg border border-[#D1D5DB] bg-white overflow-hidden">
              <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
                {c.mock2.fields.map((field) => (
                  <div key={field.label} className="p-3 min-w-0">
                    <div className="text-[11px] font-semibold text-[#6B7280] truncate">
                      {field.label}
                    </div>
                    <div className="mt-1 text-xs font-mono font-semibold text-[#111827] truncate">
                      {field.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (idx === 2) {
      return (
        <div className="bg-white border border-[#D1D5DB] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          {labelBar}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Payment mode + Udhaar */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#4B5563]">{c.mock3.billHeading}</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {c.mock3.modes.map((m, i) => (
                      <div
                        key={m}
                        className={`py-2 text-center text-xs font-bold rounded-lg border ${
                          i === 1
                            ? 'bg-[#0F766E] text-white border-[#0F766E]'
                            : 'bg-[#F4F6F8] text-[#111827] border-[#D1D5DB]'
                        }`}
                      >
                        {m}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                    <Wallet className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <span>{c.mock3.udhaarHeading}</span>
                  </div>
                  <div className="text-xs text-[#4B5563]">{c.mock3.udhaarDesc}</div>
                </div>
              </div>

              {/* Printable GST receipt outline */}
              <div className="p-4 rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] space-y-2.5 font-mono text-xs">
                <div className="flex items-center gap-1.5 font-sans font-bold text-[#111827] pb-2 border-b border-dashed border-[#D1D5DB]">
                  <ReceiptIndianRupee className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <span>{c.mock3.receiptHeading}</span>
                </div>
                <div className="flex justify-between text-[#4B5563]">
                  <span className="font-sans">{c.mock3.subtotal}</span>
                  <span>—</span>
                </div>
                <div className="flex justify-between text-[#4B5563]">
                  <span className="font-sans">{c.mock3.gst}</span>
                  <span>—</span>
                </div>
                <div className="pt-2 border-t border-dashed border-[#D1D5DB] flex justify-between font-bold text-[#111827]">
                  <span className="font-sans">{c.mock3.total}</span>
                  <span className="text-[#15803D]">₹ —</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (idx === 3) {
      return (
        <div className="bg-white border border-[#D1D5DB] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          {labelBar}
          <div className="p-5 sm:p-6 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F766E]">{c.mock4.sales}</span>
                <TrendingUp className="w-4 h-4 text-[#0F766E] shrink-0" />
              </div>
              <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#D1D5DB] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#374151]">
                  <Minus className="w-3.5 h-3.5 text-[#6B7280]" />
                  <span>{c.mock4.purchases}</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#D1D5DB] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#374151]">
                <Minus className="w-3.5 h-3.5 text-[#6B7280]" />
                <span>{c.mock4.expensesTitle}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#4B5563]">
                <span>{c.mock4.rent}</span>
                <span aria-hidden="true" className="text-[#9CA3AF]">+</span>
                <span>{c.mock4.power}</span>
                <span aria-hidden="true" className="text-[#9CA3AF]">+</span>
                <span>{c.mock4.salary}</span>
              </div>
            </div>

            <div className="flex justify-center text-[#15803D]">
              <ArrowDown className="w-4 h-4" />
            </div>

            <div className="p-4 rounded-lg bg-white border-2 border-[#15803D] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#15803D]">{c.mock4.result}</div>
                <div className="text-xs text-[#6B7280] mt-0.5">{c.mock4.resultNote}</div>
              </div>
              <Calculator className="w-5 h-5 text-[#15803D] shrink-0" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white border border-[#D1D5DB] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
        {labelBar}
        <div className="p-5 sm:p-6 space-y-3">
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-amber-900">{c.mock5.lowHeading}</div>
              <div className="text-xs text-amber-800 mt-0.5">{c.mock5.lowSub}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-red-50 border border-red-300 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-red-900">{c.mock5.outHeading}</div>
              <div className="text-xs text-red-800 mt-0.5">{c.mock5.outSub}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 flex items-start gap-3">
            <CalendarClock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#111827]">{c.mock5.expiryHeading}</div>
              <div className="text-xs text-[#4B5563] mt-0.5">{c.mock5.expirySub}</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#111827] flex flex-col">
      {/* Crisp Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#D1D5DB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Zone 1: Single-line Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap">
              {c.brand}
            </span>
          </div>

          {/* Zone 2: Language Switcher + Auth Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F4F6F8] border border-[#D1D5DB] rounded-lg">
              {(
                [
                  { code: 'en', label: 'EN', full: 'English' },
                  { code: 'te', label: 'తె', full: 'తెలుగు' },
                  { code: 'hi', label: 'हि', full: 'हिंदी' },
                ] as { code: AppLanguage; label: string; full: string }[]
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onSelectLanguage(opt.code)}
                  aria-label={opt.full}
                  className={`px-2 sm:px-2.5 py-1.5 text-xs font-bold rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    language === opt.code
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#374151] hover:text-[#111827]'
                  }`}
                >
                  <span className="sm:hidden">{opt.label}</span>
                  <span className="hidden sm:inline">{opt.full}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onLogin}
              className="hidden md:inline-flex ds-btn px-4 py-2 text-sm font-semibold text-[#111827] bg-white border border-[#D1D5DB] hover:border-[#9CA3AF] hover:bg-[#F9FAFB] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              {c.login}
            </button>

            <button
              type="button"
              onClick={onSignUp}
              className="hidden sm:inline-flex ds-btn px-4 py-2 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              {c.startShort}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Clean Centered Hero (Zero Fake Data Cards) */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-20 text-center">
          <p className="ds-fade-up text-sm font-semibold text-[#0F766E]">
            {c.kicker}
          </p>

          <h1 className="ds-fade-up ds-delay-1 mt-4 text-[clamp(2rem,4.5vw,3.5rem)] font-bold tracking-tight text-[#111827] leading-[1.12] text-balance">
            {c.headline}
          </h1>

          <p className="ds-fade-up ds-delay-2 mt-5 text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-2xl mx-auto">
            {c.subhead}
          </p>

          <div className="ds-fade-up ds-delay-3 mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSignUp}
              className="ds-btn inline-flex items-center justify-center gap-2 px-8 py-3.5 text-base font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <span>{c.signUp}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="ds-btn inline-flex items-center justify-center px-8 py-3.5 text-base font-bold text-[#111827] bg-white hover:bg-[#F9FAFB] border border-[#D1D5DB] hover:border-[#9CA3AF] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {c.login}
            </button>
          </div>

          <div className="ds-fade-up ds-delay-4 mt-6 flex flex-col sm:flex-row items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#6B7280]">
            <span>{c.assurance}</span>
            <span aria-hidden="true" className="hidden sm:inline text-[#D1D5DB]">·</span>
            <a
              href="#how-to-use"
              className="font-semibold text-[#0F766E] hover:underline whitespace-nowrap"
            >
              {c.guideLink}
            </a>
          </div>
        </section>

        {/* 3-Column Core Capabilities Strip */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <ScrollReveal>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] mb-6">
              {c.featuresHeading}
            </h2>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {c.features.map((feat, idx) => {
              const Icon = idx === 0 ? Package : idx === 1 ? ReceiptIndianRupee : Calculator;
              return (
                <ScrollReveal key={feat.index} delayMs={idx * 70}>
                  <div className="ds-interactive-card h-full bg-white border border-[#D1D5DB] hover:border-[#9CA3AF] rounded-lg p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-lg bg-[#F4F6F8] border border-[#D1D5DB] text-[#111827] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-mono font-semibold text-[#6B7280] tabular-nums">
                        {feat.index}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#111827]">{feat.title}</h3>
                    <p className="text-sm text-[#4B5563] leading-relaxed">{feat.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* Full Alternating 2-Column "How to Use DukanSmart" Guide */}
        <section id="how-to-use" className="bg-white border-y border-[#D1D5DB]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-16 sm:space-y-24">
            <ScrollReveal className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
                {c.guideHeading}
              </h2>
              <p className="mt-2.5 text-base text-[#4B5563] leading-relaxed">
                {c.guideSub}
              </p>
            </ScrollReveal>

            <div className="space-y-16 sm:space-y-24">
              {c.steps.map((step, idx) => {
                const visualFirst = idx % 2 === 1;
                return (
                  <ScrollReveal key={step.num}>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                      {/* Text Explanation */}
                      <div
                        className={`lg:col-span-5 space-y-4 ${
                          visualFirst ? 'lg:order-2' : 'lg:order-1'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F766E]">
                          <span>{step.num}</span>
                          <span aria-hidden="true" className="text-[#D1D5DB]">·</span>
                          <span className="text-[#6B7280] font-medium">{step.label}</span>
                        </div>
                        <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] text-balance">
                          {step.title}
                        </h3>
                        <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                          {step.desc}
                        </p>
                        <ul className="space-y-2.5 pt-1">
                          {step.points.map((pt) => (
                            <li
                              key={pt}
                              className="flex items-start gap-2.5 text-sm text-[#1F2937]"
                            >
                              <Check className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Visual Example Card */}
                      <div
                        className={`lg:col-span-7 ${
                          visualFirst ? 'lg:order-1' : 'lg:order-2'
                        }`}
                      >
                        {renderStepVisual(idx)}
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <ScrollReveal>
            <div className="bg-white border border-[#D1D5DB] rounded-xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
                  {c.bottomCtaTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#4B5563]">{c.bottomCtaSub}</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onSignUp}
                  className="ds-btn inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <span>{c.signUp}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={onLogin}
                  className="ds-btn inline-flex items-center justify-center px-6 py-3 text-sm font-bold text-[#111827] bg-white hover:bg-[#F9FAFB] border border-[#D1D5DB] hover:border-[#9CA3AF] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {c.login}
                </button>
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-[#D1D5DB] py-6 px-4 text-center text-xs sm:text-sm text-[#4B5563]">
        {c.footerNote}
      </footer>
    </div>
  );
};
