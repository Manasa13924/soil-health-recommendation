'use client';
import { useState, useEffect, useRef } from 'react';
import VoiceAdvisoryButton from './components/VoiceAdvisoryButton';
import { downloadSoilHealthPdf } from '../lib/generateSoilReport';
import { analyzeDegradationTrend } from '../lib/degradationTrend';
import GoogleAuthButton from './components/GoogleAuthButton';

const SOIL_ADVISORY_DB = {
  'black soil': {
    characteristics: 'High clay content with exceptional moisture retention; swells when wet and cracks when dry.',
    characteristicsKn: 'ಹೆಚ್ಚಿನ ಜೇಡಿಮಣ್ಣಿನ ಅಂಶ ಮತ್ತು ಉತ್ತಮ ತೇವಾಂಶ ಹಿಡಿದಿಡುವ ಸಾಮರ್ಥ್ಯ ಹೊಂದಿದೆ; ತೇವವಾದಾಗ ಉಬ್ಬುತ್ತದೆ ಮತ್ತು ಒಣಗಿದಾಗ ಬಿರುಕು ಬಿಡುತ್ತದೆ.',
    characteristicsHi: 'उच्च चिकनी मिट्टी (क्ले) और बेहतरीन नमी बनाए रखने की क्षमता; गीली होने पर फूलती है और सूखने पर दरारें पड़ती हैं।',
    primaryCrops: ['Cotton', 'Soybean', 'Sorghum (Jowar)'],
    milletsAndGrains: ['Ragi (Finger Millet)', 'Maize', 'Bengal Gram (Chickpea)'],
    floricultureAndHorticulture: ['Marigold', 'Chrysanthemum', 'Chilli & Onion'],
    irrigationTip: 'Avoid over-watering; black cotton soil holds moisture deep in the root zone.',
    irrigationTipKn: 'ಅತಿಯಾದ ನೀರಾವರಿ ತಪ್ಪಿಸಿ; ಕಪ್ಪು ಮಣ್ಣು ಬೇರಿನ ಆಳದಲ್ಲಿ ತೇವಾಂಶವನ್ನು ಹಿಡಿದಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ.',
    irrigationTipHi: 'अधिक सिंचाई से बचें; काली मिट्टी जड़ों के पास गहराई तक नमी बनाए रखती है।',
    conditioningTip: 'Add well-decomposed farmyard manure (FYM) or gypsum if drainage slows down.',
    conditioningTipKn: 'ನೀರು ಬಸಿದು ಹೋಗುವಿಕೆ ನಿಧಾನವಾದರೆ ಚೆನ್ನಾಗಿ ಕೊಳೆತ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಅಥವಾ ಜಿಪ್ಸಮ್ ಸೇರಿಸಿ.',
    conditioningTipHi: 'जल निकासी धीमी होने पर अच्छी तरह सड़ी गोबर की खाद (FYM) या जिप्सम मिलाएं।',
  },
  'red soil': {
    characteristics: 'Porous, iron-rich, well-drained soil that warms quickly and responds well to organic enrichment.',
    characteristicsKn: 'ರಂಧ್ರಯುಕ್ತ, ಕಬ್ಬಿಣಾಂಶ ಸಮೃದ್ಧ ಮತ್ತು ಉತ್ತಮ ಬಸಿದು ಹೋಗುವಿಕೆ ಇರುವ ಮಣ್ಣು; ಸಾವಯವ ಗೊಬ್ಬರಕ್ಕೆ ಉತ್ತಮವಾಗಿ ಸ್ಪಂದಿಸುತ್ತದೆ.',
    characteristicsHi: 'छिद्रयुक्त, लौह तत्व से भरपूर और अच्छी जल निकासी वाली मिट्टी; जैविक खाद पर तेज़ी से अच्छा परिणाम देती है।',
    primaryCrops: ['Groundnut', 'Ragi (Finger Millet)', 'Pigeon Pea (Tur)'],
    milletsAndGrains: ['Foxtail Millet', 'Bajra (Pearl Millet)', 'Maize'],
    floricultureAndHorticulture: ['Jasmine', 'Crossandra (Kanakambara)', 'Tomato & Brinjal'],
    irrigationTip: 'Requires frequent, light irrigation due to faster water percolation.',
    irrigationTipKn: 'ನೀರು ಬೇಗ ಇಂಗುವುದರಿಂದ ಆಗಾಗ ಹಗುರವಾದ ನೀರಾವರಿ ಅಗತ್ಯವಿದೆ.',
    irrigationTipHi: 'पानी जल्दी सोखने के कारण कम मात्रा में लेकिन नियमित सिंचाई करें।',
    conditioningTip: 'Incorporate compost, green manure, and bio-fertilizers to boost organic carbon.',
    conditioningTipKn: 'ಸಾವಯವ ಇಂಗಾಲ ಹೆಚ್ಚಿಸಲು ಕಾಂಪೋಸ್ಟ್, ಹಸಿರೆಲೆ ಗೊಬ್ಬರ ಮತ್ತು ಜೈವಿಕ ಗೊಬ್ಬರ ಬಳಸಿ.',
    conditioningTipHi: 'जैविक कार्बन बढ़ाने के लिए कम्पोस्ट, हरी खाद और बायो-फर्टिलाइज़र मिलाएं।',
  },
  'alluvial soil': {
    characteristics: 'Fertile, loamy river-deposited soil rich in potash and lime with balanced drainage.',
    characteristicsKn: 'ಪೊಟ್ಯಾಷ್ ಮತ್ತು ಸುಣ್ಣ ಸಮೃದ್ಧವಾಗಿರುವ ಫಲವತ್ತಾದ ಮೆಕ್ಕಲು ಗೋಡು ಮಣ್ಣು; ಸಮತೋಲಿತ ಬಸಿದು ಹೋಗುವಿಕೆ ಹೊಂದಿದೆ.',
    characteristicsHi: 'नदियों द्वारा लाई गई उपजाऊ दोमट मिट्टी, जिसमें पोटाश और चूना प्रचुर मात्रा में तथा संतुलित जल निकासी होती है।',
    primaryCrops: ['Paddy (Rice)', 'Sugarcane', 'Wheat'],
    milletsAndGrains: ['Maize', 'Barley', 'Pulses (Green Gram / Black Gram)'],
    floricultureAndHorticulture: ['Rose', 'Tuberose', 'Banana & Leafy Vegetables'],
    irrigationTip: 'Supports both canal/flood irrigation and drip scheduling depending on crop stage.',
    irrigationTipKn: 'ಬೆಳೆಯ ಹಂತಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಕಾಲುವೆ ನೀರಾವರಿ ಅಥವಾ ಹನಿ ನೀರಾವರಿ ಬಳಸಬಹುದು.',
    irrigationTipHi: 'फ़सल की अवस्था के अनुसार नहर या ड्रिप सिंचाई दोनों का उपयोग किया जा सकता है।',
    conditioningTip: 'Maintain balanced Nitrogen supplementation as alluvial beds crop intensively.',
    conditioningTipKn: 'ಸಮತೋಲಿತ ಸಾರಜನಕ ಪೂರೈಕೆ ಮತ್ತು ಸಾವಯವ ಗೊಬ್ಬರ ನಿರ್ವಹಣೆ ಮಾಡಿ.',
    conditioningTipHi: 'लगातार फ़सल चक्र के लिए संतुलित नाइट्रोजन और जैविक खाद बनाए रखें।',
  },
  'laterite soil': {
    characteristics: 'Slightly acidic, iron- and aluminum-rich soil suited for plantation and hardy crops.',
    characteristicsKn: 'ಸ್ವಲ್ಪ ಆಮ್ಲೀಯವಾಗಿದ್ದು, ತೋಟಗಾರಿಕೆ ಮತ್ತು ಗಟ್ಟಿಮುಟ್ಟಾದ ಬೆಳೆಗಳಿಗೆ ಸೂಕ್ತವಾದ ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು.',
    characteristicsHi: 'हल्की अम्लीय, लौह व एल्यूमिनियम युक्त मिट्टी जो बागवानी और मज़बूत फ़सलों के लिए उपयुक्त है।',
    primaryCrops: ['Cashew', 'Arecanut', 'Coffee / Pepper'],
    milletsAndGrains: ['Ragi', 'Horse Gram', 'Upland Paddy'],
    floricultureAndHorticulture: ['Anthurium', 'Orchids', 'Pineapple & Ginger'],
    irrigationTip: 'Mulch heavily during dry spells to prevent surface crusting.',
    irrigationTipKn: 'ಒಣ ಹವಾಮಾನದಲ್ಲಿ ಮೇಲ್ಮೈ ಗಟ್ಟಿಯಾಗದಂತೆ ಹೊದಿಕೆ (ಮಲ್ಚಿಂಗ್) ಹಾಕಿ.',
    irrigationTipHi: 'सूखे दिनों में सतह को सख्त होने से बचाने के लिए अच्छी मल्चिंग करें।',
    conditioningTip: 'Apply agricultural lime if pH drops below 5.5, along with organic compost.',
    conditioningTipKn: 'pH 5.5 ಕ್ಕಿಂತ ಕಡಿಮೆಯಾದರೆ ಕೃಷಿ ಸುಣ್ಣ ಮತ್ತು ಸಾವಯವ ಕಾಂಪೋಸ್ಟ್ ಬಳಸಿ.',
    conditioningTipHi: 'pH 5.5 से कम होने पर कृषि चूना और जैविक कम्पोस्ट का उपयोग करें।',
  },
};

const SIDEBAR_I18N = {
  en: {
    brand: 'SoilSense AI',
    subtitle: 'Vision + Telemetry Studio',
    activeVault: 'Active Vault',
    dashboard: 'Command Center',
    soilAnalysis: 'CNN & Telemetry Lab',
    cropRecommendation: 'Crop Intelligence',
    analysisHistory: 'Vault History',
    reports: 'Analysis Reports',
    profile: 'Farmer Profile',
    signOut: 'Sign Out',
  },
  kn: {
    brand: 'ಮಣ್ಣಿನ ಸಂವೇದನೆ AI',
    subtitle: 'ದೃಷ್ಟಿ ಮತ್ತು ಟೆಲಿಮೆಟ್ರಿ ಸ್ಟುಡಿಯೋ',
    activeVault: 'ಸಕ್ರಿಯ ಖಾತೆ',
    dashboard: 'ಕಮಾಂಡ್ ಸೆಂಟರ್',
    soilAnalysis: 'CNN ಮತ್ತು ಟೆಲಿಮೆಟ್ರಿ ಲ್ಯಾಬ್',
    cropRecommendation: 'ಬೆಳೆ ಮಾಹಿತಿ',
    analysisHistory: 'ದಾಖಲೆ ಇತಿಹಾಸ',
    reports: 'ವಿಶ್ಲೇಷಣಾ ವರದಿ',
    profile: 'ರೈತರ ಪ್ರೊಫೈಲ್',
    signOut: 'ನಿರ್ಗಮಿಸಿ',
  },
  hi: {
    brand: 'सॉइलसेंस AI',
    subtitle: 'विज़न और टेलीमेट्री स्टूडियो',
    activeVault: 'सक्रिय खाता',
    dashboard: 'कमांड सेंटर',
    soilAnalysis: 'CNN और टेलीमेट्री लैब',
    cropRecommendation: 'फ़सल जानकारी',
    analysisHistory: 'रिकॉर्ड इतिहास',
    reports: 'विश्लेषण रिपोर्ट',
    profile: 'किसान प्रोफ़ाइल',
    signOut: 'लॉग आउट',
  },
};

const MAIN_LABELS = {
  en: {
    totalTests: 'FIELD SAMPLES LOGGED',
    optimalRatio: 'SOIL VITALITY INDEX',
    heroTitle: 'AI That Sees Your Soil & Reads Its Nutrients.',
    heroDesc: 'Combining EfficientNet-B0 computer vision with gradient-boosted NPK, pH, SHAP & LLM diagnostics.',
    tableTitle: 'Encrypted Per-User Soil Telemetry & AI Predictions',
    runAnalysis: 'Run Hybrid AI Analysis & Save to PostgreSQL',
    good: 'Optimal Vitality',
    bad: 'Needs Conditioning',
    sample: 'Sample Specimen',
    condition: 'Vitality Status',
    crop: 'AI Crop Match',
    healthScore: 'Soil Health Score',
    riskIndex: 'Degradation Risk',
    deficiency: 'Deficiency Status',
    shapTitle: 'Top SHAP Explainability Drivers',
  },
  kn: {
    totalTests: 'ದಾಖಲಾದ ಮಣ್ಣಿನ ಮಾದರಿಗಳು',
    optimalRatio: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಸೂಚ್ಯಂಕ',
    heroTitle: 'ನಿಮ್ಮ ಮಣ್ಣನ್ನು ಗುರುತಿಸಿ ಪೋಷಕಾಂಶಗಳನ್ನು ಓದುವ AI.',
    heroDesc: 'ದೃಷ್ಟಿ ವಿಶ್ಲೇಷಣೆ, NPK ಮತ್ತು pH ಡಯಾಗ್ನೋಸ್ಟಿಕ್ಸ್, SHAP ಹಾಗೂ AI ಸಲಹೆಗಳ ಸಂಯೋಜನೆ.',
    tableTitle: 'ಬಳಕೆದಾರರ ಮಣ್ಣಿನ ಮಾಹಿತಿ ಮತ್ತು AI ಫಲಿತಾಂಶಗಳು',
    runAnalysis: 'ಹೈಬ್ರಿಡ್ AI ವಿಶ್ಲೇಷಣೆ ನಡೆಸಿ PostgreSQL ನಲ್ಲಿ ಉಳಿಸಿ',
    good: 'ಉತ್ತಮ ಸ್ಥಿತಿ',
    bad: 'ನಿರ್ವಹಣೆ ಅಗತ್ಯ',
    sample: 'ಮಾದರಿ ಹೆಸರು',
    condition: 'ಸ್ಥಿತಿ',
    crop: 'ಸೂಕ್ತ ಬೆಳೆ',
    healthScore: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಅಂಕ',
    riskIndex: 'ಹಾನಿ ಅಪಾಯ ಸೂಚ್ಯಂಕ',
    deficiency: 'ಕೊರತೆ ಸ್ಥಿತಿ',
    shapTitle: 'ಪ್ರಮುಖ SHAP ಪ್ರಭಾವ ಅಂಶಗಳು',
  },
  hi: {
    totalTests: 'दर्ज मिट्टी के नमूने',
    optimalRatio: 'मिट्टी स्वास्थ्य सूचकांक',
    heroTitle: 'आपकी मिट्टी को पहचानने और पोषक तत्व पढ़ने वाला AI।',
    heroDesc: 'विज़न विश्लेषण, NPK और pH जांच, SHAP व्याख्या तथा AI सुझावों का समन्वय।',
    tableTitle: 'मिट्टी टेलीमेट्री और AI पूर्वानुमान रिकॉर्ड',
    runAnalysis: 'हाइब्रिड AI विश्लेषण चलाएं और PostgreSQL में सेव करें',
    good: 'उत्तम स्थिति',
    bad: 'सुधार आवश्यक',
    sample: 'नमूना',
    condition: 'स्थिति',
    crop: 'अनुशंसित फ़सल',
    healthScore: 'मिट्टी स्वास्थ्य स्कोर',
    riskIndex: 'क्षरण जोखिम सूचकांक',
    deficiency: 'कमी की स्थिति',
    shapTitle: 'मुख्य SHAP प्रभाव कारक',
  },
};

const KN_TERM_MAP = {
  'black / alluvial clay soil': 'ಕಪ್ಪು ಮತ್ತು ಜೇಡಿಮಣ್ಣು',
  'black / alluvial clay': 'ಕಪ್ಪು ಮತ್ತು ಜೇಡಿಮಣ್ಣು',
  'red laterite soil': 'ಕೆಂಪು ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು',
  'black soil': 'ಕಪ್ಪು ಮಣ್ಣು',
  'red soil': 'ಕೆಂಪು ಮಣ್ಣು',
  'sandy soil': 'ಮರಳು ಮಣ್ಣು',
  'loamy soil': 'ಗೋಡು ಮಣ್ಣು',
  'alluvial soil': 'ಮೆಕ್ಕಲು ಮಣ್ಣು',
  'laterite soil': 'ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು',
  'cotton': 'ಹತ್ತಿ',
  'soybean': 'ಸೋಯಾಬೀನ್',
  'sorghum (jowar)': 'ಜೋಳ',
  'jowar': 'ಜೋಳ',
  'sugarcane': 'ಕಬ್ಬು',
  'ragi (finger millet)': 'ರಾಗಿ',
  'ragi': 'ರಾಗಿ',
  'groundnut': 'ಶೇಂಗಾ',
  'maize': 'ಮೆಕ್ಕೆಜೋಳ',
  'pigeon pea (tur)': 'ತೊಗರಿ',
  'pearl millet (bajra)': 'ಸಜ್ಜೆ',
  'foxtail millet': 'ನವಣೆ',
  'bengal gram (chickpea)': 'ಕಡಲೆ',
  'chickpea': 'ಕಡಲೆ',
  'green gram': 'ಹೆಸರು',
  'black gram': 'ಉದ್ದು',
  'paddy (rice)': 'ಭತ್ತ',
  'wheat': 'ಗೋಧಿ',
  'barley': 'ಬಾರ್ಲಿ',
  'marigold': 'ಚೆಂಡು ಹೂವು',
  'chrysanthemum': 'ಸೇವಂತಿಗೆ',
  'jasmine': 'ಮಲ್ಲಿಗೆ',
  'crossandra (kanakambara)': 'ಕನಕಾಂಬರ',
  'rose': 'ಗುಲಾಬಿ',
  'tuberose': 'ಸುಗಂಧರಾಜ',
  'tomato & brinjal': 'ಟೊಮ್ಯಾಟೊ ಮತ್ತು ಬದನೆ',
  'chilli & onion': 'ಮೆಣಸಿನಕಾಯಿ ಮತ್ತು ಈರುಳ್ಳಿ',
  'seasonal vegetables': 'ಋತುಮಾನದ ತರಕಾರಿಗಳು',
  'vegetables (tomato / okra)': 'ತರಕಾರಿಗಳು',
  'pulses (green gram / black gram)': 'ಬೇಳೆಕಾಳುಗಳು',
  'pulses': 'ಬೇಳೆಕಾಳುಗಳು',
  'sunflower': 'ಸೂರ್ಯಕಾಂತಿ',
  'balanced': 'ಸಮತೋಲಿತ',
  'nitrogen deficient': 'ಸಾರಜನಕದ ಕೊರತೆ',
  'phosphorus deficient': 'ರಂಜಕದ ಕೊರತೆ',
  'potassium deficient': 'ಪೊಟ್ಯಾಷಿಯಂ ಕೊರತೆ',
};

const HI_TERM_MAP = {
  'black / alluvial clay soil': 'काली और जलोढ़ चिकनी मिट्टी',
  'black / alluvial clay': 'काली और जलोढ़ चिकनी मिट्टी',
  'red laterite soil': 'लाल लैटेराइट मिट्टी',
  'black soil': 'काली मिट्टी',
  'red soil': 'लाल मिट्टी',
  'sandy soil': 'बलुई मिट्टी',
  'loamy soil': 'दोमट मिट्टी',
  'alluvial soil': 'जलोढ़ मिट्टी',
  'laterite soil': 'लैटेराइट मिट्टी',
  'cotton': 'कपास',
  'soybean': 'सोयाबीन',
  'sorghum (jowar)': 'ज्वार',
  'jowar': 'ज्वार',
  'sugarcane': 'गन्ना',
  'ragi (finger millet)': 'रागी',
  'ragi': 'रागी',
  'groundnut': 'मूंगफली',
  'maize': 'मक्का',
  'pigeon pea (tur)': 'अरहर',
  'pearl millet (bajra)': 'बाजरा',
  'foxtail millet': 'कंगनी',
  'bengal gram (chickpea)': 'चना',
  'chickpea': 'चना',
  'green gram': 'मूंग',
  'black gram': 'उड़द',
  'paddy (rice)': 'धान',
  'wheat': 'गेहूं',
  'barley': 'जौ',
  'marigold': 'गेंदा',
  'chrysanthemum': 'गुलदाउदी',
  'jasmine': 'चमेली',
  'crossandra (kanakambara)': 'कनकाम्बरा',
  'rose': 'गुलाब',
  'tuberose': 'रजनीगंधा',
  'tomato & brinjal': 'टमाटर और बैंगन',
  'chilli & onion': 'मिर्च और प्याज',
  'seasonal vegetables': 'मौसमी सब्ज़ियां',
  'vegetables (tomato / okra)': 'सब्ज़ियां',
  'pulses (green gram / black gram)': 'दालें',
  'pulses': 'दालें',
  'sunflower': 'सूरजमुखी',
  'balanced': 'संतुलित',
  'nitrogen deficient': 'नाइट्रोजन की कमी',
  'phosphorus deficient': 'फॉस्फोरस की कमी',
  'potassium deficient': 'पोटाशियम की कमी',
};

function translateCropToKannada(cropName) {
  const raw = String(cropName || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (KN_TERM_MAP[lower]) return KN_TERM_MAP[lower];

  let out = raw;
  Object.entries(KN_TERM_MAP).forEach(([enKey, knVal]) => {
    const escaped = enKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(escaped, 'gi'), knVal);
  });

  out = out
    .replace(/\([^)]*\)/g, '')
    .replace(/[A-Za-z]+/g, '')
    .replace(/\s*&\s*/g, ' ಮತ್ತು ')
    .replace(/\s+/g, ' ')
    .replace(/^\s*ಮತ್ತು\s*|\s*ಮತ್ತು\s*$/g, '')
    .trim();

  return out || raw;
}

function translateCropToHindi(cropName) {
  const raw = String(cropName || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (HI_TERM_MAP[lower]) return HI_TERM_MAP[lower];

  let out = raw;
  Object.entries(HI_TERM_MAP).forEach(([enKey, hiVal]) => {
    const escaped = enKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(escaped, 'gi'), hiVal);
  });

  out = out
    .replace(/\([^)]*\)/g, '')
    .replace(/[A-Za-z]+/g, '')
    .replace(/\s*&\s*/g, ' और ')
    .replace(/\s+/g, ' ')
    .replace(/^\s*और\s*|\s*और\s*$/g, '')
    .trim();

  return out || raw;
}

function toPureKannada(text, fallback = 'ಸಮತೋಲಿತ') {
  const raw = String(text || '').trim();
  if (!raw) return fallback;
  const lower = raw.toLowerCase();
  if (KN_TERM_MAP[lower]) return KN_TERM_MAP[lower];

  let out = raw;
  Object.entries(KN_TERM_MAP).forEach(([enKey, knVal]) => {
    const escaped = enKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(escaped, 'gi'), knVal);
  });

  out = out.replace(/[A-Za-z0-9()/%+\-.,:;]+/g, ' ').replace(/\s+/g, ' ').trim();
  return out || fallback;
}

function toPureHindi(text, fallback = 'संतुलित') {
  const raw = String(text || '').trim();
  if (!raw) return fallback;
  const lower = raw.toLowerCase();
  if (HI_TERM_MAP[lower]) return HI_TERM_MAP[lower];

  let out = raw;
  Object.entries(HI_TERM_MAP).forEach(([enKey, hiVal]) => {
    const escaped = enKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(escaped, 'gi'), hiVal);
  });

  out = out.replace(/[A-Za-z0-9()/%+\-.,:;]+/g, ' ').replace(/\s+/g, ' ').trim();
  return out || fallback;
}

function parseShapFeatures(rawShap) {
  if (!rawShap) return [];
  if (Array.isArray(rawShap)) {
    return rawShap
      .map((item) => {
        if (typeof item === 'string') return { feature: item, impact: null };
        return {
          feature: item.feature ?? item.name ?? 'Feature',
          impact: item.impact ?? item.value ?? item.shap_value ?? null,
        };
      })
      .filter((x) => x.feature);
  }
  if (typeof rawShap === 'string') {
    try {
      return parseShapFeatures(JSON.parse(rawShap));
    } catch {
      return [];
    }
  }
  if (typeof rawShap === 'object') {
    return Object.entries(rawShap).map(([feature, impact]) => ({
      feature,
      impact,
    }));
  }
  return [];
}

function getSoilAdvisory(
  soilType,
  phVal,
  nVal,
  pVal,
  kVal,
  backendAdvice = '',
  backendDeficiency = '',
  llmAdvisory = null,
  lang = 'en'
) {
  const key = (soilType || '').trim().toLowerCase();
  const matchedKey = Object.keys(SOIL_ADVISORY_DB).find((k) => key.includes(k.replace(' soil', '')));
  const base = matchedKey
    ? SOIL_ADVISORY_DB[matchedKey]
    : {
        characteristics: 'Balanced mineral profile detected by hybrid vision & telemetry analysis.',
        characteristicsKn: 'ಹೈಬ್ರಿಡ್ ದೃಷ್ಟಿ ಮತ್ತು ಟೆಲಿಮೆಟ್ರಿ ವಿಶ್ಲೇಷಣೆಯಿಂದ ಸಮತೋಲಿತ ಖನಿಜ ಮಣ್ಣು ಪತ್ತೆಯಾಗಿದೆ.',
        characteristicsHi: 'हाइब्रिड विज़न और टेलीमेट्री विश्लेषण से संतुलित खनिज मिट्टी पाई गई है।',
        primaryCrops: ['Ragi (Finger Millet)', 'Maize', 'Pulses'],
        milletsAndGrains: ['Jowar', 'Foxtail Millet', 'Green Gram'],
        floricultureAndHorticulture: ['Marigold', 'Jasmine', 'Seasonal Vegetables'],
        irrigationTip: 'Schedule moderate irrigation based on topsoil moisture checks.',
        irrigationTipKn: 'ಮೇಲ್ಮಣ್ಣಿನ ತೇವಾಂಶ ಪರೀಕ್ಷಿಸಿ ಮಿತವಾಗಿ ನೀರಾವರಿ ಮಾಡಿ.',
        irrigationTipHi: 'ऊपरी मिट्टी की नमी जांचकर संतुलित सिंचाई करें।',
        conditioningTip: 'Apply organic compost prior to sowing to stabilize microbial activity.',
        conditioningTipKn: 'ಬಿತ್ತನೆಗೆ ಮೊದಲು ಸಾವಯವ ಕಾಂಪೋಸ್ಟ್ ಬಳಸಿ.',
        conditioningTipHi: 'बुवाई से पहले जैविक कम्पोस्ट का उपयोग करें।',
      };

  const seenCrops = new Set();
  const dedup = (list) =>
    list
      .map((item) =>
        lang === 'kn'
          ? translateCropToKannada(item)
          : lang === 'hi'
          ? translateCropToHindi(item)
          : String(item).trim()
      )
      .filter((item) => {
        if (!item) return false;
        const norm = item.toLowerCase().replace(/\(.*?\)/g, '').trim();
        if (!norm || seenCrops.has(norm)) return false;
        seenCrops.add(norm);
        return true;
      });

  const primaryCrops = dedup(base.primaryCrops);
  const milletsAndGrains = dedup(base.milletsAndGrains);
  const floricultureAndHorticulture = dedup(base.floricultureAndHorticulture);

  const phNum = parseFloat(phVal);
  const nNum = parseFloat(nVal);
  const pNum = parseFloat(pVal);
  const kNum = parseFloat(kVal);

  const interventions = [];
  const llmText = llmAdvisory?.advisory_text || backendAdvice;

  if (lang === 'kn') {
    if (llmText && /[\u0C80-\u0CFF]/.test(String(llmText))) {
      interventions.push(String(llmText).trim());
    } else {
      if (!isNaN(phNum)) {
        if (phNum < 6.0) interventions.push(`ಮಣ್ಣಿನ pH ಆಮ್ಲೀಯವಾಗಿದೆ (${phNum}): ಕೃಷಿ ಸುಣ್ಣ ಬಳಸಿ.`);
        else if (phNum > 7.8) interventions.push(`ಮಣ್ಣಿನ pH ಕ್ಷಾರೀಯವಾಗಿದೆ (${phNum}): ಜಿಪ್ಸಮ್ ಮತ್ತು ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಸಿ.`);
      }
      if (!isNaN(nNum) && nNum < 30) interventions.push(`ಸಾರಜನಕ (N) ಕಡಿಮೆ ಇದೆ (${nNum}): ಯೂರಿಯಾ ಅಥವಾ ಎರೆಹುಳು ಗೊಬ್ಬರ ಬಳಸಿ.`);
      if (!isNaN(pNum) && pNum < 20) interventions.push(`ರಂಜಕ (P) ಕಡಿಮೆ ಇದೆ (${pNum}): DAP ಅಥವಾ ರಾಕ್ ಫಾಸ್ಫೇಟ್ ಬಳಸಿ.`);
      if (!isNaN(kNum) && kNum < 20) interventions.push(`ಪೊಟ್ಯಾಷಿಯಂ (K) ಕಡಿಮೆ ಇದೆ (${kNum}): MOP ಅಥವಾ ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಸಿ.`);
    }
  } else if (lang === 'hi') {
    if (llmText && /[\u0900-\u097F]/.test(String(llmText))) {
      interventions.push(String(llmText).trim());
    } else {
      if (!isNaN(phNum)) {
        if (phNum < 6.0) interventions.push(`मिट्टी का pH अम्लीय है (${phNum}): कृषि चूना मिलाएं।`);
        else if (phNum > 7.8) interventions.push(`मिट्टी का pH क्षारीय है (${phNum}): जिप्सम और जैविक खाद मिलाएं।`);
      }
      if (!isNaN(nNum) && nNum < 30) interventions.push(`नाइट्रोजन (N) कम है (${nNum}): यूरिया या वर्मीकम्पोस्ट दें।`);
      if (!isNaN(pNum) && pNum < 20) interventions.push(`फॉस्फोरस (P) कम है (${pNum}): DAP या रॉक फॉस्फेट दें।`);
      if (!isNaN(kNum) && kNum < 20) interventions.push(`पोटाशियम (K) कम है (${kNum}): MOP या जैविक खाद दें।`);
    }
  } else if (llmText && String(llmText).trim()) {
    interventions.push(String(llmText).trim());
  } else {
    if (backendDeficiency && String(backendDeficiency).trim() && !/balanced|none|optimal/i.test(backendDeficiency)) {
      interventions.push(`Detected deficiency status: ${backendDeficiency}.`);
    }
    if (!isNaN(phNum)) {
      if (phNum < 6.0) interventions.push(`pH is acidic (${phNum}): apply agricultural lime to neutralize.`);
      else if (phNum > 7.8) interventions.push(`pH is alkaline (${phNum}): incorporate gypsum and organic compost.`);
    }
    if (!isNaN(nNum) && nNum < 30) interventions.push(`Low Nitrogen (${nNum}): supplement with urea or vermicompost.`);
    if (!isNaN(pNum) && pNum < 20) interventions.push(`Low Phosphorus (${pNum}): apply DAP or rock phosphate.`);
    if (!isNaN(kNum) && kNum < 20) interventions.push(`Low Potassium (${kNum}): apply Muriate of Potash (MOP) or wood ash.`);
  }

  return {
    ...base,
    displayCharacteristics:
      lang === 'kn' ? base.characteristicsKn : lang === 'hi' ? base.characteristicsHi : base.characteristics,
    displayIrrigationTip:
      lang === 'kn' ? base.irrigationTipKn : lang === 'hi' ? base.irrigationTipHi : base.irrigationTip,
    displayConditioningTip:
      lang === 'kn' ? base.conditioningTipKn : lang === 'hi' ? base.conditioningTipHi : base.conditioningTip,
    primaryCrops,
    milletsAndGrains,
    floricultureAndHorticulture,
    interventionNeeded: interventions.length > 0,
    interventions:
      interventions.length > 0
        ? interventions
        : [
            lang === 'kn'
              ? 'ಹೆಚ್ಚುವರಿ ರಾಸಾಯನಿಕ ತಿದ್ದುಪಡಿ ಅಗತ್ಯವಿಲ್ಲ — NPK ಮತ್ತು pH ಸಮತೋಲಿತವಾಗಿದೆ.'
              : lang === 'hi'
              ? 'अतिरिक्त रासायनिक सुधार की आवश्यकता नहीं — NPK और pH संतुलित हैं।'
              : 'No heavy chemical correction needed — NPK and pH are within healthy sowing range.',
          ],
  };
}

function buildVoiceAdvisoryScript(record, advisory, voiceLang, langCode = 'en') {
  const llm = record?.llm_advisory;
  if (langCode === 'kn' || voiceLang === 'kn-IN') {
    if (llm?.voice_script && /[\u0C80-\u0CFF]/.test(llm.voice_script) && !/[A-Za-z]/.test(llm.voice_script)) {
      return llm.voice_script;
    }
    const knSoil = toPureKannada(llm?.localized_soil_type || record?.soil_type, 'ಮಣ್ಣು');
    const knDef = toPureKannada(llm?.localized_deficiency || record?.deficiency_status, 'ಸಮತೋಲಿತ');
    const knCrop = toPureKannada(
      llm?.localized_crops || record?.recommended_crop || advisory?.primaryCrops?.[0],
      'ರಾಗಿ'
    );
    const knAdvice = toPureKannada(llm?.advisory_text || advisory?.interventions?.[0], 'ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಸಿ');
    return `ಮಣ್ಣಿನ ವಿಧ ${knSoil}. ಪೋಷಕಾಂಶ ಸ್ಥಿತಿ ${knDef}. ಸೂಕ್ತ ಬೆಳೆ ${knCrop}. ಸಲಹೆ: ${knAdvice}.`;
  }

  if (langCode === 'hi' || voiceLang === 'hi-IN') {
    if (llm?.voice_script && /[\u0900-\u097F]/.test(llm.voice_script)) {
      return llm.voice_script;
    }
    const hiSoil = toPureHindi(llm?.localized_soil_type || record?.soil_type, 'मिट्टी');
    const hiDef = toPureHindi(llm?.localized_deficiency || record?.deficiency_status, 'संतुलित');
    const hiCrop = toPureHindi(
      llm?.localized_crops || record?.recommended_crop || advisory?.primaryCrops?.[0],
      'रागी'
    );
    const hiAdvice = toPureHindi(llm?.advisory_text || advisory?.interventions?.[0], 'जैविक खाद का उपयोग करें');
    return `मिट्टी का प्रकार ${hiSoil}। पोषक स्थिति ${hiDef}। सुझावित फसल ${hiCrop}। सलाह: ${hiAdvice}।`;
  }

  const soilType = record?.soil_type || 'Soil';
  const crop = record?.recommended_crop || advisory?.primaryCrops?.[0] || 'Ragi';
  const deficiency = record?.deficiency_status || 'Balanced';
  const tip = advisory?.interventions?.[0] || '';
  return `Soil type: ${soilType}. Nutrient status: ${deficiency}. Recommended crop: ${crop}. ${tip}`;
}

export default function Dashboard() {
  const [isMounted, setIsMounted] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');

  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authLocation, setAuthLocation] = useState('');
  const [authFarmType, setAuthFarmType] = useState('Staple Grains');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [sidebarLang, setSidebarLang] = useState('en');
  const [voiceLanguage, setVoiceLanguage] = useState('kn-IN');
  const [totalTests, setTotalTests] = useState(0);
  const [optimalRatio, setOptimalRatio] = useState('0%');
  const [records, setRecords] = useState([]);
  const [latestPrediction, setLatestPrediction] = useState(null);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [advisorQuestion, setAdvisorQuestion] = useState('');
  const [advisorReply, setAdvisorReply] = useState('');
  const [askingAdvisor, setAskingAdvisor] = useState(false);

  const [nitrogen, setNitrogen] = useState('');
  const [phosphorus, setPhosphorus] = useState('');
  const [potassium, setPotassium] = useState('');
  const [ph, setPh] = useState('');
  const [organicMatter, setOrganicMatter] = useState('');
  const [moistureContent, setMoistureContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [galleryPreviewUrl, setGalleryPreviewUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const videoRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [mediaStream, setMediaStream] = useState(null);
  const [cameraPreviewUrl, setCameraPreviewUrl] = useState(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const selectSidebarLanguage = (nextLang) => {
    setSidebarLang(nextLang);
    if (nextLang === 'hi') setVoiceLanguage('hi-IN');
    else if (nextLang === 'kn') setVoiceLanguage('kn-IN');
  };

  const cycleSidebarLanguage = () => {
    const nextLang = sidebarLang === 'en' ? 'kn' : sidebarLang === 'kn' ? 'hi' : 'en';
    selectSidebarLanguage(nextLang);
  };

  const sidebarText = SIDEBAR_I18N[sidebarLang] || SIDEBAR_I18N.en;
  const currentText = MAIN_LABELS[sidebarLang] || MAIN_LABELS.en;

  const normalizeRecord = (row) => {
    if (!row || typeof row !== 'object') return null;
    const derivedCondition =
      row.condition ||
      (row.soil_health_score != null && Number(row.soil_health_score) >= 65
        ? 'Good'
        : row.deficiency_status && !/balanced|none|optimal/i.test(String(row.deficiency_status))
        ? 'Needs Conditioning'
        : 'Good');

    return {
      ...row,
      image_path: row.image_path ?? row.image_url ?? null,
      llm_advisory: row.llm_advisory || null,
      nitrogen_level: row.nitrogen_level ?? row.nitrogen ?? null,
      phosphorus_level: row.phosphorus_level ?? row.phosphorus ?? null,
      potassium_level: row.potassium_level ?? row.potassium ?? null,
      ph_level: row.ph_level ?? row.ph ?? null,
      soil_health_score:
        row.soil_health_score != null && !isNaN(Number(row.soil_health_score))
          ? Number(row.soil_health_score)
          : null,
      degradation_risk_index:
        row.degradation_risk_index != null && !isNaN(Number(row.degradation_risk_index))
          ? Number(row.degradation_risk_index)
          : null,
      deficiency_status: row.deficiency_status || 'Balanced',
      fertilizer_advice: row.fertilizer_advice || '',
      shap_top_features: parseShapFeatures(row.shap_top_features),
      gradcamImage:
        row.gradcamImage ||
        row.gradcam_url ||
        row.gradcam_path ||
        (row.gradcam_base64 ? `data:image/png;base64,${row.gradcam_base64}` : null),
      condition: derivedCondition,
    };
  };

  const fetchDashboardData = async (userId) => {
    try {
      const query = userId ? `?user_id=${userId}` : '';
      const response = await fetch(`/api/soil-upload${query}`);
      const result = await response.json();
      const rawList = Array.isArray(result)
        ? result
        : result.records || result.data || result.rows || [];
      const fetchedRecords = rawList.map(normalizeRecord).filter(Boolean);

      if (response.ok) {
        setRecords(fetchedRecords);
        setTotalTests(fetchedRecords.length);
        if (fetchedRecords.length > 0 && !selectedReportId) {
          setSelectedReportId(fetchedRecords[0].id);
        }
        if (fetchedRecords.length > 0) {
          const goodCount = fetchedRecords.filter((r) => r.condition === 'Good').length;
          const ratio = Math.round((goodCount / fetchedRecords.length) * 100);
          setOptimalRatio(`${ratio}%`);
        } else {
          setOptimalRatio('100%');
        }
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchDashboardData(currentUser.id);
    }
  }, [currentUser]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = authEmail.trim().toLowerCase();
    const gmailRegex = /^[a-z0-9._%+-]+@gmail\.com$/;

    if (!gmailRegex.test(cleanEmail)) {
      alert('Invalid Email: Please enter a valid @gmail.com address.');
      return;
    }

    if (authMode === 'signup') {
      if (authPhone.trim() !== '' && !/^\d{10}$/.test(authPhone.trim())) {
        alert('Validation Error: Phone number must be exactly 10 digits.');
        return;
      }
      if (authPassword.length < 8) {
        alert('Weak Password: Password must be at least 8 characters long.');
        return;
      }
      if (authPassword !== authConfirmPassword) {
        alert('Password Mismatch: Password and Confirm Password do not match.');
        return;
      }
    }

    setAuthLoading(true);
    const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';

    try {
      const payload =
        authMode === 'signup'
          ? {
              name: authName.trim(),
              email: cleanEmail,
              phone: authPhone.trim(),
              location: authLocation.trim(),
              farmType: authFarmType,
              password: authPassword,
              confirmPassword: authConfirmPassword,
            }
          : { email: cleanEmail, password: authPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok) {
        setCurrentUser(data.user || { id: 1, name: authName || 'Farmer', email: cleanEmail });
        setAuthEmail('');
        setAuthPhone('');
        setAuthLocation('');
        setAuthPassword('');
        setAuthConfirmPassword('');
        setAuthName('');
        setShowPassword(false);
        setShowConfirmPassword(false);
      } else {
        alert('Error: ' + (data.error || 'Authentication failed.'));
      }
    } catch (err) {
      console.error(err);
      alert('Authentication request failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    if (cameraActive && mediaStream && videoRef.current) {
      videoRef.current.srcObject = mediaStream;
    }
  }, [cameraActive, mediaStream]);

  const handleGalleryFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setGalleryPreviewUrl(URL.createObjectURL(file));
      setCameraPreviewUrl(null);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      setMediaStream(stream);
      setCameraActive(true);
    } catch (err) {
      console.error('Camera Error:', err);
      alert(`Camera failed (${err.name}): ${err.message}. Please check browser permissions.`);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `soil_capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
      setImageFile(file);
      setCameraPreviewUrl(URL.createObjectURL(blob));
      setGalleryPreviewUrl(null);
      stopCamera();
    }, 'image/jpeg');
  };

  const stopCamera = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      setMediaStream(null);
    }
    setCameraActive(false);
  };

  const handlePhChange = (e) => {
    const val = parseFloat(e.target.value);
    if (val > 14) {
      alert('pH level cannot exceed 14.');
      setPh('14');
    } else if (val < 0) {
      setPh('0');
    } else {
      setPh(e.target.value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageFile) {
      alert('Please upload a soil image or capture one via live camera.');
      return;
    }
    if (parseFloat(ph) > 14) {
      alert('pH level cannot exceed 14.');
      return;
    }

    setSubmitting(true);

    const formData = new FormData();
    formData.append('user_id', currentUser.id);
    formData.append('lang', sidebarLang);
    formData.append('nitrogen', nitrogen);
    formData.append('phosphorus', phosphorus);
    formData.append('potassium', potassium);
    formData.append('ph', ph);
    formData.append('organicMatter', organicMatter);
    formData.append('moistureContent', moistureContent);
    formData.append('image', imageFile);

    try {
      const res = await fetch('/api/soil-upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (res.ok) {
        const diag = data.diagnostics || data.prediction || {};
        const rec = data.record || {};
        const merged = normalizeRecord({
          ...rec,
          llm_advisory: data.llm_advisory ?? diag.llm_advisory ?? rec.llm_advisory ?? null,
          soil_type: diag.soil_type ?? rec.soil_type ?? null,
          confidence: diag.confidence ?? rec.confidence ?? null,
          soil_health_score: diag.soil_health_score ?? rec.soil_health_score ?? data.soil_health_score ?? null,
          degradation_risk_index:
            diag.degradation_risk_index ?? rec.degradation_risk_index ?? data.degradation_risk_index ?? null,
          deficiency_status: diag.deficiency_status ?? rec.deficiency_status ?? data.deficiency_status ?? 'Balanced',
          fertilizer_advice: diag.fertilizer_advice ?? rec.fertilizer_advice ?? data.fertilizer_advice ?? '',
          shap_top_features: diag.shap_top_features ?? rec.shap_top_features ?? data.shap_top_features ?? [],
          gradcam_url: diag.gradcam_url ?? rec.gradcam_url ?? data.gradcam_url ?? null,
          gradcam_path: diag.gradcam_path ?? rec.gradcam_path ?? data.gradcam_path ?? null,
          gradcam_base64: diag.gradcam_base64 ?? rec.gradcam_base64 ?? data.gradcam_base64 ?? null,
          imagePath: data.imagePath ?? data.image_path ?? rec.image_path ?? rec.image_url ?? null,
          sampleName: rec.sample_name ?? imageFile?.name ?? 'Soil Specimen',
          crop: rec.recommended_crop ?? diag.recommended_crop ?? null,
          condition: rec.condition ?? diag.condition ?? null,
        });

        setLatestPrediction(merged);
        if (rec.id) {
          setSelectedReportId(rec.id);
        }
        await fetchDashboardData(currentUser.id);
        setNitrogen('');
        setPhosphorus('');
        setPotassium('');
        setPh('');
        setOrganicMatter('');
        setMoistureContent('');
        setImageFile(null);
        setGalleryPreviewUrl(null);
        setCameraPreviewUrl(null);
        setActiveTab('reports');
      } else {
        alert('Error: ' + (data.error || data.details || 'Failed to analyze soil sample.'));
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to backend server route.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isMounted) return null;

  if (!currentUser) {
    return (
      <div
        className={`min-h-screen relative overflow-hidden flex items-center justify-center p-4 md:p-8 transition-colors duration-300 ${
          isDarkMode ? 'bg-[#050b09] text-white' : 'bg-[#edf5f0] text-slate-900'
        }`}
      >
        {/* Ambient Aurora Glow */}
        <div
          className={`pointer-events-none absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full blur-[140px] ${
            isDarkMode ? 'bg-emerald-500/20' : 'bg-emerald-300/45'
          }`}
        />
        <div
          className={`pointer-events-none absolute -bottom-32 -right-24 w-[30rem] h-[30rem] rounded-full blur-[150px] ${
            isDarkMode ? 'bg-lime-400/15' : 'bg-amber-200/50'
          }`}
        />

        <div
          className={`relative z-10 max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 rounded-[2.5rem] border overflow-hidden transition-all ${
            isDarkMode
              ? 'bg-slate-900/80 border-emerald-400/20 shadow-[0_25px_90px_-15px_rgba(0,0,0,0.85)] backdrop-blur-2xl'
              : 'bg-white/95 border-emerald-900/10 shadow-[0_24px_70px_-20px_rgba(16,82,52,0.18)] backdrop-blur-xl'
          }`}
        >
          {/* Left Feel-Good Field Showcase */}
          <div
            className={`lg:col-span-5 p-8 md:p-10 flex flex-col justify-between relative overflow-hidden ${
              isDarkMode
                ? 'bg-gradient-to-br from-emerald-950 via-[#092118] to-[#050d0a] text-white'
                : 'bg-gradient-to-br from-[#e4f3ea] via-[#f1f8f3] to-[#fbf7eb] border-b lg:border-b-0 lg:border-r border-emerald-900/10 text-slate-900'
            }`}
          >
            <div className="space-y-6 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-bold tracking-wider uppercase ${
                    isDarkMode
                      ? 'bg-emerald-400/15 border-emerald-400/30 text-emerald-300'
                      : 'bg-white/90 border-emerald-700/15 text-emerald-800 shadow-2xs'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Smart Agritech Studio</span>
                </span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                    isDarkMode ? 'bg-white/10 text-emerald-200' : 'bg-emerald-900/5 text-emerald-900'
                  }`}
                >
                  🌾 Karnataka Ready
                </span>
              </div>

              <div className="space-y-3">
                <div
                  className={`w-16 h-16 rounded-3xl border flex items-center justify-center text-3xl transition-transform duration-300 hover:scale-105 ${
                    isDarkMode
                      ? 'bg-gradient-to-br from-emerald-500/25 to-lime-400/10 border-emerald-400/35 shadow-lg shadow-emerald-950/70'
                      : 'bg-white border-emerald-200 shadow-sm'
                  }`}
                >
                  🌿
                </div>
                <h1 className="text-3xl md:text-4xl font-black tracking-tight leading-[1.08]">
                  SoilSense <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>AI</span>
                </h1>
                <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-emerald-100/75' : 'text-slate-600'}`}>
                  Every field tells a story. Snap your soil, read nutrients with SHAP clarity, and get guidance in English, ಕನ್ನಡ, or हिन्दी.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {[
                  { icon: '📸', label: 'Soil Vision' },
                  { icon: '🧪', label: 'NPK + pH' },
                  { icon: '🗣️', label: 'Voice & AI' },
                ].map((pill) => (
                  <div
                    key={pill.label}
                    className={`px-3 py-2.5 rounded-2xl border text-center transition ${
                      isDarkMode
                        ? 'bg-white/5 border-emerald-400/15 text-emerald-100'
                        : 'bg-white/85 border-emerald-900/10 text-slate-700 shadow-2xs'
                    }`}
                  >
                    <div className="text-base">{pill.icon}</div>
                    <div className="text-[10px] font-bold tracking-wide mt-0.5">{pill.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className={`my-7 p-5 rounded-3xl border space-y-3 relative z-10 ${
                isDarkMode
                  ? 'bg-black/35 border-emerald-400/20 backdrop-blur-md'
                  : 'bg-white/95 border-emerald-900/10 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-bold uppercase tracking-wider ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>
                  Healthy Root Zone
                </span>
                <span className={`font-mono text-[11px] font-bold ${isDarkMode ? 'text-teal-300' : 'text-teal-700'}`}>
                  pH 6.0 – 7.5
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-rose-500 via-emerald-400 to-indigo-500 relative">
                <div className="w-4 h-4 rounded-full bg-white border-2 border-emerald-900 shadow-md absolute -top-0.5 left-[48%]" />
              </div>
              <div className={`flex justify-between text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                <span>Acidic</span>
                <span>Optimal</span>
                <span>Alkaline</span>
              </div>
            </div>

            <div className={`flex items-center justify-between gap-2 text-xs relative z-10 ${isDarkMode ? 'text-emerald-200/80' : 'text-slate-600'}`}>
              <span className="font-semibold">EN • ಕನ್ನಡ • हिन्दी</span>
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`px-3.5 py-1.5 rounded-full font-bold transition cursor-pointer ${
                  isDarkMode
                    ? 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                    : 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-2xs'
                }`}
              >
                {isDarkMode ? '☀️ Light Theme' : '🌙 Dark Theme'}
              </button>
            </div>
          </div>

          {/* Right Interactive Sign In / Sign Up Card */}
          <div className="lg:col-span-7 p-8 md:p-10 flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-black tracking-tight">
                    {authMode === 'signup' ? 'Join SoilSense AI' : 'Welcome Back, Farmer'}
                  </h2>
                  <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {authMode === 'signup'
                      ? 'Create your personal field vault in seconds'
                      : 'Sign in with Google or your email to view your field records'}
                  </p>
                </div>

                <div
                  className={`inline-flex p-1 rounded-full border ${
                    isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                        : isDarkMode
                        ? 'text-slate-400 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer ${
                      authMode === 'signup'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                        : isDarkMode
                        ? 'text-slate-400 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <GoogleAuthButton
                  isDarkMode={isDarkMode}
                  labelMode={authMode}
                  onSuccess={(user) => setCurrentUser(user)}
                />

                <div className="relative flex items-center py-1">
                  <div className={`flex-grow border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`} />
                  <span className={`px-3 text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    or continue with email
                  </span>
                  <div className={`flex-grow border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`} />
                </div>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {authMode === 'signup' && (
                  <>
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        className={`w-full border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
                          isDarkMode
                            ? 'bg-slate-950/90 border-slate-800 text-white placeholder:text-slate-600'
                            : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                        }`}
                        placeholder="e.g. Manasa M B"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className={`block text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          Phone <span className={`${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'} normal-case font-normal`}>(10 digits)</span>
                        </label>
                        <input
                          type="tel"
                          value={authPhone}
                          maxLength={10}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '');
                            if (val.length <= 10) setAuthPhone(val);
                          }}
                          className={`w-full border rounded-2xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
                            isDarkMode
                              ? 'bg-slate-950/90 border-slate-800 text-white placeholder:text-slate-600'
                              : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                          }`}
                          placeholder="9876543210"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={`block text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          District / Location
                        </label>
                        <input
                          type="text"
                          value={authLocation}
                          onChange={(e) => setAuthLocation(e.target.value)}
                          className={`w-full border rounded-2xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
                            isDarkMode
                              ? 'bg-slate-950/90 border-slate-800 text-white placeholder:text-slate-600'
                              : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                          }`}
                          placeholder="e.g. Tumkur"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        Primary Farming Focus
                      </label>
                      <select
                        value={authFarmType}
                        onChange={(e) => setAuthFarmType(e.target.value)}
                        className={`w-full border rounded-2xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
                          isDarkMode
                            ? 'bg-slate-950/90 border-slate-800 text-white'
                            : 'bg-slate-50 border-slate-300 text-slate-900'
                        }`}
                      >
                        <option value="Staple Grains">Staple Grains & Millets</option>
                        <option value="Horticulture">Horticulture & Vegetables</option>
                        <option value="Cash Crops">Cash Crops (Sugarcane / Paddy)</option>
                        <option value="Mixed Cultivation">Mixed Cultivation</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label className={`block text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Gmail Address
                  </label>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    pattern="^[a-zA-Z0-9._%+\-]+@gmail\.com$"
                    className={`w-full border rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
                      isDarkMode
                        ? 'bg-slate-950/90 border-slate-800 text-white placeholder:text-slate-600'
                        : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                    }`}
                    placeholder="yourname@gmail.com"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className={`block text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Password <span className={`${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'} normal-case font-normal`}>(Min 8 chars)</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      minLength={8}
                      className={`w-full border rounded-2xl px-4 py-2.5 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
                        isDarkMode
                          ? 'bg-slate-950/90 border-slate-800 text-white placeholder:text-slate-600'
                          : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                      }`}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-emerald-500 transition cursor-pointer"
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>

                {authMode === 'signup' && (
                  <div className="space-y-1">
                    <label className={`block text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={authConfirmPassword}
                        onChange={(e) => setAuthConfirmPassword(e.target.value)}
                        className={`w-full border rounded-2xl px-4 py-2.5 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
                          isDarkMode
                            ? 'bg-slate-950/90 border-slate-800 text-white placeholder:text-slate-600'
                            : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                        }`}
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-emerald-500 transition cursor-pointer"
                      >
                        {showConfirmPassword ? '🙈' : '👁️'}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:brightness-110 transition-all font-extrabold rounded-2xl text-white shadow-lg shadow-emerald-600/25 disabled:opacity-50 text-sm tracking-wide cursor-pointer"
                >
                  {authLoading
                    ? 'Authenticating...'
                    : authMode === 'signup'
                    ? 'Create Farmer Vault →'
                    : 'Enter Dashboard →'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const parsedPh = parseFloat(ph);
  const phIndicatorPercent = !isNaN(parsedPh) ? Math.min(100, Math.max(0, (parsedPh / 14) * 100)) : 50;

  const activeRecord = latestPrediction || records[0] || null;
  const activeLlm = activeRecord?.llm_advisory || null;

  const activeSoilType =
    (sidebarLang === 'kn' &&
      (activeLlm?.localized_soil_type
        ? toPureKannada(activeLlm.localized_soil_type, 'ಮಣ್ಣು')
        : activeRecord?.soil_type
        ? toPureKannada(activeRecord.soil_type, 'ಮಣ್ಣು')
        : null)) ||
    (sidebarLang === 'hi' &&
      (activeLlm?.localized_soil_type
        ? toPureHindi(activeLlm.localized_soil_type, 'मिट्टी')
        : activeRecord?.soil_type
        ? toPureHindi(activeRecord.soil_type, 'मिट्टी')
        : null)) ||
    activeRecord?.soil_type ||
    null;

  const activeConfidence = activeRecord?.confidence != null ? Number(activeRecord.confidence) : null;
  const activeSampleName = activeRecord?.sampleName || activeRecord?.sample_name || 'No Sample Yet';
  const activeCrop =
    (sidebarLang === 'kn' &&
      (activeLlm?.localized_crops
        ? translateCropToKannada(activeLlm.localized_crops)
        : activeRecord?.crop || activeRecord?.recommended_crop
        ? translateCropToKannada(activeRecord.crop || activeRecord.recommended_crop)
        : null)) ||
    (sidebarLang === 'hi' &&
      (activeLlm?.localized_crops
        ? translateCropToHindi(activeLlm.localized_crops)
        : activeRecord?.crop || activeRecord?.recommended_crop
        ? translateCropToHindi(activeRecord.crop || activeRecord.recommended_crop)
        : null)) ||
    activeRecord?.crop ||
    activeRecord?.recommended_crop ||
    'Upload a sample to match';
  const activeCondition = activeRecord?.condition || null;
  const activeImage = activeRecord?.imagePath || activeRecord?.image_path || null;

  const activeHealthScore =
    activeRecord?.soil_health_score != null ? Number(activeRecord.soil_health_score) : null;

  const activeRiskIndex =
    activeRecord?.degradation_risk_index != null ? Number(activeRecord.degradation_risk_index) : null;

  const activeDeficiency =
    (sidebarLang === 'kn' &&
      toPureKannada(activeLlm?.localized_deficiency || activeRecord?.deficiency_status, 'ಸಮತೋಲಿತ')) ||
    (sidebarLang === 'hi' &&
      toPureHindi(activeLlm?.localized_deficiency || activeRecord?.deficiency_status, 'संतुलित')) ||
    activeRecord?.deficiency_status ||
    'Balanced';

  const activeFertilizerAdvice =
    activeLlm?.advisory_text || activeRecord?.fertilizer_advice || '';

  const activeShapFeatures = parseShapFeatures(activeRecord?.shap_top_features);

  const reportRecord = records.find((r) => r.id === selectedReportId) || records[0] || null;
  const reportLlm = reportRecord?.llm_advisory || null;
  const reportShapFeatures = parseShapFeatures(reportRecord?.shap_top_features);
  const reportAdvisory = reportRecord
    ? getSoilAdvisory(
        reportRecord.soil_type,
        reportRecord.ph_level,
        reportRecord.nitrogen_level,
        reportRecord.phosphorus_level,
        reportRecord.potassium_level,
        reportRecord.fertilizer_advice,
        reportRecord.deficiency_status,
        reportLlm,
        sidebarLang
      )
    : getSoilAdvisory(activeSoilType, 6.5, 45, 30, 25, activeFertilizerAdvice, activeDeficiency, activeLlm, sidebarLang);

  const displayReportSoilType =
    sidebarLang === 'kn'
      ? toPureKannada(reportLlm?.localized_soil_type || reportRecord?.soil_type || activeSoilType, 'ಮಣ್ಣು')
      : sidebarLang === 'hi'
      ? toPureHindi(reportLlm?.localized_soil_type || reportRecord?.soil_type || activeSoilType, 'मिट्टी')
      : reportRecord?.soil_type || activeSoilType || '—';

  const degradationTrend = analyzeDegradationTrend(records);
  const voiceScript = buildVoiceAdvisoryScript(reportRecord, reportAdvisory, voiceLanguage, sidebarLang);

  const handleAskAdvisor = async (e) => {
    e.preventDefault();
    const question = advisorQuestion.trim();
    if (!question) return;

    setAskingAdvisor(true);
    const soilLabel = reportRecord?.soil_type || activeSoilType || 'Soil';
    const healthText =
      reportRecord?.soil_health_score != null
        ? `${Number(reportRecord.soil_health_score).toFixed(1)}/100`
        : '—';

    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          lang: sidebarLang,
          soil_type: soilLabel,
          deficiency_status: reportRecord?.deficiency_status || activeDeficiency,
          soil_health_score: reportRecord?.soil_health_score ?? activeHealthScore,
          ph: reportRecord?.ph_level ?? null,
          nitrogen: reportRecord?.nitrogen_level ?? null,
          phosphorus: reportRecord?.phosphorus_level ?? null,
          potassium: reportRecord?.potassium_level ?? null,
          recommended_crops: [
            ...reportAdvisory.primaryCrops,
            ...reportAdvisory.milletsAndGrains,
            ...reportAdvisory.floricultureAndHorticulture,
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const answer = data.answer || data.reply || data.advisory_text;
        if (answer) {
          setAdvisorReply(answer);
          setAskingAdvisor(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Advisor API unavailable, using contextual summary:', err);
    }

    const allCrops = [
      ...new Set([
        ...reportAdvisory.primaryCrops,
        ...reportAdvisory.milletsAndGrains,
        ...reportAdvisory.floricultureAndHorticulture,
      ]),
    ];

    if (sidebarLang === 'kn') {
      const knSoil = toPureKannada(soilLabel, 'ಮಣ್ಣು');
      const knAdvice = toPureKannada(reportLlm?.advisory_text || reportAdvisory.interventions[0], 'ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಸಿ');
      setAdvisorReply(
        `${knSoil} (${healthText}) ಸೂಕ್ತ ಬೆಳೆಗಳು: ${allCrops.join(', ')}. ಸಲಹೆ: ${knAdvice}.`
      );
    } else if (sidebarLang === 'hi') {
      const hiSoil = toPureHindi(soilLabel, 'मिट्टी');
      const hiAdvice = toPureHindi(reportLlm?.advisory_text || reportAdvisory.interventions[0], 'जैविक खाद का उपयोग करें');
      setAdvisorReply(
        `${hiSoil} (${healthText}) के लिए उपयुक्त फसलें: ${allCrops.join(', ')}। सलाह: ${hiAdvice}।`
      );
    } else {
      setAdvisorReply(
        `${soilLabel} (Health ${healthText}) suitable crops: ${allCrops.join(', ')}. ${reportAdvisory.interventions[0]}`
      );
    }
    setAskingAdvisor(false);
  };

  const cardSurface = isDarkMode
    ? 'bg-slate-900/80 border-slate-800 text-white'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-sm';
  const subCardSurface = isDarkMode
    ? 'bg-slate-950/75 border-slate-800 text-white'
    : 'bg-slate-50 border-slate-200/80 text-slate-900';
  const inputSurface = isDarkMode
    ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400';
  const mutedText = isDarkMode ? 'text-slate-400' : 'text-slate-600';
  const accentText = isDarkMode ? 'text-emerald-400' : 'text-emerald-700';

  return (
    <div className={`flex h-screen overflow-hidden relative transition-colors duration-300 ${isDarkMode ? 'bg-[#070d0b] text-white' : 'bg-[#f3f6f4] text-slate-900'}`}>
      <aside className={`w-72 border-r p-5 flex flex-col justify-between h-full shrink-0 z-10 transition-colors print:hidden ${isDarkMode ? 'bg-slate-900/75 border-emerald-950/60 backdrop-blur-xl' : 'bg-white border-slate-200'}`}>
        <div className="space-y-5">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-sm">
              🌱
            </div>
            <div>
              <h1 className="font-black tracking-tight text-lg leading-tight">{sidebarText.brand}</h1>
              <p className={`text-[10px] font-bold tracking-wider uppercase mt-0.5 ${accentText}`}>{sidebarText.subtitle}</p>
            </div>
          </div>

          <div
            onClick={() => setActiveTab('profile')}
            className={`cursor-pointer p-3.5 rounded-2xl border text-xs space-y-1 transition ${isDarkMode ? 'bg-slate-950/70 border-slate-800 hover:border-emerald-500/50' : 'bg-emerald-50/70 border-emerald-200/80 hover:border-emerald-400'}`}
          >
            <div className="flex items-center justify-between">
              <span className={`font-bold uppercase text-[10px] tracking-wider ${accentText}`}>● {sidebarText.activeVault}</span>
              <span className={`font-mono text-[10px] ${mutedText}`}>UID #{currentUser.id}</span>
            </div>
            <p className="font-extrabold truncate text-sm pt-0.5">{currentUser.name}</p>
            <p className={`text-[11px] truncate ${mutedText}`}>{currentUser.email}</p>
          </div>

          <nav className="space-y-1.5">
            {[
              { id: 'dashboard', label: sidebarText.dashboard, icon: '⚡' },
              { id: 'soil-analysis', label: sidebarText.soilAnalysis, icon: '🧠' },
              { id: 'crop-recommendation', label: sidebarText.cropRecommendation, icon: '🌾' },
              { id: 'analysis-history', label: sidebarText.analysisHistory, icon: '🗄️' },
              { id: 'reports', label: sidebarText.reports, icon: '📑' },
              { id: 'profile', label: sidebarText.profile, icon: '👤' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-2xl font-bold text-xs tracking-wide transition-all ${
                  activeTab === item.id
                    ? 'bg-emerald-600 text-white shadow-sm translate-x-0.5'
                    : isDarkMode
                    ? 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className={`space-y-3 pt-4 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider px-1">
              <span className={mutedText}>Language</span>
              <button
                type="button"
                onClick={cycleSidebarLanguage}
                className={`${accentText} hover:underline font-bold normal-case text-[11px]`}
              >
                Cycle →
              </button>
            </div>
            <div className={`grid grid-cols-3 gap-1 p-1 rounded-xl border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
              {[
                { code: 'en', label: 'EN' },
                { code: 'kn', label: 'ಕನ್ನಡ' },
                { code: 'hi', label: 'हिन्दी' },
              ].map((langOpt) => (
                <button
                  key={langOpt.code}
                  type="button"
                  onClick={() => selectSidebarLanguage(langOpt.code)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                    sidebarLang === langOpt.code
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : isDarkMode
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {langOpt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`w-full py-2 rounded-xl border text-xs font-bold transition ${isDarkMode ? 'bg-slate-800/70 text-slate-200 border-slate-700 hover:bg-slate-800' : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200/70'}`}
          >
            {isDarkMode ? '☀️ Light' : '🌙 Dark'}
          </button>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              setCurrentUser(null);
            }}
            className={`w-full py-2.5 rounded-xl border text-xs font-bold transition ${isDarkMode ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-400' : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'}`}
          >
            🚪 {sidebarText.signOut}
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto space-y-8 relative z-10">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className={`p-8 rounded-[2rem] border relative overflow-hidden ${isDarkMode ? 'bg-gradient-to-r from-emerald-950/80 via-slate-900/90 to-teal-950/60 border-emerald-800/40 text-white' : 'bg-white border-emerald-200/90 text-slate-900 shadow-sm'}`}>
              <div className="max-w-2xl space-y-3 relative z-10">
                <div className="flex flex-wrap gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'bg-emerald-400/20 border-emerald-400/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isDarkMode ? 'bg-emerald-400 animate-ping' : 'bg-emerald-600'}`} />
                    Vision + SHAP + LLM
                  </span>
                  <span className={`inline-block px-3 py-1 rounded-full border text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'bg-teal-400/15 border-teal-400/30 text-teal-200' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                    224×224 + NPK
                  </span>
                </div>
                <h1 className="text-3xl md:text-4xl font-black tracking-tight leading-tight">
                  {currentText.heroTitle}
                </h1>
                <p className={`text-sm ${isDarkMode ? 'text-emerald-100/80' : 'text-slate-600'}`}>{currentText.heroDesc}</p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    onClick={() => setActiveTab('soil-analysis')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-sm transition"
                  >
                    + {sidebarText.soilAnalysis}
                  </button>
                  <button
                    onClick={() => setActiveTab('reports')}
                    className={`px-5 py-2.5 rounded-xl border font-bold text-xs transition ${isDarkMode ? 'bg-emerald-950/60 text-emerald-200 border-emerald-400/30 hover:bg-emerald-900/60' : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'}`}
                  >
                    📑 {sidebarText.reports}
                  </button>
                </div>
              </div>
            </div>

            <div className={`p-6 md:p-7 rounded-[2rem] border ${cardSurface}`}>
              <div className={`flex flex-wrap items-center justify-between gap-2 pb-5 border-b ${isDarkMode ? 'border-slate-800/60' : 'border-slate-200'}`}>
                <div>
                  <h2 className="text-xl font-black mt-0.5">
                    {currentText.sample}: <span className={accentText}>{activeSampleName}</span>
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setActiveTab('reports')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${isDarkMode ? 'bg-teal-500/20 text-teal-300 border-teal-500/30 hover:bg-teal-500/30' : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'}`}
                  >
                    {sidebarText.reports} →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-start">
                <div className="lg:col-span-3 flex flex-col items-center justify-center">
                  {activeImage ? (
                    <img
                      src={activeImage}
                      alt="Analyzed soil specimen"
                      className="w-36 h-36 rounded-2xl object-cover border-2 border-emerald-500/50 shadow-sm"
                    />
                  ) : (
                    <div className={`w-36 h-36 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center p-3 ${isDarkMode ? 'border-slate-700 bg-slate-950/60 text-slate-400' : 'border-slate-300 bg-slate-50 text-slate-500'}`}>
                      <span className="text-2xl mb-1">📷</span>
                    </div>
                  )}
                </div>

                <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-slate-950/80 border-emerald-500/30' : 'bg-emerald-50/50 border-emerald-200/80'}`}>
                  <div>
                    <p className={`text-xs ${mutedText}`}>{currentText.sample}</p>
                    <p className={`text-2xl md:text-3xl font-black tracking-tight mt-0.5 ${accentText}`}>
                      {activeSoilType || '—'}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className={mutedText}>Confidence</span>
                      <span className={`font-mono ${isDarkMode ? 'text-teal-300' : 'text-teal-700'}`}>
                        {activeConfidence != null ? `${activeConfidence.toFixed(2)}%` : '—'}
                      </span>
                    </div>
                    <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                        style={{ width: `${activeConfidence != null ? Math.min(100, Math.max(0, activeConfidence)) : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs">
                    <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <span className={`text-[10px] uppercase font-bold block ${mutedText}`}>{currentText.healthScore}</span>
                      <span className={`font-extrabold ${accentText}`}>
                        {activeHealthScore != null ? `${activeHealthScore.toFixed(1)} / 100` : '—'}
                      </span>
                    </div>
                    <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <span className={`text-[10px] uppercase font-bold block ${mutedText}`}>{currentText.riskIndex}</span>
                      <span className={`font-extrabold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                        {activeRiskIndex != null ? activeRiskIndex.toFixed(2) : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`lg:col-span-4 p-5 rounded-2xl border space-y-3 ${subCardSurface}`}>
                  <div>
                    <p className={`text-xs ${mutedText}`}>{currentText.crop}</p>
                    <p className="text-lg font-extrabold mt-0.5">{activeCrop}</p>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs">
                    <span className={mutedText}>{currentText.deficiency}:</span>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold border ${isDarkMode ? 'bg-teal-500/15 text-teal-300 border-teal-500/30' : 'bg-teal-50 text-teal-800 border-teal-200'}`}>
                      {activeDeficiency}
                    </span>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs">
                    <span className={mutedText}>{currentText.condition}:</span>
                    {activeCondition ? (
                      <span className={`px-2.5 py-1 rounded-full font-bold ${activeCondition === 'Good' ? (isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-800') : (isDarkMode ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-100 text-amber-800')}`}>
                        {activeCondition === 'Good' ? currentText.good : currentText.bad}
                      </span>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </div>
                  {activeFertilizerAdvice && (
                    <p className={`text-[11px] pt-1 border-t ${mutedText} ${isDarkMode ? 'border-slate-800/60' : 'border-slate-200'}`}>
                      {activeFertilizerAdvice}
                    </p>
                  )}
                </div>
              </div>

              {activeShapFeatures.length > 0 && (
                <div className={`mt-6 pt-5 border-t ${isDarkMode ? 'border-slate-800/70' : 'border-slate-200'}`}>
                  <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-3 ${accentText}`}>
                    {currentText.shapTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {activeShapFeatures.map((item, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center justify-between px-3.5 py-2 rounded-xl border text-xs ${subCardSurface}`}
                      >
                        <span className="font-semibold truncate pr-2">{item.feature}</span>
                        <span className={`font-mono font-bold ${isDarkMode ? 'text-teal-300' : 'text-teal-700'}`}>
                          {item.impact != null
                            ? typeof item.impact === 'number'
                              ? item.impact.toFixed(4)
                              : String(item.impact)
                            : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className={`p-6 rounded-3xl border ${cardSurface}`}>
                <span className={`text-xs font-bold tracking-wider uppercase flex justify-between ${mutedText}`}>{currentText.totalTests} <span>🧪</span></span>
                <div className={`text-4xl font-black mt-3 ${accentText}`}>{loading ? '...' : totalTests}</div>
              </div>

              <div className={`p-6 rounded-3xl border ${cardSurface}`}>
                <span className={`text-xs font-bold tracking-wider uppercase flex justify-between ${mutedText}`}>{currentText.optimalRatio} <span>🌿</span></span>
                <div className={`text-4xl font-black mt-3 ${isDarkMode ? 'text-teal-400' : 'text-teal-700'}`}>{loading ? '...' : optimalRatio}</div>
              </div>

              <div className={`p-6 rounded-3xl border ${cardSurface}`}>
                <span className={`text-xs font-bold tracking-wider uppercase flex justify-between ${mutedText}`}>TREND <span>📈</span></span>
                <div className={`text-lg font-extrabold mt-3 ${accentText}`}>
                  {degradationTrend.trend}
                  {degradationTrend.averageHealthScore != null ? ` (${degradationTrend.averageHealthScore}/100)` : ''}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'soil-analysis' && (
          <div className={`p-8 rounded-[2rem] border space-y-6 ${cardSurface}`}>
            <div>
              <h2 className="text-2xl font-extrabold mt-1">{sidebarText.soilAnalysis}</h2>
              <p className={`text-xs mt-1 ${mutedText}`}>{currentText.heroDesc}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${mutedText}`}>N</label>
                  <input type="number" step="any" value={nitrogen} onChange={(e) => setNitrogen(e.target.value)} required className={`w-full border rounded-xl px-4 py-2.5 text-sm ${inputSurface}`} placeholder="45" />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${mutedText}`}>P</label>
                  <input type="number" step="any" value={phosphorus} onChange={(e) => setPhosphorus(e.target.value)} required className={`w-full border rounded-xl px-4 py-2.5 text-sm ${inputSurface}`} placeholder="30" />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${mutedText}`}>K</label>
                  <input type="number" step="any" value={potassium} onChange={(e) => setPotassium(e.target.value)} required className={`w-full border rounded-xl px-4 py-2.5 text-sm ${inputSurface}`} placeholder="25" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${mutedText}`}>pH (0–14)</label>
                  <input type="number" step="0.1" min="0" max="14" value={ph} onChange={handlePhChange} required className={`w-full border rounded-xl px-4 py-2.5 text-sm ${inputSurface}`} placeholder="6.5" />
                  <div className="mt-2 h-2 w-full rounded-full bg-gradient-to-r from-rose-500 via-emerald-400 to-indigo-500 relative">
                    <div className="w-3 h-3 rounded-full bg-white border border-slate-900 absolute -top-0.5" style={{ left: `calc(${phIndicatorPercent}% - 6px)` }} />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${mutedText}`}>Organic Matter (%)</label>
                  <input type="number" step="any" value={organicMatter} onChange={(e) => setOrganicMatter(e.target.value)} className={`w-full border rounded-xl px-4 py-2.5 text-sm ${inputSurface}`} placeholder="Optional" />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${mutedText}`}>Moisture (%)</label>
                  <input type="number" step="any" value={moistureContent} onChange={(e) => setMoistureContent(e.target.value)} className={`w-full border rounded-xl px-4 py-2.5 text-sm ${inputSurface}`} placeholder="Optional" />
                </div>
              </div>

              <div className={`p-5 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-slate-950/60 border-emerald-500/25' : 'bg-emerald-50/50 border-emerald-200'}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryFileChange}
                    className="text-xs file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500"
                  />
                  {!cameraActive ? (
                    <button type="button" onClick={startCamera} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300' : 'bg-white hover:bg-slate-100 text-emerald-800 border border-slate-300'}`}>
                      📷 Camera
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button type="button" onClick={capturePhoto} className="px-4 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white">
                        Capture
                      </button>
                      <button type="button" onClick={stopCamera} className="px-4 py-2 rounded-xl bg-rose-600 text-xs font-bold text-white">
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {cameraActive && (
                  <video ref={videoRef} autoPlay playsInline className="w-64 h-48 rounded-2xl object-cover border border-emerald-500/40" />
                )}

                {(galleryPreviewUrl || cameraPreviewUrl) && (
                  <div className="flex items-center gap-4 pt-2">
                    <img
                      src={galleryPreviewUrl || cameraPreviewUrl}
                      alt="Specimen preview"
                      className="w-28 h-28 rounded-2xl object-cover border-2 border-emerald-500/50"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 transition font-extrabold rounded-xl text-white text-sm shadow-sm disabled:opacity-50"
              >
                {submitting ? '...' : currentText.runAnalysis}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'crop-recommendation' && (
          <div className="space-y-6">
            <div className={`p-8 rounded-[2rem] border space-y-6 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-extrabold mt-0.5">
                  {sidebarText.cropRecommendation}
                </h2>
                <span className={`px-3.5 py-1.5 rounded-full border text-xs font-bold ${isDarkMode ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                  {displayReportSoilType}
                </span>
              </div>

              <p className={`text-xs ${mutedText}`}>{reportAdvisory.displayCharacteristics}</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className={`p-5 rounded-2xl border space-y-2 ${subCardSurface}`}>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${accentText}`}>1</span>
                  <ul className="space-y-1.5 text-sm font-bold pt-1">
                    {reportAdvisory.primaryCrops.map((crop) => (
                      <li key={crop} className="flex items-center gap-2">
                        <span className={accentText}>●</span> {crop}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`p-5 rounded-2xl border space-y-2 ${subCardSurface}`}>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-teal-400' : 'text-teal-700'}`}>2</span>
                  <ul className="space-y-1.5 text-sm font-bold pt-1">
                    {reportAdvisory.milletsAndGrains.map((crop) => (
                      <li key={crop} className="flex items-center gap-2">
                        <span className={isDarkMode ? 'text-teal-400' : 'text-teal-700'}>●</span> {crop}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`p-5 rounded-2xl border space-y-2 ${subCardSurface}`}>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>3</span>
                  <ul className="space-y-1.5 text-sm font-bold pt-1">
                    {reportAdvisory.floricultureAndHorticulture.map((crop) => (
                      <li key={crop} className="flex items-center gap-2">
                        <span className={isDarkMode ? 'text-amber-400' : 'text-amber-700'}>●</span> {crop}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className={`p-5 rounded-2xl border space-y-2 ${reportAdvisory.interventionNeeded ? (isDarkMode ? 'border-amber-500/30 bg-amber-500/10 text-amber-100' : 'border-amber-200 bg-amber-50 text-amber-950') : (isDarkMode ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-emerald-200 bg-emerald-50 text-emerald-950')}`}>
                <ul className="text-xs space-y-1">
                  {reportAdvisory.interventions.map((tip, idx) => (
                    <li key={idx}>• {tip}</li>
                  ))}
                  <li>• {reportAdvisory.displayIrrigationTip}</li>
                </ul>
              </div>

              <form onSubmit={handleAskAdvisor} className="space-y-3 pt-2">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={advisorQuestion}
                    onChange={(e) => setAdvisorQuestion(e.target.value)}
                    placeholder={
                      sidebarLang === 'kn'
                        ? 'ಬೆಳೆ ಅಥವಾ ಮಣ್ಣಿನ ಬಗ್ಗೆ ಕೇಳಿ...'
                        : sidebarLang === 'hi'
                        ? 'फ़सल या मिट्टी के बारे में पूछें...'
                        : 'Ask about crops or soil...'
                    }
                    className={`flex-1 border rounded-xl px-4 py-2.5 text-sm ${inputSurface}`}
                  />
                  <button
                    type="submit"
                    disabled={askingAdvisor}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs disabled:opacity-50"
                  >
                    {askingAdvisor ? '...' : 'AI'}
                  </button>
                </div>
                {advisorReply && (
                  <div className={`p-4 rounded-2xl border text-xs leading-relaxed ${isDarkMode ? 'bg-slate-950/90 border-emerald-500/30 text-emerald-100' : 'bg-emerald-50/70 border-emerald-200 text-slate-800'}`}>
                    {advisorReply}
                  </div>
                )}
              </form>
            </div>
          </div>
        )}

        {activeTab === 'analysis-history' && (
          <div className={`p-8 rounded-[2rem] border space-y-6 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold mt-0.5">{currentText.tableTitle}</h2>
              <span className={`px-3 py-1 rounded-full border text-xs font-bold ${isDarkMode ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                {records.length}
              </span>
            </div>

            {records.length === 0 ? (
              <p className={`text-sm ${mutedText}`}>—</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className={`border-b uppercase tracking-wider ${mutedText} ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                      <th className="py-3 px-4">{currentText.sample}</th>
                      <th className="py-3 px-4">Soil</th>
                      <th className="py-3 px-4">Confidence</th>
                      <th className="py-3 px-4">{currentText.healthScore}</th>
                      <th className="py-3 px-4">pH</th>
                      <th className="py-3 px-4">{currentText.condition}</th>
                      <th className="py-3 px-4">{currentText.crop}</th>
                      <th className="py-3 px-4">{sidebarText.reports}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/60' : 'divide-slate-200'}`}>
                    {records.map((rec) => {
                      const conf = rec.confidence != null ? Number(rec.confidence) : null;
                      return (
                        <tr key={rec.id} className={`${isDarkMode ? 'hover:bg-emerald-500/5' : 'hover:bg-slate-50'} transition`}>
                          <td className="py-3.5 px-4 font-bold">{rec.sample_name}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-3 py-1 rounded-full border font-extrabold ${isDarkMode ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                              {sidebarLang === 'kn'
                                ? toPureKannada(rec.soil_type, 'ಮಣ್ಣು')
                                : sidebarLang === 'hi'
                                ? toPureHindi(rec.soil_type, 'मिट्टी')
                                : rec.soil_type || '—'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono">
                            {conf != null ? `${conf.toFixed(2)}%` : '—'}
                          </td>
                          <td className={`py-3.5 px-4 font-mono font-bold ${accentText}`}>
                            {rec.soil_health_score != null ? `${Number(rec.soil_health_score).toFixed(1)}/100` : '—'}
                          </td>
                          <td className="py-3.5 px-4 font-mono">{rec.ph_level}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${rec.condition === 'Good' ? (isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-800') : (isDarkMode ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-100 text-amber-800')}`}>
                              {rec.condition === 'Good' ? currentText.good : currentText.bad}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold">
                            {sidebarLang === 'kn'
                              ? translateCropToKannada(rec.recommended_crop)
                              : sidebarLang === 'hi'
                              ? translateCropToHindi(rec.recommended_crop)
                              : rec.recommended_crop}
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => {
                                setSelectedReportId(rec.id);
                                setActiveTab('reports');
                              }}
                              className={`px-3 py-1 rounded-lg border font-bold transition ${isDarkMode ? 'bg-teal-500/15 text-teal-300 border-teal-500/30 hover:bg-teal-500/25' : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'}`}
                            >
                              {sidebarText.reports}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="flex items-center gap-3">
                <label className={`text-xs font-bold uppercase tracking-wider ${mutedText}`}>{currentText.sample}:</label>
                <select
                  value={reportRecord?.id || ''}
                  onChange={(e) => setSelectedReportId(Number(e.target.value))}
                  className={`border rounded-xl px-4 py-2 text-xs font-bold ${inputSurface}`}
                >
                  {records.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.sample_name} — {r.soil_type || '—'} ({r.condition})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={voiceLanguage}
                  onChange={(e) => setVoiceLanguage(e.target.value)}
                  aria-label="Voice advisory language"
                  className={`border rounded-xl px-3 py-2 text-xs font-bold ${inputSurface}`}
                >
                  <option value="kn-IN">ಕನ್ನಡ</option>
                  <option value="hi-IN">हिन्दी</option>
                </select>

                <VoiceAdvisoryButton diagnosisText={voiceScript} lang={voiceLanguage} />

                <button
                  type="button"
                  onClick={() => downloadSoilHealthPdf(reportRecord)}
                  disabled={!reportRecord}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs shadow-sm transition disabled:opacity-50"
                >
                  📄 PDF
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-sm transition"
                >
                  🖨️ Print
                </button>
              </div>
            </div>

            {!reportRecord ? (
              <div className={`p-8 rounded-[2rem] border text-sm ${cardSurface} ${mutedText}`}>
                —
              </div>
            ) : (
              <div className={`p-8 md:p-10 rounded-[2rem] border space-y-8 ${cardSurface}`}>
                <div className={`flex flex-wrap items-start justify-between gap-4 pb-6 border-b ${isDarkMode ? 'border-slate-800/70' : 'border-slate-200'}`}>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-black mt-1">
                      {reportRecord.sample_name}
                    </h2>
                    <p className={`text-xs mt-1 ${mutedText}`}>
                      {currentUser.name} ({currentUser.email}) • {currentUser.location || 'Karnataka'}
                    </p>
                  </div>
                  <div className="text-right text-xs space-y-1">
                    <span className={`inline-block px-3 py-1 rounded-full border font-bold ${isDarkMode ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                      #{reportRecord.id}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-3 flex flex-col items-center gap-3">
                    {reportRecord.image_path ? (
                      <img
                        src={reportRecord.image_path}
                        alt={reportRecord.sample_name}
                        className="w-36 h-36 rounded-2xl object-cover border-2 border-emerald-500/50"
                      />
                    ) : (
                      <div className={`w-36 h-36 rounded-2xl border border-dashed flex items-center justify-center text-xs text-center p-2 ${isDarkMode ? 'border-slate-700 text-slate-400' : 'border-slate-300 text-slate-500'}`}>
                        224×224
                      </div>
                    )}
                  </div>

                  <div className={`md:col-span-9 p-6 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-slate-950/80 border-emerald-500/30' : 'bg-emerald-50/50 border-emerald-200/80'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${accentText}`}>
                        {sidebarText.soilAnalysis}
                      </span>
                      <span className={`text-xs font-mono font-bold ${isDarkMode ? 'text-teal-300' : 'text-teal-700'}`}>
                        {reportRecord.confidence != null ? `${Number(reportRecord.confidence).toFixed(2)}%` : '—'}
                      </span>
                    </div>
                    <p className={`text-2xl font-black ${accentText}`}>
                      {displayReportSoilType}
                    </p>
                    <p className={`text-xs leading-relaxed ${mutedText}`}>
                      {reportAdvisory.displayCharacteristics}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                  {[
                    { label: 'N', value: `${reportRecord.nitrogen_level ?? '—'}` },
                    { label: 'P', value: `${reportRecord.phosphorus_level ?? '—'}` },
                    { label: 'K', value: `${reportRecord.potassium_level ?? '—'}` },
                    { label: 'pH', value: reportRecord.ph_level ?? '—' },
                    {
                      label: currentText.healthScore,
                      value: reportRecord.soil_health_score != null ? `${Number(reportRecord.soil_health_score).toFixed(1)}/100` : '—',
                    },
                    {
                      label: currentText.riskIndex,
                      value: reportRecord.degradation_risk_index != null ? Number(reportRecord.degradation_risk_index).toFixed(2) : '—',
                    },
                  ].map((stat) => (
                    <div key={stat.label} className={`p-4 rounded-2xl border ${subCardSurface}`}>
                      <p className={`text-[11px] font-bold uppercase ${mutedText}`}>{stat.label}</p>
                      <p className={`text-base font-black mt-1 ${accentText}`}>{stat.value}</p>
                    </div>
                  ))}
                </div>

                {reportShapFeatures.length > 0 && (
                  <div>
                    <h3 className={`text-xs font-bold uppercase tracking-wider mb-3 ${mutedText}`}>
                      {currentText.shapTitle}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      {reportShapFeatures.map((item, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-between p-3.5 rounded-2xl border text-xs ${subCardSurface}`}
                        >
                          <span className="font-bold">{item.feature}</span>
                          <span className={`font-mono font-bold ${isDarkMode ? 'text-teal-300' : 'text-teal-700'}`}>
                            {item.impact != null
                              ? typeof item.impact === 'number'
                                ? item.impact.toFixed(4)
                                : String(item.impact)
                              : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className={`p-5 rounded-2xl border space-y-2 ${reportAdvisory.interventionNeeded ? (isDarkMode ? 'border-amber-500/30 bg-amber-500/10 text-amber-100' : 'border-amber-200 bg-amber-50 text-amber-950') : (isDarkMode ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-emerald-200 bg-emerald-50 text-emerald-950')}`}>
                  <ul className="text-xs space-y-1">
                    {reportAdvisory.interventions.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                    <li>• {reportAdvisory.displayIrrigationTip}</li>
                    <li>• {reportAdvisory.displayConditioningTip}</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className={`p-8 rounded-[2rem] border max-w-2xl space-y-5 ${cardSurface}`}>
            <h2 className="text-2xl font-extrabold">{sidebarText.profile}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className={`p-4 rounded-2xl border ${subCardSurface}`}>
                <span className={`uppercase font-bold ${mutedText}`}>Name</span>
                <p className="text-sm font-extrabold mt-1">{currentUser.name}</p>
              </div>
              <div className={`p-4 rounded-2xl border ${subCardSurface}`}>
                <span className={`uppercase font-bold ${mutedText}`}>Email</span>
                <p className="text-sm font-extrabold mt-1">{currentUser.email}</p>
              </div>
              <div className={`p-4 rounded-2xl border ${subCardSurface}`}>
                <span className={`uppercase font-bold ${mutedText}`}>Location</span>
                <p className="text-sm font-extrabold mt-1">{currentUser.location || '—'}</p>
              </div>
              <div className={`p-4 rounded-2xl border ${subCardSurface}`}>
                <span className={`uppercase font-bold ${mutedText}`}>Focus</span>
                <p className="text-sm font-extrabold mt-1">{currentUser.farm_type || 'Staple Grains'}</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}