import { AppLanguage } from '../types/shop';

export interface UdhaarPhotoStrings {
  addPhoto: string;
  changePhoto: string;
  removePhoto: string;
  optional: string;
  modalTitle: string;
  guideHint: string;
  snapPhoto: string;
  switchCamera: string;
  retakeSnap: string;
  chooseFromGallery: string;
  checkingFace: string;
  verified: string;
  notHuman: string;
  verifyFailed: string;
  startingCamera: string;
  retryCamera: string;
  openInNewTab: string;
  cameraUnavailableTitle: string;
  errPermission: string;
  errBlocked: string;
  errNoCamera: string;
  errUnsupported: string;
  errGeneric: string;
  close: string;
  cancel: string;
  rearCameraLabel: string;
  frontCameraLabel: string;
}

export const UDHAAR_PHOTO_I18N: Record<AppLanguage, UdhaarPhotoStrings> = {
  en: {
    addPhoto: 'Add Photo',
    changePhoto: 'Change Photo',
    removePhoto: 'Remove',
    optional: 'Customer Photo (real human only, optional)',
    modalTitle: 'Take Customer Photo',
    guideHint: "Center customer's face & tap Snap",
    snapPhoto: 'Snap Photo',
    switchCamera: 'Switch Camera',
    retakeSnap: 'Retake Snap',
    chooseFromGallery: 'Choose from Gallery',
    checkingFace: 'Checking face...',
    verified: 'Human photo verified',
    notHuman:
      'Please capture a clear photo of a real person (products, objects, animals, or blurry shots are not allowed).',
    verifyFailed: 'Could not verify photo right now. Please try again.',
    startingCamera: 'Starting camera…',
    retryCamera: 'Try Live Camera',
    openInNewTab: 'Open in New Tab for Live Camera',
    cameraUnavailableTitle: 'Live camera unavailable',
    errPermission:
      'Camera permission was denied. Allow camera access in browser settings or choose a photo from gallery below.',
    errBlocked:
      'Camera access is blocked in this preview frame. Choose a photo from gallery or open the app in a new tab for live camera.',
    errNoCamera:
      'No camera was detected on this device. Choose a photo from gallery below.',
    errUnsupported:
      'Live camera capture is not supported in this browser. Choose a photo from gallery below.',
    errGeneric:
      'Could not start the camera right now. Try again or choose a photo from gallery.',
    close: 'Close',
    cancel: 'Cancel',
    rearCameraLabel: 'Rear',
    frontCameraLabel: 'Front',
  },
  te: {
    addPhoto: 'ఫోటో జోడించు',
    changePhoto: 'ఫోటో మార్చు',
    removePhoto: 'తీసివేయి',
    optional: 'కస్టమర్ ఫోటో (మనిషి ఫోటో మాత్రమే, ఐచ్ఛికం)',
    modalTitle: 'కస్టమర్ ఫోటో తీయండి',
    guideHint: 'కస్టమర్ ముఖాన్ని వృత్తం మధ్యలో ఉంచి ఫోటో తీయండి',
    snapPhoto: 'ఫోటో తీయండి',
    switchCamera: 'కెమెరా మార్చు',
    retakeSnap: 'మళ్ళీ ఫోటో తీయండి',
    chooseFromGallery: 'గ్యాలరీ నుండి ఎంచుకోండి',
    checkingFace: 'ముఖాన్ని తనిఖీ చేస్తోంది...',
    verified: 'మనిషి ఫోటో నిర్ధారించబడింది',
    notHuman:
      'దయచేసి స్పష్టమైన మనిషి ఫోటోను మాత్రమే తీయండి (వస్తువులు, జంతువులు లేదా మసక ఫోటోలు అనుమతించబడవు).',
    verifyFailed: 'ఫోటోను తనిఖీ చేయలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.',
    startingCamera: 'కెమెరా మొదలవుతోంది…',
    retryCamera: 'లైవ్ కెమెరా ప్రయత్నించు',
    openInNewTab: 'లైవ్ కెమెరా కోసం కొత్త ట్యాబ్‌లో తెరవండి',
    cameraUnavailableTitle: 'లైవ్ కెమెరా అందుబాటులో లేదు',
    errPermission:
      'కెమెరా అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి లేదా కింద గ్యాలరీ నుండి ఎంచుకోండి.',
    errBlocked:
      'ఈ ప్రివ్యూ స్క్రీన్‌లో కెమెరా బ్లాక్ చేయబడింది. గ్యాలరీ నుండి ఫోటో ఎంచుకోండి లేదా కొత్త ట్యాబ్‌లో తెరవండి.',
    errNoCamera:
      'ఈ పరికరంలో కెమెరా కనిపించలేదు. గ్యాలరీ నుండి ఫోటో ఎంచుకోండి.',
    errUnsupported:
      'ఈ బ్రౌజర్‌లో లైవ్ కెమెరా సపోర్ట్ చేయదు. గ్యాలరీ నుండి ఫోటో ఎంచుకోండి.',
    errGeneric:
      'కెమెరా ప్రారంభించలేకపోయాము. మళ్ళీ ప్రయత్నించండి లేదా గ్యాలరీ నుండి ఎంచుకోండి.',
    close: 'మూసివేయి',
    cancel: 'రద్దు',
    rearCameraLabel: 'వెనుక',
    frontCameraLabel: 'ముందు',
  },
  hi: {
    addPhoto: 'फोटो जोड़ें',
    changePhoto: 'फोटो बदलें',
    removePhoto: 'हटाएं',
    optional: 'ग्राहक फोटो (केवल व्यक्ति की फोटो, वैकल्पिक)',
    modalTitle: 'ग्राहक की फोटो लें',
    guideHint: 'ग्राहक का चेहरा गोले के बीच रखें और फोटो लें',
    snapPhoto: 'फोटो लें',
    switchCamera: 'कैमरा बदलें',
    retakeSnap: 'दोबारा फोटो लें',
    chooseFromGallery: 'गैलरी से चुनें',
    checkingFace: 'चेहरे की जाँच हो रही है...',
    verified: 'व्यक्ति की फोटो सत्यापित',
    notHuman:
      'कृपया केवल किसी असली व्यक्ति की साफ़ फोटो लें (सामान, जानवर या धुंधली फोटो स्वीकार नहीं हैं)।',
    verifyFailed: 'फोटो सत्यापित नहीं हो सकी। कृपया फिर से प्रयास करें।',
    startingCamera: 'कैमरा शुरू हो रहा है…',
    retryCamera: 'लाइव कैमरा आज़माएं',
    openInNewTab: 'लाइव कैमरे के लिए नए टैब में खोलें',
    cameraUnavailableTitle: 'लाइव कैमरा उपलब्ध नहीं है',
    errPermission:
      'कैमरा अनुमति नहीं मिली। ब्राउज़र सेटिंग में अनुमति दें या नीचे गैलरी से फोटो चुनें।',
    errBlocked:
      'इस प्रीव्यू फ्रेम में कैमरा ब्लॉक है। गैलरी से फोटो चुनें या नए टैब में खोलें।',
    errNoCamera:
      'इस डिवाइस में कैमरा नहीं मिला। नीचे गैलरी से फोटो चुनें।',
    errUnsupported:
      'इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। नीचे गैलरी से फोटो चुनें।',
    errGeneric:
      'कैमरा शुरू नहीं हो सका। फिर से प्रयास करें या गैलरी से फोटो चुनें।',
    close: 'बंद करें',
    cancel: 'रद्द करें',
    rearCameraLabel: 'पीछे',
    frontCameraLabel: 'आगे',
  },
};
