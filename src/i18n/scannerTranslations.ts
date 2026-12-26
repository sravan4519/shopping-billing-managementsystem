import { AppLanguage } from '../types/shop';

export interface ScannerStrings {
  scanButton: string;
  scanShort: string;
  bulkScanButton: string;
  modalTitleSingle: string;
  modalTitleBulk: string;
  closeManual: string;
  switchCamera: string;
  torchOn: string;
  torchOff: string;
  startingCamera: string;
  pointAtCode: string;
  supportedFormats: string;
  manualFallbackLabel: string;
  manualFallbackPlaceholder: string;
  useCodeBtn: string;
  errPermission: string;
  errBlocked: string;
  errNoCamera: string;
  errUnsupported: string;
  errGeneric: string;
  uploadBarcodePhoto: string;
  decodingPhoto: string;
  photoDecodeError: string;
  fetchDetailsBtn: string;
  lookingUp: string;
  autoFilledOff: string;
  foundWithName: (name: string) => string;
  notFoundOnline: string;
  networkError: string;
  manualBatchNote: string;
  scanHelperTip: string;
  itemAddedToast: string;
  mfgDateOptional: string;
  alreadyExistsTitle: string;
  alreadyExistsBody: string;
  openToEdit: string;
  updateStockBtn: string;
  dismiss: string;
  saleAddedToast: string;
  saleOutOfStock: string;
  saleLimitReached: string;
  saleNotFoundTitle: string;
  saleNotFoundBody: string;
  addToInventoryBtn: string;
  bulkSubtitle: string;
  bulkEmptyQueue: string;
  bulkCooldownHint: string;
  bulkNewItemBadge: string;
  bulkExistingBadge: string;
  bulkNamePlaceholder: string;
  bulkCostPlaceholder: string;
  bulkQtyLabel: string;
  bulkSummary: (items: number, units: number) => string;
  bulkSaveAll: string;
  bulkSaving: string;
  bulkNeedNames: string;
  bulkSavedToast: (items: number, units: number) => string;
  bulkAddedOne: (label: string) => string;
  bulkIncremented: (label: string, qty: number) => string;
  scanLabelBtn: string;
  scanningLabel: string;
  labelReadError: string;
  labelDetectedSummary: (details: string) => string;
  labelKeptExisting: (details: string) => string;
  labelApplyOverwrite: string;
  labelKeepMine: string;
  labelFieldMrp: string;
  labelFieldMfg: string;
  labelFieldExpiry: string;
  labelFieldName: string;
  moreDetailsOptional: string;
  pauseScan: string;
  resumeScan: string;
  scanPausedOverlay: string;
  alignBarcodeHint: string;
  selectCamera: string;
  voiceStart: string;
  voiceStop: string;
  voiceListening: string;
  voiceUnsupported: string;
  voiceError: string;
  confirmDeleteBtn: string;
  cancelActionBtn: string;
  deleteConfirmPrompt: (name: string) => string;
  itemDeletedNote: (name: string) => string;
  itemAddedNote: (name: string) => string;
  itemUpdatedNote: (name: string) => string;
  addStockPlusBtn: string;
  quickAddSaveBtn: string;
  quickSavingBtn: string;
  newBarcodeReadyHint: string;
  addedDateAutoNote: string;
  stockAddedToast: (name: string, delta: number, nextQty: number) => string;
  mfgLabelShort: string;
  expiryLabelShort: string;
  sellingLabelShort: string;
  purchaseLabelShort: string;
  qtyLabelShort: string;
  checkingStore: string;
  scanTypeAuto: string;
  scanTypeQr: string;
  scanTypeBarcode: string;
  pointAtQr: string;
  pointAtBarcode: string;
  retryCamera: string;
  snapPhotoBtn: string;
  importAlbumBtn: string;
  enterBarcodeManually: string;
  cameraUnavailableShort: string;
  uploadImageBtn: string;
  openInNewTab: string;
  detectedLabel: string;
  uploadOrTakePhotoInstead: string;
}

export const SCANNER_I18N: Record<AppLanguage, ScannerStrings> = {
  en: {
    scanButton: 'Scan Barcode / QR (Identify Item)',
    scanShort: 'Scan',
    bulkScanButton: 'Bulk Scan Mode',
    modalTitleSingle: 'Scan Barcode or QR Code',
    modalTitleBulk: 'Bulk Scan Mode — Stock In',
    closeManual: 'Close / Enter Manually',
    switchCamera: 'Switch Camera',
    torchOn: 'Flash On',
    torchOff: 'Flash Off',
    startingCamera: 'Starting camera…',
    pointAtCode: 'Point your camera at a barcode or QR code',
    supportedFormats: 'Supports EAN-13, EAN-8, UPC-A, Code 128 & QR',
    manualFallbackLabel: 'Or type barcode manually',
    manualFallbackPlaceholder: 'e.g. 8901234567890',
    useCodeBtn: 'Use Code',
    errPermission: 'Camera permission was denied. Allow camera access in browser settings or use "Take Photo / Upload Barcode" below.',
    errBlocked: 'Camera access is blocked in this view (for example inside an embedded frame). Use "Take Photo / Upload Barcode" or enter the barcode manually.',
    errNoCamera: 'No camera was found on this device. Take a photo, upload a barcode image, or enter details manually.',
    errUnsupported: 'Live camera scanning is not supported in this browser. Use "Take Photo / Upload Barcode" or enter details manually.',
    errGeneric: 'Could not start the camera. Use "Take Photo / Upload Barcode" or enter item details manually.',
    uploadBarcodePhoto: 'Take Photo / Upload Barcode',
    decodingPhoto: 'Reading barcode from photo…',
    photoDecodeError: 'No readable barcode or QR code was found in that photo. Try a clearer close-up or type the code manually.',
    fetchDetailsBtn: 'Fetch Details',
    lookingUp: 'Looking up item details…',
    autoFilledOff: 'Auto-filled name from Open Food Facts',
    foundWithName: (name) => `Found: ${name} — please enter Price, Qty & Expiry Date`,
    notFoundOnline: 'Not found online — please type the Product Name manually.',
    networkError: 'Network error — enter manually',
    manualBatchNote: 'Standard barcodes only include Product Name & Photo. Please enter Purchase/Selling Price, Qty, and Expiry Date manually.',
    scanHelperTip: 'Tap the scan icon to use your phone camera, connect a USB scanner, or type the barcode manually.',
    itemAddedToast: 'Item added to inventory',
    mfgDateOptional: 'Mfg Date (Optional)',
    alreadyExistsTitle: 'Item already exists in your store',
    alreadyExistsBody: 'This barcode is already saved under:',
    openToEdit: 'Edit Item',
    updateStockBtn: 'Update Stock',
    dismiss: 'Ignore',
    saleAddedToast: 'Added to bill:',
    saleOutOfStock: 'is out of stock.',
    saleLimitReached: 'Maximum available stock already in bill for',
    saleNotFoundTitle: 'Item not found — add it to Inventory first',
    saleNotFoundBody: 'No item matches barcode',
    addToInventoryBtn: 'Add Item',
    bulkSubtitle: 'Keep scanning items — camera stays open for continuous stock-in.',
    bulkEmptyQueue: 'Scanned items will appear here as you scan them.',
    bulkCooldownHint: 'Duplicate scan pause: 1.8s per item',
    bulkNewItemBadge: 'New Item',
    bulkExistingBadge: 'In Stock',
    bulkNamePlaceholder: 'Enter item name',
    bulkCostPlaceholder: 'Buy ₹',
    bulkQtyLabel: 'Qty',
    bulkSummary: (items, units) => `${items} ${items === 1 ? 'item' : 'items'} • ${units} total ${units === 1 ? 'unit' : 'units'}`,
    bulkSaveAll: 'Save All to Stock',
    bulkSaving: 'Saving…',
    bulkNeedNames: 'Please enter a name for every new item before saving.',
    bulkSavedToast: (items, units) => `Saved ${items} ${items === 1 ? 'item' : 'items'} (${units} total units) to stock.`,
    bulkAddedOne: (label) => `Scanned: ${label}`,
    bulkIncremented: (label, qty) => `${label} — Qty ${qty}`,
    scanLabelBtn: 'Scan Label (Mfg & Expiry Date)',
    scanningLabel: 'Reading label with AI…',
    labelReadError: "Couldn't read label clearly — try a closer photo or enter manually.",
    labelDetectedSummary: (details) => `Detected: ${details} — please verify before saving`,
    labelKeptExisting: (details) => `Also read (${details}) — kept your entered value(s).`,
    labelApplyOverwrite: 'Use detected',
    labelKeepMine: 'Keep mine',
    labelFieldMrp: 'MRP',
    labelFieldMfg: 'Mfg',
    labelFieldExpiry: 'Expiry',
    labelFieldName: 'Name',
    moreDetailsOptional: 'More Details (Optional)',
    pauseScan: 'Pause Scan',
    resumeScan: 'Resume Scan',
    scanPausedOverlay: 'Scanning paused — tap Resume Scan to continue',
    alignBarcodeHint: 'Align barcode inside the box.',
    selectCamera: 'Select Camera',
    voiceStart: 'Speak command',
    voiceStop: 'Stop listening',
    voiceListening: 'Listening…',
    voiceUnsupported: 'Voice typing is not supported in this browser.',
    voiceError: 'Could not access microphone. Please allow mic permission.',
    confirmDeleteBtn: 'Confirm Delete',
    cancelActionBtn: 'Cancel',
    deleteConfirmPrompt: (name) => `Delete "${name}" from your store inventory?`,
    itemDeletedNote: (name) => `Deleted "${name}" from inventory.`,
    itemAddedNote: (name) => `Added "${name}" to inventory.`,
    itemUpdatedNote: (name) => `Updated "${name}" in inventory.`,
    addStockPlusBtn: 'Add Stock (+)',
    quickAddSaveBtn: 'Quick Add & Save to Store',
    quickSavingBtn: 'Saving to Store…',
    newBarcodeReadyHint: 'New item — confirm Price, Qty & Expiry Date below and save in one tap.',
    addedDateAutoNote: 'Added / Mfg Date pre-filled with today — change if printed differently on pack.',
    stockAddedToast: (name, delta, nextQty) => `Added +${delta} stock to ${name} (now ${nextQty}).`,
    mfgLabelShort: 'Mfg Date',
    expiryLabelShort: 'Expiry Date',
    sellingLabelShort: 'Selling',
    purchaseLabelShort: 'Purchase',
    qtyLabelShort: 'Qty',
    checkingStore: 'Checking your store database…',
    scanTypeAuto: 'Auto',
    scanTypeQr: 'QR Code',
    scanTypeBarcode: 'Barcode',
    pointAtQr: 'Point your camera at a QR code inside the square',
    pointAtBarcode: 'Align barcode horizontally inside the box',
    retryCamera: 'Try Live Camera',
    snapPhotoBtn: 'Snap Photo',
    importAlbumBtn: 'Upload Image',
    enterBarcodeManually: 'Enter Barcode Manually',
    cameraUnavailableShort: 'Live camera is blocked in this view. Snap a photo or upload an image — barcode & AI detection work directly.',
    uploadImageBtn: 'Upload Image',
    openInNewTab: 'Open in New Tab for Live Camera',
    detectedLabel: 'Detected',
    uploadOrTakePhotoInstead: 'Upload / Take Photo Instead',
  },
  te: {
    scanButton: 'బార్‌కోడ్ / QR స్కాన్ (వస్తువు గుర్తింపు)',
    scanShort: 'స్కాన్',
    bulkScanButton: 'బల్క్ స్కాన్ మోడ్',
    modalTitleSingle: 'బార్‌కోడ్ లేదా QR కోడ్ స్కాన్ చేయండి',
    modalTitleBulk: 'బల్క్ స్కాన్ మోడ్ — స్టాక్ జోడింపు',
    closeManual: 'మూసివేయి / చేతితో రాయండి',
    switchCamera: 'కెమెరా మార్చు',
    torchOn: 'ఫ్లాష్ ఆన్',
    torchOff: 'ఫ్లాష్ ఆఫ్',
    startingCamera: 'కెమెరా మొదలవుతోంది…',
    pointAtCode: 'కెమెరాను బార్‌కోడ్ లేదా QR కోడ్ వైపు చూపించండి',
    supportedFormats: 'EAN-13, EAN-8, UPC-A, Code 128 & QR సపోర్ట్ చేస్తుంది',
    manualFallbackLabel: 'లేదా బార్‌కోడ్ చేతితో టైప్ చేయండి',
    manualFallbackPlaceholder: 'ఉదా: 8901234567890',
    useCodeBtn: 'కోడ్ వాడు',
    errPermission: 'కెమెరా అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి లేదా కింద "ఫోటో తీయండి / బార్‌కోడ్ అప్‌లోడ్" వాడండి.',
    errBlocked: 'ఈ స్క్రీన్‌లో కెమెరా బ్లాక్ చేయబడింది. "ఫోటో తీయండి / బార్‌కోడ్ అప్‌లోడ్" వాడండి లేదా చేతితో కోడ్ రాయండి.',
    errNoCamera: 'ఈ పరికరంలో కెమెరా కనిపించలేదు. ఫోటో తీయండి, అప్‌లోడ్ చేయండి లేదా చేతితో నమోదు చేయండి.',
    errUnsupported: 'ఈ బ్రౌజర్‌లో లైవ్ కెమెరా స్కానింగ్ సపోర్ట్ చేయదు. "ఫోటో తీయండి / బార్‌కోడ్ అప్‌లోడ్" వాడండి.',
    errGeneric: 'కెమెరా ప్రారంభించలేకపోయాము. "ఫోటో తీయండి / బార్‌కోడ్ అప్‌లోడ్" వాడండి లేదా చేతితో నమోదు చేయండి.',
    uploadBarcodePhoto: 'ఫోటో తీయండి / బార్‌కోడ్ అప్‌లోడ్',
    decodingPhoto: 'ఫోటో నుండి బార్‌కోడ్ చదువుతోంది…',
    photoDecodeError: 'ఆ ఫోటోలో స్పష్టమైన బార్‌కోడ్ లేదా QR కోడ్ కనిపించలేదు. మళ్లీ స్పష్టమైన ఫోటో తీయండి లేదా చేతితో రాయండి.',
    fetchDetailsBtn: 'వివరాలు తీసుకురా',
    lookingUp: 'వస్తువు వివరాలు వెతుకుతోంది…',
    autoFilledOff: 'Open Food Facts నుండి పేరు నింపబడింది',
    foundWithName: (name) => `దొరికింది: ${name} — దయచేసి ధర, సంఖ్య & గడువు తేదీ నమోదు చేయండి`,
    notFoundOnline: 'ఆన్‌లైన్‌లో దొరకలేదు — దయచేసి వస్తువు పేరు చేతితో టైప్ చేయండి.',
    networkError: 'నెట్‌వర్క్ లోపం — చేతితో నమోదు చేయండి',
    manualBatchNote: 'సాధారణ బార్‌కోడ్‌లలో వస్తువు పేరు & ఫోటో మాత్రమే ఉంటాయి. దయచేసి కొనుగోలు/అమ్మకపు ధర, సంఖ్య మరియు గడువు తేదీ చేతితో నమోదు చేయండి.',
    scanHelperTip: 'ఫోన్ కెమెరాతో స్కాన్ చేయడానికి స్కాన్ ఐకాన్ నొక్కండి, USB స్కానర్ కనెక్ట్ చేయండి లేదా బార్‌కోడ్ చేతితో రాయండి.',
    itemAddedToast: 'వస్తువు ఇన్వెంటరీలో జోడించబడింది',
    mfgDateOptional: 'తయారీ తేదీ / Mfg Date (ఐచ్ఛికం)',
    alreadyExistsTitle: 'ఈ వస్తువు ఇప్పటికే మీ స్టోర్‌లో ఉంది',
    alreadyExistsBody: 'ఈ బార్‌కోడ్ ఇప్పటికే సేవ్ అయి ఉంది:',
    openToEdit: 'మార్చు',
    updateStockBtn: 'స్టాక్ అప్‌డేట్',
    dismiss: 'వదిలేయి',
    saleAddedToast: 'బిల్‌లో జోడించబడింది:',
    saleOutOfStock: 'స్టాక్ అయిపోయింది.',
    saleLimitReached: 'అందుబాటులో ఉన్న పూర్తి స్టాక్ ఇప్పటికే బిల్‌లో ఉంది:',
    saleNotFoundTitle: 'వస్తువు దొరకలేదు — ముందుగా ఇన్వెంటరీలో జోడించండి',
    saleNotFoundBody: 'ఈ బార్‌కోడ్‌కు సరిపోయే వస్తువు లేదు:',
    addToInventoryBtn: 'వస్తువు జోడించు',
    bulkSubtitle: 'వస్తువులను వరుసగా స్కాన్ చేయండి — కెమెరా తెరిచే ఉంటుంది.',
    bulkEmptyQueue: 'మీరు స్కాన్ చేసిన వస్తువులు ఇక్కడ కనిపిస్తాయి.',
    bulkCooldownHint: 'ఒకే వస్తువు మళ్లీ లెక్కించకుండా 1.8సె విరామం',
    bulkNewItemBadge: 'కొత్త వస్తువు',
    bulkExistingBadge: 'స్టాక్‌లో ఉంది',
    bulkNamePlaceholder: 'వస్తువు పేరు రాయండి',
    bulkCostPlaceholder: 'కొనుగోలు ₹',
    bulkQtyLabel: 'సంఖ్య',
    bulkSummary: (items, units) => `${items} వస్తువులు • మొత్తం ${units} యూనిట్లు`,
    bulkSaveAll: 'అన్నీ స్టాక్‌లో సేవ్ చేయి',
    bulkSaving: 'సేవ్ అవుతోంది…',
    bulkNeedNames: 'సేవ్ చేసే ముందు ప్రతి కొత్త వస్తువుకు పేరు రాయండి.',
    bulkSavedToast: (items, units) => `${items} వస్తువులు (మొత్తం ${units} యూనిట్లు) స్టాక్‌లో సేవ్ అయ్యాయి.`,
    bulkAddedOne: (label) => `స్కాన్ అయింది: ${label}`,
    bulkIncremented: (label, qty) => `${label} — సంఖ్య ${qty}`,
    scanLabelBtn: 'లేబుల్ స్కాన్ (తయారీ & గడువు తేదీ)',
    scanningLabel: 'AI తో లేబుల్ చదువుతోంది…',
    labelReadError: 'లేబుల్ స్పష్టంగా చదవలేకపోయాము — దగ్గరగా ఫోటో తీయండి లేదా చేతితో నమోదు చేయండి.',
    labelDetectedSummary: (details) => `గుర్తించినవి: ${details} — సేవ్ చేసే ముందు సరిచూడండి`,
    labelKeptExisting: (details) => `అదనంగా గుర్తించినవి (${details}) — మీరు నమోదు చేసిన విలువలు అలాగే ఉంచాము.`,
    labelApplyOverwrite: 'కొత్తవి వాడు',
    labelKeepMine: 'నావి ఉంచు',
    labelFieldMrp: 'MRP',
    labelFieldMfg: 'తయారీ',
    labelFieldExpiry: 'గడువు',
    labelFieldName: 'పేరు',
    moreDetailsOptional: 'మరిన్ని వివరాలు (ఐచ్ఛికం)',
    pauseScan: 'స్కాన్ ఆపు',
    resumeScan: 'స్కాన్ కొనసాగించు',
    scanPausedOverlay: 'స్కానింగ్ ఆగింది — కొనసాగించడానికి "స్కాన్ కొనసాగించు" నొక్కండి',
    alignBarcodeHint: 'బార్‌కోడ్‌ను బాక్స్ లోపల సరిగ్గా ఉంచండి.',
    selectCamera: 'కెమెరా ఎంచుకోండి',
    voiceStart: 'మాట్లాడి చెప్పండి',
    voiceStop: 'వినడం ఆపు',
    voiceListening: 'వింటోంది…',
    voiceUnsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ టైపింగ్ సపోర్ట్ చేయదు.',
    voiceError: 'మైక్రోఫోన్ అనుమతి దొరకలేదు. దయచేసి మైక్ అనుమతి ఇవ్వండి.',
    confirmDeleteBtn: 'తొలగించడాన్ని నిర్ధారించు',
    cancelActionBtn: 'రద్దు',
    deleteConfirmPrompt: (name) => `"${name}" ను మీ స్టోర్ ఇన్వెంటరీ నుండి తొలగించాలా?`,
    itemDeletedNote: (name) => `"${name}" ఇన్వెంటరీ నుండి తొలగించబడింది.`,
    itemAddedNote: (name) => `"${name}" ఇన్వెంటరీలో జోడించబడింది.`,
    itemUpdatedNote: (name) => `"${name}" ఇన్వెంటరీలో అప్‌డేట్ చేయబడింది.`,
    addStockPlusBtn: 'స్టాక్ జోడించు (+)',
    quickAddSaveBtn: 'త్వరగా జోడించి స్టోర్‌లో సేవ్ చేయి',
    quickSavingBtn: 'స్టోర్‌లో సేవ్ అవుతోంది…',
    newBarcodeReadyHint: 'కొత్త వస్తువు — కింద ధర, సంఖ్య & గడువు తేదీ సరిచూసి ఒకే ట్యాప్‌లో సేవ్ చేయండి.',
    addedDateAutoNote: 'తయారీ/చేర్చిన తేదీ నేటికి నింపబడింది — ప్యాక్‌పై వేరేగా ఉంటే మార్చండి.',
    stockAddedToast: (name, delta, nextQty) => `${name} కి +${delta} స్టాక్ జోడించబడింది (మొత్తం ${nextQty}).`,
    mfgLabelShort: 'తయారీ తేదీ',
    expiryLabelShort: 'గడువు తేదీ',
    sellingLabelShort: 'అమ్మకం',
    purchaseLabelShort: 'కొనుగోలు',
    qtyLabelShort: 'స్టాక్',
    checkingStore: 'మీ స్టోర్ డేటాబేస్ చూస్తోంది…',
    scanTypeAuto: 'ఆటో',
    scanTypeQr: 'QR కోడ్',
    scanTypeBarcode: 'బార్‌కోడ్',
    pointAtQr: 'QR కోడ్‌ను చతురస్రం లోపల చూపించండి',
    pointAtBarcode: 'బార్‌కోడ్‌ను బాక్స్ లోపల అడ్డంగా ఉంచండి',
    retryCamera: 'లైవ్ కెమెరా ప్రయత్నించు',
    snapPhotoBtn: 'ఫోటో తీయి',
    importAlbumBtn: 'చిత్రం అప్‌లోడ్',
    enterBarcodeManually: 'బార్‌కోడ్ చేతితో నమోదు చేయండి',
    cameraUnavailableShort: 'ఈ స్క్రీన్‌లో లైవ్ కెమెరా అందుబాటులో లేదు. ఫోటో తీయండి లేదా చిత్రం అప్‌లోడ్ చేయండి.',
    uploadImageBtn: 'చిత్రం అప్‌లోడ్',
    openInNewTab: 'లైవ్ కెమెరా కోసం కొత్త ట్యాబ్‌లో తెరవండి',
    detectedLabel: 'గుర్తించబడింది',
    uploadOrTakePhotoInstead: 'బదులుగా ఫోటో అప్‌లోడ్ / తీయండి',
  },
  hi: {
    scanButton: 'बारकोड / QR स्कैन (सामान पहचानें)',
    scanShort: 'स्कैन',
    bulkScanButton: 'बल्क स्कैन मोड',
    modalTitleSingle: 'बारकोड या QR कोड स्कैन करें',
    modalTitleBulk: 'बल्क स्कैन मोड — स्टॉक जोड़ें',
    closeManual: 'बंद करें / खुद भरें',
    switchCamera: 'कैमरा बदलें',
    torchOn: 'फ़्लैश चालू',
    torchOff: 'फ़्लैश बंद',
    startingCamera: 'कैमरा शुरू हो रहा है…',
    pointAtCode: 'कैमरे को बारकोड या QR कोड के सामने रखें',
    supportedFormats: 'EAN-13, EAN-8, UPC-A, Code 128 और QR सपोर्ट करता है',
    manualFallbackLabel: 'या बारकोड हाथ से लिखें',
    manualFallbackPlaceholder: 'उदा: 8901234567890',
    useCodeBtn: 'कोड लगाएं',
    errPermission: 'कैमरा अनुमति नहीं मिली। ब्राउज़र सेटिंग में कैमरा अनुमति दें या नीचे "फोटो लें / बारकोड अपलोड करें" का उपयोग करें।',
    errBlocked: 'इस व्यू में कैमरा ब्लॉक है। "फोटो लें / बारकोड अपलोड करें" का उपयोग करें या कोड खुद भरें।',
    errNoCamera: 'इस डिवाइस में कैमरा नहीं मिला। फोटो लें, अपलोड करें या जानकारी खुद भरें।',
    errUnsupported: 'इस ब्राउज़र में लाइव कैमरा स्कैनिंग उपलब्ध नहीं है। "फोटो लें / बारकोड अपलोड करें" का उपयोग करें।',
    errGeneric: 'कैमरा शुरू नहीं हो सका। "फोटो लें / बारकोड अपलोड करें" का उपयोग करें या खुद भरें।',
    uploadBarcodePhoto: 'फोटो लें / बारकोड अपलोड करें',
    decodingPhoto: 'फोटो से बारकोड पढ़ा जा रहा है…',
    photoDecodeError: 'इस फोटो में बारकोड या QR कोड साफ नहीं मिला। साफ नज़दीकी फोटो अपलोड करें या कोड खुद लिखें।',
    fetchDetailsBtn: 'विवरण लाएं',
    lookingUp: 'उत्पाद विवरण खोज रहे हैं…',
    autoFilledOff: 'Open Food Facts से नाम भर दिया गया',
    foundWithName: (name) => `मिला: ${name} — कृपया कीमत, मात्रा और एक्सपायरी तिथि भरें`,
    notFoundOnline: 'ऑनलाइन नहीं मिला — कृपया उत्पाद का नाम खुद लिखें।',
    networkError: 'नेटवर्क त्रुटि — खुद भरें',
    manualBatchNote: 'सामान्य बारकोड में सिर्फ़ उत्पाद का नाम और फोटो होती है। कृपया खरीद/बिक्री कीमत, मात्रा और एक्सपायरी तिथि खुद भरें।',
    scanHelperTip: 'फ़ोन कैमरे से स्कैन करने के लिए स्कैन आइकन दबाएं, USB स्कैनर जोड़ें, या बारकोड खुद लिखें।',
    itemAddedToast: 'सामान इन्वेंटरी में जुड़ गया',
    mfgDateOptional: 'निर्माण तिथि / Mfg Date (वैकल्पिक)',
    alreadyExistsTitle: 'यह सामान पहले से आपकी दुकान में है',
    alreadyExistsBody: 'यह बारकोड पहले से सेव है:',
    openToEdit: 'एडिट करें',
    updateStockBtn: 'स्टॉक अपडेट',
    dismiss: 'छोड़ें',
    saleAddedToast: 'बिल में जोड़ा गया:',
    saleOutOfStock: 'स्टॉक खत्म है।',
    saleLimitReached: 'उपलब्ध पूरा स्टॉक पहले से बिल में है:',
    saleNotFoundTitle: 'सामान नहीं मिला — पहले इन्वेंटरी में जोड़ें',
    saleNotFoundBody: 'इस बारकोड से कोई सामान नहीं मिला:',
    addToInventoryBtn: 'सामान जोड़ें',
    bulkSubtitle: 'एक के बाद एक स्कैन करें — कैमरा खुला रहेगा।',
    bulkEmptyQueue: 'स्कैन किए गए सामान यहाँ दिखाई देंगे।',
    bulkCooldownHint: 'डबल गिनती रोकने के लिए 1.8 सेकंड का गैप',
    bulkNewItemBadge: 'नया सामान',
    bulkExistingBadge: 'स्टॉक में है',
    bulkNamePlaceholder: 'सामान का नाम लिखें',
    bulkCostPlaceholder: 'खरीद ₹',
    bulkQtyLabel: 'मात्रा',
    bulkSummary: (items, units) => `${items} सामान • कुल ${units} यूनिट`,
    bulkSaveAll: 'सब स्टॉक में सेव करें',
    bulkSaving: 'सेव हो रहा है…',
    bulkNeedNames: 'सेव करने से पहले हर नए सामान का नाम भरें।',
    bulkSavedToast: (items, units) => `${items} सामान (कुल ${units} यूनिट) स्टॉक में सेव हो गए।`,
    bulkAddedOne: (label) => `स्कैन हुआ: ${label}`,
    bulkIncremented: (label, qty) => `${label} — मात्रा ${qty}`,
    scanLabelBtn: 'लेबल स्कैन (निर्माण और एक्सपायरी तिथि)',
    scanningLabel: 'AI से लेबल पढ़ा जा रहा है…',
    labelReadError: 'लेबल साफ नहीं पढ़ा जा सका — नज़दीकी फोटो लें या खुद भरें।',
    labelDetectedSummary: (details) => `मिला: ${details} — सेव करने से पहले जांच लें`,
    labelKeptExisting: (details) => `अतिरिक्त जानकारी (${details}) — आपके पहले से भरे मान सुरक्षित रखे गए।`,
    labelApplyOverwrite: 'स्कैन मान भरें',
    labelKeepMine: 'मेरे मान रखें',
    labelFieldMrp: 'MRP',
    labelFieldMfg: 'निर्माण',
    labelFieldExpiry: 'एक्सपायरी',
    labelFieldName: 'नाम',
    moreDetailsOptional: 'अधिक विवरण (वैकल्पिक)',
    pauseScan: 'स्कैन रोकें',
    resumeScan: 'स्कैन शुरू करें',
    scanPausedOverlay: 'स्कैनिंग रुकी है — जारी रखने के लिए "स्कैन शुरू करें" दबाएं',
    alignBarcodeHint: 'बारकोड को बॉक्स के अंदर सीधा रखें।',
    selectCamera: 'कैमरा चुनें',
    voiceStart: 'बोलकर लिखें',
    voiceStop: 'सुनना बंद करें',
    voiceListening: 'सुन रहे हैं…',
    voiceUnsupported: 'इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है।',
    voiceError: 'माइक्रोफ़ोन अनुमति नहीं मिली। कृपया माइक अनुमति दें।',
    confirmDeleteBtn: 'हटाना पक्का करें',
    cancelActionBtn: 'रद्द करें',
    deleteConfirmPrompt: (name) => `क्या "${name}" को अपनी दुकान की इन्वेंटरी से हटाएं?`,
    itemDeletedNote: (name) => `"${name}" इन्वेंटरी से हटा दिया गया।`,
    itemAddedNote: (name) => `"${name}" इन्वेंटरी में जोड़ दिया गया।`,
    itemUpdatedNote: (name) => `"${name}" इन्वेंटरी में अपडेट कर दिया गया।`,
    addStockPlusBtn: 'स्टॉक जोड़ें (+)',
    quickAddSaveBtn: 'जल्दी जोड़ें और स्टोर में सेव करें',
    quickSavingBtn: 'स्टोर में सेव हो रहा है…',
    newBarcodeReadyHint: 'नया सामान — नीचे कीमत, मात्रा और एक्सपायरी तिथि जांचकर एक टैप में सेव करें।',
    addedDateAutoNote: 'जोड़ने/निर्माण तिथि आज की भरी गई है — पैक पर अलग हो तो बदलें।',
    stockAddedToast: (name, delta, nextQty) => `${name} में +${delta} स्टॉक जोड़ा गया (अब ${nextQty})।`,
    mfgLabelShort: 'निर्माण तिथि',
    expiryLabelShort: 'एक्सपायरी तिथि',
    sellingLabelShort: 'बिक्री',
    purchaseLabelShort: 'खरीद',
    qtyLabelShort: 'स्टॉक',
    checkingStore: 'आपके स्टोर डेटाबेस में देख रहे हैं…',
    scanTypeAuto: 'ऑटो',
    scanTypeQr: 'QR कोड',
    scanTypeBarcode: 'बारकोड',
    pointAtQr: 'QR कोड को चौकोर बॉक्स के अंदर रखें',
    pointAtBarcode: 'बारकोड को बॉक्स के अंदर सीधा रखें',
    retryCamera: 'लाइव कैमरा आज़माएं',
    snapPhotoBtn: 'फोटो खींचें',
    importAlbumBtn: 'इमेज अपलोड करें',
    enterBarcodeManually: 'बारकोड हाथ से दर्ज करें',
    cameraUnavailableShort: 'इस व्यू में लाइव कैमरा उपलब्ध नहीं है। फोटो खींचें या इमेज अपलोड करें।',
    uploadImageBtn: 'इमेज अपलोड करें',
    openInNewTab: 'लाइव कैमरे के लिए नए टैब में खोलें',
    detectedLabel: 'मिला',
    uploadOrTakePhotoInstead: 'इसके बजाय फोटो अपलोड / लें',
  },
};
