import { AppLanguage } from '../types/shop';

export interface Translations {
  appName: string;
  tagline: string;
  // Language & Onboarding
  chooseLanguage: string;
  chooseLanguageSub: string;
  continueBtn: string;
  whatShopType: string;
  whatShopTypeSub: string;
  enterShopName: string;
  shopNamePlaceholder: string;
  finishSetup: string;
  back: string;
  // Auth
  signInTitle: string;
  signInSub: string;
  registerTitle: string;
  forgotTitle: string;
  email: string;
  password: string;
  fullName: string;
  signInBtn: string;
  registerBtn: string;
  continueWithGoogle: string;
  forgotPasswordLink: string;
  sendResetLink: string;
  resetEmailSent: string;
  noAccount: string;
  haveAccount: string;
  verifyEmailTitle: string;
  verifyEmailDesc: string;
  resendVerification: string;
  iveVerified: string;
  logout: string;
  // Sidebar
  navDashboard: string;
  navInventory: string;
  navSales: string;
  navPurchases: string;
  navAlerts: string;
  navExpiry: string;
  navReports: string;
  navAssistant: string;
  navSettings: string;
  navToolsGroup: string;
  navCli: string;
  navFlowchart: string;
  navCode: string;
  navAcademicReport: string;
  // Common Actions
  addFirstProduct: string;
  addProduct: string;
  edit: string;
  delete: string;
  save: string;
  cancel: string;
  close: string;
  search: string;
  allCategories: string;
  print: string;
  exportCsv: string;
  importCsv: string;
  confirmDeleteTitle: string;
  confirmDeleteBody: string;
  confirmBtn: string;
  lightMode: string;
  darkMode: string;
  loading: string;
  // Dashboard
  emptyInventoryTitle: string;
  emptyInventorySub: string;
  totalProducts: string;
  totalStockQty: string;
  lowStockProducts: string;
  outOfStockProducts: string;
  totalInventoryValue: string;
  recentStockUpdates: string;
  stockHealthChart: string;
  categoryDistribution: string;
  suggestionsTitle: string;
  todaySalesLabel: string;
  // Inventory
  inventoryTitle: string;
  inventorySub: string;
  productName: string;
  category: string;
  sku: string;
  unit: string;
  barcode: string;
  scanBarcode: string;
  imageUrlOptional: string;
  purchasePrice: string;
  sellingPrice: string;
  gstRate: string;
  availableQty: string;
  minStockLevel: string;
  supplierOptional: string;
  expiryOptional: string;
  inStock: string;
  lowStock: string;
  outOfStock: string;
  increaseStock: string;
  decreaseStock: string;
  updateQty: string;
  noProductsMatch: string;
  // Alerts
  alertsTitle: string;
  alertsSub: string;
  lowStockAlertHeading: string;
  outOfStockAlertHeading: string;
  availableLabel: string;
  minLabel: string;
  recommendedRestock: string;
  recommendedUrgent: string;
  markViewed: string;
  markAllViewed: string;
  viewed: string;
  noAlerts: string;
  // Sales
  salesTitle: string;
  salesSub: string;
  recordSale: string;
  customerName: string;
  customerPhone: string;
  paymentMode: string;
  subtotal: string;
  discount: string;
  gst: string;
  grandTotal: string;
  completeSale: string;
  recentTransactions: string;
  dailySales: string;
  weeklySales: string;
  monthlySales: string;
  // Purchases
  purchasesTitle: string;
  purchasesSub: string;
  recordPurchase: string;
  unitCost: string;
  totalCost: string;
  notes: string;
  purchaseHistory: string;
  // Expiry
  expiryTitle: string;
  expirySub: string;
  expiredTab: string;
  expiringSoonTab: string;
  safeTab: string;
  allWithExpiryTab: string;
  expiredLabel: string;
  expiringSoonLabel: string;
  noExpiryItems: string;
  // Reports
  reportsTitle: string;
  reportsSub: string;
  mostSoldProducts: string;
  exportPdf: string;
  // Chatbot
  assistantName: string;
  assistantSub: string;
  assistantPlaceholder: string;
  send: string;
  assistantWelcome: string;
  assistantModeAi: string;
  assistantModeFallback: string;
  // Settings
  settingsTitle: string;
  settingsSub: string;
  shopProfile: string;
  languageSetting: string;
  themeSetting: string;
  defaultThreshold: string;
  suppliersTitle: string;
  addSupplier: string;
  categoriesTitle: string;
  addCategory: string;
  backupRestoreTitle: string;
  downloadBackup: string;
  restoreBackup: string;
  gstNumber: string;
  address: string;
  phone: string;
  changeShopType: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    appName: 'DukanSmart AI',
    tagline: 'Simple AI shop & inventory manager',
    chooseLanguage: 'Choose Your Preferred Language',
    chooseLanguageSub: 'Select the language you are most comfortable using in your shop.',
    continueBtn: 'Continue',
    whatShopType: 'What type of shop do you own?',
    whatShopTypeSub: 'We will customize your product categories and helpful suggestions.',
    enterShopName: 'Your Shop Name',
    shopNamePlaceholder: 'e.g. Sri Lakshmi Kirana Store',
    finishSetup: 'Open My Shop Dashboard',
    back: 'Back',
    signInTitle: 'Sign in to your shop',
    signInSub: 'Your inventory, sales, and alerts are safely separated and saved to the cloud.',
    registerTitle: 'Create your shop account',
    forgotTitle: 'Reset your password',
    email: 'Email address',
    password: 'Password',
    fullName: 'Your full name',
    signInBtn: 'Sign In',
    registerBtn: 'Create Account',
    continueWithGoogle: 'Continue with Google',
    forgotPasswordLink: 'Forgot password?',
    sendResetLink: 'Send Reset Link',
    resetEmailSent: 'Password reset link sent. Please check your inbox.',
    noAccount: 'New shop owner? Create account',
    haveAccount: 'Already have an account? Sign in',
    verifyEmailTitle: 'Please verify your email address',
    verifyEmailDesc: 'To keep your shop data secure, click the verification link we sent to your email, then press refresh below.',
    resendVerification: 'Resend verification email',
    iveVerified: "I've Verified — Continue",
    logout: 'Sign Out',
    navDashboard: 'Dashboard',
    navInventory: 'Inventory',
    navSales: 'Sales',
    navPurchases: 'Purchases',
    navAlerts: 'Low Stock Alerts',
    navExpiry: 'Expiry Management',
    navReports: 'Reports',
    navAssistant: 'AI Assistant',
    navSettings: 'Settings',
    navToolsGroup: 'Academic Tools',
    navCli: 'Python CLI Simulator',
    navFlowchart: 'Flowchart & Algorithm',
    navCode: 'Python Code & I/O',
    navAcademicReport: 'Project Report (PDF)',
    addFirstProduct: '+ Add Your First Item',
    addProduct: '+ Add Item',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    search: 'Search items...',
    allCategories: 'All Categories',
    print: 'Print',
    exportCsv: 'Export CSV',
    importCsv: 'Import CSV',
    confirmDeleteTitle: 'Confirm Delete',
    confirmDeleteBody: 'Are you sure you want to delete this record? This action cannot be undone.',
    confirmBtn: 'Yes, Delete',
    lightMode: 'Light',
    darkMode: 'Dark',
    loading: 'Loading your shop data...',
    emptyInventoryTitle: 'Your inventory is empty. Start adding your shop products!',
    emptyInventorySub: 'Add items manually or import a CSV file to track stock, low-stock alerts, expiry dates, and daily sales.',
    totalProducts: 'Total Items',
    totalStockQty: 'Total Stock',
    lowStockProducts: 'Low Stock',
    outOfStockProducts: 'Out of Stock',
    totalInventoryValue: 'Stock Value',
    recentStockUpdates: 'Recent Stock Updates',
    stockHealthChart: 'Stock Summary',
    categoryDistribution: 'Items by Category',
    suggestionsTitle: 'Suggested items for your shop type',
    todaySalesLabel: "Today's Sales",
    inventoryTitle: 'Product Inventory',
    inventorySub: 'Add, edit, search, adjust stock quantities, or import/export your products.',
    productName: 'Product Name',
    category: 'Category',
    sku: 'SKU Code',
    unit: 'Unit',
    barcode: 'Barcode (optional)',
    scanBarcode: 'Scan Barcode',
    imageUrlOptional: 'Product Image URL (optional)',
    purchasePrice: 'Purchase Price (₹)',
    sellingPrice: 'Selling Price (₹)',
    gstRate: 'GST %',
    availableQty: 'Available Qty',
    minStockLevel: 'Min Stock Level',
    supplierOptional: 'Supplier Name (optional)',
    expiryOptional: 'Expiry Date (optional)',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    outOfStock: 'Out of Stock',
    increaseStock: 'Increase stock',
    decreaseStock: 'Decrease stock',
    updateQty: 'Update Qty',
    noProductsMatch: 'No products match your filter.',
    alertsTitle: 'Smart Low-Stock Alerts',
    alertsSub: 'Automatic alerts whenever stock reaches or drops below your minimum threshold.',
    lowStockAlertHeading: 'Low Stock Alert!',
    outOfStockAlertHeading: 'Out of Stock Alert!',
    availableLabel: 'Available quantity',
    minLabel: 'Minimum level',
    recommendedRestock: 'Recommended action: Restock this product.',
    recommendedUrgent: 'Urgent: Stock is zero. Reorder immediately.',
    markViewed: 'Mark Viewed',
    markAllViewed: 'Mark All Viewed',
    viewed: 'Viewed',
    noAlerts: 'No active stock alerts right now. All products are well stocked.',
    salesTitle: 'Sales & Billing',
    salesSub: 'Record customer sales and automatically reduce inventory quantities.',
    recordSale: 'Record Sale',
    customerName: 'Customer Name',
    customerPhone: 'Phone (optional)',
    paymentMode: 'Payment Mode',
    subtotal: 'Subtotal',
    discount: 'Discount',
    gst: 'GST',
    grandTotal: 'Grand Total',
    completeSale: 'Complete Sale & Update Stock',
    recentTransactions: 'Recent Transactions',
    dailySales: "Today's Sales",
    weeklySales: 'Last 7 Days',
    monthlySales: 'Last 30 Days',
    purchasesTitle: 'Purchases & Restocking',
    purchasesSub: 'Record new stock purchases separately and automatically increase inventory.',
    recordPurchase: 'Buy Stock',
    unitCost: 'Unit Cost (₹)',
    totalCost: 'Total Cost (₹)',
    notes: 'Notes (optional)',
    purchaseHistory: 'Purchase History',
    expiryTitle: 'Expiry Date Management',
    expirySub: 'Track products nearing expiry and separate expired items immediately.',
    expiredTab: 'Expired',
    expiringSoonTab: 'Expiring Soon (30d)',
    safeTab: 'Fresh / Safe',
    allWithExpiryTab: 'All Tracked',
    expiredLabel: 'Expired',
    expiringSoonLabel: 'Expiring Soon',
    noExpiryItems: 'No products with expiry dates in this view.',
    reportsTitle: 'Reports & Analytics',
    reportsSub: 'Visual summaries of inventory value, sales trends, top sellers, and purchases.',
    mostSoldProducts: 'Most Sold Products',
    exportPdf: 'Print / Export PDF',
    assistantName: 'Smart Shop Assistant',
    assistantSub: 'Ask about your real stock, low stock, expiry, or sales',
    assistantPlaceholder: 'Ask a question (e.g. Which items are low?)',
    send: 'Send',
    assistantWelcome: 'Hello! I am your Smart Shop Assistant. I check your real inventory, sales, and expiry data. Ask me anything in English, Telugu, or Hindi!',
    assistantModeAi: 'AI Connected',
    assistantModeFallback: 'Smart Inventory Mode',
    settingsTitle: 'Shop Settings',
    settingsSub: 'Manage your shop profile, language, theme, suppliers, categories, and backups.',
    shopProfile: 'Shop Profile',
    languageSetting: 'Language',
    themeSetting: 'Appearance',
    defaultThreshold: 'Default Low-Stock Threshold',
    suppliersTitle: 'Suppliers',
    addSupplier: 'Add Supplier',
    categoriesTitle: 'Product Categories',
    addCategory: 'Add Category',
    backupRestoreTitle: 'Backup & Restore',
    downloadBackup: 'Download JSON Backup',
    restoreBackup: 'Restore from Backup',
    gstNumber: 'GST Number (optional)',
    address: 'Shop Address',
    phone: 'Shop Phone',
    changeShopType: 'Shop Type',
  },
  te: {
    appName: 'DukanSmart AI',
    tagline: 'సులభమైన AI షాప్ & స్టాక్ మేనేజర్',
    chooseLanguage: 'మీకు ఇష్టమైన భాషను ఎంచుకోండి',
    chooseLanguageSub: 'మీ షాప్‌లో సులభంగా వాడుకోవడానికి మీ భాషను ఎంచుకోండి.',
    continueBtn: 'కొనసాగించు',
    whatShopType: 'మీరు ఏ రకమైన షాప్ నిర్వహిస్తున్నారు?',
    whatShopTypeSub: 'మీ షాప్ రకం ప్రకారం వర్గాలు మరియు సూచనలు సిద్ధం చేస్తాము.',
    enterShopName: 'మీ షాప్ పేరు',
    shopNamePlaceholder: 'ఉదా: శ్రీ లక్ష్మీ కిరాణా స్టోర్',
    finishSetup: 'నా షాప్ డ్యాష్‌బోర్డ్ తెరవండి',
    back: 'వెనుకకు',
    signInTitle: 'మీ షాప్ ఖాతాలో లాగిన్ అవ్వండి',
    signInSub: 'మీ స్టాక్, అమ్మకాలు మరియు అలర్ట్స్ సురక్షితంగా క్లౌడ్‌లో దాచబడతాయి.',
    registerTitle: 'కొత్త షాప్ ఖాతా సృష్టించండి',
    forgotTitle: 'పాస్‌వర్డ్ మార్చుకోండి',
    email: 'ఈమెయిల్',
    password: 'పాస్‌వర్డ్',
    fullName: 'మీ పూర్తి పేరు',
    signInBtn: 'లాగిన్',
    registerBtn: 'ఖాతా సృష్టించండి',
    continueWithGoogle: 'Google తో కొనసాగండి',
    forgotPasswordLink: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    sendResetLink: 'రీసెట్ లింక్ పంపండి',
    resetEmailSent: 'పాస్‌వర్డ్ రీసెట్ లింక్ మీ ఈమెయిల్‌కి పంపబడింది.',
    noAccount: 'కొత్త యజమాని? ఖాతా సృష్టించండి',
    haveAccount: 'ఖాతా ఉందా? లాగిన్ అవ్వండి',
    verifyEmailTitle: 'మీ ఈమెయిల్‌ను ధృవీకరించండి',
    verifyEmailDesc: 'మీ షాప్ డేటా భద్రత కోసం ఈమెయిల్‌లో వచ్చిన లింక్‌పై క్లిక్ చేసి, కింది బటన్ నొక్కండి.',
    resendVerification: 'ధృవీకరణ ఈమెయిల్ మళ్ళీ పంపండి',
    iveVerified: 'ధృవీకరించాను — కొనసాగించు',
    logout: 'లాగ్ అవుట్',
    navDashboard: 'డ్యాష్‌బోర్డ్',
    navInventory: 'స్టాక్ / ఇన్వెంటరీ',
    navSales: 'అమ్మకాలు (Sales)',
    navPurchases: 'కొనుగోళ్లు (Purchases)',
    navAlerts: 'తక్కువ స్టాక్ అలర్ట్స్',
    navExpiry: 'గడువు తేదీ (Expiry)',
    navReports: 'నివేదికలు (Reports)',
    navAssistant: 'AI అసిస్టెంట్',
    navSettings: 'సెట్టింగ్స్',
    navToolsGroup: 'అకడమిక్ టూల్స్',
    navCli: 'Python CLI సిమ్యులేటర్',
    navFlowchart: 'ఫ్లోచార్ట్ & అల్గోరిథం',
    navCode: 'Python కోడ్ & I/O',
    navAcademicReport: 'ప్రాజెక్ట్ రిపోర్ట్ (PDF)',
    addFirstProduct: '+ మీ మొదటి ఉత్పత్తిని జోడించండి',
    addProduct: '+ ఉత్పత్తి జోడించండి',
    edit: 'మార్చు',
    delete: 'తొలగించు',
    save: 'సేవ్ చేయి',
    cancel: 'రద్దు',
    close: 'మూసివేయి',
    search: 'ఉత్పత్తులను వెతకండి...',
    allCategories: 'అన్ని వర్గాలు',
    print: 'ప్రింట్',
    exportCsv: 'CSV ఎగుమతి',
    importCsv: 'CSV దిగుమతి',
    confirmDeleteTitle: 'తొలగించడం నిర్ధారించండి',
    confirmDeleteBody: 'ఈ వివరాలను తొలగించాలనుకుంటున్నారా? దీన్ని తిరిగి పొందలేము.',
    confirmBtn: 'అవును, తొలగించు',
    lightMode: 'లైట్',
    darkMode: 'డార్క్',
    loading: 'మీ షాప్ వివరాలు లోడ్ అవుతున్నాయి...',
    emptyInventoryTitle: 'మీ ఇన్వెంటరీ ఖాళీగా ఉంది. మీ షాప్ ఉత్పత్తులను జోడించడం ప్రారంభించండి!',
    emptyInventorySub: 'స్టాక్, తక్కువ స్టాక్ అలర్ట్స్, గడువు తేదీలు మరియు అమ్మకాలను ట్రాక్ చేయడానికి ఉత్పత్తులను జోడించండి.',
    totalProducts: 'మొత్తం ఉత్పత్తులు',
    totalStockQty: 'మొత్తం స్టాక్ పరిమాణం',
    lowStockProducts: 'తక్కువ స్టాక్ వస్తువులు',
    outOfStockProducts: 'స్టాక్ అయిపోయినవి',
    totalInventoryValue: 'ఇన్వెంటరీ విలువ',
    recentStockUpdates: 'ఇటీవలి స్టాక్ మార్పులు',
    stockHealthChart: 'స్టాక్ పరిస్థితి',
    categoryDistribution: 'వర్గాల వారీగా ఉత్పత్తులు',
    suggestionsTitle: 'మీ షాప్‌కు సరిపోయే ఉత్పత్తుల సూచనలు',
    todaySalesLabel: 'నేటి అమ్మకాలు',
    inventoryTitle: 'ఉత్పత్తి ఇన్వెంటరీ',
    inventorySub: 'ఉత్పత్తులను జోడించండి, మార్చండి, స్టాక్ పెంచండి/తగ్గించండి లేదా CSV దిగుమతి చేయండి.',
    productName: 'ఉత్పత్తి పేరు',
    category: 'వర్గం',
    sku: 'SKU కోడ్',
    unit: 'యూనిట్',
    barcode: 'బార్‌కోడ్ (ఐచ్ఛికం)',
    scanBarcode: 'బార్‌కోడ్ స్కాన్',
    imageUrlOptional: 'చిత్రం URL (ఐచ్ఛికం)',
    purchasePrice: 'కొనుగోలు ధర (₹)',
    sellingPrice: 'అమ్మకపు ధర (₹)',
    gstRate: 'GST %',
    availableQty: 'అందుబాటులో ఉన్న స్టాక్',
    minStockLevel: 'కనీస స్టాక్ స్థాయి',
    supplierOptional: 'సప్లయర్ పేరు (ఐచ్ఛికం)',
    expiryOptional: 'గడువు తేదీ (ఐచ్ఛికం)',
    inStock: 'స్టాక్ ఉంది',
    lowStock: 'తక్కువ స్టాక్',
    outOfStock: 'స్టాక్ అయిపోయింది',
    increaseStock: 'స్టాక్ పెంచు',
    decreaseStock: 'స్టాక్ తగ్గించు',
    updateQty: 'పరిమాణం మార్చు',
    noProductsMatch: 'ఈ ఫిల్టర్‌కు సరిపోయే ఉత్పత్తులు లేవు.',
    alertsTitle: 'స్మార్ట్ లో-స్టాక్ అలర్ట్స్',
    alertsSub: 'స్టాక్ కనీస స్థాయికి చేరుకున్నప్పుడు లేదా తగ్గినప్పుడు వెంటనే అలర్ట్ వస్తుంది.',
    lowStockAlertHeading: 'తక్కువ స్టాక్ హెచ్చరిక!',
    outOfStockAlertHeading: 'స్టాక్ అయిపోయింది!',
    availableLabel: 'అందుబాటులో ఉన్న పరిమాణం',
    minLabel: 'కనీస స్థాయి',
    recommendedRestock: 'సూచన: ఈ ఉత్పత్తిని వెంటనే రీస్టాక్ చేయండి.',
    recommendedUrgent: 'అత్యవసరం: స్టాక్ సున్నా. వెంటనే ఆర్డర్ చేయండి.',
    markViewed: 'చూశాను',
    markAllViewed: 'అన్నీ చూసినట్లు గుర్తించు',
    viewed: 'చూడబడింది',
    noAlerts: 'ప్రస్తుతం ఏ స్టాక్ హెచ్చరికలు లేవు. అన్ని వస్తువులు సరిపడా ఉన్నాయి.',
    salesTitle: 'అమ్మకాలు & బిల్లింగ్',
    salesSub: 'కస్టమర్ అమ్మకాలను నమోదు చేసి, స్టాక్‌ను స్వయంచాలకంగా తగ్గించండి.',
    recordSale: 'కొత్త అమ్మకం నమోదు చేయి',
    customerName: 'కస్టమర్ పేరు',
    customerPhone: 'ఫోన్ (ఐచ్ఛికం)',
    paymentMode: 'చెల్లింపు విధానం',
    subtotal: 'సబ్‌టోటల్',
    discount: 'తగ్గింపు',
    gst: 'GST',
    grandTotal: 'మొత్తం బిల్',
    completeSale: 'అమ్మకం పూర్తి చేసి స్టాక్ అప్‌డేట్ చేయి',
    recentTransactions: 'ఇటీవలి లావాదేవీలు',
    dailySales: 'నేటి అమ్మకాలు',
    weeklySales: 'గత 7 రోజులు',
    monthlySales: 'గత 30 రోజులు',
    purchasesTitle: 'కొనుగోళ్లు & రీస్టాకింగ్',
    purchasesSub: 'కొత్త స్టాక్ కొనుగోళ్లను నమోదు చేసి, ఇన్వెంటరీ పెంచండి.',
    recordPurchase: 'కొనుగోలు నమోదు చేయి',
    unitCost: 'ఒక్కో ధర (₹)',
    totalCost: 'మొత్తం ఖర్చు (₹)',
    notes: 'గమనికలు (ఐచ్ఛికం)',
    purchaseHistory: 'కొనుగోలు చరిత్ర',
    expiryTitle: 'గడువు తేదీ నిర్వహణ',
    expirySub: 'గడువు దగ్గరపడుతున్న మరియు ముగిసిన ఉత్పత్తులను సులభంగా గుర్తించండి.',
    expiredTab: 'గడువు ముగిసినవి',
    expiringSoonTab: 'త్వరలో ముగిసేవి (30 రో)',
    safeTab: 'సురక్షితం',
    allWithExpiryTab: 'అన్నీ',
    expiredLabel: 'గడువు ముగిసింది',
    expiringSoonLabel: 'త్వరలో ముగుస్తుంది',
    noExpiryItems: 'ఈ విభాగంలో గడువు తేదీ ఉన్న ఉత్పత్తులు లేవు.',
    reportsTitle: 'నివేదికలు & విశ్లేషణలు',
    reportsSub: 'ఇన్వెంటరీ విలువ, అమ్మకాలు, ఎక్కువగా అమ్ముడైన వస్తువులు మరియు కొనుగోళ్లు.',
    mostSoldProducts: 'ఎక్కువగా అమ్ముడైన ఉత్పత్తులు',
    exportPdf: 'ప్రింట్ / PDF',
    assistantName: 'Smart Shop Assistant',
    assistantSub: 'మీ నిజమైన స్టాక్, అమ్మకాలు & గడువు గురించి అడగండి',
    assistantPlaceholder: 'మీ ప్రశ్న రాయండి (ఉదా: తక్కువ స్టాక్ ఏవి?)',
    send: 'పంపు',
    assistantWelcome: 'నమస్కారం! నేను మీ Smart Shop Assistant. మీ నిజమైన స్టాక్ మరియు అమ్మకాల వివరాలతో తెలుగు, హిందీ లేదా ఇంగ్లీష్‌లో సమాధానం ఇస్తాను.',
    assistantModeAi: 'AI కనెక్ట్ చేయబడింది',
    assistantModeFallback: 'స్మార్ట్ ఇన్వెంటరీ మోడ్',
    settingsTitle: 'షాప్ సెట్టింగ్స్',
    settingsSub: 'షాప్ వివరాలు, భాష, థీమ్, సప్లయర్లు, వర్గాలు మరియు బ్యాకప్.',
    shopProfile: 'షాప్ వివరాలు',
    languageSetting: 'భాష',
    themeSetting: 'రూపం (Theme)',
    defaultThreshold: 'డిఫాల్ట్ కనీస స్టాక్ స్థాయి',
    suppliersTitle: 'సప్లయర్లు',
    addSupplier: 'సప్లయర్ జోడించు',
    categoriesTitle: 'ఉత్పత్తి వర్గాలు',
    addCategory: 'వర్గం జోడించు',
    backupRestoreTitle: 'బ్యాకప్ & రీస్టోర్',
    downloadBackup: 'JSON బ్యాకప్ డౌన్‌లోడ్',
    restoreBackup: 'బ్యాకప్ నుండి రీస్టోర్',
    gstNumber: 'GST నంబర్ (ఐచ్ఛికం)',
    address: 'షాప్ చిరునామా',
    phone: 'షాప్ ఫోన్',
    changeShopType: 'షాప్ రకం',
  },
  hi: {
    appName: 'DukanSmart AI',
    tagline: 'आसान AI दुकान और स्टॉक मैनेजर',
    chooseLanguage: 'अपनी पसंदीदा भाषा चुनें',
    chooseLanguageSub: 'अपनी दुकान के लिए सबसे आसान भाषा चुनें।',
    continueBtn: 'आगे बढ़ें',
    whatShopType: 'आपकी दुकान किस प्रकार की है?',
    whatShopTypeSub: 'हम आपकी दुकान के हिसाब से श्रेणियां और सुझाव सेट करेंगे।',
    enterShopName: 'आपकी दुकान का नाम',
    shopNamePlaceholder: 'उदाहरण: श्री लक्ष्मी किराना स्टोर',
    finishSetup: 'मेरा डैशबोर्ड खोलें',
    back: 'पीछे',
    signInTitle: 'अपनी दुकान में लॉगिन करें',
    signInSub: 'आपका स्टॉक, बिक्री और अलर्ट सुरक्षित रूप से क्लाउड में सेव रहते हैं।',
    registerTitle: 'नया दुकान खाता बनाएं',
    forgotTitle: 'पासवर्ड रीसेट करें',
    email: 'ईमेल पता',
    password: 'पासवर्ड',
    fullName: 'आपका पूरा नाम',
    signInBtn: 'लॉगिन करें',
    registerBtn: 'खाता बनाएं',
    continueWithGoogle: 'Google से जारी रखें',
    forgotPasswordLink: 'पासवर्ड भूल गए?',
    sendResetLink: 'रीसेट लिंक भेजें',
    resetEmailSent: 'पासवर्ड रीसेट लिंक आपके ईमेल पर भेज दिया गया है।',
    noAccount: 'नए दुकानदार? खाता बनाएं',
    haveAccount: 'पहले से खाता है? लॉगिन करें',
    verifyEmailTitle: 'कृपया अपना ईमेल सत्यापित करें',
    verifyEmailDesc: 'डेटा सुरक्षा के लिए ईमेल में आए लिंक पर क्लिक करें और नीचे रिफ्रेश दबाएं।',
    resendVerification: 'सत्यापन ईमेल फिर से भेजें',
    iveVerified: 'सत्यापित हो गया — आगे बढ़ें',
    logout: 'लॉगआउट',
    navDashboard: 'डैशबोर्ड',
    navInventory: 'इन्वेंटरी / स्टॉक',
    navSales: 'बिक्री (Sales)',
    navPurchases: 'खरीद (Purchases)',
    navAlerts: 'कम स्टॉक अलर्ट',
    navExpiry: 'एक्सपायरी प्रबंधन',
    navReports: 'रिपोर्ट्स',
    navAssistant: 'AI सहायक',
    navSettings: 'सेटिंग्स',
    navToolsGroup: 'अकादमिक टूल्स',
    navCli: 'Python CLI सिम्युलेटर',
    navFlowchart: 'फ़्लोचार्ट और एल्गोरिथ्म',
    navCode: 'Python कोड और I/O',
    navAcademicReport: 'प्रोजेक्ट रिपोर्ट (PDF)',
    addFirstProduct: '+ अपना पहला उत्पाद जोड़ें',
    addProduct: '+ उत्पाद जोड़ें',
    edit: 'बदलें',
    delete: 'हटाएं',
    save: 'सेव करें',
    cancel: 'रद्द करें',
    close: 'बंद करें',
    search: 'सामान खोजें...',
    allCategories: 'सभी श्रेणियां',
    print: 'प्रिंट',
    exportCsv: 'CSV निर्यात',
    importCsv: 'CSV आयात',
    confirmDeleteTitle: 'हटाने की पुष्टि करें',
    confirmDeleteBody: 'क्या आप इसे हटाना चाहते हैं? इसे वापस नहीं लाया जा सकता।',
    confirmBtn: 'हाँ, हटाएं',
    lightMode: 'लाइट',
    darkMode: 'डार्क',
    loading: 'आपकी दुकान का डेटा लोड हो रहा है...',
    emptyInventoryTitle: 'आपकी इन्वेंटरी खाली है। अपनी दुकान का सामान जोड़ना शुरू करें!',
    emptyInventorySub: 'स्टॉक, कम स्टॉक अलर्ट, एक्सपायरी तारीख और दैनिक बिक्री ट्रैक करने के लिए उत्पाद जोड़ें।',
    totalProducts: 'कुल उत्पाद',
    totalStockQty: 'कुल स्टॉक मात्रा',
    lowStockProducts: 'कम स्टॉक सामान',
    outOfStockProducts: 'खत्म हो चुके सामान',
    totalInventoryValue: 'इन्वेंटरी मूल्य',
    recentStockUpdates: 'हालिया स्टॉक अपडेट',
    stockHealthChart: 'स्टॉक स्थिति',
    categoryDistribution: 'श्रेणी अनुसार उत्पाद',
    suggestionsTitle: 'आपकी दुकान के लिए सुझाव',
    todaySalesLabel: 'आज की बिक्री',
    inventoryTitle: 'उत्पाद इन्वेंटरी',
    inventorySub: 'उत्पाद जोड़ें, बदलें, स्टॉक घटाएं/बढ़ाएं या CSV से आयात/निर्यात करें।',
    productName: 'उत्पाद का नाम',
    category: 'श्रेणी',
    sku: 'SKU कोड',
    unit: 'इकाई',
    barcode: 'बारकोड (वैकल्पिक)',
    scanBarcode: 'बारकोड स्कैन',
    imageUrlOptional: 'फोटो URL (वैकल्पिक)',
    purchasePrice: 'खरीद कीमत (₹)',
    sellingPrice: 'बिक्री कीमत (₹)',
    gstRate: 'GST %',
    availableQty: 'उपलब्ध स्टॉक',
    minStockLevel: 'न्यूनतम स्टॉक स्तर',
    supplierOptional: 'सप्लायर का नाम (वैकल्पिक)',
    expiryOptional: 'एक्सपायरी तारीख (वैकल्पिक)',
    inStock: 'स्टॉक में',
    lowStock: 'कम स्टॉक',
    outOfStock: 'स्टॉक खत्म',
    increaseStock: 'स्टॉक बढ़ाएं',
    decreaseStock: 'स्टॉक घटाएं',
    updateQty: 'मात्रा बदलें',
    noProductsMatch: 'कोई उत्पाद मेल नहीं खाया।',
    alertsTitle: 'स्मार्ट कम-स्टॉक अलर्ट',
    alertsSub: 'जब स्टॉक न्यूनतम स्तर पर या नीचे जाता है तो तुरंत अलर्ट दिखता है।',
    lowStockAlertHeading: 'कम स्टॉक अलर्ट!',
    outOfStockAlertHeading: 'स्टॉक खत्म अलर्ट!',
    availableLabel: 'उपलब्ध मात्रा',
    minLabel: 'न्यूनतम स्तर',
    recommendedRestock: 'सुझाव: इस उत्पाद को दोबारा मंगाएं।',
    recommendedUrgent: 'ज़रूरी: स्टॉक शून्य है। तुरंत ऑर्डर करें।',
    markViewed: 'देखा गया',
    markAllViewed: 'सभी देखे हुए करें',
    viewed: 'देखा गया',
    noAlerts: 'अभी कोई सक्रिय स्टॉक अलर्ट नहीं है। सब सामान पर्याप्त है।',
    salesTitle: 'बिक्री और बिलिंग',
    salesSub: 'ग्राहक बिक्री दर्ज करें और स्टॉक अपने आप कम करें।',
    recordSale: 'नई बिक्री दर्ज करें',
    customerName: 'ग्राहक का नाम',
    customerPhone: 'फ़ोन (वैकल्पिक)',
    paymentMode: 'भुगतान का तरीका',
    subtotal: 'सबटोटल',
    discount: 'छूट',
    gst: 'GST',
    grandTotal: 'कुल राशि',
    completeSale: 'बिक्री पूरी करें व स्टॉक अपडेट करें',
    recentTransactions: 'हालिया लेन-देन',
    dailySales: 'आज की बिक्री',
    weeklySales: 'पिछले 7 दिन',
    monthlySales: 'पिछले 30 दिन',
    purchasesTitle: 'खरीद और रीस्टॉकिंग',
    purchasesSub: 'नई खरीद अलग से दर्ज करें और इन्वेंटरी बढ़ाएं।',
    recordPurchase: 'स्टॉक खरीद दर्ज करें',
    unitCost: 'प्रति इकाई लागत (₹)',
    totalCost: 'कुल लागत (₹)',
    notes: 'नोट्स (वैकल्पिक)',
    purchaseHistory: 'खरीद इतिहास',
    expiryTitle: 'एक्सपायरी तारीख प्रबंधन',
    expirySub: 'जल्द एक्सपायर होने वाले और एक्सपायर हो चुके सामान की निगरानी करें।',
    expiredTab: 'एक्सपायर हो चुके',
    expiringSoonTab: 'जल्द एक्सपायर (30 दिन)',
    safeTab: 'सुरक्षित',
    allWithExpiryTab: 'सभी ट्रैक किए गए',
    expiredLabel: 'एक्सपायर',
    expiringSoonLabel: 'जल्द एक्सपायर',
    noExpiryItems: 'इस सूची में कोई उत्पाद नहीं है।',
    reportsTitle: 'रिपोर्ट्स और एनालिटिक्स',
    reportsSub: 'इन्वेंटरी मूल्य, दैनिक/मासिक बिक्री, सर्वाधिक बिकने वाले सामान और खरीद।',
    mostSoldProducts: 'सबसे ज़्यादा बिके उत्पाद',
    exportPdf: 'प्रिंट / PDF',
    assistantName: 'Smart Shop Assistant',
    assistantSub: 'अपने असली स्टॉक, कम स्टॉक, एक्सपायरी या बिक्री के बारे में पूछें',
    assistantPlaceholder: 'अपना सवाल पूछें (जैसे: कौन से सामान कम हैं?)',
    send: 'भेजें',
    assistantWelcome: 'नमस्ते! मैं आपका Smart Shop Assistant हूँ। मैं आपके असली स्टॉक और बिक्री के आधार पर हिंदी, तेलुगु या अंग्रेज़ी में मदद करता हूँ।',
    assistantModeAi: 'AI कनेक्टेड',
    assistantModeFallback: 'स्मार्ट इन्वेंटरी मोड',
    settingsTitle: 'दुकान सेटिंग्स',
    settingsSub: 'दुकान प्रोफ़ाइल, भाषा, थीम, सप्लायर, श्रेणियां और बैकअप।',
    shopProfile: 'दुकान प्रोफ़ाइल',
    languageSetting: 'भाषा',
    themeSetting: 'दिखावट (Theme)',
    defaultThreshold: 'डिफ़ॉल्ट न्यूनतम स्टॉक स्तर',
    suppliersTitle: 'सप्लायर',
    addSupplier: 'सप्लायर जोड़ें',
    categoriesTitle: 'उत्पाद श्रेणियां',
    addCategory: 'श्रेणी जोड़ें',
    backupRestoreTitle: 'बैकअप और रीस्टोर',
    downloadBackup: 'JSON बैकअप डाउनलोड करें',
    restoreBackup: 'बैकअप से रीस्टोर करें',
    gstNumber: 'GST नंबर (वैकल्पिक)',
    address: 'दुकान का पता',
    phone: 'दुकान का फ़ोन',
    changeShopType: 'दुकान का प्रकार',
  },
};
