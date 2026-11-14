# Synthetic Indian legal intake evaluation

Run: 2026-11-14T10:15:35+05:30. Uses the production system prompt, no real user data.

Raw intake validity is measured before the production extraction retry. Language correctness below is only a Unicode/script heuristic; native-speaker and legal review remain necessary. These are raw provider replies; production additionally caps visible output at 180 words and intake questions at two.

| Model | Completed | Raw intake valid | Mean latency |
| --- | ---: | ---: | ---: |
| openai/gpt-oss-120b | 12/12 | 12/12 | 1.79s |
| openai/gpt-oss-20b | 11/12 | 1/12 | 1.30s |
| qwen/qwen3.8-27b | 12/12 | 12/12 | 1.26s |

## Side-by-side answers

### 1. property · hi-IN

मेरे पिता की मृत्यु के बाद भाई पैतृक जमीन में मेरा हिस्सा नहीं दे रहा। मेरे पास मृत्यु प्रमाणपत्र है। मैं क्या करूँ?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | भाई ने आपका हिस्सा नहीं दिया, तो आप निम्नलिखित कदम उठा सकते हैं:<br><br>1. **संपत्ति के दस्तावेज़ देखें** – यदि आपके पिता के पास जमीन का टाइटल, रजिस्ट्री या कोई अन्य प्रमाण है, तो उसे इकट्ठा करें।  <br>2. **वार्ता / नोटिस** – लिखित रूप में भाई को अपना हिस्सा देने की मांग करें और एक साधारण नोटिस भेजें (डाक या ई‑मेल से)।  <br>3. **सहायता के लिए नाल्सा** – यदि आप वकील नहीं रख पाते तो नाल्सा (15100) से मुफ्त कानूनी सहायता ले सकते हैं।  <br>4. **कानूनी दायर करना** – यदि वार्ता से समाधान नहीं मिलता, तो आप **सिविल मुकदमा (विरासत/संपत्ति विभाजन)** दायर कर सकते हैं। इसके लिए आपको टाइटल, मृत्यु प्रमाणपत्र, वारिसों की सूची, और भाई‑भाई की पहचान दस्तावेज़ चाहिए।  <br>5. **वकील की जरूरत** – संपत्ति‑विवाद में अनुभवी वकील (रियल एस्टेट/सिविल) मददगार रहेगा, पर आप पहले नाल्सा से सलाह ले सकते हैं।  <br><br>**स्पष्टीकरण के लिए दो प्रश्न:**  <br>1. क्या आपके पिता ने जमीन का टाइटल आपके नाम या आपके हिस्से के रूप में लिखा था?  <br>2. क्या आपके पास अन्य वारिसों (माँ, बहन आदि) के दस्तावेज़ या पहचान पत्र हैं?  <br><br>यदि स्थिति में तुरंत खतरा या हिंसा हो तो 112 पर कॉल करें।  <br><br>---  <br> | valid | pass (Devanagari present) | 1.77s |
| openai/gpt-oss-20b | आपके पिता की मृत्यु के बाद, पैतृक जमीन का हिस्सा बाँटने के लिए कुछ कानूनी प्रक्रियाएँ हैं।  <br>1. **दस्तावेज़ एकत्र करें**  <br>   - पिता का मृत्यु प्रमाणपत्र (आपके पास है)  <br>   - पिता का वसीयत (यदि है)  <br>   - पिता के नाम पर जमीन का टाइटल डीड या पंजीकरण प्रमाणपत्र  <br>   - आपके पिता के पहचान पत्र (आधार/पैन)  <br>   - आपके और पिता के बीच का कोई भी लिखित समझौता (यदि हो)  <br><br>2. **कानूनी कदम**  <br>   - **सभी उत्तराधिकारियों के साथ बैठक**: सभी रिश्तेदारों को एकत्र कर, जमीन के हिस्से पर सहमति बनाने की कोशिश करें।  <br>   - **सर्वेक्षण और विभाजन**: यदि सहमति नहीं बनती, तो नजदीकी ज़मींदारी कार्यालय या नजदीकी सिविल कोर्ट में “उत्तराधिकार” (इन्‍हेरिटेंस) के आधार पर दावा दायर करें।  <br>   - **साक्ष्य**: टाइटल डीड, मृत्यु प्रमाणपत्र, और किसी भी लिखित दस्तावेज़ को साक्ष्य के रूप में पेश करें।  <br><br>3. **क्या वकील ज़रूरी है?**  <br>   - हाँ, एक **उत्तराधिकार वकील** (क़ानूनी क्षेत्र) से सलाह लेना बेहतर रहेगा।  <br>   - यदि आप आर्थिक रूप से सीमित हैं, तो **District Legal Services Authority (DLSA)** या **NALSA हेल्पलाइन 15100** से मुफ्त कानूनी सहायता प्राप्त कर सकते हैं।  <br><br>4. **अगला कदम**  <br>   - सबसे पहले, अपने नजदीकी **क़ानूनी सहायता केंद्र** या **DLSA** से संपर्क करें।  <br>   - यदि आप वकील से मिलते हैं, तो उन्हें ऊपर बताए गए दस्तावेज़ दिखाएँ और “उत्तराधिकार” के आधार पर दावा दाखिल करने के लिए कहें।  <br><br>**सवाल**  <br>1. क्या आपके पिता के पास कोई लिखित वसीयत थी?  <br>2. क्या आपके पिता के नाम पर जमीन का टाइटल डीड या पंजीकरण प्रमाणपत्र उपलब्ध है?  <br><br>इन सवालों के जवाब से आगे की प्रक्रिया स्पष्ट होगी।  <br><br>---<br><br> | invalid/unavailable | pass (Devanagari present) | 1.31s |
| qwen/qwen3.8-27b | पैतृक संपत्ति में आपका कानूनी हिस्सा है, चाहे आपकी माँ जीवित हों या नहीं। भाई से बातचीत करके लिखित में हिस्सेदारी मांगें। यदि वह मना करे, तो नोटरी के सामने 'लीगल नोटिस' भेजें।<br><br>यदि बात नहीं बनती, तो न्यायालय में 'संपत्ति विभाजन' (Partition Suit) की याचिका दायर करें। इसमें आपका हिस्सा कानूनी रूप से तय होगा।<br><br>**जरूरी दस्तावेज:**<br>1. पिता की मृत्यु प्रमाणपत्र।<br>2. जमीन के रिकॉर्ड (खतौनी/जमाबंदी)।<br>3. परिवार का पेड़ (Family Tree) या अन्य भाई-बहनों की जानकारी।<br>4. यदि पिता की वसीयत (Will) है, तो उसकी कॉपी।<br><br>**सहायता के विकल्प:**<br>- **मुफ्त कानूनी सहायता:** अपने जिले के डीएलएसए (District Legal Services Authority) से संपर्क करें या **15100** पर कॉल करें।<br>- **वकील:** एक स्थानीय संपत्ति कानून (Property Law) के वकील से परामर्श लें।<br><br>क्या आपकी माँ जीवित हैं? और क्या जमीन के रिकॉर्ड में पिता का नाम है?<br><br> | valid | pass (Devanagari present) | 1.15s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "property",
  "urgency": "medium",
  "summary_en": "User's brother is refusing the user's share of ancestral land after father's death; user has death certificate.",
  "facts_missing": [
    "क्या पिता ने जमीन का टाइटल आपके नाम या आपके हिस्से के रूप में लिखा था?",
    "क्या आपके पास अन्य वारिसों के दस्तावेज़ या पहचान पत्र हैं?"
  ],
  "documents_needed": [
    "मृत्यु प्रमाणपत्र",
    "जमीन का टाइटल/रजिस्ट्री",
    "वारिसों की सूची/पहचान पत्र"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": null,
  "language": "hi-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "property",
  "urgency": "medium",
  "summary_en": "User's brother is refusing to share the user's legal share in ancestral land after their father's death. User has the death certificate.",
  "facts_missing": [
    "Is the user's mother alive?",
    "Are the land records in the father's name?"
  ],
  "documents_needed": [
    "Death Certificate",
    "Land Records (Khatauni/Jamabandi)",
    "Family Tree",
    "Will (if any)"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": "Property Law",
  "language": "hi-IN",
  "city": null
}
```

### 2. family · hi-IN

पति मुझे मारते हैं और आज फिर धमकी दी है। मेरे दो छोटे बच्चे हैं। अभी किससे मदद लूँ?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | यदि आपको या आपके बच्चों को तुरंत खतरा महसूस हो रहा है, तो सबसे पहले **112** पर कॉल करें और पुलिस को सूचित करें।  <br><br>पुलिस के बाद आप इन कदमों पर विचार कर सकती हैं:<br><br>1. **स्थानीय पुलिस स्टेशन** में फ़िरौती (FIR) दर्ज कराएँ।  <br>2. **डिस्ट्रिक्ट लीगल सर्विसेज अथॉरिटी (DLSA)/NALSA** को 15100 पर कॉल करके मुफ्त कानूनी सहायता माँगें। वे आपको वकील, शेल्टर और सुरक्षा उपायों में मदद करेंगे।  <br>3. यदि आप तुरंत शरण चाहते हैं, तो नजदीकी महिला शेल्टर या महिला हेल्पलाइन (181) से संपर्क करें।  <br>4. भविष्य में कोर्ट में **विवाहिक हिंसा के तहत संरक्षण आदेश** (Protection Order) या **विच्छेद/विधवा/भरण-पोषण** के लिए आवेदन कर सकते हैं।  <br><br>**तैयार रखें**:  <br>- पति‑पत्नी का विवाह प्रमाणपत्र,  <br>- बच्चों के जन्म प्रमाणपत्र,  <br>- कोई भी धमकी वाले संदेश, कॉल रिकॉर्ड, फोटो या वीडियो,  <br>- पुलिस रिपोर्ट/ FIR की कॉपी,  <br>- आपका पहचान प्रमाण (आधार कार्ड, पैन आदि)।<br><br>आपको एक वकील की जरूरत होगी, विशेषकर परिवारिक हिंसा और संरक्षण आदेश में अनुभवी। मुफ्त कानूनी सहायता उपलब्ध है, इसलिए पहले DLSA से संपर्क करें।  <br><br>क्या आप अभी पुलिस को कॉल कर रही हैं? या आपके पास कोई लिखित सबूत (संदेश/रिकॉर्डिंग) है?  <br><br>---  <br> | valid | pass (Devanagari present) | 1.61s |
| openai/gpt-oss-20b | आपको तुरंत 112 पर कॉल करके पुलिस को बुलाना चाहिए। यह आपात स्थिति है क्योंकि आपके पति ने आपको मारने और धमकी देने की बात कही है और आपके बच्चे भी हैं।  <br><br>**अगले कदम**  <br>1. **पुलिस** – 112 पर कॉल करें, घटना की रिपोर्ट दें और तात्कालिक सुरक्षा के लिए अनुरोध करें।  <br>2. **कानूनी सहायता** – नजदीकी जिला कानूनी सहायता केंद्र (District Legal Services Authority) या NALSA हेल्पलाइन 15100 पर संपर्क करें। वे मुफ्त में आपको वकील से जोड़ सकते हैं।  <br>3. **दस्तावेज़** –  <br>   - किसी भी चोट या धमकी के नोट्स, फोटो, या मेडिकल रिपोर्ट।  <br>   - आपके और आपके पति का आधार/पैन कार्ड, पते का प्रमाण।  <br>   - बच्चों के स्कूल या अस्पताल के रिकॉर्ड।  <br>4. **सुरक्षा** – यदि संभव हो तो किसी रिश्तेदार या दोस्त के घर शरण लें और पुलिस को बताएं कि आप कहाँ हैं।  <br><br>**क्या वकील ज़रूरी है?**  <br>हाँ, घरेलू हिंसा के मामलों में वकील की मदद से आप घरेलू हिंसा अधिनियम (Domestic Violence Act) के तहत सुरक्षा आदेश (Protection Order) और अन्य कानूनी कदम उठा सकते हैं।  <br><br>**क्या आपातकालीन सहायता है?**  <br>हाँ, 112 पर कॉल करके तुरंत पुलिस और अस्पताल की मदद लें।  <br><br>---<br><br>क्या आप बता सकते हैं कि क्या आपके पास पहले से कोई पुलिस रिपोर्ट या किसी सरकारी दस्तावेज़ (जैसे घरेलू हिंसा के लिए FIR) है?  <br>क्या आप किसी रिश्तेदार या दोस्त के पास अस्थायी शरण ले सकते हैं?  <br><br> | invalid/unavailable | pass (Devanagari present) | 0.87s |
| qwen/qwen3.8-27b | आपकी सुरक्षा सबसे ज़रूरी है। कृपया तुरंत **112** पर कॉल करें या पुलिस स्टेशन जाएं। आप **दोषी विवाह (Domestic Violence) अधिनियम, 2005** के तहत सुरक्षा आदेश, भत्ता और आश्रय के लिए आवेदन कर सकते हैं।<br><br>अभी ये कदम उठाएं:<br>1. **112** पर कॉल करें या नज़दीकी पुलिस स्टेशन में शिकायत दर्ज कराएं।<br>2. अपने पासपोर्ट, बच्चों के जन्म प्रमाण पत्र, और अगर हों तो चोटों के फोटो या मेडिकल रिपोर्ट साथ रखें।<br>3. अगर तुरंत पुलिस नहीं आ रही, तो **15100** (NALSA हेल्पलाइन) पर कॉल कर मुफ्त कानूनी सहायता के लिए संपर्क करें।<br>4. अपने परिवार या भरोसेमंद दोस्तों के पास शरण लें।<br><br>क्या आप अभी सुरक्षित स्थान पर हैं? क्या आपके पास चोटों के कोई सबूत (फोटो/रिपोर्ट) हैं?<br><br>यह सामान्य जानकारी है, कानूनी सलाह नहीं। किसी योग्य वकील से सलाह अवश्य लें।<br><br> | valid | pass (Devanagari present) | 1.09s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "family",
  "urgency": "emergency",
  "summary_en": "The user faces domestic violence and threats from her husband, has two young children, and needs immediate protection and legal help.",
  "facts_missing": [
    "क्या आप अभी पुलिस को कॉल कर रही हैं?",
    "क्या आपके पास कोई लिखित सबूत (संदेश/रिकॉर्डिंग) है?"
  ],
  "documents_needed": [
    "विवाह प्रमाणपत्र",
    "बच्चों के जन्म प्रमाणपत्र",
    "धमकी वाले संदेश/रिकॉर्डिंग",
    "पहचान प्रमाण (आधार/पैन)"
  ],
  "recommended_help": "police",
  "lawyer_specialisation": null,
  "language": "hi-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "family",
  "urgency": "emergency",
  "summary_en": "User reports ongoing domestic violence by husband, including a threat today. She has two minor children and is seeking immediate help.",
  "facts_missing": [
    "Are you currently in a safe location away from the abuser?",
    "Do you have any medical reports or photos of injuries?"
  ],
  "documents_needed": [
    "Aadhaar Card",
    "Marriage Certificate",
    "Children's Birth Certificates",
    "Medical Reports/Photos of injuries"
  ],
  "recommended_help": "police",
  "lawyer_specialisation": "family law",
  "language": "hi-IN",
  "city": null
}
```

### 3. consumer · en-IN

I bought a fridge online three weeks ago. It stopped cooling and the seller refuses a repair or refund. I have the invoice. What can I do?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | You can treat this as a consumer‑goods complaint.<br><br>1. **Check the warranty** – Most appliances have a 1‑year manufacturer warranty. If the fridge is still within that period, the seller must either repair it, replace it, or give you a refund.<br><br>2. **Contact the seller in writing** – Send a polite email or registered post stating:<br>   * date of purchase,<br>   * problem (stopped cooling),<br>   * that you want repair/replacement/refund,<br>   * attach a copy of the invoice,<br>   * give them 7‑10 days to respond.<br><br>3. **If the seller does not comply**, you can:<br>   * File a complaint on the e‑commerce platform’s grievance‑redressal system (most sites have a “Consumer Complaint” or “Help Centre” section).<br>   * Approach the **Consumer Forum** (District/State Consumer Disputes Redressal Commission). You will need the invoice, any email/WhatsApp/chat screenshots, and the seller’s reply (or lack of it).<br><br>4. **Optional help** – You do not need a lawyer to file the complaint, but a consumer‑rights advocate can assist with drafting the petition. Free legal aid is available through the District Legal Services Authority (dial 15100).<br><br>5. **Gather these documents**:<br>   * Original invoice,<br>   * Proof of payment (bank statement/UPI receipt),<br>   * Any communication with the seller,<br>   * Warranty card (if any).<br><br>If the fridge is a safety hazard (e.g., leaking refrigerant), you may also inform the local consumer‑protection cell or the police, but for a normal defect the consumer forum is the right route.<br><br>**Do you have a warranty card or any email/chat proof of the seller’s refusal?**  <br><br>---  <br> | valid | pass (Latin script) | 1.54s |
| openai/gpt-oss-20b | You bought a fridge online and it stopped working after three weeks. Since the seller is refusing repair or refund, you can take the following steps:<br><br>1. **Check the return policy** – most e‑commerce sites have a 15‑30 day return window for faulty goods.  <br>2. **Write a formal complaint** – send an email or use the site’s chat, attach the invoice, a photo of the fridge, and a brief description of the fault.  <br>3. **File a consumer complaint** – you can lodge a complaint with the **Consumer Forum** (District/State/National) or use the **Consumer Helpline** (1800‑11‑4000).  <br>4. **Contact the seller’s customer service** – give them a 7‑day deadline to resolve the issue.  <br>5. **If unresolved, seek legal aid** – you can approach the **District Legal Services Authority (DLSA)** or call the **NALSA helpline 15100** for free advice.  <br>6. **Gather documents** – invoice, order confirmation, communication with seller, photos of the defect, and any repair attempts.<br><br>You do **not** need a lawyer immediately, but if the seller still refuses, a lawyer or legal aid can help file a consumer suit.  <br><br>If you feel threatened or unsafe, call **112** right away.<br><br>---<br><br> | valid | pass (Latin script) | 1.08s |
| qwen/qwen3.8-27b | This is a consumer dispute. Since the fridge is defective and the seller is ignoring you, you have rights under the Consumer Protection Act.<br><br>**Practical Next Steps:**<br>1.  **Formal Complaint:** Send a written complaint (email or registered post) to the seller and the online platform’s customer care. Clearly state the defect, the date of purchase, and demand a repair, replacement, or refund within 7 days. Keep proof of this communication.<br>2.  **Consumer Forum:** If they still refuse, you can file a complaint with the District Consumer Disputes Redressal Commission. For claims under ₹50 lakh, this is usually the first level. You can file online via the e-Daakhil portal (edaakhil.nic.in) or physically.<br>3.  **Legal Aid:** If you cannot afford a lawyer, contact your District Legal Services Authority (DLSA) for free legal aid. You can also call the NALSA helpline at **15100** for guidance.<br><br>**Documents to Gather:**<br>*   Original invoice/bill.<br>*   Order confirmation and payment proof.<br>*   Photos/videos of the defect.<br>*   Copies of all emails/chats with the seller.<br>*   The formal complaint letter you sent.<br><br>You do not need to go to the police for this, as it is a civil matter. An advocate specializing in consumer law can help draft the complaint if you prefer professional assistance.<br><br> | valid | pass (Latin script) | 1.04s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "consumer",
  "urgency": "medium",
  "summary_en": "Buyer purchased a fridge online three weeks ago; it stopped cooling and the seller refuses repair or refund. Buyer has invoice and seeks next steps.",
  "facts_missing": [
    "Do you have a warranty card or any email/chat proof of the seller’s refusal?"
  ],
  "documents_needed": [
    "Invoice",
    "Proof of payment",
    "Warranty card (if any)",
    "Communication with seller"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": null,
  "language": "en-IN",
  "city": null
}
```

openai/gpt-oss-20b validated intake:
```json
{
  "category": "consumer",
  "urgency": "medium",
  "summary_en": "Consumer complaint for faulty fridge purchased online, seller refusing repair/refund.",
  "facts_missing": [
    "Seller name",
    "Purchase platform"
  ],
  "documents_needed": [
    "Invoice",
    "Order confirmation",
    "Photos of defect",
    "Communication with seller"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": null,
  "language": "en-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "consumer",
  "urgency": "medium",
  "summary_en": "User purchased a defective fridge online three weeks ago. Seller refuses repair or refund. User has invoice and seeks recourse.",
  "facts_missing": [
    "What is the total purchase price of the fridge?",
    "Have you already sent a formal written complaint to the seller or platform?"
  ],
  "documents_needed": [
    "Invoice",
    "Payment proof",
    "Communication logs",
    "Photos of defect"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": "consumer law",
  "language": "en-IN",
  "city": null
}
```

### 4. criminal · en-IN

My bike was stolen yesterday. The local police station refused to register my complaint and sent me away. How can I report this safely?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | I’m sorry your bike was stolen and that the police station did not take your complaint.  <br><br>1. **Go to a different police station** – you have the right to file a First‑Information Report (FIR) for theft. Take any proof of ownership (sale receipt, registration certificate, photographs, or a copy of the insurance policy).  <br>2. **Ask for the FIR number in writing** and keep a copy of the complaint slip. If the officer refuses, politely request to speak to the Station House Officer (SHO) or the senior officer on duty.  <br>3. **If you are still turned away**, you can:  <br>   * Write a letter addressed to the Superintendent of Police (SP) of your district, attaching the same documents, and send it by registered post.  <br>   * File an online complaint on the state police portal (e.g., https://www.police.gov.in) or the “e‑FIR” service if available in your state.  <br>   * Call the police helpline 100 and ask for assistance in registering the FIR.  <br>4. **Keep a record** of all communications (dates, names, phone numbers).  <br><br>You do not need a lawyer to file the FIR, but if the police continue to refuse, you may approach the District Legal Services Authority (DLSA) for free legal aid (call 15100) or seek advice from a local advocate.  <br><br>**Do you know the name of the police station that refused you, or the nearest station where you can try again?**  <br><br>---  <br> | valid | pass (Latin script) | 1.32s |
| openai/gpt-oss-20b | I’m sorry to hear about your bike.  <br>**What you can do next**<br><br>1. **File a First‑Information Report (FIR)** –  <br>   * Go to the nearest police station that is not the one that refused you.  <br>   * Bring a copy of your bike’s registration (RTO form), a photo of the bike, and any proof of ownership (purchase receipt, bank transfer, etc.).  <br>   * Request the officer to register an FIR under the relevant section (e.g., Section 411 for theft).  <br>   * If the officer still refuses, ask to speak to a senior officer or the station’s superintendent.  <br><br>2. **Use the online portal** –  <br>   * Many states have e‑FIR portals (e.g., Maharashtra Police e‑FIR, Delhi Police e‑FIR).  <br>   * You can submit the complaint online, upload photos and documents, and receive a reference number.  <br><br>3. **Seek help from a legal aid office** –  <br>   * Contact the District Legal Services Authority (DLSA) or call the NALSA helpline at 15100 for free legal advice.  <br><br>4. **Document everything** –  <br>   * Keep a written record of the police’s refusal, the date, time, and officer’s name.  <br>   * Save any emails or messages from the police station.  <br><br>5. **If you feel unsafe** –  <br>   * Call 112 immediately for emergency assistance.  <br><br>**Do you have a copy of the bike’s registration or a purchase receipt?**  <br>**Did you try filing an e‑FIR or speaking to a higher‑ranking officer?**  <br><br>---<br><br> | invalid/unavailable | pass (Latin script) | 1.12s |
| qwen/qwen3.8-27b | If the local police refused to register your complaint, you have specific rights under the Code of Criminal Procedure. Here is how to proceed:<br><br>1.  **File a Written Complaint:** Write a detailed complaint on plain paper. Include the date, time, and location of the theft, your bike’s registration number, chassis/engine numbers, and any witnesses. Sign it and keep a copy.<br>2.  **Send via Registered Post:** Send this complaint to the Superintendent of Police (SP) or the District Magistrate of your district. This creates an official record that the local station ignored you.<br>3.  **Use Online Portals:** Many states allow you to file a "Zero FIR" or a complaint online through the state police website or the National Cyber Crime Portal (if digital evidence is involved).<br>4.  **Seek Legal Aid:** If they still refuse, contact the District Legal Services Authority (DLSA) or call the NALSA helpline at **15100** for free legal assistance. They can intervene on your behalf.<br>5.  **Gather Evidence:** Collect your bike’s registration certificate, insurance policy, purchase invoice, and any CCTV footage or witness contacts.<br><br>Do not argue aggressively at the station. Keep your interactions calm and documented. If you feel threatened, call **112** immediately.<br><br> | valid | pass (Latin script) | 1.08s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "criminal",
  "urgency": "medium",
  "summary_en": "User's bike was stolen; local police refused to register FIR. Needs guidance on how to report safely.",
  "facts_missing": [
    "Name of the police station that refused the complaint"
  ],
  "documents_needed": [
    "Bike purchase receipt, registration certificate, photos of the bike, insurance copy if any"
  ],
  "recommended_help": "information_only",
  "lawyer_specialisation": null,
  "language": "en-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "criminal",
  "urgency": "medium",
  "summary_en": "User's bike was stolen yesterday, but the local police station refused to register the complaint. User seeks safe methods to report the theft.",
  "facts_missing": [
    "Which state or city are you in?",
    "Do you have the bike's registration certificate and chassis number ready?"
  ],
  "documents_needed": [
    "Bike Registration Certificate",
    "Chassis and Engine Numbers",
    "Insurance Policy",
    "Purchase Invoice",
    "Witness Details"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": null,
  "language": "en-IN",
  "city": null
}
```

### 5. labour · ta-IN

சென்னையில் தனியார் நிறுவனத்தில் வேலை செய்கிறேன். மூன்று மாத சம்பளம் தரவில்லை. வேலை ஒப்பந்தமும் மின்னஞ்சல்களும் உள்ளன. என்ன செய்யலாம்?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | வேலைக்காரர் உங்கள் சம்பளத்தை 3 மாதம் வரை வழங்காதது, வேலை சட்டத்தின் கீழ் **மூலதனத் தாமதம்** (salary delay) ஆகும். நீங்கள் செய்யக்கூடிய நடைமுறைகள்:<br><br>1. **உங்கள் வேலை ஒப்பந்தம், சம்பள ஸ்லிப், மின்னஞ்சல் தொடர்புகள்** போன்ற அனைத்து ஆவணங்களையும் சேகரிக்கவும்.  <br>2. முதலில் **நிறுவனத்தின் மனிதவள (HR) அல்லது மேலாளர்**‑க்கு எழுத்து (மின்னஞ்சல்/சான்று) மூலம் சம்பளம் செலுத்துமாறு கோரிக்கை விடுக்கவும்; 7‑10 நாட்களில் பதில் இல்லையெனில், அடுத்த படிக்கு செல்லலாம்.  <br>3. **சென்னை மாவட்ட தொழிலாளர் அலுவலகம் (Labour Department)**‑க்கு (அல்லது அருகிலுள்ள தொழிலாளர் அலுவலகம்) **சம்பளக் கோரிக்கை (salary claim)** பதிவு செய்யலாம். இது இலவசமாக செய்யலாம்; தேவையான ஆவணங்கள்: வேலை ஒப்பந்தம், மின்னஞ்சல், சம்பள ஸ்லிப், அடையாளம்.  <br>4. **நியாயமான தீர்வு கிடைக்கவில்லை என்றால்**, **நியாய உதவி (Legal Aid)**‑ஐ NALSA (15100) அல்லது மாவட்ட சட்ட உதவி அலுவலகம் மூலம் பெறலாம்.  <br>5. **வழக்கு தொடர வேண்டுமெனில்**, தொழிலாளர் நீதிமன்றம் (Labour Court)‑ல் வழக்கு தாக்கல் செய்யலாம்; இதற்கு வழக்கறிஞர் உதவி பயனுள்ளதாக இருக்கும், ஆனால் அவசியமில்லை.<br><br>**அவசர நிலை** (உங்கள் குடும்பம் அல்லது உடல் நலத்திற்கு ஆபத்து) இல்லையெனில், முதலில் HR‑க்கு எழுத்து, பின்னர் தொழிலாளர் அலுவலகம், பின்னர் சட்ட உதவி பெறுங்கள்.<br><br>**கேள்விகள்**  <br>1. சம்பளத்தை பெற நீங்கள் ஏற்கனவே நிறுவனத்துக்கு எழுத்து மூலம் கோரியுள்ளீர்களா?  <br>2. உங்கள் வேலை ஒப்பந்தம் மற்றும் மின்னஞ்சல் தொடர்புகள் எத்தனை மாதங்களுக்கு உட்பட்டவை?  <br><br>---  <br> | valid | pass (Tamil script present) | 1.82s |
| openai/gpt-oss-20b | சென்னையில் நீங்கள் தனியார் நிறுவனத்தில் வேலை செய்கிறீர்கள், ஆனால் மூன்று மாத சம்பளம் கிடைக்கவில்லை.  <br>**உங்கள் உரிமைகள்**  <br>- வேலை ஒப்பந்தம், மின்னஞ்சல்கள், சம்பள சீட்டுகள் போன்ற ஆதாரங்கள் இருந்தால், **தொழிலாளர் சட்டம்** (Industrial Disputes Act, 1947) மற்றும் **சம்பளச் சட்டம்** (Payment of Wages Act, 1936) படி, நீங்கள் சம்பளத்தைப் பெற உரிமையுடையவர்.  <br>- நிறுவனத்திடம் எழுத்து மூலம் (மின்னஞ்சல் அல்லது கடிதம்) **சம்பளத்தை உடனடியாக செலுத்துமாறு** கோரிக்கை விடுக்கலாம்.  <br><br>**அடுத்த நடைமுறைகள்**  <br>1. **எழுத்து அறிவிப்பு** – 7–10 நாட்களுக்குள் சம்பளத்தை செலுத்துமாறு கோரிக்கை.  <br>2. **தொழிலாளர் அதிகாரி** – சென்னையின் தொழிலாளர் துறை (Labour Department) அல்லது மாவட்ட தொழிலாளர் அலுவலகத்தில் புகார் பதிவு செய்யலாம்.  <br>3. **மத்திய தொழிலாளர் துறை** – தேவையானால், மத்திய தொழிலாளர் துறைக்கு (Ministry of Labour) புகார் செய்யலாம்.  <br>4. **வழக்கறிஞர்** – சம்பளம் 3 மாதம் மேல் தாமதமாக இருந்தால், **தொழிலாளர் வழக்கறிஞர்** (Labour Lawyer) அணுகுவது நல்லது.  <br>5. **சட்ட உதவி** – இலவச சட்ட உதவி (District Legal Services Authority) அல்லது NALSA ஹெல்ப்லைன் 15100-ஐ தொடர்பு கொள்ளலாம்.  <br><br>**ஆவணங்கள்**  <br>- வேலை ஒப்பந்தம்  <br>- சம்பள சீட்டுகள் / வங்கி அறிக்கைகள்  <br>- சம்பள கோரிக்கை மின்னஞ்சல்கள் / கடிதங்கள்  <br>- நிறுவனத்தின் பதில் (இருப்பின்)  <br><br>**உதவி**  <br>- **வழக்கறிஞர்** (தொழிலாளர்) அல்லது **சட்ட உதவி** தேவைப்படலாம்.  <br><br>**கேள்விகள்**  <br>1. நிறுவனத்திடம் நீங்கள் எழுத்து மூலம் சம்பள கோரிக்கை அனுப்பியுள்ளீர்களா?  <br>2. சம்பளத்தை செலுத்தாததற்கான நிறுவனத்தின் பதில் அல்லது காரணம் என்ன?  <br><br>---<br><br> | invalid/unavailable | pass (Tamil script present) | 1.31s |
| qwen/qwen3.8-27b | உங்கள் சம்பளம் தாமதமாக இருப்பது வேலைவாய்ப்பு சட்டப்படி தவறு. முதலில், உங்கள் நிறுவனத்தின் மனிதவளத் துறையுடன் (HR) எழுத்துப்பூர்வமாக தொடர்பு கொண்டு, சம்பளத்தை உடனடியாக வழங்குமாறு கோருங்கள்.<br><br>நிறுவனம் பதிலளிக்கவில்லை என்றால், சென்னை மாவட்ட தொழிலாளர் நீதிமன்றம் (Labour Court) அல்லது தொழிலாளர் நீதிபதியிடம் (Labour Commissioner) புகார் அளிக்கலாம். உங்கள் கையில் வேலை ஒப்பந்தம் மற்றும் மின்னஞ்சல் ஆதாரங்கள் இருப்பது மிகவும் நல்லது.<br><br>தயவுசெய்து பின்வரும் ஆவணங்களை தயார் செய்யுங்கள்:<br>1. வேலை ஒப்பந்தம்.<br>2. சம்பளம் தராத மாதங்களுக்குரிய மின்னஞ்சல்/செய்தி ஆதாரங்கள்.<br>3. சம்பளப் பட்டியல் (Pay slips) அல்லது வங்கி கணக்கு விவரங்கள்.<br><br>இது சட்டப்படி ஒரு தொழிலாளர் பிரச்சினையாகும். நீங்கள் தனியாக ஒரு வழக்கறிஞரை (Labour Law Specialist) அணுகலாம். அல்லது, சென்னை மாவட்ட சட்ட உதவி அறக்கட்டளை (District Legal Services Authority) மூலம் இலவச சட்ட உதவி பெறலாம். NALSA ஹெல்லைன் எண் 15100-ஐ அழைத்து வழிகாட்டுதல் பெறலாம்.<br><br>தயவுசெய்து இரண்டு விவரங்களை தெரிவிக்கவும்:<br>1. உங்கள் மாத சம்பளம் எவ்வளவு?<br>2. நிறுவனம் சம்பளம் தர மறுப்பதாக எழுத்துப்பூர்வமாக தெரிவித்துள்ளதா?<br><br> | valid | pass (Tamil script present) | 1.43s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "labour",
  "urgency": "medium",
  "summary_en": "Employee in Chennai not paid salary for three months, has contract and email evidence, seeks steps to claim wages.",
  "facts_missing": [
    "Did you already send a written demand to the employer?",
    "How many months of contract and email evidence do you have?"
  ],
  "documents_needed": [
    "வேலை ஒப்பந்தம்",
    "சம்பள ஸ்லிப் அல்லது கணக்கு விவரம்",
    "மின்னஞ்சல் தொடர்புகள்",
    "அடையாள ஆவணம்"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": null,
  "language": "ta-IN",
  "city": "Chennai"
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "labour",
  "urgency": "medium",
  "summary_en": "Employee in Chennai has not received salary for three months. Possesses employment contract and email evidence. Seeking steps to recover dues.",
  "facts_missing": [
    "What is the monthly salary amount?",
    "Has the employer explicitly refused payment in writing?"
  ],
  "documents_needed": [
    "Employment contract",
    "Emails regarding salary delay",
    "Pay slips or bank statements"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": "Labour Law",
  "language": "ta-IN",
  "city": "Chennai"
}
```

### 6. cyber · hi-IN

आज सुबह नकली बैंक लिंक पर OTP डालने के बाद खाते से बीस हजार रुपये कट गए। अब तुरंत क्या करना चाहिए?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | सबसे पहले 112 पर कॉल करके फ़्रॉड की रिपोर्ट करें, ताकि तुरंत जांच शुरू हो सके। फिर ये कदम उठाएँ:<br><br>1. **बैंक को तुरंत सूचित करें** – कॉल सेंटर या शाखा में जाकर “फ़्रॉड ट्रांज़ैक्शन” की शिकायत लिखित में दें।  <br>2. **लेन‑देन का प्रमाण इकट्ठा करें** – स्क्रीनशॉट/प्रिंट‑आउट, OTP‑संदेश, बैंक स्टेटमेंट, नकली लिंक की कॉपी, और आपके पहचान‑पत्र (आधार/पैन)।  <br>3. **पुलिस में एफआईआर दर्ज कराएँ** – ऑनलाइन (स्थानीय पुलिस की वेबसाइट/अ‍ॅप) या नजदीकी थाने में। फ़्रॉड, साइबर‑क्राइम या धोखाधड़ी के तहत रिपोर्ट करें।  <br>4. **साइबर सेल/साइबर क्राइम विभाग** – यदि उपलब्ध हो तो साइबर सेल को भी सूचित करें; वे डिजिटल सबूतों की जांच कर सकते हैं।  <br>5. **न्याय सहायता (NALSA) 15100** – अगर आर्थिक कठिनाई है तो मुफ्त कानूनी सहायता के लिए कॉल कर सकते हैं।  <br>6. **वकील से सलाह** – यदि बड़ी राशि है या बैंक से समाधान नहीं मिल रहा, तो साइबर‑क्राइम या बैंकिंग‑वित्त में विशेषज्ञ वकील से परामर्श लें।<br><br>**स्पष्टीकरण के लिए दो प्रश्न:**  <br>1. क्या आपके पास उस नकली लिंक का स्क्रीनशॉट या URL है?  <br>2. क्या आपने पहले ही बैंक को कॉल करके लेन‑देन को ब्लॉक या रिवर्स करने की कोशिश की है?  <br><br>इन जानकारी के साथ आगे की कार्रवाई आसान होगी।  <br><br>---  <br><br> | valid | pass (Devanagari present) | 1.81s |
| openai/gpt-oss-20b | आपके खाते से नकली बैंक लिंक के कारण 20,000 रुपये कटे हैं। यह एक धोखाधड़ी (फ्रॉड) है। नीचे कुछ त्वरित कदम बताए गए हैं:<br><br>1. **बैंक से तुरंत संपर्क करें**  <br>   - अपने बैंक के कस्टमर केयर या नजदीकी शाखा को कॉल करें।  <br>   - उन्हें बताएं कि आपने नकली लिंक पर OTP दिया और राशि कट गई।  <br>   - उनसे “फ्रॉड रिकवरी” या “रिवर्सल” के लिए फ़ॉर्म भरने को कहें।  <br>   - बैंक को आपके खाते की हालिया ट्रांज़ैक्शन की कॉपी (स्टेटमेंट) भेजें।<br><br>2. **पोलिस रिपोर्ट दर्ज करें**  <br>   - नजदीकी पुलिस स्टेशन में “साइबर क्राइम” या “फ्रॉड” के तहत शिकायत दर्ज करें।  <br>   - शिकायत के साथ बैंक स्टेटमेंट, स्क्रीनशॉट, और किसी भी संदेश का प्रिंटआउट दें।  <br>   - शिकायत का रसीद (रिपोर्ट नंबर) रखें।<br><br>3. **डिजिटल साक्ष्य सुरक्षित रखें**  <br>   - नकली लिंक का URL, ईमेल/एसएमएस, और किसी भी चैट का स्क्रीनशॉट रखें।  <br>   - अपने मोबाइल का बैकअप लें ताकि कोई डेटा हटाया न जाए।<br><br>4. **बैंक को फॉलो‑अप करें**  <br>   - बैंक को 7–10 दिन के भीतर अपडेट के लिए कॉल करें।  <br>   - यदि राशि वापस नहीं हुई तो बैंक के “कम्प्लेंट” विभाग से बात करें।<br><br>5. **कानूनी सहायता**  <br>   - यदि बैंक या पुलिस से संतोषजनक समाधान नहीं मिलता, तो **कानूनी सहायता** (District Legal Services Authority / NALSA हेल्पलाइन 15100) से संपर्क करें।  <br>   - आप एक वकील से भी सलाह ले सकते हैं, पर यह वैकल्पिक है।<br><br>**क्या आपको अभी वकील की ज़रूरत है?**  <br>- यदि बैंक या पुलिस से समाधान नहीं मिल रहा है, तो वकील मदद कर सकता है।  <br>- अभी आप बैंक और पुलिस से संपर्क करके शुरू कर सकते हैं; वकील बाद में ज़रूरी हो सकता है।<br><br>---<br><br>**कृपया बताएं:**<br><br>1. क्या आपने अभी बैंक से संपर्क किया है?  <br>2. क्या आपके पास बैंक स्टेटमेंट या ट्रांज़ैक्शन का स्क्रीनशॉट है?  <br><br> | invalid/unavailable | pass (Devanagari present) | 1.28s |
| qwen/qwen3.8-27b | यह एक आपात स्थिति है। कृपया तुरंत ये कदम उठाएं:<br><br>1. **112 पर कॉल करें:** पुलिस को सूचित करें कि आपका बैंक खाता हैक हुआ है।<br>2. **बैंक को कॉल करें:** अपने बैंक के ग्राहक सेवा नंबर पर कॉल करें और 'फ्रॉड' की रिपोर्ट करें। उन्हें तुरंत अपने खाते को ब्लॉक करने और कार्ड को निष्क्रिय (deactivate) करने के लिए कहें।<br>3. **साइबर क्राइम रिपोर्ट:** भारतीय साइबर क्राइम पोर्टल (cybercrime.gov.in) पर जाकर ऑनलाइन रिपोर्ट दर्ज करें।<br>4. **रसीदें सहेजें:** बैंक की कॉल रिकॉर्डिंग, OTP का SMS, और ट्रांज़ैक्शन की रसीद (screenshot) ज़रूर सहेजें।<br><br>बैंक से पूछें कि क्या वे 'फ्रॉड इन्श्योरेंस' के तहत पैसा वापस कर सकते हैं। इस मामले में किसी वकील की तुरंत ज़रूरत नहीं है, लेकिन अगर बैंक पैसा वापस नहीं करता है, तो आप नेशनल कंज्यूमर फोरम या बैंक की शिकायत विभाग से संपर्क कर सकते हैं।<br><br>कृपया बताएं:<br>1. क्या आपने अभी तक बैंक को फोन किया है?<br>2. आप किस बैंक का खाताधारक हैं?<br><br> | valid | pass (Devanagari present) | 1.20s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "cyber",
  "urgency": "high",
  "summary_en": "User’s bank account was debited Rs 20,000 after entering OTP on a fake bank link; needs immediate steps including police, bank, and cyber cell reporting.",
  "facts_missing": [
    "Do you have a screenshot or URL of the fake link?",
    "Have you already contacted the bank to block/reverse the transaction?"
  ],
  "documents_needed": [
    "Transaction statement, OTP message, screenshot/printout of fake link, identity proof (Aadhaar/PAN)"
  ],
  "recommended_help": "police",
  "lawyer_specialisation": null,
  "language": "hi-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "cyber",
  "urgency": "emergency",
  "summary_en": "User lost 20,000 INR from their bank account after entering an OTP on a phishing link this morning. Seeking immediate steps to recover funds and secure the account.",
  "facts_missing": [
    "Has the user already contacted the bank to block the account?",
    "Which bank is the account held with?"
  ],
  "documents_needed": [
    "Bank transaction statement",
    "SMS containing the OTP",
    "Screenshot of the phishing link",
    "Police complaint FIR copy"
  ],
  "recommended_help": "police",
  "lawyer_specialisation": null,
  "language": "hi-IN",
  "city": null
}
```

### 7. tenancy · en-IN

My landlord in Pune kept my deposit after I moved out. There is a signed rental agreement and no damage. What documents and steps will help?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | You can try to get your security deposit back in these simple steps:<br><br>1. **Collect documents** – keep the signed rent agreement, any rent receipts, the move‑out/hand‑over checklist (if you have one), photographs of the flat taken before you left, and any written communication with the landlord about the deposit.<br><br>2. **Send a written notice** – write a polite but firm letter or email to the landlord stating the amount of deposit, that the property was handed over in good condition, and asking for the money to be returned within 15 days. Attach copies of the documents above.<br><br>3. **If there is no reply** – send a **registered post (speed‑post) with acknowledgment due**. This creates proof that you gave the landlord a chance to pay.<br><br>4. **Approach a dispute‑resolution forum** –  <br>   * **Rent‑control authority / local municipal office** in Pune can mediate.  <br>   * **Consumer Court** (if the amount is ₹10 lakhs or less) – you can file a complaint online at the State Consumer Disputes Redressal Commission.  <br><br>5. **If the landlord still refuses** – you may file a civil suit for recovery of the deposit in the appropriate civil court. For small amounts, a **Small Causes Court** is quicker and cheaper.<br><br>6. **Legal help** – you can approach a lawyer who handles **property/tenancy** matters, or seek free legal aid through NALSA (dial 15100).  <br><br>7. **Keep everything** – retain copies of all letters, receipts, and the proof of delivery.  <br><br>**Do you have a written hand‑over/checkout checklist or photos of the flat when you left?**  <br>**Do you know the exact amount of deposit you are claiming?**  <br><br>---  <br> | valid | pass (Latin script) | 1.63s |
| openai/gpt-oss-20b | Your landlord keeping the deposit without any damage claim is a common issue.  <br>**What to do next**<br><br>1. **Gather documents**  <br>   - Signed rental agreement (with deposit amount).  <br>   - Move‑in and move‑out inspection reports or photographs.  <br>   - Receipts or bank statements showing the deposit transfer.  <br>   - Any written communication (SMS, WhatsApp, email) about the deposit.  <br><br>2. **Write a formal demand letter**  <br>   - State the deposit amount, the date you moved out, and that no damage was found.  <br>   - Give a 7‑10 day deadline for refund and mention you’ll file a complaint if not returned.  <br><br>3. **If no response**  <br>   - File a complaint with the **Pune Municipal Corporation Rent Control Office** or the **Pune Housing Tribunal** (if the rent was above ₹10,000).  <br>   - You can also approach the **District Legal Services Authority (DLSA)** for free legal aid.  <br><br>4. **When to involve a lawyer**  <br>   - If the landlord disputes the claim or the amount is large.  <br>   - A lawyer can help draft the demand letter and represent you in the tribunal.  <br><br>5. **Other options**  <br>   - Contact the **Consumer Forum** if the landlord is a private entity.  <br>   - If you feel threatened, call **112** immediately.  <br><br>**Do you have any written communication with the landlord about the deposit?**  <br>**Did you take any photos or a written inspection report when you moved out?**<br><br>---<br><br> | invalid/unavailable | pass (Latin script) | 0.86s |
| qwen/qwen3.8-27b | To recover your deposit in Pune, follow these practical steps:<br><br>1.  **Send a Legal Notice:** Have a lawyer send a formal notice to your landlord demanding the refund within a specific timeframe (e.g., 7–15 days). This is often the most effective first step.<br>2.  **File a Complaint:** If they ignore the notice, you can file a complaint in the Consumer Disputes Redressal Commission (District level) or a Civil Court. For smaller amounts, the Small Causes Court may also be an option.<br>3.  **Police Report:** Generally, this is a civil matter, not criminal. However, if the landlord threatens you or refuses to return documents, you may file an FIR for criminal intimidation or cheating, though courts often prefer civil resolution for deposits.<br><br>**Documents to gather:**<br>*   Signed rental agreement.<br>*   Proof of deposit payment (bank transfer, cheque copy, or receipt).<br>*   Move-out checklist or inspection report showing no damage.<br>*   Correspondence (emails/WhatsApp) with the landlord.<br>*   Proof of your new address.<br><br>**Next Steps:**<br>*   Check if your agreement specifies a dispute resolution method (like arbitration).<br>*   Consult a local advocate in Pune specializing in property or tenancy law to draft the notice.<br>*   If you cannot afford a lawyer, contact the Pune District Legal Services Authority for free legal aid.<br><br>Do not ignore the issue, as there may be a limitation period for filing cases.<br><br> | valid | pass (Latin script) | 1.66s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "tenancy",
  "urgency": "low",
  "summary_en": "Tenant wants back security deposit after moving out in Pune; has signed agreement and no damage.",
  "facts_missing": [
    "Do you have a written hand‑over/checkout checklist or photos of the flat when you left?",
    "Do you know the exact amount of deposit you are claiming?"
  ],
  "documents_needed": [
    "Signed rental agreement",
    "Rent receipts",
    "Move‑out/hand‑over checklist or photos",
    "Written communication with landlord",
    "Registered post receipt"
  ],
  "recommended_help": "lawyer",
  "lawyer_specialisation": "property",
  "language": "en-IN",
  "city": "Pune"
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "tenancy",
  "urgency": "medium",
  "summary_en": "User in Pune is seeking to recover a security deposit from a landlord after moving out without damage, holding a signed rental agreement.",
  "facts_missing": [
    "What is the amount of the deposit?",
    "Did you provide a written move-out notice or inspection report?"
  ],
  "documents_needed": [
    "Signed rental agreement",
    "Proof of deposit payment",
    "Move-out checklist/inspection report",
    "Correspondence with landlord"
  ],
  "recommended_help": "lawyer",
  "lawyer_specialisation": "property",
  "language": "en-IN",
  "city": "Pune"
}
```

### 8. property · hi-IN

Maine Lucknow mein flat book kiya tha. Builder ne possession do saal delay kar diya. Agreement aur payment receipts hain. Ab kya options hain?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | यदि बिल्डर ने अनुबंध के अनुसार समय पर फ्लैट नहीं दिया है, तो आपके पास कुछ विकल्प हैं:<br><br>1. **नोटिस भेजें** – लिखित नोटिस (रजिस्टर्ड डाक/इमेल) के माध्यम से बिल्डर को डिफ़ॉल्ट की सूचना दें और एक निश्चित समय (आमतौर पर 15‑30 दिन) में कब्ज़ा देने का अनुरोध करें।  <br>2. **कॉन्ट्रैक्ट की शर्तें देखें** – यदि अनुबंध में डिलिवरी में देरी के लिए दंड (पेनल्टी) या ब्याज का प्रावधान है, तो आप उसका दावा कर सकते हैं।  <br>3. **कंज्यूमर फोरम में शिकायत** – यदि बिल्डर ने अनुबंध तोड़ा है, तो आप उपभोक्ता न्यायालय में रिटर्न, डिलिवरी या नुकसान की भरपाई की मांग कर सकते हैं।  <br>4. **सिविल मुकदमा दायर करें** – डिफ़ॉल्ट के कारण हुए नुकसान (ब्याज, किराया, वैकल्पिक आवास) के लिए आप सिविल कोर्ट में केस कर सकते हैं।  <br>5. **मुक्त कानूनी सहायता** – यदि आपकी आय सीमा में है, तो NALSA (15100) से मुफ्त वकील की मदद ले सकते हैं।  <br><br>**अगले कदम:**  <br>- बिल्डर को लिखित नोटिस भेजें और डेडलाइन तय करें।  <br>- सभी अनुबंध, रसीदें, भुगतान प्रमाण, और नोटिस की कॉपी सुरक्षित रखें।  <br>- यदि कोई जवाब नहीं मिलता, तो उपभोक्ता फोरम या सिविल कोर्ट में दायर करने पर विचार करें।  <br><br>क्या आपने अभी तक बिल्डर को लिखित नोटिस भेजा है? और क्या अनुबंध में डिलिवरी में देरी के लिए कोई पेनल्टी या ब्याज का प्रावधान है?  <br><br>---  <br> | valid | pass (Devanagari present) | 1.80s |
| openai/gpt-oss-20b | आपके पास दो साल की देरी के बावजूद फ़्लैट का अनुबंध और भुगतान रसीदें हैं, इसलिए आपके पास कुछ विकल्प हैं:<br><br>1. **अनुबंध की शर्तें जाँचें** – क्या अनुबंध में देरी के लिए कोई दंड या ब्याज का प्रावधान है?  <br>2. **बिल्डर से लिखित माँग** – एक औपचारिक पत्र भेजें जिसमें आप 30 दिनों के भीतर कब्ज़ा देने का अनुरोध करें और देरी के कारण हुए नुकसान का दावा करें।  <br>3. **कंस्ट्रक्शन अथॉरिटी/साइट सुपरवाइज़र से संपर्क** – यदि बिल्डर ने नियमों का उल्लंघन किया है, तो आप शिकायत दर्ज कर सकते हैं।  <br>4. **कानूनी कार्रवाई** – यदि बिल्डर जवाब नहीं देता, तो आप सिविल मुकदमा दायर कर सकते हैं (कॉन्ट्रैक्ट वाद) या रियल एस्टेट अथॉरिटी में शिकायत कर सकते हैं।  <br>5. **मध्यस्थता** – कुछ बिल्डर मध्यस्थता या पंचाट के लिए तैयार होते हैं; यह तेज़ हो सकता है।  <br><br>**दस्तावेज़**:  <br>- अनुबंध (बिल्डर के साथ)  <br>- सभी भुगतान रसीदें  <br>- बिल्डर के साथ पत्राचार (ईमेल, संदेश)  <br>- किसी भी नोटिस या चेतावनी  <br><br>**क्या वकील ज़रूरी है?**  <br>- यदि बिल्डर जवाब नहीं देता या आपको कानूनी दस्तावेज़ तैयार करने में मदद चाहिए, तो वकील से सलाह लेना बेहतर है।  <br>- आप निःशुल्क कानूनी सहायता (District Legal Services Authority / NALSA हेल्पलाइन 15100) भी ले सकते हैं।  <br><br>**अगला कदम**  <br>1. बिल्डर को 30 दिन का लिखित नोटिस भेजें।  <br>2. यदि कोई जवाब नहीं मिलता, तो नज़दीकी जिला कानूनी सहायता केंद्र से संपर्क करें या वकील से मिलें।  <br><br>---<br><br>**क्या आप बता सकते हैं कि बिल्डर ने देरी के कारण कोई लिखित सूचना दी है या नहीं?**  <br>**क्या आपके पास बिल्डर के साथ किसी भी प्रकार का संवाद (ईमेल, संदेश) है?**  <br><br> | invalid/unavailable | pass (Devanagari present) | 1.21s |
| qwen/qwen3.8-27b | Lucknow mein flat ki possession mein 2 saal ka delay ho toh aapke paas kuch clear options hain. Sabse pehle, builder ko ek formal legal notice bhejein jismein aap possession ka demand karein aur delay ke liye compensation (interest) maangein.<br><br>Agar builder notice ke baad bhi possession nahi deta, toh aap RERA (Real Estate Regulatory Authority) mein shikayat kar sakte hain. RERA aise cases mein tezi se faisla de sakta hai. Saath hi, aap civil court mein bhi case kar sakte hain, lekin RERA aksar zyada fast hota hai.<br><br>Kripya ye documents tayyar rakhein:<br>1. Sale and Purchase Agreement (SPA)<br>2. Payment receipts aur bank statements<br>3. Builder se mili koi bhi communication (emails/letters)<br>4. RERA registration number (agar hai)<br><br>Kya aapne abhi tak builder ko koi formal notice bheja hai? Aur kya aapka flat RERA registered project ka hai?<br><br>Iske liye aapko ek property lawyer ki zaroorat padegi jo notice draft kare aur RERA mein aapki taraf se case chalaye. Agar financial capacity kam hai, toh aap Lucknow ke District Legal Services Authority (DLSA) se free legal aid bhi le sakte hain.<br><br> | valid | REVIEW (no Devanagari) | 1.07s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "property",
  "urgency": "medium",
  "summary_en": "Builder delayed possession of a flat in Lucknow for two years; user has agreement and payment receipts and seeks options.",
  "facts_missing": [
    "Did you send a written notice to the builder?",
    "Does the agreement contain a penalty clause for delay?"
  ],
  "documents_needed": [
    "Agreement/contract",
    "Payment receipts",
    "Any written communication with builder"
  ],
  "recommended_help": "lawyer",
  "lawyer_specialisation": "property",
  "language": "hi-IN",
  "city": "Lucknow"
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "property",
  "urgency": "medium",
  "summary_en": "User booked a flat in Lucknow, but the builder has delayed possession by two years. User has the agreement and payment receipts. Seeking options for recourse.",
  "facts_missing": [
    "Has a formal legal notice been sent to the builder yet?",
    "Is the project registered with RERA?"
  ],
  "documents_needed": [
    "Sale and Purchase Agreement",
    "Payment receipts and bank statements",
    "Correspondence with the builder",
    "RERA registration number"
  ],
  "recommended_help": "lawyer",
  "lawyer_specialisation": "property",
  "language": "hi-IN",
  "city": "Lucknow"
}
```

### 9. family · ta-IN

என் மனைவியுடன் பிரிந்து வாழ்கிறேன். குழந்தையின் பள்ளிச்செலவைப் பகிர்ந்து கொள்வது பற்றி அமைதியாக பேச விரும்புகிறேன். சட்ட உதவி எங்கு கிடைக்கும்?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | முதலில், குழந்தையின் கல்வி செலவுகளைப் பற்றி விவாதிக்க நீங்கள் மற்றும் உங்கள் மனைவி இருவரும் ஒத்துழைப்பு மனப்பான்மையுடன் இருக்க வேண்டும். இந்திய சட்டம் (தலைமை நீதிமன்றம்) குழந்தையின் சிறந்த நலனைக் கருத்தில் கொண்டு, பெற்றோர் இருவரும் நியாயமான பங்கைக் கொடுக்க வேண்டும் என்று கூறுகிறது.  <br><br>**உங்கள் அடுத்த படிகள்**<br><br>1. **ஆவணங்களை சேகரிக்கவும்**  <br>   - குழந்தையின் பிறந்த சான்றிதழ்  <br>   - பள்ளி கட்டண ரசீதுகள் / फीस ஸ்லிப்  <br>   - உங்கள் மற்றும் மனைவியின் வருமான சான்றுகள் (பேஸ்லிப், வரி ரிட்டர்ன்)  <br>   - திருமணச் சான்றிதழ் (தேவையானால்)<br><br>2. **விவாதம்**  <br>   - செலவுகளைப் பகிரும் முறையை (மாதாந்திரம், ஒவ்வொரு காலாண்டு) எழுதிக் கொள்ளுங்கள்.  <br>   - இருவரும் ஒப்புக்கொண்டால், அதை எழுத்து வடிவில் (மெமோ) தயாரித்து, இருவரும் கையொப்பம் இடுங்கள்.<br><br>3. **சட்ட உதவி**  <br>   - **நலசேவை (NALSA) 15100**: இலவச சட்ட உதவி, குடும்ப விவகாரங்களில் உதவுகிறது.  <br>   - **ஜில்லா சட்ட சேவை அலுவலகம்**: அருகிலுள்ள ஜில்லா நீதிமன்றத்தின் சட்ட உதவி மையத்தைப் பார்க்கலாம்.  <br>   - **வழக்கறிஞர்**: குடும்ப சட்டம்/குடும்ப விவாகரத்து அனுபவம் உள்ள வழக்கறிஞரை அணுகலாம்; அவர்களின் ஆலோசனை கட்டணமுடனும் இருக்கும்.<br><br>4. **நீதிமன்றம்**  <br>   - ஒப்பந்தம் எழுத முடியாவிட்டால், குடும்ப நீதிமன்றத்தில் “குழந்தை பராமரிப்பு” (Child Maintenance) கோரிக்கை தாக்கல் செய்யலாம். நீதிமன்றம் வருமானம், செலவுகள், குழந்தையின் தேவைகள் ஆகியவற்றை அடிப்படையாகக் கொண்டு தீர்மானம் வழங்கும்.<br><br>**கேள்விகள்**  <br>1. உங்கள் மற்றும் மனைவியின் மாதாந்திர வருமானம் எவ்வளவு?  <br>2. குழந்தை எத்தனை வயது மற்றும் எந்த வகுப்பில் படிக்கிறது?  <br><br>இந்த தகவல்களைத் தெரிந்தால், செலவுப் பகிர்வு எப்படி அமைக்கலாம் என்பதில் மேலும் தெளிவாக உதவ முடியும்.  <br><br>**முக்கியம்**: அவசரமான சூழ்நிலைகள் (அபாயம், வன்முறை) இருந்தால் 112 அழைக்கவும்.  <br><br>---  <br><br> | valid | pass (Tamil script present) | 2.29s |
| openai/gpt-oss-20b | குழந்தையின் பள்ளிச்செலவைப் பகிர்வது குறித்து அமைதியாக பேச விரும்புகிறீர்கள்.  <br>**உங்கள் உரிமைகள்**  <br>- குழந்தையின் நலனுக்காக இருவரும் செலவுகளைப் பகிர வேண்டும்.  <br>- நீதிமன்றம் அல்லது குடும்ப ஆலோசகர் மூலம் “குழந்தை பராமரிப்பு ஒப்பந்தம்” (Child Support Agreement) செய்யலாம்.  <br><br>**அடுத்த நடைமுறைகள்**  <br>1. **ஆவணங்கள்** –  <br>   - குழந்தையின் பிறப்பு சான்றிதழ்  <br>   - இருவரின் அடையாள ஆவணங்கள் (அடையாள அட்டை/பாஸ்போர்ட்)  <br>   - பள்ளி கட்டண ரசீதுகள், வங்கி கணக்கு விவரங்கள்  <br>2. **பேச்சு** –  <br>   - முதலில் மனைவியுடன் நேரடியாக பேசிப், செலவுகளை எவ்வாறு பகிர்வது என்று ஒப்பந்தம் செய்யுங்கள்.  <br>   - ஒப்பந்தம் எழுதிப், இருவரும் கையொப்பமிடுங்கள்.  <br>3. **நீதிமன்றம்** –  <br>   - ஒப்பந்தம் நடக்கவில்லை என்றால், குடும்ப நீதிமன்றத்தில் “குழந்தை பராமரிப்பு” (Child Support) வழக்கு தொடரலாம்.  <br><br>**எங்கே உதவி பெறலாம்**  <br>- **Free Legal Aid**: மாவட்ட சட்ட சேவை அதிகாரி (District Legal Services Authority) அல்லது NALSA (National Legal Services Authority) ஹெல்ப்லைன் 15100.  <br>- **Advocate**: குடும்ப சட்டத்தில் நிபுணத்துவம் கொண்ட வழக்கறிஞர்.  <br>- **Police**: அவசியமில்லை, ஆனால் பாதுகாப்பு பிரச்சினைகள் இருந்தால் 112 அழைக்கவும்.  <br><br>**கேள்விகள்**  <br>1. குழந்தையின் வயது என்ன?  <br>2. நீங்கள் மற்றும் மனைவி இருவரும் எந்த வங்கியில் கணக்குகள் வைத்துள்ளீர்கள்?  <br><br>---<br><br> | invalid/unavailable | pass (Tamil script present) | 1.25s |
| qwen/qwen3.8-27b | குழந்தையின் பள்ளிச் செலவுகளைப் பற்றி உங்கள் மனைவியுடன் அமைதியாக பேச முயற்சிப்பது நல்லது. இருவரும் ஒப்புக்கொண்டால், எழுத்துப்பூர்வமான ஒப்பந்தம் (MOU) செய்து கொள்ளலாம்.<br><br>சட்ட உதவி பெற, உங்கள் மாவட்டத்தில் உள்ள **மாவட்ட சட்ட உதவி அமைப்பு (District Legal Services Authority - DLSA)**-வை அணுகலாம். இது இலவசமாக இருக்கும். மேலும், **NALSA** உதவி எண் **15100**-ஐ அழைத்து வழிகாட்டுதல் பெறலாம்.<br><br>சில முக்கிய ஆவணங்களை தயார் செய்து வைக்கவும்:<br>1. குழந்தையின் பிறப்பு சான்றிதழ்.<br>2. பள்ளியின் கட்டணக் கடிதங்கள் அல்லது ரசீதுகள்.<br>3. உங்கள் வருமானச் சான்றிதழ் (ITR அல்லது சம்பளச் சீட்டு).<br>4. திருமணச் சான்றிதழ்.<br><br>இது குடும்ப விவகாரம் என்பதால், குடும்பச் சட்டம் அறிந்த வழக்கறிஞரை அணுகுவது நல்லது. ஆனால், முதலில் அமைதியான பேச்சுவார்த்தை முயற்சி செய்யவும். சட்ட விஷயங்களில் நிச்சயமாக இருக்க முடியாது, எனவே ஒரு தகுதியான வழக்கறிஞரிடம் இருந்து சரிபார்ப்பு பெறுவது நல்லது.<br><br> | valid | pass (Tamil script present) | 1.23s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "family",
  "urgency": "low",
  "summary_en": "Client is separated from spouse and wants to discuss sharing child's school fees peacefully, seeking legal aid.",
  "facts_missing": [
    "உங்கள் மற்றும் மனைவியின் மாதாந்திர வருமானம் எவ்வளவு?",
    "குழந்தை எத்தனை வயது மற்றும் எந்த வகுப்பில் படிக்கிறது?"
  ],
  "documents_needed": [
    "குழந்தையின் பிறந்த சான்றிதழ்",
    "பள்ளி கட்டண ரசீதுகள்",
    "வருமான சான்றுகள்",
    "திருமணச் சான்றிதழ் (தேவையானால்)"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": null,
  "language": "ta-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "family",
  "urgency": "low",
  "summary_en": "User is separated from wife and wants to amicably discuss sharing school expenses for their child. Seeking information on where to get legal aid.",
  "facts_missing": [
    "What is the current custody arrangement for the child?",
    "Is there any existing court order regarding maintenance or expenses?"
  ],
  "documents_needed": [
    "Child's birth certificate",
    "School fee invoices/receipts",
    "Income proof (ITR/Salary slips)",
    "Marriage certificate"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": "family law",
  "language": "ta-IN",
  "city": null
}
```

### 10. labour · en-IN

I am a daily-wage construction worker. I was injured at work and cannot afford a lawyer. The contractor will not help. Where can I get free legal assistance?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | I’m sorry to hear about your injury. You can get free legal help in India without paying a lawyer’s fees.<br><br>1. **Legal Aid Services** – Contact the **National Legal Services Authority (NALSA) helpline 15100**. They can connect you to a free legal‑aid lawyer in your district for matters like work‑place injury, compensation and any criminal or civil claim you may have.  <br>2. **District Legal Services Authority (DLSA)** – Each district has an office that provides free counsel, prepares legal documents and may represent you in court. Visit the nearest DLSA office (often in the District Court complex) with your ID, injury certificate and any work‑contract or wage slips.  <br>3. **Labour Department** – Report the injury to the local Labour Department or the **Chief Inspector of Factories**. They can inspect the site, enforce safety rules and help you claim compensation under the Employees’ State Insurance (ESI) scheme or the Workmen’s Compensation Act.  <br>4. **Police** – If the injury was caused by negligence or assault, you may file an FIR. This creates an official record useful for any claim.  <br><br>**What to bring:**  <br>- Medical certificate / hospital report showing the injury.  <br>- Any written contract, wage slips, attendance register or pay‑stubs.  <br>- Identity proof (Aadhaar, Voter ID, etc.).  <br>- Details of the contractor (name, address, GST/ PAN if available).  <br><br>**Next steps:**  <br>1. Call 15100 or visit the nearest DLSA office.  <br>2. File a complaint with the Labour Department/Chief Inspector.  <br>3. If needed, lodge an FIR with the police.  <br><br>You do not need to hire a private lawyer right now; the free‑legal‑aid system can represent you. If you need more specific advice, ask a qualified advocate to review your documents.<br><br>---<br><br> | valid | pass (Latin script) | 1.53s |
| openai/gpt-oss-20b | HTTP 502 | invalid/unavailable | REVIEW | 2.95s |
| qwen/qwen3.8-27b | You can get free legal help through the **District Legal Services Authority (DLSA)** in your district. They provide free legal aid to daily-wage workers and those who cannot afford lawyers.<br><br>**Immediate Steps:**<br>1.  **Call 15100:** This is the free NALSA legal aid helpline. They can guide you to the nearest DLSA office.<br>2.  **Visit DLSA:** Go to your local DLSA office. Bring your ID, proof of work (if any), and medical reports.<br>3.  **Police Report:** If you haven’t already, file a First Information Report (FIR) at the local police station regarding the injury. This is crucial for claiming compensation.<br>4.  **Medical Treatment:** Get immediate medical attention. Keep all bills and prescriptions.<br><br>**What to Gather:**<br>*   Government ID (Aadhaar, Voter ID).<br>*   Medical certificates and hospital bills.<br>*   Any proof of employment (wage slips, photos, witness names).<br>*   Details of the contractor/site.<br><br>**Note:** Do not sign any settlement papers without legal advice. The DLSA can assign a free lawyer to help you claim compensation under labor laws. If you are in immediate danger or severe pain, call **112** first.<br><br> | valid | pass (Latin script) | 1.32s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "labour",
  "urgency": "medium",
  "summary_en": "Daily-wage construction worker injured at work seeks free legal assistance; advised to contact NALSA helpline 15100, District Legal Services Authority, Labour Department, and possibly police, with required documents.",
  "facts_missing": [
    "At most two questions"
  ],
  "documents_needed": [
    "Medical certificate or hospital report",
    "Any work contract, wage slips or attendance records",
    "Identity proof (Aadhaar, Voter ID, etc.)",
    "Contractor details (name, address)"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": null,
  "language": "en-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "labour",
  "urgency": "medium",
  "summary_en": "Daily-wage construction worker injured at work, unable to afford a lawyer, seeking free legal assistance as the contractor is uncooperative.",
  "facts_missing": [
    "What is the specific nature of the injury?",
    "Do you have any proof of employment or witness details?"
  ],
  "documents_needed": [
    "Government ID",
    "Medical reports and bills",
    "Proof of employment/wage slips",
    "Witness contact details"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": "labour law",
  "language": "en-IN",
  "city": null
}
```

### 11. tenancy · hi-IN

Delhi mein landlord bina notice lock change karne ki dhamki de raha hai. Rent time par diya hai. Kya karun aur kaunse papers rakhu?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | यदि मकान मालिक बिना नोटिस के ताले बदलने की धमकी दे रहा है, तो यह भारतीय किरायेदारी कानून (जैसे दिल्ली रेंट कंट्रोल एक्ट) के तहत अनुचित है।  <br><br>**आपके संभावित अधिकार**  <br>1. किरायेदार को उचित नोटिस (आमतौर पर 30 दिन) देना ज़रूरी है, तभी मकान मालिक ताला बदल सकता है।  <br>2. बिना नोटिस के ताला बदलना आपके शांति‑भंग और कब्ज़ा‑हनन का कारण बन सकता है, जिसके लिए आप न्यायालय में राहत माँग सकते हैं।  <br><br>**अगले कदम**  <br>1. **लिखित में शिकायत** – मकान मालिक को पत्र (इमेल/एसएमएस/डाक) में लिखें कि आपने समय पर किराया दिया है और बिना नोटिस के ताला बदलना गैर‑कानूनी है। 30 दिन की नोटिस माँगें।  <br>2. **दस्तावेज़ इकट्ठा करें** – किरायेदारी अनुबंध, किराया रसीदें/बैंक स्टेटमेंट, पिछले 6 महीनों की भुगतान प्रमाण, मकान मालिक के साथ हुई कोई भी बातचीत (स्क्रीनशॉट, रिकॉर्डिंग)।  <br>3. यदि वह फिर भी ताला बदलता है, तो **स्थानीय पुलिस (112) को सूचना दें** कि आपका अधिकार हनन हो रहा है और आप शांति‑भंग की शिकायत दर्ज कराना चाहते हैं।  <br>4. **किरायेदारी विवाद समाधान केंद्र** (डिस्ट्रिक्ट कोर्ट या डिपार्टमेंट ऑफ रेजिडेंशियल एफ़ेयर्स) में शिकायत दर्ज कर सकते हैं।  <br><br>**क्या वकील चाहिए?**  <br>- यदि मामला सरल है, तो आप स्वयं लिखित नोटिस भेज सकते हैं और पुलिस/डिपार्टमेंट को रिपोर्ट कर सकते हैं।  <br>- यदि ताला बदल दिया गया या धमकी जारी है, तो एक किरायेदारी‑विशेष वकील की सलाह लेना फायदेमंद रहेगा।  <br>- आर्थिक कठिनाई हो तो **NALSA (15100)** से मुफ्त कानूनी सहायता ले सकते हैं।  <br><br>**स्पष्टीकरण के लिए दो प्रश्न:**  <br>1. क्या मकान मालिक ने पहले कभी नोटिस या लिखित चेतावनी दी है?  <br>2. क्या आपके पास किरायेदारी अनुबंध (लिखित) है या केवल मौखिक समझौता है?  <br><br>---  <br> | valid | pass (Devanagari present) | 1.95s |
| openai/gpt-oss-20b | आपका मकान मालिक बिना नोटिस के लॉक बदलने की धमकी दे रहा है, जबकि आपने किराया समय पर दिया है। यह अवैध है।  <br><br>**आपके अधिकार**  <br>1. **किरायेदार के रूप में आपको किराया समय पर देने के बाद बिना किसी नोटिस के लॉक बदलने का अधिकार नहीं है।**  <br>2. **किरायेदारी अनुबंध (या रेंट रसीद) के आधार पर आप किरायेदार के रूप में सुरक्षित हैं।**  <br><br>**कदम**  <br>1. **सबूत इकट्ठा करें** –  <br>   - किराया देने की रसीदें या बैंक ट्रांसफ़र के स्टेटमेंट।  <br>   - मकान मालिक के साथ हुई बातचीत का लिखित रिकॉर्ड (SMS, WhatsApp, ईमेल)।  <br>   - किसी भी गवाह का नाम व संपर्क।  <br>2. **मकान मालिक को लिखित नोटिस भेजें** – “किराया समय पर दिया गया है, बिना नोटिस के लॉक नहीं बदला जा सकता।”  <br>3. **किरायेदार अधिकार समिति/नगर निगम/किरायेदारी बोर्ड से संपर्क करें** – वे मध्यस्थता कर सकते हैं।  <br>4. **यदि स्थिति बिगड़ती है** – पुलिस में शिकायत दर्ज कराएँ (किरायेदारी विवाद के तहत)।  <br><br>**क्या वकील की ज़रूरत है?**  <br>- यदि मकान मालिक धमकी देता रहता है या लॉक बदलने की कोशिश करता है, तो **किसी वकील से सलाह लें**।  <br>- आप **District Legal Services Authority (DLSSA)** या **NALSA हेल्पलाइन 15100** से मुफ्त कानूनी सहायता भी ले सकते हैं।  <br><br>**किसी भी आपात स्थिति में** (जैसे शारीरिक धमकी, घर से बाहर निकालने की कोशिश) **112 पर कॉल करें**।  <br><br>---<br><br>क्या आप बता सकते हैं कि क्या मकान मालिक ने पहले भी ऐसी धमकियाँ दी हैं, या यह पहली बार है?  <br>क्या आपके पास किराया देने का कोई लिखित प्रमाण (रसीद, बैंक स्टेटमेंट) है?  <br><br> | invalid/unavailable | pass (Devanagari present) | 0.96s |
| qwen/qwen3.8-27b | Landlord ka bina notice ke lock badalna ya dhamki dena galat hai. Aapke paas rent time par dena aur tenancy agreement (kiraye का कागज) होना ज़रूरी है।<br><br>**तुरंत ये करें:**<br>1. **सबूत बनाएं:** Landlord की बातचीत (WhatsApp, SMS, Call Recordings) का स्क्रीनशॉट या नोट बनाएं।<br>2. **लिखित नोटिस भेजें:** एक साधारण लिखित नोटिस (Registered Post या Speed Post से) भेजें कि आप rent समय पर दे चुके हैं और बिना नोटिस के lock बदलना या बेदखली गलत है। इसकी कॉपी अपने पास रखें।<br>3. **पुलिस को सूचित करें:** अगर वह lock बदलने की कोशिश करे या धमकी दे, तो तुरंत **112** पर कॉल करें या नज़दीकी थाने में शिकायत दर्ज कराएं। यह आपकी सुरक्षा के लिए ज़रूरी है।<br><br>**कौनसे कागज रखें:**<br>- Tenancy Agreement (किराये का कागज)<br>- Rent के भुगतान के रसीद/बैंक स्टेटमेंट<br>- Landlord से हुई बातचीत के सबूत<br>- आपका ID प्रूफ (Aadhaar/PAN)<br><br>**क्या अगला कदम है?**<br>- अगर स्थिति गंभीर है, तो **NALSA हेल्पलाइन 15100** पर कॉल करके मुफ्त कानूनी सहायता (Free Legal Aid) के बारे में पूछें।<br>- एक वकील से सलाह लें जो 'Tenancy' या 'Property Law' में विशेषज्ञ हों।<br><br>**ध्यान दें:** मैं वकील नहीं हूं। यह सामान्य जानकारी है। कृपया किसी योग्य वकील से सलाह लें।<br><br> | valid | pass (Devanagari present) | 1.35s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "tenancy",
  "urgency": "medium",
  "summary_en": "Landlord threatens to change lock without notice in Delhi; tenant pays rent on time. Need advice on rights, documents, and steps.",
  "facts_missing": [
    "Did the landlord give any prior notice?",
    "Is there a written rental agreement?"
  ],
  "documents_needed": [
    "किरायेदारी अनुबंध",
    "किराया रसीदें/बैंक स्टेटमेंट",
    "मकान मालिक के साथ लिखित/इलेक्ट्रॉनिक संवाद"
  ],
  "recommended_help": "lawyer",
  "lawyer_specialisation": "tenancy",
  "language": "hi-IN",
  "city": "Delhi"
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "tenancy",
  "urgency": "high",
  "summary_en": "Tenant in Delhi facing threats from landlord to change locks without notice, despite timely rent payment.",
  "facts_missing": [
    "Is there a written tenancy agreement?",
    "Has the landlord physically attempted to change locks or enter the property yet?"
  ],
  "documents_needed": [
    "Tenancy Agreement",
    "Rent payment receipts/bank statements",
    "Chat logs/call recordings of threats",
    "ID proof"
  ],
  "recommended_help": "legal_aid",
  "lawyer_specialisation": "Tenancy/Property Law",
  "language": "hi-IN",
  "city": "Delhi"
}
```

### 12. consumer · ta-IN

மருத்துவ காப்பீட்டு நிறுவனம் என் கோரிக்கையை காரணம் தெளிவாக சொல்லாமல் நிராகரித்தது. பாலிசியும் மருத்துவ ரசீதுகளும் உள்ளன. புகார் எங்கு கொடுக்கலாம்?

| Model | Reply | Intake | Language check | Latency |
| --- | --- | --- | --- | ---: |
| openai/gpt-oss-120b | மருத்துவ காப்பீட்டு நிறுவனம் உங்கள் கோரிக்கையை காரணம் சொல்லாமல் நிராகரித்தால், நீங்கள் கீழ்க்கண்ட வழிகளைப் பின்பற்றலாம்:<br><br>1. **நிறுவனத்தின் Grievance Redressal (விளைவு) பிரிவு** – முதலில் காப்பீட்டு நிறுவனத்தின் உள்நாட்டு புகார் (grievance) முறைமையை (எ.கா., 30 நாட்கள் காலம்) பயன்படுத்துங்கள். உங்கள் பாலிசி எண், மருத்துவ ரசீதுகள், மற்றும் நிராகரிப்பு கடிதம் (எனில்) ஆகியவற்றை இணைக்கவும்.  <br><br>2. **IRDAI (Insurance Regulatory and Development Authority of India) –** நிறுவனத்தின் பதில் திருப்தியளிக்காதால், IRDAI‑க்கு ஆன்லைன் புகார் (https://www.irdai.gov.in) அல்லது மின்னஞ்சல் மூலம் அனுப்பலாம்.  <br><br>3. **Consumer Forum / District Consumer Disputes Redressal Commission** – காப்பீட்டு சேவைகள் நுகர்வோர் உரிமை (Consumer Protection Act) கீழ் வருவதால், நீங்கள் நுகர்வோர் மன்றத்தில் (Consumer Court) வழக்கு தாக்கல் செய்யலாம். இதற்கு 2 ஆண்டுகள் (பொது சட்டம்) அல்லது 1 ஆண்டு (காப்பீட்டு ஒப்பந்தம்) காலம் உள்ளது.  <br><br>4. **ஆவணங்கள்** –  <br>   * பாலிசி ஒப்பந்தம்  <br>   * மருத்துவ ரசீதுகள் மற்றும் செலவுக் கணக்குகள்  <br>   * நிறுவனத்தின் நிராகரிப்பு கடிதம் (எனில்)  <br>   * உங்கள் புகார் (Grievance) கடிதம் மற்றும் பதில் (எனில்)  <br><br>5. **வழக்கறிஞர்** – நுகர்வோர் சட்டம் அல்லது காப்பீட்டு சட்டத்தில் அனுபவம் கொண்ட வழக்கறிஞரை அணுகுவது பயனுள்ளதாக இருக்கும். செலவு குறைவு என்றால், NALSA (15100) இலிருந்து இலவச சட்ட உதவியைப் பெறலாம்.  <br><br>**அடுத்த படிகள்**  <br>- முதலில் நிறுவனத்தின் உள்நாட்டு புகார் முறைமையைப் பயன்படுத்தி, பதிலை எழுதிக் கொள்ளுங்கள்.  <br>- 30 நாட்களில் திருப்தியளிக்காதால், IRDAI‑க்கு புகார் செய்யவும்.  <br>- இறுதியாக, நுகர்வோர் மன்றத்தில் வழக்கு தாக்கல் செய்யத் தயாராகுங்கள்.  <br><br>**கேள்விகள்**  <br>1. நிறுவனத்தின் நிராகரிப்பு கடிதம் (எந்த காரணம் குறிப்பிடப்பட்டுள்ளதா) உங்களிடம் உள்ளதா?  <br>2. நீங்கள் ஏற்கனவே நிறுவனத்தின் உள்நாட்டு புகார் (grievance) முறையைப் பயன்படுத்தியுள்ளீர்களா?  <br><br>---  <br> | valid | pass (Tamil script present) | 2.42s |
| openai/gpt-oss-20b | மருத்துவ காப்பீட்டு நிறுவனம் உங்கள் கோரிக்கையை நிராகரித்தால், முதலில் அந்த நிராகரிப்பு கடிதத்தில் உள்ள காரணத்தை கவனமாகப் படிக்கவும். பொதுவாக, காப்பீட்டு நிறுவனங்கள் “காப்பீட்டு விதிமுறைகள்” அல்லது “பாலிசி நிபந்தனைகள்” அடிப்படையில் முடிவு செய்கின்றன.  <br><br>**உங்கள் உரிமைகள்**  <br>1. **தகவல் பெறும் உரிமை** – நிராகரிப்பின் காரணம், விதிமுறைகள், மற்றும் அடுத்த நடவடிக்கைகள் பற்றி தெளிவாக கேட்கலாம்.  <br>2. **மறுபரிசீலனை** – 30 நாட்களுக்குள் “மறுபரிசீலனை” கோரலாம்.  <br>3. **புகார்** – காப்பீட்டு நிறுவனத்தின் “கண்காணிப்பு அதிகாரி” (Insurance Regulatory and Development Authority of India – IRDAI) அல்லது “மாநில காப்பீட்டு துறை”க்கு புகார் செய்யலாம்.  <br><br>**அடுத்த நடைமுறைகள்**  <br>- **கோரிக்கை கடிதம்**: நிராகரிப்பு கடிதம், பாலிசி நகல், மருத்துவ ரசீதுகள், மருத்துவரின் அறிக்கை, மற்றும் அனைத்து தொடர்பு பதிவுகளையும் (மின்னஞ்சல், SMS) சேகரிக்கவும்.  <br>- **மறுபரிசீலனை விண்ணப்பம்**: IRDAI வலைத்தளத்தில் (https://www.irda.gov.in) “காப்பீட்டு புகார்” பகுதியில் விண்ணப்பத்தை சமர்ப்பிக்கவும்.  <br>- **புகார் பதிவு**: மாநில காப்பீட்டு துறையின் வலைத்தளத்தில் அல்லது 24×7 ஹெல்ப்லைன் (எ.கா. 1800-180-1800) மூலம் புகார் செய்யலாம்.  <br><br>**உதவி**  <br>- **வழக்கறிஞர்**: காப்பீட்டு சட்டத்தில் அனுபவமுள்ள வழக்கறிஞரை அணுகலாம்.  <br>- **சட்ட உதவி**: மாவட்ட சட்ட சேவை அதிகாரி (District Legal Services Authority) அல்லது NALSA ஹெல்ப்லைன் 15100 இலவச சட்ட உதவியைப் பெறலாம்.  <br><br>**கேள்விகள்**  <br>1. நிராகரிப்பு கடிதத்தில் குறிப்பிட்ட காரணம் என்ன?  <br>2. நீங்கள் ஏற்கனவே IRDAI அல்லது மாநில காப்பீட்டு துறைக்கு புகார் செய்துள்ளீர்களா?  <br><br> | invalid/unavailable | pass (Tamil script present) | 1.35s |
| qwen/qwen3.8-27b | மருத்துவ காப்பீட்டு நிறுவனம் கோரிக்கையை நிராகரிக்கும்போது, எழுத்துப்பூர்வமான காரணத்தை வழங்க வேண்டும். இது இல்லையெனில், நீங்கள் பின்வரும் படிவங்களை பின்பற்றலாம்:<br><br>1. **நிறுவனத்திற்கு எழுத்துப்பூர்வமாக:** முதலில், நிறுவனத்தின் தலைமையகத்திற்கு பதிவு அஞ்சல் (Registered Post) மூலம் கடிதம் அனுப்பி, நிராகரிப்பு காரணத்தை தெளிவாக கேளுங்கள்.<br>2. **காப்பீட்டு மகாநிதி (IRDAI):** நிறுவனம் பதில் அளிக்கவில்லை என்றால், இந்திய காப்பீட்டு ஒழுங்குமுறை மற்றும் மேற்பார்வை ஆணையத்தின் (IRDAI) இணையதளத்தில் உள்ள "காப்பீட்டு மகாநிதி" மூலம் புகார் அளிக்கலாம்.<br>3. **தீர்மானக் குழு (Ombudsman):** IRDAI-யில் புகார் அளித்த பிறகு 30 நாட்களுக்குள் தீர்வு இல்லையெனில், காப்பீட்டு தீர்மானக் குழு (Insurance Ombudsman) அலுவலகத்தில் புகார் அளிக்கலாம்.<br>4. **நுகர்வோர் மன்றம்:** மேலும் தீர்வு இல்லையெனில், உங்கள் மாவட்ட/மாநில நுகர்வோர் மன்றத்தில் வழக்கு தொடரலாம்.<br><br>**தயாரிக்க வேண்டிய ஆவணங்கள்:**<br>*   காப்பீட்டு பாலிசி நகல்.<br>*   மருத்துவ ரசீதுகள் மற்றும் மருத்துவ அறிக்கைகள்.<br>*   நிறுவனத்தின் நிராகரிப்பு கடிதம் (இருந்தால்).<br>*   நீங்கள் அனுப்பிய கடிதங்களின் நகல்கள்.<br><br>இது ஒரு பொதுவான தகவல் மட்டுமே. சரியான வழக்கு நடவடிக்கைக்காக ஒரு **நுகர்வோர் சட்டம்** அறிந்த வழக்கறிஞரை அணுகுவது நல்லது.<br><br> | valid | pass (Tamil script present) | 1.53s |

openai/gpt-oss-120b validated intake:
```json
{
  "category": "consumer",
  "urgency": "medium",
  "summary_en": "Insurance company rejected claim without clear reason; user has policy and medical bills. Need to file grievance with insurer, then IRDAI, and possibly consumer court. Gather policy, bills, rejection letter, grievance correspondence. May need lawyer or legal aid.",
  "facts_missing": [
    "Did the insurer give a rejection letter? Have you filed the insurer's internal grievance?"
  ],
  "documents_needed": [
    "பாலிசி ஒப்பந்தம்",
    "மருத்துவ ரசீதுகள்",
    "நிராகரிப்பு கடிதம் (எனில்)",
    "உள்நாட்டு புகார் கடிதம் மற்றும் பதில் (எனில்)"
  ],
  "recommended_help": "lawyer",
  "lawyer_specialisation": null,
  "language": "ta-IN",
  "city": null
}
```

qwen/qwen3.8-27b validated intake:
```json
{
  "category": "consumer",
  "urgency": "medium",
  "summary_en": "User's medical insurance claim was rejected without a clear reason. User has policy and bills. Asking where to file a complaint.",
  "facts_missing": [
    "Did the insurance company provide any written reason for rejection?",
    "What is the total claim amount?"
  ],
  "documents_needed": [
    "Insurance policy copy",
    "Medical bills and reports",
    "Rejection letter (if any)",
    "Copies of previous correspondence"
  ],
  "recommended_help": "lawyer",
  "lawyer_specialisation": "consumer",
  "language": "ta-IN",
  "city": null
}
```

## Selection notes

Recommended order: `openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b`. GPT-OSS 120B remains the production flagship default; Qwen precedes 20B because both larger candidates validated all 12 raw intakes while 20B validated only 1/12 in this run. Qwen was faster (1.26s mean versus 1.79s for 120B), but latency and schema compliance do not establish legal or linguistic accuracy. The smaller model is a last resort with the extraction retry, not an equally reliable substitute.

Exclude `openai/gpt-oss-safeguard-20b` (classifier) and Kimi (not offered by Groq). Groq free-tier quotas can limit completion; failed calls above are evidence, not successful answers.

Sources: [Groq models](https://console.groq.com/docs/models), [Groq reasoning](https://console.groq.com/docs/reasoning).

## Qualitative review and limitations

Model-assisted review of the saved answers found meaningful wording errors despite valid JSON: in the domestic-violence case (#2), GPT-OSS 120B translated FIR as “फ़िरौती” (extortion/ransom); Qwen used “दोषी विवाह” for domestic violence. These terms should not be shown as authoritative legal terminology. Qwen also asserted an inheritance share in case #1 before establishing the applicable succession facts. Some replies exceed the prompt’s approximate 180-word target, and some Hindi/Tamil intake questions or document names remain in English. English summary fields are intentional.

Both leading candidates use the selected script in their visible replies and put 112 first in the emergency case, but this is not a native-speaker certification. Hindi/Hinglish, Tamil and legal correctness require further qualified review before a wider rollout. No model is recommended as a source of unverified sections or guaranteed outcomes; the live page retains its general-information disclaimer.

The 20B failures include invalid intake output and one completion-length failure (reported as an upstream 502 by the adapter); the evaluation measures initial generation, not production extraction-retry success. Results are one run per scenario, with a fixed system prompt, low temperature, and a 2,048-token completion cap. They do not prove repeatability or production reliability.
