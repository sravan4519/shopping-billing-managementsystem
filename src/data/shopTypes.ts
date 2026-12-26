import { AppLanguage, ShopTypeId } from '../types/shop';

export interface ShopTypeDefinition {
  id: ShopTypeId;
  label: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
  keywords: string[];
  categories: string[];
  defaultUnit: string;
  defaultThreshold: number;
  tracksExpiry: boolean;
  suggestions: Record<AppLanguage, string[]>;
}

export const SHOP_TYPES: ShopTypeDefinition[] = [
  {
    id: 'grocery',
    label: {
      en: 'Kirana & Groceries',
      te: 'కిరాణా & సరుకులు',
      hi: 'किराना और ग्रोसरी',
    },
    description: {
      en: 'Grains, oil, spices & daily essentials',
      te: 'ధాన్యాలు, నూనె, మసాలాలు & రోజువారీ సరుకులు',
      hi: 'अनाज, तेल, मसाले और रोज़मर्रा का सामान',
    },
    keywords: ['kirana', 'grocery', 'groceries', 'provision', 'ration', 'grains', 'rice', 'dal', 'oil', 'spices', 'general', 'store', 'కిరాణా', 'సరుకులు', 'किराना', 'राशन'],
    categories: ['Grains & Rice', 'Pulses & Dal', 'Cooking Oil', 'Spices', 'Flour & Atta', 'Sugar & Salt', 'Tea & Coffee', 'Household'],
    defaultUnit: 'kg',
    defaultThreshold: 10,
    tracksExpiry: true,
    suggestions: {
      en: ['Rice (1 kg / 25 kg bag)', 'Sunflower Oil (1 L)', 'Toor Dal (1 kg)', 'Wheat Atta (5 kg)'],
      te: ['బియ్యం (1 kg / బస్తా)', 'వంట నూనె (1 L)', 'కందిపప్పు (1 kg)', 'గోధుమ పిండి (5 kg)'],
      hi: ['चावल (1 kg / बोरी)', 'सरसों / सूरजमुखी तेल (1 L)', 'अरहर दाल (1 kg)', 'आटा (5 kg)'],
    },
  },
  {
    id: 'supermarket',
    label: {
      en: 'Supermarket',
      te: 'సూపర్ మార్కెట్',
      hi: 'सुपरमार्केट',
    },
    description: {
      en: 'Packaged goods, dairy, snacks & home care',
      te: 'ప్యాకేజ్డ్ సరుకులు, డైరీ, స్నాక్స్ & హోమ్ కేర్',
      hi: 'पैक्ड सामान, डेयरी, स्नैक्स और होम केयर',
    },
    keywords: ['supermarket', 'mart', 'hypermarket', 'mini mart', 'departmental', 'kirana', 'groceries', 'fmcg', 'సూపర్ మార్కెట్', 'మార్ట్', 'सुपरमार्केट', 'मार्ट'],
    categories: ['Groceries', 'Dairy', 'Beverages', 'Snacks', 'Personal Care', 'Household', 'Frozen & Chilled'],
    defaultUnit: 'pack',
    defaultThreshold: 10,
    tracksExpiry: true,
    suggestions: {
      en: ['Milk Packets', 'Biscuits & Cookies', 'Bath Soap', 'Laundry Detergent'],
      te: ['పాల ప్యాకెట్లు', 'బిస్కెట్లు', 'సబ్బులు', 'డిటర్జెంట్'],
      hi: ['दूध के पैकेट', 'बिस्किट', 'नहाने का साबुन', 'डिटर्जेंट'],
    },
  },
  {
    id: 'beverages',
    label: {
      en: 'Cool Drinks & Beverages',
      te: 'కూల్ డ్రింక్స్ & పానీయాలు',
      hi: 'कोल्ड ड्रिंक्स और पेय',
    },
    description: {
      en: 'Soft drinks, juices, water cans & energy drinks',
      te: 'కూల్ డ్రింక్స్, జ్యూసులు, నీటి క్యాన్లు & సోడా',
      hi: 'सॉफ्ट ड्रिंक, जूस, पानी के कैन और सोडा',
    },
    keywords: ['cool drinks', 'cold drink', 'beverages', 'soda', 'juice', 'soft drink', 'water can', 'lassi', 'milkshake', 'drinks', 'కూల్ డ్రింక్స్', 'జ్యూస్', 'సోడా', 'कोल्ड ड्रिंक', 'जूस', 'सोडा'],
    categories: ['Soft Drinks', 'Juices', 'Mineral Water', 'Energy Drinks', 'Soda & Mixers', 'Ice Cream', 'Snacks'],
    defaultUnit: 'bottle',
    defaultThreshold: 12,
    tracksExpiry: true,
    suggestions: {
      en: ['Soft Drink Bottle (750 ml)', 'Mineral Water (1 L)', 'Mango Juice Pack', 'Water Can (20 L)'],
      te: ['కూల్ డ్రింక్ బాటిల్ (750 ml)', 'మినరల్ వాటర్ (1 L)', 'మ్యాంగో జ్యూస్', 'వాటర్ క్యాన్ (20 L)'],
      hi: ['कोल्ड ड्रिंक बोतल (750 ml)', 'मिनरल वाटर (1 L)', 'मैंगो जूस', 'पानी का कैन (20 L)'],
    },
  },
  {
    id: 'bakery',
    label: {
      en: 'Bakery & Confectionery',
      te: 'బేకరీ & కేకులు',
      hi: 'बेकरी और केक शॉप',
    },
    description: {
      en: 'Bread, cakes, biscuits, puffs & chocolates',
      te: 'బ్రెడ్, కేకులు, బిస్కెట్లు & పఫ్స్',
      hi: 'ब्रेड, केक, बिस्किट और पेस्ट्री',
    },
    keywords: ['bakery', 'cake', 'bread', 'pastry', 'puff', 'biscuit', 'sweet', 'confectionery', 'chocolate', 'బేకరీ', 'కేక్', 'బ్రెడ్', 'बेकरी', 'केक', 'ब्रेड', 'मिठाई'],
    categories: ['Bread & Buns', 'Cakes & Pastries', 'Puffs & Savory', 'Cookies & Rusk', 'Chocolates', 'Beverages'],
    defaultUnit: 'pack',
    defaultThreshold: 6,
    tracksExpiry: true,
    suggestions: {
      en: ['Milk Bread', 'Veg Puff', 'Cream Cake', 'Butter Cookies'],
      te: ['మిల్క్ బ్రెడ్', 'వెజ్ పఫ్', 'క్రీమ్ కేక్', 'బటర్ కుకీలు'],
      hi: ['मिल्क ब्रेड', 'वेज पफ', 'क्रीम केक', 'बटर कुकीज़'],
    },
  },
  {
    id: 'dairy',
    label: {
      en: 'Dairy & Milk Parlour',
      te: 'డైరీ & పాల కేంద్రం',
      hi: 'डेयरी और दूध की दुकान',
    },
    description: {
      en: 'Milk, curd, paneer, butter, ghee & ice cream',
      te: 'పాలు, పెరుగు, పనీర్, వెన్న, నెయ్యి & ఐస్ క్రీమ్',
      hi: 'दूध, दही, पनीर, मक्खन, घी और आइसक्रीम',
    },
    keywords: ['dairy', 'milk', 'curd', 'paneer', 'ghee', 'butter', 'ice cream', 'lassi', 'parlour', 'పాలు', 'డైరీ', 'పెరుగు', 'పనీర్', 'डेयरी', 'दूध', 'दही', 'पनीर', 'घी'],
    categories: ['Milk', 'Curd & Buttermilk', 'Paneer & Cheese', 'Butter & Ghee', 'Ice Cream', 'Sweets'],
    defaultUnit: 'ltr',
    defaultThreshold: 8,
    tracksExpiry: true,
    suggestions: {
      en: ['Toned Milk (500 ml)', 'Fresh Curd (500 g)', 'Paneer (200 g)', 'Pure Ghee (500 ml)'],
      te: ['పాలు (500 ml)', 'పెరుగు (500 g)', 'పనీర్ (200 g)', 'నెయ్యి (500 ml)'],
      hi: ['दूध (500 ml)', 'दही (500 g)', 'पनीर (200 g)', 'देसी घी (500 ml)'],
    },
  },
  {
    id: 'salon',
    label: {
      en: 'Cutting Shop / Salon',
      te: 'కటింగ్ షాప్ / సెలూన్',
      hi: 'कटिंग शॉप / सैलून',
    },
    description: {
      en: 'Haircuts, shaving, beard trim & grooming',
      te: 'హెయిర్ కటింగ్, షేవింగ్, బియర్డ్ ట్రిమ్ & గ్రూమింగ్',
      hi: 'हेयर कटिंग, शेविंग, दाढ़ी और ग्रूमिंग',
    },
    keywords: ['cutting', 'cutting shop', 'hair', 'haircut', 'salon', 'saloon', 'barber', 'mens parlour', 'shaving', 'beard', 'grooming', 'naai', 'nai', 'trim', 'కటింగ్', 'సెలూన్', 'బార్బర్', 'హెయిర్', 'షేవింగ్', 'कटिंग', 'सैलून', 'बाल', 'नाई', 'दाढ़ी', 'बार्बर'],
    categories: ['Haircut', 'Shaving & Beard', 'Hair Color & Spa', 'Facial & Cleanup', 'Massage', 'Hair Care Products'],
    defaultUnit: 'service',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Men Haircut', 'Beard Trim / Shave', 'Head Massage', 'Hair Color'],
      te: ['హెయిర్ కటింగ్', 'షేవింగ్ / బియర్డ్', 'తల మసాజ్', 'హెయిర్ కలర్'],
      hi: ['हेयर कटिंग', 'शेविंग / दाढ़ी', 'हेड मसाज', 'हेयर कलर'],
    },
  },
  {
    id: 'beauty_parlour',
    label: {
      en: 'Beauty Parlour & Spa',
      te: 'బ్యూటీ పార్లర్ & స్పా',
      hi: 'ब्यूटी पार्लर और स्पा',
    },
    description: {
      en: 'Bridal makeup, facial, threading & skincare',
      te: 'బ్రైడల్ మేకప్, ఫేషియల్, త్రెడ్డింగ్ & స్కిన్ కేర్',
      hi: 'ब्राइडल मेकअप, फेशियल, थ्रेडिंग और स्किन केयर',
    },
    keywords: ['beauty', 'parlour', 'parlor', 'spa', 'ladies', 'makeup', 'bridal', 'facial', 'waxing', 'threading', 'mehendi', 'mehndi', 'hair spa', 'బ్యూటీ పార్లర్', 'మేకప్', 'ब्यूटी पार्लर', 'मेकअप', 'फेशियल'],
    categories: ['Threading & Waxing', 'Facials', 'Hair Services', 'Bridal & Makeup', 'Manicure & Pedicure', 'Beauty Products'],
    defaultUnit: 'service',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Eyebrow Threading', 'Fruit / Gold Facial', 'Hair Spa', 'Bridal Makeup'],
      te: ['ఐబ్రో త్రెడ్డింగ్', 'ఫేషియల్', 'హెయిర్ స్పా', 'బ్రైడల్ మేకప్'],
      hi: ['आईब्रो थ्रेडिंग', 'फेशियल', 'हेयर स्पा', 'ब्राइडल मेकअप'],
    },
  },
  {
    id: 'medical',
    label: {
      en: 'Medical / Pharmacy',
      te: 'మెడికల్ / ఫార్మసీ',
      hi: 'मेडिकल / फ़ार्मेसी',
    },
    description: {
      en: 'Medicines, syrups, first aid & wellness',
      te: 'మందులు, సిరప్‌లు, ప్రథమ చికిత్స',
      hi: 'दवाइयां, सिरप, फर्स्ट एड और हेल्थ केयर',
    },
    keywords: ['medical', 'pharmacy', 'chemist', 'medicine', 'tablets', 'drug store', 'dawa', 'apollo', 'medplus', 'health', 'ayurvedic', 'మెడికల్', 'మందులు', 'ఫార్మసీ', 'मेडिकल', 'दवाई', 'फार्मेसी', 'केमिस्ट'],
    categories: ['Tablets & Capsules', 'Syrups', 'Injections', 'First Aid', 'Baby Care', 'Ayurvedic', 'Personal Hygiene'],
    defaultUnit: 'strip',
    defaultThreshold: 15,
    tracksExpiry: true,
    suggestions: {
      en: ['Paracetamol Strips', 'Cough Syrup', 'Bandages & Cotton', 'ORS Packets'],
      te: ['పారాసిటమాల్ స్ట్రిప్స్', 'దగ్గు సిరప్', 'బ్యాండేజీలు', 'ORS ప్యాకెట్లు'],
      hi: ['पैरासिटामोल स्ट्रिप', 'खांसी की सिरप', 'पट्टी व रुई', 'ORS पैकेट'],
    },
  },
  {
    id: 'clinic',
    label: {
      en: 'Clinic / Diagnostic Lab',
      te: 'క్లినిక్ / డయాగ్నోస్టిక్ ల్యాబ్',
      hi: 'क्लीनिक / डायग्नोस्टिक लैब',
    },
    description: {
      en: 'Consultations, lab tests, checkups & care',
      te: 'కన్సల్టేషన్, ల్యాబ్ టెస్ట్‌లు & వైద్య సేవలు',
      hi: 'परामर्श, लैब टेस्ट और जांच सेवाएं',
    },
    keywords: ['clinic', 'doctor', 'hospital', 'lab', 'diagnostic', 'pathology', 'blood test', 'dental', 'eye', 'opticals', 'physio', 'క్లినిక్', 'డాక్టర్', 'ల్యాబ్', 'क्लीनिक', 'डॉक्टर', 'लैब', 'अस्पताल'],
    categories: ['Consultation', 'Blood Tests', 'Scans & X-Ray', 'Dental Services', 'Vaccination', 'Health Packages'],
    defaultUnit: 'visit',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Doctor Consultation', 'CBC Blood Test', 'Sugar / BP Check', 'Dental Cleaning'],
      te: ['డాక్టర్ కన్సల్టేషన్', 'బ్లడ్ టెస్ట్', 'షుగర్ / BP చెక్', 'డెంటల్ క్లీనింగ్'],
      hi: ['डॉक्टर परामर्श', 'ब्लड टेस्ट (CBC)', 'शुगर / BP जांच', 'डेंटल क्लीनिंग'],
    },
  },
  {
    id: 'clothing',
    label: {
      en: 'Clothing & Garments',
      te: 'బట్టల & వస్త్ర షాప్',
      hi: 'कपड़े और गारमेंट्स',
    },
    description: {
      en: 'Mens, womens, kids wear, sarees & textiles',
      te: 'పురుషులు, మహిళలు, పిల్లల దుస్తులు & చీరలు',
      hi: 'पुरुष, महिला, बच्चों के कपड़े और साड़ी',
    },
    keywords: ['clothing', 'clothes', 'garments', 'textiles', 'saree', 'sarees', 'readymade', 'dress', 'mens wear', 'womens wear', 'kids wear', 'shirt', 'jeans', 'kurti', 'బట్టలు', 'వస్త్ర', 'చీరలు', 'कपड़े', 'गारमेंट्स', 'साड़ी', 'कपड़ा'],
    categories: ['Men Wear', 'Women Wear', 'Kids Wear', 'Sarees & Ethnic', 'Innerwear', 'Accessories'],
    defaultUnit: 'pcs',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Cotton Shirts', 'Kurtis / Sarees', 'Jeans', 'Kids T-Shirts'],
      te: ['కాటన్ చొక్కాలు', 'చీరలు / కుర్తీలు', 'జీన్స్', 'పిల్లల టీ-షర్టులు'],
      hi: ['कॉटन शर्ट', 'साड़ी / कुर्ती', 'जींस', 'बच्चों की टी-शर्ट'],
    },
  },
  {
    id: 'tailoring',
    label: {
      en: 'Tailoring & Boutique',
      te: 'టైలరింగ్ & బోటిక్',
      hi: 'टेलरिंग और बुटीक',
    },
    description: {
      en: 'Stitching, alterations, blouse work & embroidery',
      te: 'కుట్టు, ఆల్టరేషన్, బ్లౌజ్ & ఎంబ్రాయిడరీ',
      hi: 'सिलाई, ऑल्टरेशन, ब्लाउज और कढ़ाई',
    },
    keywords: ['tailor', 'tailoring', 'stitching', 'boutique', 'blouse', 'alteration', 'embroidery', 'maggam', 'designer', 'sewing', 'టైలర్', 'కుట్టు', 'బోటిక్', 'బ్లౌజ్', 'टेलर', 'सिलाई', 'बुटीक', 'ब्लाउज'],
    categories: ['Blouse Stitching', 'Suit & Kurta', 'Shirt & Pant', 'Alterations', 'Embroidery / Maggam', 'Materials'],
    defaultUnit: 'pcs',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Blouse Stitching', 'Pant Alteration', 'Kurta / Suit Stitching', 'Saree Fall & Pico'],
      te: ['బ్లౌజ్ స్టిచ్చింగ్', 'ప్యాంట్ ఆల్టరేషన్', 'సూట్ కుట్టు', 'చీర ఫాల్ & పీకో'],
      hi: ['ब्लाउज सिलाई', 'पैंट ऑल्टरेशन', 'कुर्ता / सूट सिलाई', 'साड़ी फॉल व पिको'],
    },
  },
  {
    id: 'electronics',
    label: {
      en: 'Electronics & Appliances',
      te: 'ఎలక్ట్రానిక్స్ & ఉపకరణాలు',
      hi: 'इलेक्ट्रॉनिक्स और उपकरण',
    },
    description: {
      en: 'TV, fans, mixers, bulbs & home appliances',
      te: 'టీవీ, ఫ్యాన్లు, మిక్సీలు & గృహోపకరణాలు',
      hi: 'टीवी, पंखे, मिक्सर और घरेलू उपकरण',
    },
    keywords: ['electronics', 'appliance', 'tv', 'fridge', 'ac', 'fan', 'mixer', 'cooler', 'audio', 'speaker', 'gadget', 'ఎలక్ట్రానిక్స్', 'టీవీ', 'ఫ్యాన్', 'इलेक्ट्रॉनिक्स', 'टीवी', 'पंखा', 'फ्रिज'],
    categories: ['Home Appliances', 'Audio & Speakers', 'TV & Display', 'Kitchen Appliances', 'Lighting', 'Batteries'],
    defaultUnit: 'pcs',
    defaultThreshold: 4,
    tracksExpiry: false,
    suggestions: {
      en: ['LED Bulbs (9W)', 'Ceiling Fan', 'Mixer Grinder', 'AA Batteries'],
      te: ['LED బల్బులు (9W)', 'సీలింగ్ ఫ్యాన్', 'మిక్సర్ గ్రైండర్', 'AA బ్యాటరీలు'],
      hi: ['LED बल्ब (9W)', 'सीलिंग फैन', 'मिक्सर ग्राइंडर', 'AA बैटरी'],
    },
  },
  {
    id: 'mobile_repair',
    label: {
      en: 'Mobile & Repair Shop',
      te: 'మొబైల్ & రిపేర్ షాప్',
      hi: 'मोबाइल और रिपेयर शॉप',
    },
    description: {
      en: 'Phones, tempered glass, chargers & screen repair',
      te: 'ఫోన్లు, ఛార్జర్లు, కవర్లు & స్క్రీన్ రిపేర్',
      hi: 'मोबाइल, चार्जर, कवर और स्क्रीन रिपेयर',
    },
    keywords: ['mobile', 'phone', 'smartphone', 'repair', 'mobile repair', 'charger', 'tempered glass', 'screen', 'cover', 'earphones', 'sim', 'recharge', 'laptop repair', 'computer', 'మొబైల్', 'రిపేర్', 'ఛార్జర్', 'मोबाइल', 'रिपेयर', 'चार्जर', 'कंप्यूटर'],
    categories: ['Mobile Phones', 'Chargers & Cables', 'Covers & Glass', 'Earphones & Audio', 'Repair Services', 'Spare Parts'],
    defaultUnit: 'pcs',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Tempered Glass', 'USB-C Fast Charger', 'Screen Replacement', 'Back Cover'],
      te: ['టెంపర్డ్ గ్లాస్', 'USB-C ఛార్జర్', 'స్క్రీన్ రిపేర్', 'బ్యాక్ కవర్'],
      hi: ['टेम्पर्ड ग्लास', 'USB-C चार्जर', 'स्क्रीन रिपेयर', 'बैक कवर'],
    },
  },
  {
    id: 'hardware',
    label: {
      en: 'Hardware & Sanitaryware',
      te: 'హార్డ్‌వేర్ & శానిటరీ',
      hi: 'हार्डवेयर और सैनिटरीवेयर',
    },
    description: {
      en: 'Tools, pipes, locks, taps, screws & cement',
      te: 'పనిముట్లు, పైపులు, తాళాలు, నల్లాలు & నట్లు',
      hi: 'औज़ार, पाइप, ताले, नल और नट-बोल्ट',
    },
    keywords: ['hardware', 'sanitary', 'sanitaryware', 'plumbing', 'pipes', 'pvc', 'taps', 'tiles', 'cement', 'tools', 'locks', 'screws', 'building material', 'హార్డ్‌వేర్', 'పైపులు', 'శానిటరీ', 'हार्डवेयर', 'सैनिटरी', 'पाइप', 'प्लंबिंग'],
    categories: ['Hand Tools', 'Plumbing & Pipes', 'Sanitaryware', 'Locks & Hinges', 'Nails & Screws', 'Cement & Adhesives'],
    defaultUnit: 'pcs',
    defaultThreshold: 8,
    tracksExpiry: false,
    suggestions: {
      en: ['PVC Pipes', 'Screwdriver Set', 'Door Locks', 'Brass Taps'],
      te: ['PVC పైపులు', 'స్క్రూడ్రైవర్ సెట్', 'తలుపు తాళాలు', 'నల్లాలు'],
      hi: ['PVC पाइप', 'स्क्रूड्राइवर सेट', 'दरवाज़े के ताले', 'नल / टैप'],
    },
  },
  {
    id: 'electrical',
    label: {
      en: 'Electrical & Lighting',
      te: 'ఎలక్ట్రికల్ & లైటింగ్',
      hi: 'इलेक्ट्रिकल और लाइटिंग',
    },
    description: {
      en: 'Wires, switches, MCBs, LED lights & fittings',
      te: 'వైర్లు, స్విచ్‌లు, MCB, LED లైట్లు & ఫిట్టింగ్‌లు',
      hi: 'तार, स्विच, MCB, LED लाइट और फिटिंग',
    },
    keywords: ['electrical', 'electric', 'electrician', 'wire', 'wires', 'switch', 'socket', 'mcb', 'bulb', 'led', 'tube light', 'lighting', 'inverter', 'ఎలక్ట్రికల్', 'వైర్లు', 'స్విచ్', 'इलेक्ट्रिकल', 'तार', 'स्विच', 'बिजली'],
    categories: ['Wires & Cables', 'Switches & Sockets', 'LED Lights', 'MCB & Panels', 'Fans & Motors', 'Conduits & Accessories'],
    defaultUnit: 'pcs',
    defaultThreshold: 10,
    tracksExpiry: false,
    suggestions: {
      en: ['Copper Wire Coil', 'Modular Switch', 'LED Tube Light', 'MCB Breaker'],
      te: ['కాపర్ వైర్ కాయిల్', 'మోడ్యులర్ స్విచ్', 'LED ట్యూబ్ లైట్', 'MCB బ్రేకర్'],
      hi: ['कॉपर वायर कॉइल', 'मॉड्यूलर स्विच', 'LED ट्यूब लाइट', 'MCB ब्रेकर'],
    },
  },
  {
    id: 'paints',
    label: {
      en: 'Paints & Interiors',
      te: 'పెయింట్స్ & ఇంటీరియర్స్',
      hi: 'पेंट्स और इंटीरियर',
    },
    description: {
      en: 'Wall paints, putty, brushes, primers & ply',
      te: 'వాల్ పెయింట్స్, పుట్టీ, బ్రష్‌లు & ప్రైమర్',
      hi: 'वॉल पेंट, पुट्टी, ब्रश, प्राइमर और प्लाई',
    },
    keywords: ['paint', 'paints', 'putty', 'primer', 'polish', 'asian paints', 'brush', 'roller', 'interior', 'plywood', 'glass', 'పెయింట్', 'పుట్టీ', 'पेंट', 'पुट्टी', 'प्राइमर'],
    categories: ['Interior Paint', 'Exterior Paint', 'Primer & Putty', 'Brushes & Rollers', 'Wood Polish', 'Thinners & Tapes'],
    defaultUnit: 'ltr',
    defaultThreshold: 5,
    tracksExpiry: true,
    suggestions: {
      en: ['Emulsion Paint (4 L)', 'Wall Putty (20 kg)', 'Paint Brush (3 in)', 'Exterior Primer (1 L)'],
      te: ['ఎమల్షన్ పెయింట్ (4 L)', 'వాల్ పుట్టీ (20 kg)', 'పెయింట్ బ్రష్', 'ప్రైమర్ (1 L)'],
      hi: ['इमल्शन पेंट (4 L)', 'वॉल पुट्टी (20 kg)', 'पेंट ब्रश', 'प्राइमर (1 L)'],
    },
  },
  {
    id: 'stationery',
    label: {
      en: 'Stationery & Book Store',
      te: 'స్టేషనరీ & పుస్తకాల షాప్',
      hi: 'स्टेशनरी और बुक स्टोर',
    },
    description: {
      en: 'Notebooks, pens, books, art & school supplies',
      te: 'నోట్‌బుక్స్, పెన్నులు, పుస్తకాలు & స్కూల్ సామగ్రి',
      hi: 'नोटबुक, पेन, किताबें और स्कूल का सामान',
    },
    keywords: ['stationery', 'stationary', 'book', 'books', 'book store', 'notebook', 'pen', 'pencil', 'school', 'office', 'art', 'craft', 'స్టేషనరీ', 'పుస్తకాలు', 'నోట్‌బుక్', 'स्टेशनरी', 'किताब', 'कॉपी', 'पेन'],
    categories: ['Notebooks', 'Textbooks & Guides', 'Pens & Pencils', 'Art Supplies', 'Files & Folders', 'School Bags'],
    defaultUnit: 'pcs',
    defaultThreshold: 12,
    tracksExpiry: false,
    suggestions: {
      en: ['Ruled Notebooks', 'Ball Pens (Pack)', 'Geometry Box', 'A4 Paper Ream'],
      te: ['రూల్డ్ నోట్‌బుక్స్', 'బాల్ పెన్నులు', 'జామెట్రీ బాక్స్', 'A4 పేపర్'],
      hi: ['रूल्ड नोटबुक', 'बॉल पेन', 'ज्योमेट्री बॉक्स', 'A4 पेपर रीम'],
    },
  },
  {
    id: 'print_shop',
    label: {
      en: 'Xerox / Print & Cyber',
      te: 'జిరాక్స్ / ప్రింట్ & ఆన్‌లైన్',
      hi: 'ज़ेरॉक्स / प्रिंट और ऑनलाइन',
    },
    description: {
      en: 'Photocopy, printing, lamination, DTP & CSC',
      te: 'ఫోటోకాపీ, ప్రింటింగ్, లామినేషన్ & ఆన్‌లైన్ సేవలు',
      hi: 'फोटोकॉपी, प्रिंटिंग, लैमिनेशन और ऑनलाइन सेवाएं',
    },
    keywords: ['xerox', 'print', 'printing', 'photocopy', 'lamination', 'binding', 'dtp', 'scan', 'cyber', 'internet', 'csc', 'eseva', 'meeseva', 'online', 'జిరాక్స్', 'ప్రింట్', 'మీసేవ', 'ज़ेरॉक्स', 'प्रिंट', 'फोटोकॉपी'],
    categories: ['B&W Xerox', 'Color Printing', 'Lamination', 'Spiral Binding', 'Online Services', 'Passport Photos'],
    defaultUnit: 'page',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['A4 B&W Copy', 'Color Print', 'A4 Lamination', 'Spiral Binding'],
      te: ['A4 బ్లాక్ & వైట్ కాపీ', 'కలర్ ప్రింట్', 'లామినేషన్', 'స్పైరల్ బైండింగ్'],
      hi: ['A4 ब्लैक & व्हाइट कॉपी', 'कलर प्रिंट', 'लैमिनेशन', 'स्पाइरल बाइंडिंग'],
    },
  },
  {
    id: 'footwear',
    label: {
      en: 'Footwear & Leather',
      te: 'పాదరక్షల (చెప్పుల) షాప్',
      hi: 'फुटवियर और चप्पल की दुकान',
    },
    description: {
      en: 'Shoes, slippers, sandals, belts & bags',
      te: 'షూస్, చెప్పులు, శాండల్స్, బెల్ట్‌లు & బ్యాగులు',
      hi: 'जूते, चप्पल, सैंडल, बेल्ट और बैग',
    },
    keywords: ['footwear', 'shoes', 'chappal', 'slippers', 'sandals', 'leather', 'belt', 'wallet', 'bags', 'cheppulu', 'shoe', 'చెప్పులు', 'షూస్', 'పాదరక్షలు', 'जूते', 'चप्पल', 'फुटवियर'],
    categories: ['Men Shoes', 'Women Footwear', 'Kids Footwear', 'Slippers & Sandals', 'Bags & Wallets', 'Shoe Care'],
    defaultUnit: 'pair',
    defaultThreshold: 4,
    tracksExpiry: false,
    suggestions: {
      en: ['Daily Slippers', 'Sports Shoes', 'School Shoes', 'Leather Belt'],
      te: ['చెప్పులు', 'స్పోర్ట్స్ షూస్', 'స్కూల్ షూస్', 'లెదర్ బెల్ట్'],
      hi: ['चप्पल', 'स्पोर्ट्स शूज़', 'स्कूल शूज़', 'लेदर बेल्ट'],
    },
  },
  {
    id: 'fancy',
    label: {
      en: 'Fancy Store & Cosmetics',
      te: 'ఫ్యాన్సీ స్టోర్ & కాస్మెటిక్స్',
      hi: 'फैंसी स्टोर और कॉस्मेटिक्स',
    },
    description: {
      en: 'Bangles, makeup, hair clips, imitation & gifts',
      te: 'గాజులు, మేకప్, హెయిర్ క్లిప్స్ & అలంకరణ వస్తువులు',
      hi: 'चूड़ियां, मेकअप, हेयर क्लिप और कॉस्मेटिक्स',
    },
    keywords: ['fancy', 'cosmetics', 'bangles', 'imitation', 'novelty', 'makeup', 'lipstick', 'clips', 'bindi', 'accessories', 'perfume', 'beauty', 'ఫ్యాన్సీ', 'గాజులు', 'కాస్మెటిక్స్', 'फैंसी', 'चूड़ी', 'कॉस्मेटिक्स', 'श्रृंगार'],
    categories: ['Bangles', 'Cosmetics & Makeup', 'Imitation Jewellery', 'Hair Accessories', 'Perfumes', 'Daily Fancy'],
    defaultUnit: 'pcs',
    defaultThreshold: 6,
    tracksExpiry: true,
    suggestions: {
      en: ['Glass Bangles Set', 'Lipstick / Kajal', 'Face Cream', 'Hair Clips'],
      te: ['గాజుల సెట్', 'లిప్‌స్టిక్ / కాజల్', 'ఫేస్ క్రీమ్', 'హెయిర్ క్లిప్స్'],
      hi: ['चूड़ियों का सेट', 'लिपस्टिक / काजल', 'फेस क्रीम', 'हेयर क्लिप'],
    },
  },
  {
    id: 'jewellery',
    label: {
      en: 'Jewellery Shop',
      te: 'నగల (జ్యువెలరీ) షాప్',
      hi: 'ज्वेलरी और आभूषण',
    },
    description: {
      en: 'Gold, silver, diamonds & custom ornaments',
      te: 'బంగారం, వెండి, వజ్రాలు & ఆభరణాలు',
      hi: 'सोना, चांदी, हीरे और आभूषण',
    },
    keywords: ['jewellery', 'jewelry', 'gold', 'silver', 'diamond', 'ornaments', 'ring', 'chain', 'bangle', 'goldsmith', 'sonar', 'sarafa', 'నగలు', 'బంగారం', 'వెండి', 'జ్యువెలరీ', 'ज्वेलरी', 'सोना', 'चांदी', 'सराफा'],
    categories: ['Gold Jewellery', 'Silver Items', 'Rings & Chains', 'Earrings', 'Making Charges', 'Exchange / Repair'],
    defaultUnit: 'gram',
    defaultThreshold: 2,
    tracksExpiry: false,
    suggestions: {
      en: ['Gold Ring (22K)', 'Silver Anklet Pair', 'Gold Chain', 'Ear Studs'],
      te: ['బంగారు ఉంగరం (22K)', 'వెండి పట్టీలు', 'బంగారు గొలుసు', 'చెవి కమ్మలు'],
      hi: ['सोने की अंगूठी (22K)', 'चांदी की पायल', 'सोने की चेन', 'झुमके'],
    },
  },
  {
    id: 'vegetables',
    label: {
      en: 'Vegetables & Fruits',
      te: 'కూరగాయలు & పండ్లు',
      hi: 'सब्ज़ी और फल की दुकान',
    },
    description: {
      en: 'Fresh farm vegetables, leafy greens & fruits',
      te: 'తాజా కూరగాయలు, ఆకుకూరలు & పండ్లు',
      hi: 'ताज़ी सब्ज़ियां, हरी पत्तेदार सब्ज़ी और फल',
    },
    keywords: ['vegetables', 'fruits', 'veg', 'subzi', 'sabzi', 'mandi', 'produce', 'greens', 'tomato', 'onion', 'banana', 'apple', 'కూరగాయలు', 'పండ్లు', 'సంత', 'सब्जी', 'सब्ज़ी', 'फल', 'मंडी'],
    categories: ['Fresh Vegetables', 'Leafy Greens', 'Seasonal Fruits', 'Root Vegetables', 'Dry Fruits', 'Herbs'],
    defaultUnit: 'kg',
    defaultThreshold: 5,
    tracksExpiry: true,
    suggestions: {
      en: ['Tomatoes (kg)', 'Onions (kg)', 'Potatoes (kg)', 'Bananas (dozen)'],
      te: ['టమాటాలు (kg)', 'ఉల్లిపాయలు (kg)', 'బంగాళాదుంపలు (kg)', 'అరటిపండ్లు (డజను)'],
      hi: ['टमाटर (kg)', 'प्याज़ (kg)', 'आलू (kg)', 'केले (दर्जन)'],
    },
  },
  {
    id: 'meat_fish',
    label: {
      en: 'Meat, Chicken & Fish',
      te: 'మాంసం, చికెన్ & చేపల షాప్',
      hi: 'मीट, चिकन और मछली',
    },
    description: {
      en: 'Fresh chicken, mutton, fish, prawns & eggs',
      te: 'తాజా చికెన్, మటన్, చేపలు, రొయ్యలు & గుడ్లు',
      hi: 'ताज़ा चिकन, मटन, मछली और अंडे',
    },
    keywords: ['meat', 'chicken', 'mutton', 'fish', 'seafood', 'prawns', 'eggs', 'butcher', 'non veg', 'halal', 'poultry', 'broiler', 'చికెన్', 'మటన్', 'చేపలు', 'గుడ్లు', 'మాంసం', 'चिकन', 'मटन', 'मछली', 'मीट', 'अंडे'],
    categories: ['Chicken', 'Mutton', 'Fish & Seafood', 'Eggs', 'Marinades', 'Cut Pieces'],
    defaultUnit: 'kg',
    defaultThreshold: 5,
    tracksExpiry: true,
    suggestions: {
      en: ['Skinless Chicken (1 kg)', 'Fresh Mutton (1 kg)', 'Farm Eggs (Tray)', 'Rohu Fish (1 kg)'],
      te: ['చికెన్ (1 kg)', 'మటన్ (1 kg)', 'గుడ్లు (ట్రే)', 'చేపలు (1 kg)'],
      hi: ['चिकन (1 kg)', 'मटन (1 kg)', 'अंडे (ट्रे)', 'मछली (1 kg)'],
    },
  },
  {
    id: 'tea_stall',
    label: {
      en: 'Tea Stall & Snacks',
      te: 'టీ కొట్టు & స్నాక్స్',
      hi: 'चाय की दुकान और स्नैक्स',
    },
    description: {
      en: 'Tea, coffee, biscuits, samosa & cool drinks',
      te: 'టీ, కాఫీ, బిస్కెట్లు, సమోసా & స్నాక్స్',
      hi: 'चाय, कॉफी, बिस्किट, समोसा और नाश्ता',
    },
    keywords: ['tea', 'chai', 'tea stall', 'coffee', 'snacks', 'samosa', 'bhaji', 'pan shop', 'paan', 'juice', 'టీ', 'కాఫీ', 'స్నాక్స్', 'चाय', 'कॉफी', 'समोसा', 'पान'],
    categories: ['Tea & Coffee', 'Hot Snacks', 'Biscuits', 'Cool Drinks', 'Fresh Juice', 'Paan & Others'],
    defaultUnit: 'cup',
    defaultThreshold: 10,
    tracksExpiry: false,
    suggestions: {
      en: ['Irani / Masala Tea', 'Filter Coffee', 'Samosa / Mirchi Bajji', 'Osmania Biscuit'],
      te: ['మసాలా టీ', 'ఫిల్టర్ కాఫీ', 'సమోసా / బజ్జీ', 'బిస్కెట్లు'],
      hi: ['मसाला चाय', 'कॉफी', 'समोसा / पकौड़े', 'बिस्किट'],
    },
  },
  {
    id: 'restaurant',
    label: {
      en: 'Tiffin Center / Restaurant',
      te: 'టిఫిన్ సెంటర్ / రెస్టారెంట్',
      hi: 'टिफिन सेंटर / रेस्टोरेंट',
    },
    description: {
      en: 'Idli, dosa, meals, biryani & fast food',
      te: 'ఇడ్లీ, దోశ, భోజనం, బిర్యానీ & ఫాస్ట్ ఫుడ్',
      hi: 'इडली, डोसा, थाली, बिरयानी और फास्ट फूड',
    },
    keywords: ['tiffin', 'restaurant', 'hotel', 'fast food', 'food', 'idli', 'dosa', 'biryani', 'meals', 'canteen', 'mess', 'cafe', 'dhaba', 'chinese', 'noodles', 'టిఫిన్', 'హోటల్', 'రెస్టారెంట్', 'బిర్యానీ', 'దోశ', 'टिफिन', 'होटल', 'रेस्टोरेंट', 'ढाबा', 'बिरयानी', 'फास्ट फूड'],
    categories: ['Breakfast / Tiffins', 'Meals & Thali', 'Biryani & Rice', 'Fast Food', 'Beverages', 'Parcel / Delivery'],
    defaultUnit: 'plate',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Idli / Vada Plate', 'Masala Dosa', 'Veg Meals / Thali', 'Chicken Biryani'],
      te: ['ఇడ్లీ / వడ', 'మసాలా దోశ', 'భోజనం (మీల్స్)', 'చికెన్ బిర్యానీ'],
      hi: ['इडली / वड़ा', 'मसाला डोसा', 'वेज थाली', 'चिकन बिरयानी'],
    },
  },
  {
    id: 'auto_parts',
    label: {
      en: 'Auto Parts & Spares',
      te: 'ఆటో పార్ట్స్ & స్పేర్స్',
      hi: 'ऑटो पार्ट्स और स्पेयर्स',
    },
    description: {
      en: 'Engine oil, helmets, tyres & vehicle spares',
      te: 'ఇంజిన్ ఆయిల్, హెల్మెట్లు, టైర్లు & స్పేర్ పార్ట్స్',
      hi: 'इंजन ऑयल, हेलमेट, टायर और स्पेयर पार्ट्स',
    },
    keywords: ['auto', 'auto parts', 'spare parts', 'spares', 'engine oil', 'helmet', 'tyre', 'battery', 'bike parts', 'car parts', 'lubricant', 'ఆటో పార్ట్స్', 'స్పేర్స్', 'హెల్మెట్', 'ऑटो पार्ट्स', 'स्पेयर', 'टायर', 'ऑयल'],
    categories: ['Engine Oil & Lubes', 'Bike Spares', 'Car Spares', 'Tyres & Tubes', 'Batteries', 'Helmets & Accessories'],
    defaultUnit: 'pcs',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Engine Oil (1 L)', 'Spark Plug', 'Helmet', 'Brake Pads'],
      te: ['ఇంజిన్ ఆయిల్ (1 L)', 'స్పార్క్ ప్లగ్', 'హెల్మెట్', 'బ్రేక్ ప్యాడ్స్'],
      hi: ['इंजन ऑयल (1 L)', 'स्पार्क प्लग', 'हेलमेट', 'ब्रेक पैड'],
    },
  },
  {
    id: 'mechanic',
    label: {
      en: 'Mechanic & Puncture Shop',
      te: 'మెకానిక్ & పంక్చర్ షాప్',
      hi: 'मैकेनिक और पंचर शॉप',
    },
    description: {
      en: 'Bike/car servicing, repairs, puncture & wash',
      te: 'బైక్/కార్ సర్వీసింగ్, పంక్చర్, రిపేర్ & వాష్',
      hi: 'बाइक/कार सर्विसिंग, पंचर, रिपेयर और वॉश',
    },
    keywords: ['mechanic', 'garage', 'puncture', 'tyre repair', 'bike service', 'car wash', 'servicing', 'workshop', 'welding', 'denting', 'painting', 'మెకానిక్', 'పంక్చర్', 'గారేజ్', 'రిపేర్', 'मैकेनिक', 'पंचर', 'गैराज', 'सर्विसिंग'],
    categories: ['Puncture & Air', 'General Servicing', 'Oil Change', 'Repairs & Labor', 'Water Wash', 'Spare Parts'],
    defaultUnit: 'service',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Tubeless Puncture', 'Bike General Service', 'Engine Oil Change', 'Foam Water Wash'],
      te: ['ట్యూబ్‌లెస్ పంక్చర్', 'బైక్ సర్వీసింగ్', 'ఆయిల్ మార్పు', 'వాటర్ వాష్'],
      hi: ['ट्यूबलेस पंचर', 'बाइक सर्विसिंग', 'ऑयल चेंज', 'वाटर वॉश'],
    },
  },
  {
    id: 'furniture',
    label: {
      en: 'Furniture & Home Decor',
      te: 'ఫర్నీచర్ & హోమ్ డెకర్',
      hi: 'फर्नीचर और होम डेकोर',
    },
    description: {
      en: 'Beds, sofas, tables, mattresses & curtains',
      te: 'మంచాలు, సోఫాలు, టేబుళ్లు & పరుపులు',
      hi: 'बेड, सोफा, टेबल, गद्दे और पर्दे',
    },
    keywords: ['furniture', 'sofa', 'bed', 'chair', 'table', 'mattress', 'almirah', 'decor', 'curtain', 'carpenter', 'wood', 'ఫర్నీచర్', 'సోఫా', 'మంచం', 'फर्नीचर', 'सोफा', 'बेड', 'कुर्सी'],
    categories: ['Beds & Mattresses', 'Sofas & Chairs', 'Tables & Desks', 'Wardrobes', 'Curtains & Decor', 'Plastic Furniture'],
    defaultUnit: 'pcs',
    defaultThreshold: 2,
    tracksExpiry: false,
    suggestions: {
      en: ['Plastic Chair', 'Study Table', 'Wooden Cot', 'Spring Mattress'],
      te: ['ప్లాస్టిక్ కుర్చీ', 'స్టడీ టేబుల్', 'మంచం', 'పరుపు'],
      hi: ['प्लास्टिक कुर्सी', 'स्टडी टेबल', 'लकड़ी का बेड', 'गद्दा'],
    },
  },
  {
    id: 'utensils',
    label: {
      en: 'Steel & Kitchen Utensils',
      te: 'స్టీల్ & వంట పాత్రలు',
      hi: 'बर्तन और किचनवेयर',
    },
    description: {
      en: 'Cookers, steelware, brass, gas stoves & mixies',
      te: 'కుక్కర్లు, స్టీల్ పాత్రలు, స్టవ్‌లు & ప్లాస్టిక్',
      hi: 'कुकर, स्टील के बर्तन, गैस स्टोव और किचनवेयर',
    },
    keywords: ['utensils', 'steel', 'kitchen', 'cooker', 'bartan', 'vessels', 'brass', 'copper', 'crockery', 'stove', 'plastic', 'పాత్రలు', 'స్టీల్', 'కుక్కర్', 'बर्तन', 'स्टील', 'कुकर', 'किचन'],
    categories: ['Steel Utensils', 'Pressure Cookers', 'Gas Stoves', 'Non-Stick', 'Brass & Copper', 'Plastic & Storage'],
    defaultUnit: 'pcs',
    defaultThreshold: 4,
    tracksExpiry: false,
    suggestions: {
      en: ['Pressure Cooker (5 L)', 'Steel Dinner Set', 'Non-Stick Tawa', 'Gas Stove (2 Burner)'],
      te: ['ప్రెషర్ కుక్కర్ (5 L)', 'స్టీల్ డిన్నర్ సెట్', 'నాన్-స్టిక్ తవా', 'గ్యాస్ స్టవ్'],
      hi: ['प्रेशर कुकर (5 L)', 'स्टील डिनर सेट', 'नॉन-स्टिक तवा', 'गैस स्टोव'],
    },
  },
  {
    id: 'agro',
    label: {
      en: 'Agro, Seeds & Fertilizers',
      te: 'విత్తనాలు & ఎరువుల షాప్',
      hi: 'खाद, बीज और कृषि केंद्र',
    },
    description: {
      en: 'Seeds, fertilizers, pesticides & farm tools',
      te: 'విత్తనాలు, ఎరువులు, పురుగు మందులు & పనిముట్లు',
      hi: 'बीज, खाद, कीटनाशक और कृषि उपकरण',
    },
    keywords: ['agro', 'agriculture', 'seeds', 'fertilizer', 'fertilizers', 'pesticide', 'urea', 'dap', 'farm', 'kisan', 'rythu', 'nursery', 'విత్తనాలు', 'ఎరువులు', 'వ్యవసాయం', 'బీజ్', 'खाद', 'बीज', 'कीटनाशक', 'कृषि'],
    categories: ['Seeds', 'Fertilizers', 'Pesticides', 'Sprayers & Tools', 'Cattle Feed', 'Drip / Pipes'],
    defaultUnit: 'bag',
    defaultThreshold: 5,
    tracksExpiry: true,
    suggestions: {
      en: ['Urea Bag (45 kg)', 'Paddy / Cotton Seeds', 'Crop Pesticide (500 ml)', 'Hand Sprayer'],
      te: ['యూరియా బస్తా', 'విత్తనాల ప్యాకెట్', 'పురుగు మందు', 'స్ప్రేయర్'],
      hi: ['यूरिया बोरी', 'बीज पैकेट', 'कीटनाशक दवा', 'स्प्रेयर पंप'],
    },
  },
  {
    id: 'pet_shop',
    label: {
      en: 'Pet Shop & Care',
      te: 'పెట్ షాప్ & కేర్',
      hi: 'पेट शॉप और केयर',
    },
    description: {
      en: 'Pet food, treats, toys, grooming & aquarium',
      te: 'పెట్ ఫుడ్, టాయ్స్, అక్వేరియం & కేర్',
      hi: 'पेट फूड, खिलौने, एक्वेरियम और केयर',
    },
    keywords: ['pet', 'pet shop', 'dog', 'cat', 'fish', 'aquarium', 'bird', 'pet food', 'grooming', 'vet', 'పెట్ షాప్', 'కుక్క', 'అక్వేరియం', 'पेट शॉप', 'कुत्ता', 'एक्वेरियम'],
    categories: ['Dog Food', 'Cat Food', 'Aquarium & Fish', 'Accessories & Leashes', 'Medicines & Care', 'Grooming'],
    defaultUnit: 'pack',
    defaultThreshold: 5,
    tracksExpiry: true,
    suggestions: {
      en: ['Dog Food (3 kg)', 'Pet Shampoo', 'Collar & Leash', 'Fish Food'],
      te: ['డాగ్ ఫుడ్ (3 kg)', 'పెట్ షాంపూ', 'కాలర్ & బెల్ట్', 'ఫిష్ ఫుడ్'],
      hi: ['डॉग फूड (3 kg)', 'पेट शैम्पू', 'कॉलर व बेल्ट', 'फिश फूड'],
    },
  },
  {
    id: 'flower_shop',
    label: {
      en: 'Flower Shop & Decor',
      te: 'పూల షాప్ & డెకరేషన్',
      hi: 'फूल और सजावट की दुकान',
    },
    description: {
      en: 'Fresh flowers, garlands, bouquets & pooja items',
      te: 'తాజా పూలు, దండలు, బొకేలు & పూజ సామగ్రి',
      hi: 'ताज़े फूल, माला, गुलदस्ते और पूजा सामग्री',
    },
    keywords: ['flower', 'flowers', 'florist', 'garland', 'bouquet', 'pooja', 'puja', 'decoration', 'event', 'wedding', 'mala', 'phool', 'పూలు', 'దండ', 'పూజ', 'फूल', 'माला', 'पूजा', 'बुके'],
    categories: ['Loose Flowers', 'Garlands / Mala', 'Bouquets', 'Pooja Samagri', 'Event Decor', 'Plants'],
    defaultUnit: 'bunch',
    defaultThreshold: 5,
    tracksExpiry: true,
    suggestions: {
      en: ['Rose Bouquet', 'Marigold Garland', 'Jasmine Bunch', 'Incense & Camphor'],
      te: ['గులాబీ బొకే', 'బంతిపూల దండ', 'మల్లెపూలు', 'అగరబత్తీలు & కర్పూరం'],
      hi: ['गुलाब का गुलदस्ता', 'गेंदे की माला', 'मोगरा फूल', 'अगरबत्ती व कपूर'],
    },
  },
  {
    id: 'gift_toy',
    label: {
      en: 'Gift & Toy Store',
      te: 'గిఫ్ట్ & బొమ్మల షాప్',
      hi: 'गिफ्ट और खिलौने की दुकान',
    },
    description: {
      en: 'Toys, games, photo frames, watches & gifts',
      te: 'బొమ్మలు, గేమ్స్, ఫోటో ఫ్రేమ్‌లు & గిఫ్ట్‌లు',
      hi: 'खिलौने, गेम्स, फोटो फ्रेम और गिफ्ट आइटम',
    },
    keywords: ['gift', 'gifts', 'toy', 'toys', 'games', 'teddy', 'frame', 'watch', 'clock', 'birthday', 'party', 'novelty', 'గిఫ్ట్', 'బొమ్మలు', 'టాయ్స్', 'गिफ्ट', 'खिलौने', 'बर्थडे'],
    categories: ['Soft Toys', 'Kids Games', 'Photo Frames', 'Watches & Clocks', 'Gift Wrap', 'Party Items'],
    defaultUnit: 'pcs',
    defaultThreshold: 4,
    tracksExpiry: false,
    suggestions: {
      en: ['Soft Teddy Bear', 'Remote Control Car', 'Photo Frame', 'Birthday Balloon Set'],
      te: ['టెడ్డీ బేర్', 'రిమోట్ కార్', 'ఫోటో ఫ్రేమ్', 'బర్త్‌డే బెలూన్ సెట్'],
      hi: ['टेडी बियर', 'रिमोट कार', 'फोटो फ्रेम', 'बर्थडे बैलून सेट'],
    },
  },
  {
    id: 'laundry',
    label: {
      en: 'Laundry & Dry Cleaning',
      te: 'లాండ్రీ & డ్రై క్లీనింగ్',
      hi: 'लॉन्ड्री और ड्राई क्लीनिंग',
    },
    description: {
      en: 'Wash, steam ironing, dry clean & saree polish',
      te: 'వాషింగ్, ఐరనింగ్, డ్రై క్లీనింగ్ & చీర పాలిష్',
      hi: 'धुलाई, प्रेस, ड्राई क्लीन और साड़ी पॉलिश',
    },
    keywords: ['laundry', 'dry clean', 'dry cleaning', 'iron', 'ironing', 'press', 'steam', 'dhobi', 'wash', 'లాండ్రీ', 'ఐరన్', 'డ్రై క్లీనింగ్', 'लॉन्ड्री', 'धोबी', 'ड्राई क्लीन', 'प्रेस'],
    categories: ['Steam Ironing', 'Wash & Fold', 'Dry Cleaning', 'Saree Roll Press', 'Curtains & Blankets', 'Express'],
    defaultUnit: 'pcs',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Shirt Ironing', 'Suit Dry Clean', 'Saree Roll Press', 'Wash & Fold (kg)'],
      te: ['షర్ట్ ఐరనింగ్', 'సూట్ డ్రై క్లీన్', 'చీర రోల్ ప్రెస్', 'వాష్ & ఫోల్డ్'],
      hi: ['शर्ट प्रेस', 'सूट ड्राई क्लीन', 'साड़ी रोल प्रेस', 'वॉश & फोल्ड'],
    },
  },
  {
    id: 'photo_studio',
    label: {
      en: 'Photo Studio & Video',
      te: 'ఫోటో స్టూడియో & వీడియో',
      hi: 'फोटो स्टूडियो और वीडियो',
    },
    description: {
      en: 'Passport photos, frames, albums & events',
      te: 'పాస్‌పోర్ట్ ఫోటోలు, ఫ్రేమ్‌లు & ఆల్బమ్‌లు',
      hi: 'पासपोर्ट फोटो, फ्रेम, एल्बम और इवेंट शूट',
    },
    keywords: ['photo', 'studio', 'photo studio', 'photography', 'video', 'videography', 'wedding shoot', 'passport photo', 'album', 'frame', 'camera', 'ఫోటో', 'స్టూడియో', 'వీడియో', 'फोटो', 'स्टूडियो', 'वीडियो'],
    categories: ['Passport Photos', 'Photo Prints', 'Frames & Mugs', 'Albums', 'Event Coverage', 'Editing'],
    defaultUnit: 'service',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Passport Photos (8 pcs)', 'A4 Photo Frame', 'Printed Coffee Mug', 'Event Photography'],
      te: ['పాస్‌పోర్ట్ ఫోటోలు', 'ఫోటో ఫ్రేమ్', 'ఫోటో మగ్', 'ఈవెంట్ ఫోటోగ్రఫీ'],
      hi: ['पासपोर्ट फोटो (8 pcs)', 'फोटो फ्रेम', 'फोटो मग', 'इवेंट फोटोग्राफी'],
    },
  },
  {
    id: 'general',
    label: {
      en: 'General Store',
      te: 'జనరల్ స్టోర్',
      hi: 'जनरल स्टोर',
    },
    description: {
      en: 'Everyday household & mixed retail items',
      te: 'రోజువారీ గృహోపకరణాలు & మిశ్రమ వస్తువులు',
      hi: 'रोज़मर्रा के घरेलू और मिले-जुले सामान',
    },
    keywords: ['general', 'general store', 'variety', 'daily needs', 'mixed', 'retail', 'shop', 'department', 'జనరల్', 'స్టోర్', 'जनरल', 'स्टोर', 'दुकान'],
    categories: ['Daily Essentials', 'Snacks & Biscuits', 'Personal Care', 'Cleaning', 'Beverages', 'Stationery'],
    defaultUnit: 'pcs',
    defaultThreshold: 10,
    tracksExpiry: true,
    suggestions: {
      en: ['Soap Bars', 'Toothpaste', 'Tea Packets', 'Cleaning Liquid'],
      te: ['సబ్బులు', 'టూత్‌పేస్ట్', 'టీ పొడి ప్యాకెట్లు', 'క్లీనింగ్ లిక్విడ్'],
      hi: ['साबुन', 'टूथपेस्ट', 'चाय पत्ती पैकेट', 'सफाई का लिक्विड'],
    },
  },
  {
    id: 'other',
    label: {
      en: 'Other (Custom)',
      te: 'ఇతర షాప్ (మీరే రాయండి)',
      hi: 'अन्य दुकान (कस्टम)',
    },
    description: {
      en: 'Any custom business or service type',
      te: 'మీ స్వంత వ్యాపారం లేదా సేవా రకం',
      hi: 'अपना कोई भी व्यवसाय या सेवा लिखें',
    },
    keywords: ['other', 'custom', 'new', 'business', 'service', 'shop', 'ఇతర', 'అన్య', 'अन्य', 'कस्टम'],
    categories: ['General', 'Featured', 'Services', 'New Arrivals', 'Accessories'],
    defaultUnit: 'pcs',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Add any custom product or service', 'Set your own unit & low-stock level', 'Create custom categories anytime'],
      te: ['ఏదైనా ఉత్పత్తి లేదా సేవను జోడించండి', 'మీ యూనిట్ & కనీస స్టాక్ సెట్ చేయండి', 'స్వంత వర్గాలను రూపొందించండి'],
      hi: ['कोई भी उत्पाद या सेवा जोड़ें', 'अपनी यूनिट और स्टॉक स्तर चुनें', 'अपनी श्रेणियां कभी भी बनाएं'],
    },
  },
];

export function getShopTypeDef(id: ShopTypeId | string | undefined | null): ShopTypeDefinition {
  if (id) {
    const found = SHOP_TYPES.find((s) => s.id === id);
    if (found) return found;
  }
  return SHOP_TYPES.find((s) => s.id === 'general') ?? SHOP_TYPES[0];
}

export function getShopTypeDisplayLabel(
  shopType: ShopTypeId | string | undefined | null,
  language: AppLanguage,
  customShopType?: string | null
): string {
  const cleanCustom = (customShopType ?? '').trim();
  if (shopType === 'other' && cleanCustom) {
    return cleanCustom;
  }
  return getShopTypeDef(shopType).label[language];
}

/**
 * Matches shop types against English, Telugu, Hindi names, descriptions, and common local keywords.
 */
export function filterShopTypes(query: string): ShopTypeDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return SHOP_TYPES;

  const tokens = q.split(/\s+/).filter(Boolean);

  return SHOP_TYPES.filter((st) => {
    if (st.id === 'other') return false; // Other is rendered as its own permanent option + custom add button
    const haystack = [
      st.id.replace(/_/g, ' '),
      st.label.en,
      st.label.te,
      st.label.hi,
      st.description.en,
      st.description.te,
      st.description.hi,
      ...st.keywords,
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });
}

export function hasExactShopTypeMatch(query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return SHOP_TYPES.some(
    (st) =>
      st.id !== 'other' &&
      (st.label.en.toLowerCase() === q ||
        st.label.te.toLowerCase() === q ||
        st.label.hi.toLowerCase() === q)
  );
}
