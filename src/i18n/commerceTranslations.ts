import { AppLanguage } from '../types/shop';

export interface CommerceTranslations {
  // Invoice & WhatsApp / PDF
  shareWhatsApp: string;
  downloadPdf: string;
  pdfGenerated: string;
  pdfError: string;
  billSavedReady: string;
  invoiceLabel: string;
  dateLabel: string;
  customerLabel: string;
  paymentModeLabel: string;
  itemsLabel: string;
  qtyLabel: string;
  unitPriceLabel: string;
  lineTotalLabel: string;
  subtotalLabel: string;
  discountLabel: string;
  taxLabel: string;
  grandTotalLabel: string;
  thankYouFooter: string;
  gstinLabel: string;
  phoneLabel: string;
  addressLabel: string;
  // UPI Settings & Checkout QR
  upiSectionTitle: string;
  upiSectionSub: string;
  upiIdLabel: string;
  upiIdPlaceholder: string;
  upiPayeeNameLabel: string;
  upiPayeeNamePlaceholder: string;
  upiInvalidError: string;
  upiQrTitle: string;
  upiAmountToPay: string;
  copyUpiId: string;
  copiedToast: string;
  openUpiApp: string;
  upiVerifyHint: string;
  markPaymentReceivedBtn: string;
  upiNotConfiguredTitle: string;
  upiNotConfiguredBody: string;
  setupUpiBtn: string;
  udhaarAutoLoggedToast: string;
  // Exports & Backup
  backupExportTitle: string;
  backupExportSub: string;
  exportSalesCsv: string;
  exportInventoryCsv: string;
  exportUdhaarCsv: string;
  exportSuccessSales: string;
  exportSuccessInventory: string;
  exportSuccessUdhaar: string;
  exportEmptySales: string;
  exportEmptyInventory: string;
  exportEmptyUdhaar: string;
  // CSV Headers
  salesCsvHeaders: string[];
  inventoryCsvHeaders: string[];
  udhaarCsvHeaders: string[];
  // Sync Indicator
  syncOnline: string;
  syncOffline: string;
  syncSyncing: string;
  syncOfflineShort: string;
}

export const COMMERCE_I18N: Record<AppLanguage, CommerceTranslations> = {
  en: {
    shareWhatsApp: 'Share on WhatsApp',
    downloadPdf: 'Download PDF',
    pdfGenerated: 'PDF invoice downloaded.',
    pdfError: 'Could not generate PDF invoice.',
    billSavedReady: 'Bill saved! Share on WhatsApp or download PDF below.',
    invoiceLabel: 'Invoice No',
    dateLabel: 'Date & Time',
    customerLabel: 'Customer',
    paymentModeLabel: 'Payment Mode',
    itemsLabel: 'Item',
    qtyLabel: 'Qty',
    unitPriceLabel: 'Unit Price',
    lineTotalLabel: 'Total',
    subtotalLabel: 'Subtotal',
    discountLabel: 'Discount',
    taxLabel: 'GST / Tax',
    grandTotalLabel: 'Grand Total',
    thankYouFooter: 'Thank you for shopping with us! Visit again.',
    gstinLabel: 'GSTIN',
    phoneLabel: 'Phone',
    addressLabel: 'Address',
    upiSectionTitle: 'UPI Payment Details (Optional)',
    upiSectionSub: 'Save your UPI ID to show a live scannable payment QR code at checkout.',
    upiIdLabel: 'UPI ID (VPA)',
    upiIdPlaceholder: 'e.g. yourshop@ybl or 9876543210@okaxis',
    upiPayeeNameLabel: 'UPI Payee Name',
    upiPayeeNamePlaceholder: 'Defaults to Shop Name if left blank',
    upiInvalidError: 'Please enter a valid UPI ID containing "@" with no spaces (e.g. shop@upi).',
    upiQrTitle: 'Scan & Pay via UPI',
    upiAmountToPay: 'Amount to Pay',
    copyUpiId: 'Copy UPI ID',
    copiedToast: 'Copied!',
    openUpiApp: 'Open UPI App',
    upiVerifyHint: 'Verify payment on your phone or soundbox before saving the bill.',
    markPaymentReceivedBtn: 'Mark Payment Received & Save Bill',
    upiNotConfiguredTitle: 'No UPI ID saved yet',
    upiNotConfiguredBody: 'Add your shop UPI ID in Settings to generate live payment QR codes.',
    setupUpiBtn: 'Set up UPI ID in Settings',
    udhaarAutoLoggedToast: 'Also added to Udhaar (Credit) pending ledger.',
    backupExportTitle: 'Backup & Export Data (Excel / CSV)',
    backupExportSub: 'Downloads UTF-8 CSV files formatted cleanly for Excel with Telugu, Hindi, and ₹ symbols.',
    exportSalesCsv: 'Export Sales CSV',
    exportInventoryCsv: 'Export Inventory CSV',
    exportUdhaarCsv: 'Export Udhaar CSV',
    exportSuccessSales: 'Sales CSV exported.',
    exportSuccessInventory: 'Inventory CSV exported.',
    exportSuccessUdhaar: 'Udhaar CSV exported.',
    exportEmptySales: 'No sales records to export yet.',
    exportEmptyInventory: 'No inventory items to export yet.',
    exportEmptyUdhaar: 'No Udhaar records to export yet.',
    salesCsvHeaders: [
      'Invoice No',
      'Date & Time',
      'Customer Name',
      'Phone',
      'Payment Mode',
      'Items Summary',
      'Subtotal (₹)',
      'Discount (₹)',
      'Tax / GST (₹)',
      'Grand Total (₹)',
    ],
    inventoryCsvHeaders: [
      'Item Name',
      'Barcode / SKU',
      'Category',
      'Purchase Price (₹)',
      'Selling Price / MRP (₹)',
      'Stock Qty',
      'Low Stock Threshold',
      'Expiry Date',
    ],
    udhaarCsvHeaders: [
      'Customer Name',
      'Phone Number',
      'Pending Balance (₹)',
      'Status',
      'Last Updated Date',
      'Notes',
    ],
    syncOnline: 'Online / Synced',
    syncOffline: 'Offline — changes saved locally',
    syncSyncing: 'Syncing...',
    syncOfflineShort: 'Offline',
  },
  te: {
    shareWhatsApp: 'WhatsApp లో షేర్ చేయండి',
    downloadPdf: 'PDF డౌన్‌లోడ్',
    pdfGenerated: 'PDF బిల్లు డౌన్‌లోడ్ అయింది.',
    pdfError: 'PDF బిల్లు తయారు చేయలేకపోయాము.',
    billSavedReady: 'బిల్లు సేవ్ అయింది! WhatsApp లో షేర్ చేయండి లేదా PDF డౌన్‌లోడ్ చేయండి.',
    invoiceLabel: 'ఇన్‌వాయిస్ నం',
    dateLabel: 'తేదీ & సమయం',
    customerLabel: 'కస్టమర్',
    paymentModeLabel: 'చెల్లింపు విధానం',
    itemsLabel: 'వస్తువు',
    qtyLabel: 'పరిమాణం',
    unitPriceLabel: 'ధర',
    lineTotalLabel: 'మొత్తం',
    subtotalLabel: 'ఉప మొత్తం',
    discountLabel: 'డిస్కౌంట్',
    taxLabel: 'GST / పన్ను',
    grandTotalLabel: 'తుది మొత్తం',
    thankYouFooter: 'మా వద్ద కొనుగోలు చేసినందుకు ధన్యవాదాలు! మళ్ళీ రండి.',
    gstinLabel: 'GSTIN',
    phoneLabel: 'ఫోన్',
    addressLabel: 'చిరునామా',
    upiSectionTitle: 'UPI చెల్లింపు వివరాలు (ఐచ్ఛికం)',
    upiSectionSub: 'చెక్‌అవుట్‌లో లైవ్ UPI QR కోడ్ చూపించడానికి మీ UPI ID సేవ్ చేయండి.',
    upiIdLabel: 'UPI ID (VPA)',
    upiIdPlaceholder: 'ఉదా: yourshop@ybl లేదా 9876543210@okaxis',
    upiPayeeNameLabel: 'UPI పేయీ పేరు',
    upiPayeeNamePlaceholder: 'ఖాళీగా ఉంచితే షాప్ పేరు తీసుకుంటుంది',
    upiInvalidError: 'దయచేసి "@" ఉన్న సరైన UPI ID నమోదు చేయండి (స్పేస్ లేకుండా).',
    upiQrTitle: 'UPI ద్వారా స్కాన్ చేసి చెల్లించండి',
    upiAmountToPay: 'చెల్లించాల్సిన మొత్తం',
    copyUpiId: 'UPI ID కాపీ',
    copiedToast: 'కాపీ అయింది!',
    openUpiApp: 'UPI యాప్ తెరవండి',
    upiVerifyHint: 'బిల్లు సేవ్ చేసే ముందు మీ ఫోన్ లేదా సౌండ్‌బాక్స్‌లో చెల్లింపును నిర్ధారించండి.',
    markPaymentReceivedBtn: 'చెల్లింపు అందింది & బిల్లు సేవ్ చేయండి',
    upiNotConfiguredTitle: 'UPI ID ఇంకా సేవ్ చేయలేదు',
    upiNotConfiguredBody: 'లైవ్ QR కోడ్ కోసం సెట్టింగ్స్‌లో మీ షాప్ UPI ID జోడించండి.',
    setupUpiBtn: 'సెట్టింగ్స్‌లో UPI ID సెట్ చేయండి',
    udhaarAutoLoggedToast: 'ఉధార్ (అప్పు) ఖాతాలో కూడా నమోదు అయింది.',
    backupExportTitle: 'బ్యాకప్ & డేటా ఎక్స్‌పోర్ట్ (Excel / CSV)',
    backupExportSub: 'తెలుగు, హిందీ మరియు ₹ గుర్తులతో Excel లో సరిగ్గా తెరుచుకునే CSV ఫైల్స్.',
    exportSalesCsv: 'అమ్మకాల CSV',
    exportInventoryCsv: 'ఇన్వెంటరీ CSV',
    exportUdhaarCsv: 'ఉధార్ CSV',
    exportSuccessSales: 'అమ్మకాల CSV డౌన్‌లోడ్ అయింది.',
    exportSuccessInventory: 'ఇన్వెంటరీ CSV డౌన్‌లోడ్ అయింది.',
    exportSuccessUdhaar: 'ఉధార్ CSV డౌన్‌లోడ్ అయింది.',
    exportEmptySales: 'ఎక్స్‌పోర్ట్ చేయడానికి అమ్మకాలు ఇంకా లేవు.',
    exportEmptyInventory: 'ఎక్స్‌పోర్ట్ చేయడానికి వస్తువులు ఇంకా లేవు.',
    exportEmptyUdhaar: 'ఎక్స్‌పోర్ట్ చేయడానికి ఉధార్ నమోదులు ఇంకా లేవు.',
    salesCsvHeaders: [
      'ఇన్‌వాయిస్ నం',
      'తేదీ & సమయం',
      'కస్టమర్ పేరు',
      'ఫోన్',
      'చెల్లింపు విధానం',
      'వస్తువుల సారాంశం',
      'ఉప మొత్తం (₹)',
      'డిస్కౌంట్ (₹)',
      'GST / పన్ను (₹)',
      'తుది మొత్తం (₹)',
    ],
    inventoryCsvHeaders: [
      'వస్తువు పేరు',
      'బార్‌కోడ్ / SKU',
      'వర్గం',
      'కొనుగోలు ధర (₹)',
      'అమ్మకపు ధర / MRP (₹)',
      'స్టాక్ సంఖ్య',
      'కనీస స్టాక్ స్థాయి',
      'గడువు తేదీ',
    ],
    udhaarCsvHeaders: [
      'కస్టమర్ పేరు',
      'ఫోన్ నంబర్',
      'పెండింగ్ బాకీ (₹)',
      'స్థితి',
      'చివరి అప్‌డేట్ తేదీ',
      'గమనికలు',
    ],
    syncOnline: 'ఆన్‌లైన్ / సింక్ అయింది',
    syncOffline: 'ఆఫ్‌లైన్ — లోకల్‌లో సేవ్ అయింది',
    syncSyncing: 'సింక్ అవుతోంది...',
    syncOfflineShort: 'ఆఫ్‌లైన్',
  },
  hi: {
    shareWhatsApp: 'WhatsApp पर भेजें',
    downloadPdf: 'PDF डाउनलोड',
    pdfGenerated: 'PDF बिल डाउनलोड हो गया।',
    pdfError: 'PDF बिल तैयार नहीं हो सका।',
    billSavedReady: 'बिल सेव हो गया! WhatsApp पर भेजें या नीचे PDF डाउनलोड करें।',
    invoiceLabel: 'बिल नंबर',
    dateLabel: 'तारीख और समय',
    customerLabel: 'ग्राहक',
    paymentModeLabel: 'भुगतान माध्यम',
    itemsLabel: 'सामान',
    qtyLabel: 'मात्रा',
    unitPriceLabel: 'दर',
    lineTotalLabel: 'कुल',
    subtotalLabel: 'उप-योग',
    discountLabel: 'छूट',
    taxLabel: 'GST / टैक्स',
    grandTotalLabel: 'कुल राशि',
    thankYouFooter: 'खरीदारी के लिए धन्यवाद! फिर से पधारें।',
    gstinLabel: 'GSTIN',
    phoneLabel: 'फ़ोन',
    addressLabel: 'पता',
    upiSectionTitle: 'UPI भुगतान विवरण (वैकल्पिक)',
    upiSectionSub: 'चेकआउट पर लाइव UPI QR कोड दिखाने के लिए अपना UPI ID सेव करें।',
    upiIdLabel: 'UPI ID (VPA)',
    upiIdPlaceholder: 'जैसे: yourshop@ybl या 9876543210@okaxis',
    upiPayeeNameLabel: 'UPI प्राप्तकर्ता नाम',
    upiPayeeNamePlaceholder: 'खाली छोड़ने पर दुकान का नाम दिखेगा',
    upiInvalidError: 'कृपया "@" के साथ सही UPI ID लिखें (बिना स्पेस)।',
    upiQrTitle: 'UPI से स्कैन करके भुगतान करें',
    upiAmountToPay: 'भुगतान राशि',
    copyUpiId: 'UPI ID कॉपी',
    copiedToast: 'कॉपी हो गया!',
    openUpiApp: 'UPI ऐप खोलें',
    upiVerifyHint: 'बिल सेव करने से पहले अपने फ़ोन या साउंडबॉक्स पर भुगतान जांच लें।',
    markPaymentReceivedBtn: 'भुगतान मिल गया और बिल सेव करें',
    upiNotConfiguredTitle: 'अभी कोई UPI ID सेव नहीं है',
    upiNotConfiguredBody: 'लाइव QR कोड के लिए Settings में अपना दुकान UPI ID जोड़ें।',
    setupUpiBtn: 'Settings में UPI ID सेट करें',
    udhaarAutoLoggedToast: 'उधार खाते में भी पेंडिंग राशि जुड़ गई।',
    backupExportTitle: 'बैकअप और डेटा एक्सपोर्ट (Excel / CSV)',
    backupExportSub: 'तेलुगु, हिंदी और ₹ के साथ Excel में सही खुलने वाली UTF-8 CSV फ़ाइलें।',
    exportSalesCsv: 'सेल्स CSV',
    exportInventoryCsv: 'इन्वेंटरी CSV',
    exportUdhaarCsv: 'उधार CSV',
    exportSuccessSales: 'सेल्स CSV डाउनलोड हो गई।',
    exportSuccessInventory: 'इन्वेंटरी CSV डाउनलोड हो गई।',
    exportSuccessUdhaar: 'उधार CSV डाउनलोड हो गई।',
    exportEmptySales: 'एक्सपोर्ट करने के लिए अभी कोई बिक्री नहीं है।',
    exportEmptyInventory: 'एक्सपोर्ट करने के लिए अभी कोई सामान नहीं है।',
    exportEmptyUdhaar: 'एक्सपोर्ट करने के लिए अभी कोई उधार रिकॉर्ड नहीं है।',
    salesCsvHeaders: [
      'बिल नंबर',
      'तारीख और समय',
      'ग्राहक नाम',
      'फ़ोन',
      'भुगतान माध्यम',
      'सामान सारांश',
      'उप-योग (₹)',
      'छूट (₹)',
      'GST / टैक्स (₹)',
      'कुल राशि (₹)',
    ],
    inventoryCsvHeaders: [
      'सामान का नाम',
      'बारकोड / SKU',
      'श्रेणी',
      'खरीद मूल्य (₹)',
      'बिक्री मूल्य / MRP (₹)',
      'स्टॉक मात्रा',
      'कम स्टॉक सीमा',
      'एक्सपायरी तारीख',
    ],
    udhaarCsvHeaders: [
      'ग्राहक नाम',
      'फ़ोन नंबर',
      'बकाया राशि (₹)',
      'स्थिति',
      'अंतिम अपडेट तारीख',
      'नोट्स',
    ],
    syncOnline: 'ऑनलाइन / सिंक हो गया',
    syncOffline: 'ऑफ़लाइन — लोकल में सेव हो गया',
    syncSyncing: 'सिंक हो रहा है...',
    syncOfflineShort: 'ऑफ़लाइन',
  },
};
