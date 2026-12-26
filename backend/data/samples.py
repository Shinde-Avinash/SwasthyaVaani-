from __future__ import annotations

from typing import Dict, List

MAYURA_LANGUAGES: Dict[str, str] = {
    "hi-IN": "Hindi (हिन्दी)",
    "mr-IN": "Marathi (मराठी)",
    "ta-IN": "Tamil (தமிழ்)",
    "te-IN": "Telugu (తెలుగు)",
    "kn-IN": "Kannada (ಕನ್ನಡ)",
    "bn-IN": "Bengali (বাংলা)",
    "gu-IN": "Gujarati (ગુજરાતી)",
    "ml-IN": "Malayalam (മലയാളം)",
    "pa-IN": "Punjabi (ਪੰਜਾਬੀ)",
    "od-IN": "Odia (ଓଡ଼ିଆ)",
    "en-IN": "Indian English",
}

TRANSLATE_V1_LANGUAGES: Dict[str, str] = {
    "as-IN": "Assamese (অসমীয়া)",
    "brx-IN": "Bodo (बड़ो)",
    "doi-IN": "Dogri (डोगरी)",
    "kok-IN": "Konkani (कोंकणी)",
    "ks-IN": "Kashmiri (कॉशुर)",
    "mai-IN": "Maithili (मैथिली)",
    "mni-IN": "Manipuri (মৈতৈলোন্)",
    "ne-IN": "Nepali (नेपाली)",
    "sa-IN": "Sanskrit (संस्कृतम्)",
    "sat-IN": "Santali (ᱥᱟᱱᱛᱟᱲᱤ)",
    "sd-IN": "Sindhi (सिंधी)",
    "ur-IN": "Urdu (اردو)",
}

LANGUAGE_LABELS: Dict[str, str] = {**MAYURA_LANGUAGES, **TRANSLATE_V1_LANGUAGES}

SAMPLES_META: List[dict] = [
    {
        "id": "cbc_hba1c",
        "title": "CBC & HbA1c Blood Report",
        "subtitle": "Metropolis Pathology · Mixed normal CBC & borderline sugar",
        "category": "lab_report",
        "badge": "Lab Report",
        "preview_lines": [
            "Hemoglobin: 13.4 g/dL (Normal)",
            "HbA1c: 6.4% (Prediabetic / Borderline)",
            "Fasting Blood Glucose: 118 mg/dL",
            "Vitamin B12: 195 pg/mL (Low)",
        ],
    },
    {
        "id": "diabetes_bp_rx",
        "title": "Diabetes & BP Prescription",
        "subtitle": "Dr. Deshmukh Clinic · Indian brands, 1-0-1 & food timings",
        "category": "prescription",
        "badge": "Prescription",
        "preview_lines": [
            "Tab. Glycomet-GP 1 · 1-0-1 · 15 mins before food",
            "Tab. Telma 40 mg · 1-0-0 · After breakfast",
            "Tab. Atorva 10 mg · 0-0-1 · After dinner",
            "Cap. Pan-D · 1-0-0 · Empty stomach",
        ],
    },
    {
        "id": "vitd_thyroid",
        "title": "Vitamin D & Thyroid Lab Report",
        "subtitle": "SRL Diagnostics · Elevated TSH & Vitamin D deficiency",
        "category": "lab_report",
        "badge": "Lab Report",
        "preview_lines": [
            "TSH (3rd Gen): 6.84 mIU/L (High)",
            "Free T4: 1.12 ng/dL (Normal)",
            "25-OH Vitamin D: 14.2 ng/mL (Deficient)",
            "Calcium (Total): 9.1 mg/dL (Normal)",
        ],
    },
]

SAMPLE_RAW_TEXTS: Dict[str, str] = {
    "cbc_hba1c": """METROPOLIS HEALTHCARE LTD - DIAGNOSTIC REPORT
Patient: Shri Ramesh Kulkarni | Age/Sex: 62 Yrs / Male | Date: 18-12-2026
Referred By: Dr. Anjali Mehta (MD Medicine)

COMPLETE BLOOD COUNT (CBC) & GLYCEMIC PROFILE
1. Hemoglobin (Hb): 13.4 g/dL          [Ref: 13.0 - 17.0 g/dL]   STATUS: NORMAL
2. Total Leukocyte Count (WBC): 7,200 /cumm [Ref: 4,000 - 11,000] STATUS: NORMAL
3. Platelet Count: 2.35 Lakhs/cumm     [Ref: 1.50 - 4.50 Lakhs]  STATUS: NORMAL
4. Fasting Blood Glucose: 118 mg/dL    [Ref: 70 - 99 mg/dL]      STATUS: BORDERLINE HIGH
5. HbA1c (Glycated Hemoglobin): 6.4 %  [Normal < 5.7% | Prediabetes 5.7-6.4% | Diabetes >= 6.5%]
6. Vitamin B12 (Cyanocobalamin): 195 pg/mL [Ref: 211 - 911 pg/mL] STATUS: LOW

Impression: Overall blood counts are healthy. Mildly elevated fasting sugar and borderline HbA1c (6.4%) indicate prediabetic range. Low Vitamin B12 may contribute to tiredness or tingling in feet. Follow up with physician for diet & B12 supplementation.""",

    "diabetes_bp_rx": """SHREE CLINIC - DR. V. K. DESHMUKH (MD, General Physician)
Reg No: MMC-2011/04/1892 | Pune | Date: 20-12-2026
Patient: Smt. Sunita Joshi | Age: 58 Yrs | BP: 138/86 mmHg

Rx:
1. Cap. Pan-D (Pantoprazole 40mg + Domperidone 30mg)
   Dosage: 1-0-0 (1 capsule daily morning EMPTY STOMACH, 30 mins before tea/breakfast) x 15 days
2. Tab. Glycomet-GP 1 (Glimepiride 1mg + Metformin 500mg SR)
   Dosage: 1-0-1 (1 tablet morning, 1 tablet night, 15 mins BEFORE food) x 30 days
3. Tab. Telma 40 (Telmisartan 40mg)
   Dosage: 1-0-0 (1 tablet morning AFTER breakfast) x 30 days
4. Tab. Ecosprin 75 (Aspirin 75mg)
   Dosage: 0-1-0 (1 tablet afternoon AFTER lunch) x 30 days
5. Tab. Atorva 10 (Atorvastatin 10mg)
   Dosage: 0-0-1 (1 tablet at night AFTER dinner) x 30 days

Advice:
- Do NOT skip meals after taking Glycomet-GP 1 (risk of low sugar / chakkar).
- Monitor BP twice a week. Walk 30 mins daily.
- Review after 1 month with Fasting & PP Blood Sugar.""",

    "vitd_thyroid": """SRL DIAGNOSTICS - ENDOCRINE & BONE HEALTH PANEL
Patient: Smt. Kavita Nair | Age/Sex: 54 Yrs / Female | Date: 22-12-2026
Referred By: Dr. R. Subramanian

TEST RESULTS:
1. TSH (Thyroid Stimulating Hormone, 3rd Gen): 6.84 mIU/L  [Ref: 0.45 - 4.50 mIU/L]  FLAG: HIGH
2. Free T4 (FT4): 1.12 ng/dL                              [Ref: 0.80 - 1.80 ng/dL]  FLAG: NORMAL
3. 25-OH Vitamin D (Total): 14.2 ng/mL                    [Deficient < 20 | Insufficient 20-29 | Sufficient 30-100] FLAG: DEFICIENT
4. Serum Calcium (Total): 9.1 mg/dL                       [Ref: 8.6 - 10.2 mg/dL]    FLAG: NORMAL
5. Creatinine (Serum): 0.82 mg/dL                         [Ref: 0.60 - 1.10 mg/dL]   FLAG: NORMAL

Note: Subclinical hypothyroidism pattern (elevated TSH with normal Free T4) and marked Vitamin D deficiency. Please consult your physician before starting or adjusting thyroid medication.""",
}


def get_fallback_explanation(raw_text: str, language: str, voice_preset: str) -> dict:
    """Deterministic, culturally authentic fallback when Sarvam 105B is in mock mode."""
    lower = raw_text.lower()
    is_rx = "rx:" in lower or "glycomet" in lower or "telma" in lower or "1-0-1" in lower
    is_thyroid = "tsh" in lower or "vitamin d" in lower

    if is_rx:
        return _rx_fallback(language)
    if is_thyroid:
        return _thyroid_fallback(language)
    return _cbc_fallback(language)


def _cbc_fallback(language: str) -> dict:
    localized = {
        "hi-IN": {
            "summary": "नमस्ते। आपकी खून की जांच की रिपोर्ट कुल मिलाकर संतोषजनक है। हीमोग्लोबिन, सफेद रक्त कण और प्लेटलेट्स बिल्कुल सामान्य हैं। बस शुगर (HbA1c 6.4%) हल्की सी सीमा पर है और विटामिन B12 थोड़ा कम है, जिसे सही खान-पान और डॉक्टर की सलाह से आसानी से संभाला जा सकता है।",
            "critical": "ध्यान दें: आपकी HbA1c 6.4% है, इसलिए मीठा और मैदा कम करें, और बिना डॉक्टर से पूछे कोई भी शुगर की गोली खुद से शुरू न करें।",
            "warnings": [
                "बिना डॉक्टर की सलाह के शुगर या विटामिन B12 की दवा खुद से शुरू न करें।",
                "खाना न छोड़ें; संतुलित घर का खाना (दाल, सब्ज़ी, साबुत अनाज) लें।",
                "3 महीने बाद Fasting Sugar और HbA1c की जांच दोबारा कराएं।",
            ],
            "questions": [
                "मेरा HbA1c 6.4% है—क्या हम दवा शुरू करने से पहले 3 महीने खान-पान और सैर से प्रयास कर सकते हैं?",
                "195 pg/mL विटामिन B12 के लिए मुझे गोली लेनी चाहिए या इंजेक्शन?",
                "मुझे अगली बार Fasting Sugar और HbA1c की जांच कब करानी चाहिए?",
            ],
        },
        "mr-IN": {
            "summary": "नमस्कार. तुमचा रक्ताचा अहवाल एकूण पाहता चांगला आहे. हिमोग्लोबिन, पांढऱ्या पेशी आणि प्लेटलेट्स अगदी नॉर्मल आहेत. फक्त साखरेची पातळी (HbA1c 6.4%) सीमारेषेवर आहे आणि व्हिटॅमिन B12 थोडे कमी आहे, जे योग्य आहार आणि डॉक्टरांच्या सल्ल्याने सहज सुधारता येते.",
            "critical": "महत्त्वाची सूचना: तुमचा HbA1c 6.4% आहे, त्यामुळे गोड व मैदा कमी करा आणि डॉक्टरांच्या सल्ल्याशिवाय कोणतीही मधुमेहाची गोळी स्वतःहून सुरू करू नका.",
            "warnings": [
                "डॉक्टरांच्या सल्ल्याशिवाय साखर किंवा व्हिटॅमिन B12 ची गोळी स्वतःहून सुरू करू नका.",
                "जेवण टाळू नका; घरचे संतुलित अन्न व रोज ३० मिनिटे चालणे ठेवा.",
                "३ महिन्यांनंतर Fasting Sugar आणि HbA1c पुन्हा तपासा.",
            ],
            "questions": [
                "माझा HbA1c 6.4% आहे—गोळी सुरू करण्याआधी ३ महिने आहार व व्यायामाने प्रयत्न करता येईल का?",
                "195 pg/mL व्हिटॅमिन B12 साठी गोळ्या घ्याव्यात की इंजेक्शन?",
                "पुढची Fasting Sugar आणि HbA1c तपासणी कधी करावी?",
            ],
        },
        "ta-IN": {
            "summary": "வணக்கம். உங்கள் இரத்தப் பரிசோதனை அறிக்கை மொத்தத்தில் நன்றாக உள்ளது. ஹீமோகுளோபின் மற்றும் இரத்த அணுக்கள் சாதாரணமாக உள்ளன. சர்க்கரை அளவு (HbA1c 6.4%) மட்டும் சற்று எல்லையில் உள்ளது, மேலும் வைட்டமின் B12 சற்று குறைவாக உள்ளது.",
            "critical": "முக்கிய எச்சரிக்கை: உங்கள் HbA1c 6.4% ஆக உள்ளதால் இனிப்பு மற்றும் மைதா உணவுகளைக் குறைக்கவும்; மருத்துவர் ஆலோசனையின்றி சர்க்கரை மாத்திரைகளைத் தொடங்க வேண்டாம்.",
            "warnings": [
                "மருத்துவர் ஆலோசனையின்றி சர்க்கரை அல்லது வைட்டமின் B12 மாத்திரைகளைத் தொடங்காதீர்கள்.",
                "உணவைத் தவிர்க்காதீர்கள்; சமச்சீரான வீட்டு உணவு மற்றும் தினமும் 30 நிமிட நடைப்பயிற்சி செய்யுங்கள்.",
                "3 மாதங்களுக்குப் பிறகு Fasting Sugar மற்றும் HbA1c மீண்டும் பரிசோதிக்கவும்.",
            ],
            "questions": [
                "என் HbA1c 6.4% உள்ளது—மாத்திரைக்கு முன் 3 மாதங்கள் உணவு மற்றும் நடைப்பயிற்சியால் கட்டுப்படுத்த முடியுமா?",
                "195 pg/mL வைட்டமின் B12-க்கு மாத்திரை போதுமா அல்லது ஊசி தேவையா?",
                "அடுத்த Fasting Sugar மற்றும் HbA1c பரிசோதனை எப்போது செய்ய வேண்டும்?",
            ],
        },
        "te-IN": {
            "summary": "నమస్కారం. మీ రక్త పరీక్ష నివేదిక మొత్తం మీద బాగుంది. హిమోగ్లోబిన్, తెల్ల రక్త కణాలు మరియు ప్లేట్‌లెట్స్ సాధారణంగా ఉన్నాయి. HbA1c (6.4%) కొద్దిగా సరిహద్దులో ఉంది మరియు విటమిన్ B12 కొంచెం తక్కువగా ఉంది.",
            "critical": "ముఖ్య సూచన: మీ HbA1c 6.4% కాబట్టి తీపి పదార్థాలు తగ్గించండి మరియు డాక్టర్ సలహా లేకుండా షుగర్ మందులు స్వయంగా ప్రారంభించకండి.",
            "warnings": [
                "డాక్టర్ సలహా లేకుండా షుగర్ లేదా విటమిన్ B12 మాత్రలు స్వయంగా ప్రారంభించకండి.",
                "భోజనం మానకండి; సమతుల్య ఇంటి ఆహారం మరియు రోజుకు 30 నిమిషాల నడక పాటించండి.",
                "3 నెలల తర్వాత Fasting Sugar మరియు HbA1c మళ్లీ పరీక్షించండి.",
            ],
            "questions": [
                "నా HbA1c 6.4% ఉంది—మందులు ప్రారంభించే ముందు 3 నెలలు ఆహారం, నడకతో ప్రయత్నించవచ్చా?",
                "195 pg/mL విటమిన్ B12 కోసం మాత్రలు సరిపోతాయా లేక ఇంజెక్షన్ అవసరమా?",
                "తదుపరి Fasting Sugar మరియు HbA1c పరీక్ష ఎప్పుడు చేయించుకోవాలి?",
            ],
        },
        "kn-IN": {
            "summary": "ನಮಸ್ಕಾರ. ನಿಮ್ಮ ರಕ್ತ ಪರೀಕ್ಷಾ ವರದಿ ಒಟ್ಟಾರೆಯಾಗಿ ಉತ್ತಮವಾಗಿದೆ. ಹಿಮೋಗ್ಲೋಬಿನ್ ಮತ್ತು ರಕ್ತ ಕಣಗಳು ಸಾಮಾನ್ಯವಾಗಿವೆ. HbA1c (6.4%) ಸ್ವಲ್ಪ ಗಡಿಯಲ್ಲಿದೆ ಮತ್ತು ವಿಟಮಿನ್ B12 ಸ್ವಲ್ಪ ಕಡಿಮೆಯಿದೆ.",
            "critical": "ಮುಖ್ಯ ಸೂಚನೆ: ನಿಮ್ಮ HbA1c 6.4% ಇರುವುದರಿಂದ ಸಿಹಿತಿಂಡಿ ಕಡಿಮೆ ಮಾಡಿ ಮತ್ತು ವೈದ್ಯರ ಸಲಹೆಯಿಲ್ಲದೆ ಯಾವುದೇ ಸಕ್ಕರೆ ಮಾತ್ರೆಯನ್ನು ಸ್ವಂತವಾಗಿ ಪ್ರಾರಂಭಿಸಬೇಡಿ.",
            "warnings": [
                "ವೈದ್ಯರ ಸಲಹೆಯಿಲ್ಲದೆ ಸಕ್ಕರೆ ಅಥವಾ ವಿಟಮಿನ್ B12 ಮಾತ್ರೆಗಳನ್ನು ಸ್ವಂತವಾಗಿ ಪ್ರಾರಂಭಿಸಬೇಡಿ.",
                "ಊಟವನ್ನು ಬಿಡಬೇಡಿ; ಸಮತೋಲಿತ ಮನೆಯ ಆಹಾರ ಮತ್ತು ದಿನಕ್ಕೆ 30 ನಿಮಿಷ ನಡಿಗೆ ಮಾಡಿ.",
                "3 ತಿಂಗಳ ನಂತರ Fasting Sugar ಮತ್ತು HbA1c ಮತ್ತೆ ಪರೀಕ್ಷಿಸಿ.",
            ],
            "questions": [
                "ನನ್ನ HbA1c 6.4% ಇದೆ—ಮಾತ್ರೆಗಳ ಮೊದಲು 3 ತಿಂಗಳು ಆಹಾರ ಮತ್ತು ನಡಿಗೆಯಿಂದ ಪ್ರಯತ್ನಿಸಬಹುದೇ?",
                "195 pg/mL ವಿಟಮಿನ್ B12 ಗಾಗಿ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕೇ ಅಥವಾ ಇಂಜೆಕ್ಷನ್ ಬೇಕೇ?",
                "ಮುಂದಿನ Fasting Sugar ಮತ್ತು HbA1c ಪರೀಕ್ಷೆಯನ್ನು ಯಾವಾಗ ಮಾಡಿಸಬೇಕು?",
            ],
        },
        "bn-IN": {
            "summary": "নমস্কার। আপনার রক্ত পরীক্ষার রিপোর্ট মোটামুটি ভালো আছে। হিমোগ্লোবিন ও রক্তকণিকা একদম স্বাভাবিক। শুধু HbA1c (6.4%) সামান্য সীমান্তে আছে এবং ভিটামিন B12 একটু কম আছে।",
            "critical": "জরুরি পরামর্শ: আপনার HbA1c 6.4% তাই মিষ্টি ও ময়দা কম খান, এবং ডাক্তারের পরামর্শ ছাড়া নিজে থেকে কোনো সুগারের ওষুধ শুরু করবেন না।",
            "warnings": [
                "ডাক্তারের পরামর্শ ছাড়া সুগার বা ভিটামিন B12-এর ওষুধ নিজে থেকে শুরু করবেন না।",
                "খাবার বাদ দেবেন না; সুষম ঘরোয়া খাবার খান এবং প্রতিদিন ৩০ মিনিট হাঁটুন।",
                "৩ মাস পর আবার Fasting Sugar এবং HbA1c পরীক্ষা করান।",
            ],
            "questions": [
                "আমার HbA1c 6.4%—ওষুধ শুরু করার আগে কি ৩ মাস ডায়েট ও হাঁটাহাঁটি করে দেখা যায়?",
                "195 pg/mL ভিটামিন B12-এর জন্য কি ট্যাবলেট নেব নাকি ইনজেকশন?",
                "পরবর্তী Fasting Sugar ও HbA1c পরীক্ষা কবে করাব?",
            ],
        },
        "gu-IN": {
            "summary": "નમસ્તે. તમારો બ્લડ રિપોર્ટ એકંદરે સારો છે. હિમોગ્લોબિન અને રક્તકણો બિલકુલ સામાન્ય છે. ફક્ત HbA1c (6.4%) થોડું બોર્ડરલાઇન છે અને વિટામિન B12 થોડું ઓછું છે.",
            "critical": "મહત્વપૂર્ણ સૂચના: તમારું HbA1c 6.4% છે, તેથી મીઠાઈ અને મેંદો ઓછો કરો અને ડૉક્ટરની સલાહ વગર ડાયાબિટીસની કોઈ પણ દવા જાતે શરૂ ન કરો.",
            "warnings": [
                "ડૉક્ટરની સલાહ વગર સુગર કે વિટામિન B12 ની ગોળી જાતે શરૂ ન કરો.",
                "ભોજન ટાળશો નહીં; ઘરનું સંતુલિત ભોજન લો અને રોજ ૩૦ મિનિટ ચાલો.",
                "૩ મહિના પછી Fasting Sugar અને HbA1c ફરી તપાવો.",
            ],
            "questions": [
                "મારું HbA1c 6.4% છે—દવા શરૂ કરતા પહેલા ૩ મહિના ખોરાક અને ચાલવાથી પ્રયત્ન કરી શકાય?",
                "195 pg/mL વિટામિન B12 માટે ગોળી લેવી કે ઇન્જેક્શન?",
                "આગળનો Fasting Sugar અને HbA1c ટેસ્ટ ક્યારે કરાવવો?",
            ],
        },
        "en-IN": {
            "summary": "Namaste. Overall, your blood report looks reassuring. Your Hemoglobin, WBC, and Platelets are completely normal. Your HbA1c is 6.4%, which is borderline, and Vitamin B12 is slightly low at 195 pg/mL—both are very manageable with simple diet tweaks and your doctor's guidance.",
            "critical": "Important reminder: Because your HbA1c is 6.4%, please cut back on sweets and refined carbs, and do NOT start any diabetes medicine on your own without consulting your doctor.",
            "warnings": [
                "Do NOT start diabetes or Vitamin B12 tablets on your own without your physician's prescription.",
                "Avoid skipping meals or extreme fasting; aim for balanced home-cooked meals with dal, vegetables, and whole grains.",
                "Re-test Fasting Sugar and HbA1c after 3 months to track improvement.",
            ],
            "questions": [
                "Since my HbA1c is 6.4%, can we try 3 months of diet and walking before starting medication?",
                "Should I take oral Vitamin B12 tablets or a short course of injections for 195 pg/mL?",
                "When should I repeat my Fasting Blood Sugar and HbA1c test?",
            ],
        },
    }
    loc = localized.get(language, localized["en-IN"])
    summary = loc["summary"]
    critical = loc["critical"]
    segments = [
        {
            "id": "seg-1",
            "text": summary,
            "tone": "reassuring",
            "emphasis_words": ["13.4 g/dL", "6.4%"],
            "is_critical_safety": False,
        },
        {
            "id": "seg-2",
            "text": critical,
            "tone": "important_reminder",
            "emphasis_words": ["6.4%"],
            "is_critical_safety": True,
        },
    ]

    return {
        "report_type": "lab_report",
        "summary": summary,
        "lab_parameters": [
            {
                "name": "Hemoglobin (Hb)",
                "value": "13.4",
                "unit": "g/dL",
                "reference_range": "13.0 - 17.0 g/dL",
                "status": "normal",
                "plain_meaning": "Healthy oxygen-carrying capacity in your blood; no signs of anemia.",
            },
            {
                "name": "Platelet Count",
                "value": "2.35",
                "unit": "Lakhs/cumm",
                "reference_range": "1.50 - 4.50 Lakhs",
                "status": "normal",
                "plain_meaning": "Normal clotting strength; completely within the safe range.",
            },
            {
                "name": "Fasting Blood Glucose",
                "value": "118",
                "unit": "mg/dL",
                "reference_range": "70 - 99 mg/dL",
                "status": "attention",
                "plain_meaning": "Slightly above normal fasting sugar; needs gentle diet control and daily walking.",
            },
            {
                "name": "HbA1c (3-Month Sugar Avg)",
                "value": "6.4",
                "unit": "%",
                "reference_range": "< 5.7% Normal (5.7–6.4% Borderline)",
                "status": "attention",
                "plain_meaning": "Right at the borderline prediabetic mark; great time to act early with lifestyle.",
            },
            {
                "name": "Vitamin B12",
                "value": "195",
                "unit": "pg/mL",
                "reference_range": "211 - 911 pg/mL",
                "status": "attention",
                "plain_meaning": "Mildly low; can cause fatigue or tingling in hands and feet. Easily corrected with supplements.",
            },
        ],
        "medicines": [],
        "safety_warnings": loc["warnings"],
        "doctor_questions": loc["questions"],
        "script_segments": segments,
        "full_narration_script": f"{summary} {critical}",
        "critical_safety_script": critical,
        "stress_test_tokens": [
            {"token": "13.4 g/dL", "category": "unit", "context_sentence": summary},
            {"token": "118 mg/dL", "category": "unit", "context_sentence": summary},
            {"token": "HbA1c 6.4%", "category": "code_mix", "context_sentence": critical},
            {"token": "195 pg/mL", "category": "unit", "context_sentence": summary},
        ],
    }


def _rx_fallback(language: str) -> dict:
    summaries = {
        "hi-IN": "नमस्ते। डॉ. देशमुख का यह पर्चा ब्लड प्रेशर और शुगर को सुरक्षित रखने के लिए है। हर गोली का सही समय—खासकर खाने से पहले या खाने के बाद—बहुत ज़रूरी है। आइए इसे सुबह, दोपहर और रात के हिसाब से आराम से समझते हैं।",
        "mr-IN": "नमस्कार. डॉ. देशमुखांचे हे प्रिस्क्रिप्शन मधुमेह आणि रक्तदाब नियंत्रणात ठेवण्यासाठी आहे. प्रत्येक गोळी जेवणाआधी घ्यायची की जेवणानंतर, हे नीट लक्षात ठेवणे खूप महत्त्वाचे आहे.",
        "en-IN": "Namaste. Dr. Deshmukh's prescription is designed to keep your blood sugar, blood pressure, and heart well protected. Paying close attention to before-food and after-food timings makes these medicines work safely.",
    }
    summary = summaries.get(language, summaries["en-IN"])
    if language == "hi-IN":
        critical = "बहुत ज़रूरी सावधानी: Glycomet-GP 1 की गोली खाने से 15 मिनट पहले लेनी है, और इसके बाद खाना बिल्कुल नहीं छोड़ना है—वरना शुगर कम होने से चक्कर आ सकते हैं।"
        segments = [
            {
                "id": "seg-1",
                "text": "नमस्ते। यह पर्चा आपकी शुगर और BP को नियंत्रित रखने के लिए है। घबराएं नहीं, सभी दवाइयों का समय बहुत आसान है।",
                "tone": "reassuring",
                "emphasis_words": ["नियंत्रित", "आसान"],
                "is_critical_safety": False,
            },
            {
                "id": "seg-2",
                "text": "सुबह उठकर खाली पेट Cap. Pan-D की 1 गोली लें। नाश्ते से 15 मिनट पहले Glycomet-GP 1 की 1 गोली लें। नाश्ते के बाद Telma 40 mg की 1 गोली लें।",
                "tone": "informative",
                "emphasis_words": ["खाली पेट", "15 मिनट पहले", "नाश्ते के बाद"],
                "is_critical_safety": False,
            },
            {
                "id": "seg-3",
                "text": "दोपहर में खाने के बाद Ecosprin 75 mg की 1 गोली लें। रात में खाने से पहले Glycomet-GP 1 और रात के खाने के बाद Atorva 10 mg की 1 गोली लें।",
                "tone": "informative",
                "emphasis_words": ["खाने के बाद", "Ecosprin 75 mg", "Atorva 10 mg"],
                "is_critical_safety": False,
            },
            {
                "id": "seg-4",
                "text": critical,
                "tone": "important_reminder",
                "emphasis_words": ["खाना बिल्कुल नहीं छोड़ना", "चक्कर"],
                "is_critical_safety": True,
            },
        ]
    else:
        critical = "Critical safety reminder: Take Tab. Glycomet-GP 1 fifteen minutes BEFORE meals, and NEVER skip a meal after taking it, as that can cause low blood sugar or dizziness."
        segments = [
            {
                "id": "seg-1",
                "text": summary,
                "tone": "reassuring",
                "emphasis_words": ["safely", "protected"],
                "is_critical_safety": False,
            },
            {
                "id": "seg-2",
                "text": "In the morning on an empty stomach, take Cap. Pan-D (1-0-0). Fifteen minutes before breakfast, take Tab. Glycomet-GP 1 (1-0-1). After breakfast, take Tab. Telma 40 mg (1-0-0). After lunch, take Tab. Ecosprin 75 mg (0-1-0), and after dinner take Tab. Atorva 10 mg (0-0-1).",
                "tone": "informative",
                "emphasis_words": ["empty stomach", "1-0-1", "Telma 40 mg", "after dinner"],
                "is_critical_safety": False,
            },
            {
                "id": "seg-3",
                "text": critical,
                "tone": "important_reminder",
                "emphasis_words": ["BEFORE meals", "NEVER skip a meal"],
                "is_critical_safety": True,
            },
        ]

    return {
        "report_type": "prescription",
        "summary": summary,
        "lab_parameters": [],
        "medicines": [
            {
                "name": "Cap. Pan-D",
                "dosage": "40mg + 30mg",
                "timing_code": "1-0-0",
                "morning": True,
                "afternoon": False,
                "night": False,
                "food_instruction": "before_food",
                "purpose": "Protects stomach lining from acidity (take empty stomach, 30 mins before tea/breakfast).",
                "safety_note": "Take first thing in the morning on an empty stomach.",
            },
            {
                "name": "Tab. Glycomet-GP 1",
                "dosage": "1mg + 500mg SR",
                "timing_code": "1-0-1",
                "morning": True,
                "afternoon": False,
                "night": True,
                "food_instruction": "before_food",
                "purpose": "Controls blood sugar throughout the day and night.",
                "safety_note": "Take 15 mins BEFORE breakfast & dinner. Never skip meals after taking it.",
            },
            {
                "name": "Tab. Telma 40",
                "dosage": "40 mg",
                "timing_code": "1-0-0",
                "morning": True,
                "afternoon": False,
                "night": False,
                "food_instruction": "after_food",
                "purpose": "Keeps blood pressure steady and protects heart & kidneys.",
                "safety_note": "Do not stop suddenly even if BP feels normal.",
            },
            {
                "name": "Tab. Ecosprin 75",
                "dosage": "75 mg",
                "timing_code": "0-1-0",
                "morning": False,
                "afternoon": True,
                "night": False,
                "food_instruction": "after_food",
                "purpose": "Low-dose blood thinner for heart protection.",
                "safety_note": "Always take AFTER lunch to avoid stomach irritation.",
            },
            {
                "name": "Tab. Atorva 10",
                "dosage": "10 mg",
                "timing_code": "0-0-1",
                "morning": False,
                "afternoon": False,
                "night": True,
                "food_instruction": "after_food",
                "purpose": "Manages cholesterol overnight.",
                "safety_note": "Take at night after dinner.",
            },
        ],
        "safety_warnings": [
            "NEVER skip breakfast or dinner after taking Tab. Glycomet-GP 1—keep glucose/sugar candy handy if you feel dizzy or sweaty.",
            "Always take Tab. Ecosprin 75 AFTER lunch, never on an empty stomach.",
            "Do NOT stop Telma 40 on your own without checking with Dr. Deshmukh.",
        ],
        "doctor_questions": [
            "What should I do if my blood sugar drops below 70 mg/dL or I feel dizzy?",
            "Can I take Telma 40 and Glycomet-GP 1 around the same morning routine?",
            "Should I bring Fasting and Post-Meal (PP) sugar readings on my 1-month follow-up?",
        ],
        "script_segments": segments,
        "full_narration_script": " ".join(s["text"] for s in segments),
        "critical_safety_script": critical,
        "stress_test_tokens": [
            {"token": "Glycomet-GP 1", "category": "medicine_brand", "context_sentence": segments[1]["text"]},
            {"token": "1-0-1", "category": "dosage_pattern", "context_sentence": segments[1]["text"]},
            {"token": "Telma 40 mg", "category": "medicine_brand", "context_sentence": segments[1]["text"]},
            {"token": "Ecosprin 75 mg", "category": "medicine_brand", "context_sentence": segments[2]["text"] if len(segments) > 2 else segments[1]["text"]},
            {"token": "Atorva 10 mg", "category": "medicine_brand", "context_sentence": segments[2]["text"] if len(segments) > 2 else segments[1]["text"]},
        ],
    }


def _thyroid_fallback(language: str) -> dict:
    summaries = {
        "hi-IN": "नमस्ते। आपकी थायरॉइड और विटामिन D की रिपोर्ट में घबराने जैसी कोई गंभीर बात नहीं है। आपका Free T4 और कैल्शियम बिल्कुल सामान्य है। बस TSH (6.84 mIU/L) थोड़ा बढ़ा हुआ है और विटामिन D (14.2 ng/mL) कम है।",
        "en-IN": "Namaste. Your Thyroid and Bone Health report shows a very common and treatable pattern. Your Free T4, Calcium, and Creatinine are completely normal. Only your TSH is mildly elevated at 6.84 mIU/L, and Vitamin D is low at 14.2 ng/mL.",
    }
    summary = summaries.get(language, summaries["en-IN"])
    critical = (
        "कृपया ध्यान दें: बिना डॉक्टर की सलाह के थायरॉइड की गोली अपने आप शुरू न करें या खुराक न बदलें।"
        if language == "hi-IN"
        else "Important reminder: Please consult your physician before starting or changing any thyroid tablet dosage."
    )
    segments = [
        {
            "id": "seg-1",
            "text": summary,
            "tone": "reassuring",
            "emphasis_words": ["normal", "6.84 mIU/L", "14.2 ng/mL"],
            "is_critical_safety": False,
        },
        {
            "id": "seg-2",
            "text": "Low Vitamin D (14.2 ng/mL) often causes body ache, knee stiffness, or low energy, and is easily restored with weekly Vitamin D3 sachets or capsules prescribed by your doctor.",
            "tone": "informative",
            "emphasis_words": ["14.2 ng/mL", "Vitamin D3"],
            "is_critical_safety": False,
        },
        {
            "id": "seg-3",
            "text": critical,
            "tone": "important_reminder",
            "emphasis_words": ["consult your physician", "खुराक न बदलें"],
            "is_critical_safety": True,
        },
    ]
    return {
        "report_type": "lab_report",
        "summary": summary,
        "lab_parameters": [
            {
                "name": "TSH (3rd Gen)",
                "value": "6.84",
                "unit": "mIU/L",
                "reference_range": "0.45 - 4.50 mIU/L",
                "status": "attention",
                "plain_meaning": "Mildly elevated TSH with normal Free T4 (subclinical hypothyroidism).",
            },
            {
                "name": "Free T4 (FT4)",
                "value": "1.12",
                "unit": "ng/dL",
                "reference_range": "0.80 - 1.80 ng/dL",
                "status": "normal",
                "plain_meaning": "Active thyroid hormone in your blood is normal—reassuring sign.",
            },
            {
                "name": "25-OH Vitamin D",
                "value": "14.2",
                "unit": "ng/mL",
                "reference_range": "30 - 100 ng/mL",
                "status": "urgent",
                "plain_meaning": "Deficient Vitamin D; can cause fatigue, muscle ache, and weak bones.",
            },
            {
                "name": "Serum Calcium",
                "value": "9.1",
                "unit": "mg/dL",
                "reference_range": "8.6 - 10.2 mg/dL",
                "status": "normal",
                "plain_meaning": "Blood calcium level is healthy and balanced.",
            },
        ],
        "medicines": [],
        "safety_warnings": [
            "Do NOT start or adjust thyroid medication without your doctor's review.",
            "Avoid taking high-dose Vitamin D supplements indefinitely without a repeat check after 8–12 weeks.",
            "If prescribed a thyroid tablet later, it is usually taken empty stomach early morning.",
        ],
        "doctor_questions": [
            "With TSH at 6.84 mIU/L and normal Free T4, should we wait and re-test or start a low dose?",
            "What weekly Vitamin D3 dose do you recommend for 14.2 ng/mL?",
            "Should I also get Thyroid Antibodies (Anti-TPO) checked on my next test?",
        ],
        "script_segments": segments,
        "full_narration_script": " ".join(s["text"] for s in segments),
        "critical_safety_script": critical,
        "stress_test_tokens": [
            {"token": "6.84 mIU/L", "category": "unit", "context_sentence": segments[0]["text"]},
            {"token": "14.2 ng/mL", "category": "unit", "context_sentence": segments[1]["text"]},
            {"token": "Free T4 1.12 ng/dL", "category": "code_mix", "context_sentence": segments[0]["text"]},
        ],
    }
