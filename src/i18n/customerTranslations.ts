import { AppLanguage } from '../types/shop';

export interface CustomerTranslations {
  navCustomers: string;
  pageTitle: string;
  pageSubtitle: string;
  addCustomerBtn: string;
  editCustomerBtn: string;
  deleteCustomerBtn: string;
  exportCsvBtn: string;
  exportSuccess: string;
  exportEmpty: string;
  searchPlaceholder: string;
  filterAll: string;
  filterPending: string;
  filterClear: string;
  filterTop: string;
  totalCustomers: string;
  totalSpendLabel: string;
  pendingUdhaarLabel: string;
  totalPaidLabel: string;
  totalPurchasesLabel: string;
  visitsLabel: string;
  visitSingle: string;
  visitPlural: string;
  clearBadge: string;
  dueBadge: string;
  emptyDirectory: string;
  noSearchResults: string;
  backToCustomers: string;
  callBtn: string;
  copyBtn: string;
  copiedToast: string;
  whatsAppBtn: string;
  newBillBtn: string;
  recordPaymentBtn: string;
  historyTitle: string;
  historyEmpty: string;
  viewPdfBtn: string;
  shareBillBtn: string;
  udhaarEntryBadge: string;
  udhaarPaidBadge: string;
  udhaarPendingBadge: string;
  invoiceBadge: string;
  modalAddTitle: string;
  modalEditTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  addressLabel: string;
  addressPlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  photoOptional: string;
  saveCustomerBtn: string;
  savingBtn: string;
  savedToast: string;
  deletedToast: string;
  deleteConfirmTitle: string;
  deleteConfirmBody: (name: string) => string;
  cancelBtn: string;
  confirmDeleteBtn: string;
  recordPaymentTitle: string;
  recordPaymentSub: string;
  markPaidBtn: string;
  markAllPaidBtn: string;
  paymentRecordedToast: string;
  noPendingEntries: string;
  checkoutSelectLabel: string;
  checkoutWalkIn: string;
  checkoutSearchPlaceholder: string;
  checkoutSelectedPrefix: string;
  checkoutClearBtn: string;
  checkoutNoMatches: string;
  checkoutUseAsNew: string;
  itemsSummary: (count: number) => string;
  paidOnLabel: string;
  csvHeaders: string[];
}

export const CUSTOMER_I18N: Record<AppLanguage, CustomerTranslations> = {
  en: {
    navCustomers: 'Customers',
    pageTitle: 'Customers',
    pageSubtitle: 'Customer directory, purchase history, and Udhaar balances synced in real time.',
    addCustomerBtn: '+ Add Customer',
    editCustomerBtn: 'Edit',
    deleteCustomerBtn: 'Delete',
    exportCsvBtn: 'Export Customers CSV',
    exportSuccess: 'Customers CSV downloaded.',
    exportEmpty: 'No customers to export yet.',
    searchPlaceholder: 'Search by customer name or phone number...',
    filterAll: 'All',
    filterPending: 'Has Pending Udhaar',
    filterClear: 'Paid / Clear',
    filterTop: 'Top Customers',
    totalCustomers: 'Total Customers',
    totalSpendLabel: 'Total Spend',
    pendingUdhaarLabel: 'Pending Udhaar',
    totalPaidLabel: 'Total Paid',
    totalPurchasesLabel: 'Total Purchases',
    visitsLabel: 'Visits',
    visitSingle: 'bill',
    visitPlural: 'bills',
    clearBadge: 'Clear',
    dueBadge: 'Due',
    emptyDirectory: 'No customers yet. Add a customer or record a sale with a customer name/phone.',
    noSearchResults: 'No customers match your search or filter.',
    backToCustomers: 'Back to Customers',
    callBtn: 'Call',
    copyBtn: 'Copy',
    copiedToast: 'Copied!',
    whatsAppBtn: 'WhatsApp',
    newBillBtn: 'New Bill for Customer',
    recordPaymentBtn: 'Record Payment',
    historyTitle: 'Purchase & Payment History',
    historyEmpty: 'No bills or Udhaar entries recorded for this customer yet.',
    viewPdfBtn: 'Invoice / PDF',
    shareBillBtn: 'WhatsApp Bill',
    udhaarEntryBadge: 'Udhaar Credit',
    udhaarPaidBadge: 'Paid',
    udhaarPendingBadge: 'Pending',
    invoiceBadge: 'Bill',
    modalAddTitle: 'Add Customer',
    modalEditTitle: 'Edit Customer',
    nameLabel: 'Customer Name',
    namePlaceholder: 'e.g. Ramesh Kumar',
    phoneLabel: 'Phone Number',
    phonePlaceholder: 'e.g. 9876543210',
    addressLabel: 'Address (Optional)',
    addressPlaceholder: 'Street, area, or landmark',
    notesLabel: 'Notes (Optional)',
    notesPlaceholder: 'Regular order preferences or credit limit note',
    photoOptional: 'Customer Photo (real human only, optional)',
    saveCustomerBtn: 'Save Customer',
    savingBtn: 'Saving...',
    savedToast: 'Customer saved.',
    deletedToast: 'Customer removed.',
    deleteConfirmTitle: 'Delete Customer Profile',
    deleteConfirmBody: (name) =>
      `Remove "${name}" from your saved customer directory? Past bills and Udhaar ledger records stay intact.`,
    cancelBtn: 'Cancel',
    confirmDeleteBtn: 'Yes, Delete',
    recordPaymentTitle: 'Record Udhaar Payment',
    recordPaymentSub: 'Mark pending credit entries as paid.',
    markPaidBtn: 'Mark Paid',
    markAllPaidBtn: 'Mark All Paid',
    paymentRecordedToast: 'Payment recorded.',
    noPendingEntries: 'All balances are cleared for this customer.',
    checkoutSelectLabel: 'Select Existing Customer',
    checkoutWalkIn: 'Walk-in / New Customer',
    checkoutSearchPlaceholder: 'Search saved customer by name or phone...',
    checkoutSelectedPrefix: 'Linked:',
    checkoutClearBtn: 'Clear',
    checkoutNoMatches: 'No saved match — enter name & phone below to add automatically.',
    checkoutUseAsNew: 'Add new customer',
    itemsSummary: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
    paidOnLabel: 'Paid on',
    csvHeaders: [
      'Customer Name',
      'Phone',
      'Address',
      'Total Visits',
      'Total Spend (INR)',
      'Total Paid (INR)',
      'Pending Udhaar (INR)',
      'Notes',
    ],
  },
  te: {
    navCustomers: 'కస్టమర్లు',
    pageTitle: 'కస్టమర్ల జాబితా',
    pageSubtitle: 'కస్టమర్ వివరాలు, కొనుగోలు చరిత్ర మరియు ఉధార్ బాకీలు ఒకే చోట.',
    addCustomerBtn: '+ కస్టమర్ జోడించు',
    editCustomerBtn: 'మార్చు',
    deleteCustomerBtn: 'తొలగించు',
    exportCsvBtn: 'కస్టమర్ల CSV డౌన్‌లోడ్',
    exportSuccess: 'కస్టమర్ల CSV డౌన్‌లోడ్ అయింది.',
    exportEmpty: 'డౌన్‌లోడ్ చేయడానికి కస్టమర్లు లేరు.',
    searchPlaceholder: 'పేరు లేదా ఫోన్ నంబర్ ద్వారా వెతకండి...',
    filterAll: 'అన్నీ',
    filterPending: 'బాకీ ఉన్నవారు',
    filterClear: 'క్లియర్ / చెల్లించినవారు',
    filterTop: 'టాప్ కస్టమర్లు',
    totalCustomers: 'మొత్తం కస్టమర్లు',
    totalSpendLabel: 'మొత్తం కొనుగోళ్లు',
    pendingUdhaarLabel: 'పెండింగ్ ఉధార్',
    totalPaidLabel: 'మొత్తం చెల్లించింది',
    totalPurchasesLabel: 'మొత్తం బిల్లులు',
    visitsLabel: 'బిల్లులు',
    visitSingle: 'బిల్లు',
    visitPlural: 'బిల్లులు',
    clearBadge: 'క్లియర్',
    dueBadge: 'బాకీ',
    emptyDirectory: 'ఇంకా కస్టమర్లు లేరు. కొత్త కస్టమర్‌ను జోడించండి లేదా పేరు/ఫోన్‌తో బిల్లు వేయండి.',
    noSearchResults: 'మీ వెతుకులాటకు సరిపోయే కస్టమర్లు లేరు.',
    backToCustomers: 'కస్టమర్ల జాబితాకు తిరిగి వెళ్ళండి',
    callBtn: 'కాల్',
    copyBtn: 'కాపీ',
    copiedToast: 'కాపీ అయింది!',
    whatsAppBtn: 'WhatsApp',
    newBillBtn: 'ఈ కస్టమర్‌కు కొత్త బిల్లు',
    recordPaymentBtn: 'చెల్లింపు నమోదు',
    historyTitle: 'కొనుగోలు & చెల్లింపు చరిత్ర',
    historyEmpty: 'ఈ కస్టమర్‌కు ఇంకా బిల్లులు లేదా ఉధార్ రికార్డులు లేవు.',
    viewPdfBtn: 'ఇన్వాయిస్ / PDF',
    shareBillBtn: 'WhatsApp బిల్లు',
    udhaarEntryBadge: 'ఉధార్ అప్పు',
    udhaarPaidBadge: 'చెల్లించారు',
    udhaarPendingBadge: 'పెండింగ్',
    invoiceBadge: 'బిల్లు',
    modalAddTitle: 'కొత్త కస్టమర్',
    modalEditTitle: 'కస్టమర్ వివరాలు మార్చు',
    nameLabel: 'కస్టమర్ పేరు',
    namePlaceholder: 'ఉదా. రమేష్ కుమార్',
    phoneLabel: 'ఫోన్ నంబర్',
    phonePlaceholder: 'ఉదా. 9876543210',
    addressLabel: 'చిరునామా (ఐచ్ఛికం)',
    addressPlaceholder: 'వీధి, ప్రాంతం',
    notesLabel: 'గమనికలు (ఐచ్ఛికం)',
    notesPlaceholder: 'ఇతర వివరాలు',
    photoOptional: 'కస్టమర్ ఫోటో (మనిషి ఫోటో మాత్రమే, ఐచ్ఛికం)',
    saveCustomerBtn: 'కస్టమర్ సేవ్ చేయి',
    savingBtn: 'సేవ్ అవుతోంది...',
    savedToast: 'కస్టమర్ వివరాలు సేవ్ అయ్యాయి.',
    deletedToast: 'కస్టమర్ తొలగించబడింది.',
    deleteConfirmTitle: 'కస్టమర్‌ను తొలగించండి',
    deleteConfirmBody: (name) =>
      `"${name}" ను కస్టమర్ల జాబితా నుండి తొలగించాలా? పాత బిల్లులు మరియు ఉధార్ రికార్డులు అలాగే ఉంటాయి.`,
    cancelBtn: 'రద్దు',
    confirmDeleteBtn: 'తొలగించు',
    recordPaymentTitle: 'ఉధార్ చెల్లింపు నమోదు',
    recordPaymentSub: 'పెండింగ్ బాకీ ఎంట్రీలను Paid గా గుర్తించండి.',
    markPaidBtn: 'Paid గుర్తించు',
    markAllPaidBtn: 'అన్నీ Paid చేయి',
    paymentRecordedToast: 'చెల్లింపు నమోదైంది.',
    noPendingEntries: 'ఈ కస్టమర్‌కు పెండింగ్ బాకీ లేదు.',
    checkoutSelectLabel: 'ఉన్న కస్టమర్‌ను ఎంచుకోండి',
    checkoutWalkIn: 'కొత్త / సాధారణ కస్టమర్',
    checkoutSearchPlaceholder: 'పేరు లేదా ఫోన్ ద్వారా వెతకండి...',
    checkoutSelectedPrefix: 'ఎంచుకున్నవారు:',
    checkoutClearBtn: 'తొలగించు',
    checkoutNoMatches: 'కస్టమర్ కనిపించలేదు — కింద పేరు & ఫోన్ రాస్తే ఆటోమేటిక్‌గా సేవ్ అవుతుంది.',
    checkoutUseAsNew: 'కొత్త కస్టమర్‌గా జోడించు',
    itemsSummary: (n) => `${n} వస్తువులు`,
    paidOnLabel: 'చెల్లించిన తేదీ',
    csvHeaders: [
      'కస్టమర్ పేరు',
      'ఫోన్',
      'చిరునామా',
      'మొత్తం బిల్లులు',
      'మొత్తం కొనుగోళ్లు (INR)',
      'చెల్లించింది (INR)',
      'పెండింగ్ ఉధార్ (INR)',
      'గమనికలు',
    ],
  },
  hi: {
    navCustomers: 'ग्राहक',
    pageTitle: 'ग्राहक सूची',
    pageSubtitle: 'सभी ग्राहक, खरीद इतिहास और उधार बाकी रियल-टाइम में सिंक।',
    addCustomerBtn: '+ ग्राहक जोड़ें',
    editCustomerBtn: 'संपादित करें',
    deleteCustomerBtn: 'हटाएं',
    exportCsvBtn: 'ग्राहक CSV डाउनलोड',
    exportSuccess: 'ग्राहक CSV डाउनलोड हो गई।',
    exportEmpty: 'निर्यात के लिए अभी कोई ग्राहक नहीं है।',
    searchPlaceholder: 'ग्राहक के नाम या फोन नंबर से खोजें...',
    filterAll: 'सभी',
    filterPending: 'बाकी उधार',
    filterClear: 'क्लियर / चुकता',
    filterTop: 'शीर्ष ग्राहक',
    totalCustomers: 'कुल ग्राहक',
    totalSpendLabel: 'कुल खरीद',
    pendingUdhaarLabel: 'बाकी उधार',
    totalPaidLabel: 'कुल भुगतान',
    totalPurchasesLabel: 'कुल बिल',
    visitsLabel: 'विज़िट',
    visitSingle: 'बिल',
    visitPlural: 'बिल',
    clearBadge: 'क्लियर',
    dueBadge: 'बाकी',
    emptyDirectory: 'अभी कोई ग्राहक नहीं है। नया ग्राहक जोड़ें या नाम/फोन के साथ बिल बनाएं।',
    noSearchResults: 'आपकी खोज या फ़िल्टर से कोई ग्राहक नहीं मिला।',
    backToCustomers: 'ग्राहक सूची पर वापस जाएं',
    callBtn: 'कॉल',
    copyBtn: 'कॉपी',
    copiedToast: 'कॉपी हो गया!',
    whatsAppBtn: 'WhatsApp',
    newBillBtn: 'इस ग्राहक के लिए नया बिल',
    recordPaymentBtn: 'भुगतान दर्ज करें',
    historyTitle: 'खरीद और भुगतान इतिहास',
    historyEmpty: 'इस ग्राहक का अभी तक कोई बिल या उधार रिकॉर्ड नहीं है।',
    viewPdfBtn: 'इनवॉइस / PDF',
    shareBillBtn: 'WhatsApp बिल',
    udhaarEntryBadge: 'उधार खाता',
    udhaarPaidBadge: 'चुकता',
    udhaarPendingBadge: 'बाकी',
    invoiceBadge: 'बिल',
    modalAddTitle: 'ग्राहक जोड़ें',
    modalEditTitle: 'ग्राहक संपादित करें',
    nameLabel: 'ग्राहक का नाम',
    namePlaceholder: 'जैसे रमेश कुमार',
    phoneLabel: 'फोन नंबर',
    phonePlaceholder: 'जैसे 9876543210',
    addressLabel: 'पता (वैकल्पिक)',
    addressPlaceholder: 'गली, इलाका या लैंडमार्क',
    notesLabel: 'नोट्स (वैकल्पिक)',
    notesPlaceholder: 'अन्य जानकारी',
    photoOptional: 'ग्राहक फोटो (केवल असली व्यक्ति, वैकल्पिक)',
    saveCustomerBtn: 'ग्राहक सेव करें',
    savingBtn: 'सेव हो रहा है...',
    savedToast: 'ग्राहक सेव हो गया।',
    deletedToast: 'ग्राहक हटाया गया।',
    deleteConfirmTitle: 'ग्राहक हटाएं',
    deleteConfirmBody: (name) =>
      `क्या "${name}" को ग्राहक सूची से हटाएं? पुराने बिल और उधार रिकॉर्ड सुरक्षित रहेंगे।`,
    cancelBtn: 'रद्द करें',
    confirmDeleteBtn: 'हाँ, हटाएं',
    recordPaymentTitle: 'उधार भुगतान दर्ज करें',
    recordPaymentSub: 'बाकी उधार एंट्री को चुकता (Paid) करें।',
    markPaidBtn: 'Paid करें',
    markAllPaidBtn: 'सभी Paid करें',
    paymentRecordedToast: 'भुगतान दर्ज हो गया।',
    noPendingEntries: 'इस ग्राहक का कोई उधार बाकी नहीं है।',
    checkoutSelectLabel: 'पुराना ग्राहक चुनें',
    checkoutWalkIn: 'नया / सामान्य ग्राहक',
    checkoutSearchPlaceholder: 'नाम या फोन से ग्राहक खोजें...',
    checkoutSelectedPrefix: 'चुना गया:',
    checkoutClearBtn: 'हटाएं',
    checkoutNoMatches: 'कोई रिकॉर्ड नहीं मिला — नीचे नाम व फोन भरें, अपने आप सेव हो जाएगा।',
    checkoutUseAsNew: 'नया ग्राहक जोड़ें',
    itemsSummary: (n) => `${n} सामान`,
    paidOnLabel: 'भुगतान तिथि',
    csvHeaders: [
      'ग्राहक का नाम',
      'फोन',
      'पता',
      'कुल बिल',
      'कुल खरीद (INR)',
      'कुल भुगतान (INR)',
      'बाकी उधार (INR)',
      'नोट्स',
    ],
  },
};
