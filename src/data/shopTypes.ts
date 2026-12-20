import { AppLanguage, ShopTypeId } from '../types/shop';

export interface ShopTypeDefinition {
  id: ShopTypeId;
  label: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
  categories: string[];
  defaultUnit: string;
  defaultThreshold: number;
  tracksExpiry: boolean;
  suggestions: Record<AppLanguage, string[]>;
}

export const SHOP_TYPES: ShopTypeDefinition[] = [
  {
    id: 'grocery',
    label: { en: 'Grocery Store', te: 'కిరాణా షాప్', hi: 'किराना स्टोर' },
    description: {
      en: 'Grains, oil, spices & daily essentials',
      te: 'ధాన్యాలు, నూనె, మసాలాలు & రోజువారీ సరుకులు',
      hi: 'अनाज, तेल, मसाले और रोज़मर्रा का सामान',
    },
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
    label: { en: 'Supermarket', te: 'సూపర్ మార్కెట్', hi: 'सुपरमार्केट' },
    description: {
      en: 'Packaged goods, dairy, snacks & home care',
      te: 'ప్యాకేజ్డ్ సరుకులు, డైరీ, స్నాక్స్ & హోమ్ కేర్',
      hi: 'पैक्ड सामान, डेयरी, स्नैक्स और होम केयर',
    },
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
    id: 'medical',
    label: { en: 'Medical Store', te: 'మెడికల్ షాప్', hi: 'मेडिकल स्टोर' },
    description: {
      en: 'Medicines, syrups, first aid & wellness',
      te: 'మందులు, సిరప్‌లు, ప్రథమ చికిత్స',
      hi: 'दवाइयां, सिरप, फर्स्ट एड और हेल्थ केयर',
    },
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
    id: 'clothing',
    label: { en: 'Clothing Store', te: 'బట్టల షాప్', hi: 'कपड़ों की दुकान' },
    description: {
      en: 'Mens, womens, kids wear & fabrics',
      te: 'పురుషులు, మహిళలు, పిల్లల దుస్తులు',
      hi: 'पुरुष, महिला, बच्चों के कपड़े और फैब्रिक',
    },
    categories: ['Men Wear', 'Women Wear', 'Kids Wear', 'Sarees & Ethnic', 'Footwear', 'Accessories'],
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
    id: 'electronics',
    label: { en: 'Electronics Store', te: 'ఎలక్ట్రానిక్స్ షాప్', hi: 'इलेक्ट्रॉनिक्स स्टोर' },
    description: {
      en: 'Mobiles, chargers, cables & appliances',
      te: 'మొబైల్స్, ఛార్జర్లు, కేబుల్స్ & ఉపకరణాలు',
      hi: 'मोबाइल, चार्जर, केबल और उपकरण',
    },
    categories: ['Mobiles & Tablets', 'Chargers & Cables', 'Audio', 'Lighting & Bulbs', 'Small Appliances', 'Batteries'],
    defaultUnit: 'pcs',
    defaultThreshold: 4,
    tracksExpiry: false,
    suggestions: {
      en: ['USB-C Fast Charger', 'Earphones', 'LED Bulbs (9W)', 'AA Batteries'],
      te: ['USB-C ఛార్జర్', 'ఇయర్‌ఫోన్స్', 'LED బల్బులు', 'AA బ్యాటరీలు'],
      hi: ['USB-C चार्जर', 'इयरफ़ोन', 'LED बल्ब', 'AA बैटरी'],
    },
  },
  {
    id: 'vegetables',
    label: { en: 'Vegetable & Fruit Shop', te: 'కూరగాయలు & పండ్ల షాప్', hi: 'सब्ज़ी और फल की दुकान' },
    description: {
      en: 'Fresh farm vegetables, greens & fruits',
      te: 'తాజా కూరగాయలు, ఆకుకూరలు & పండ్లు',
      hi: 'ताज़ी सब्ज़ियां, हरी पत्तेदार सब्ज़ी और फल',
    },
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
    id: 'bakery',
    label: { en: 'Bakery', te: 'బేకరీ', hi: 'बेकरी' },
    description: {
      en: 'Bread, cakes, biscuits & cool drinks',
      te: 'బ్రెడ్, కేకులు, బిస్కెట్లు & కూల్ డ్రింక్స్',
      hi: 'ब्रेड, केक, बिस्किट और कोल्ड ड्रिंक्स',
    },
    categories: ['Bread & Buns', 'Cakes & Pastries', 'Puffs & Savory', 'Cookies & Rusk', 'Beverages', 'Dairy'],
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
    id: 'stationery',
    label: { en: 'Stationery Shop', te: 'స్టేషనరీ షాప్', hi: 'स्टेशनरी की दुकान' },
    description: {
      en: 'Notebooks, pens, books & office supplies',
      te: 'నోట్‌బుక్స్, పెన్నులు, పుస్తకాలు & ఆఫీస్ సామగ్రి',
      hi: 'नोटबुक, पेन, किताबें और ऑफिस का सामान',
    },
    categories: ['Notebooks', 'Pens & Pencils', 'Art Supplies', 'Files & Folders', 'School Bags', 'Office Essentials'],
    defaultUnit: 'pcs',
    defaultThreshold: 12,
    tracksExpiry: false,
    suggestions: {
      en: ['Ruled Notebooks', 'Ball Pens (Pack)', 'A4 Paper Ream', 'Glue Sticks'],
      te: ['రూల్డ్ నోట్‌బుక్స్', 'బాల్ పెన్నులు', 'A4 పేపర్', 'గ్లూ స్టిక్స్'],
      hi: ['रूल्ड नोटबुक', 'बॉल पेन', 'A4 पेपर रीम', 'ग्लू स्टिक'],
    },
  },
  {
    id: 'hardware',
    label: { en: 'Hardware Store', te: 'హార్డ్‌వేర్ షాప్', hi: 'हार्डवेयर स्टोर' },
    description: {
      en: 'Tools, paints, pipes, locks & fasteners',
      te: 'పనిముట్లు, పెయింట్స్, పైపులు, తాళాలు & నట్లు',
      hi: 'औज़ार, पेंट, पाइप, ताले और नट-बोल्ट',
    },
    categories: ['Hand Tools', 'Paints & Brushes', 'Plumbing', 'Electrical Fittings', 'Nails & Screws', 'Locks & Hinges'],
    defaultUnit: 'pcs',
    defaultThreshold: 8,
    tracksExpiry: false,
    suggestions: {
      en: ['PVC Pipes', 'Wall Paint (1 L)', 'Screwdriver Set', 'Door Locks'],
      te: ['PVC పైపులు', 'వాల్ పెయింట్ (1 L)', 'స్క్రూడ్రైవర్ సెట్', 'తలుపు తాళాలు'],
      hi: ['PVC पाइप', 'वॉल पेंट (1 L)', 'स्क्रूड्राइवर सेट', 'दरवाज़े के ताले'],
    },
  },
  {
    id: 'general',
    label: { en: 'General Store', te: 'జనరల్ స్టోర్', hi: 'जनरल स्टोर' },
    description: {
      en: 'Everyday household & mixed retail items',
      te: 'రోజువారీ గృహోపకరణాలు & మిశ్రమ వస్తువులు',
      hi: 'रोज़मर्रा के घरेलू और मिले-जुले सामान',
    },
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
    label: { en: 'Other', te: 'ఇతర షాప్', hi: 'अन्य दुकान' },
    description: {
      en: 'Custom business with your own categories',
      te: 'మీ స్వంత వర్గాలతో ప్రత్యేక వ్యాపారం',
      hi: 'अपनी श्रेणियों के साथ कोई भी व्यवसाय',
    },
    categories: ['General', 'Featured', 'New Arrivals', 'Services', 'Accessories'],
    defaultUnit: 'pcs',
    defaultThreshold: 5,
    tracksExpiry: false,
    suggestions: {
      en: ['Add any custom product', 'Set your own minimum stock level', 'Create custom categories anytime'],
      te: ['ఏదైనా ఉత్పత్తిని జోడించండి', 'కనీస స్టాక్ స్థాయిని సెట్ చేయండి', 'స్వంత వర్గాలను రూపొందించండి'],
      hi: ['कोई भी कस्टम उत्पाद जोड़ें', 'अपना न्यूनतम स्टॉक स्तर सेट करें', 'अपनी श्रेणियां बनाएं'],
    },
  },
];

export function getShopTypeDef(id: ShopTypeId): ShopTypeDefinition {
  return SHOP_TYPES.find((s) => s.id === id) ?? SHOP_TYPES[9];
}
