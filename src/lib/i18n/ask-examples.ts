/** Starter situations shown on the intake desk. Falls back to English for languages without a set. */
const EXAMPLES: Record<string, { heading: string; items: string[] }> = {
  en: {
    heading: 'Not sure how to begin? Start with one of these',
    items: [
      'My landlord is refusing to return my security deposit',
      'I received a legal notice and do not know what to do',
      'My employer has not paid my salary for two months',
      'I was cheated in an online payment',
    ],
  },
  hi: {
    heading: 'समझ नहीं आ रहा कहाँ से शुरू करें? इनमें से कोई चुनें',
    items: [
      'मकान मालिक मेरी सिक्योरिटी डिपॉज़िट वापस नहीं कर रहा',
      'मुझे कानूनी नोटिस मिला है, मुझे समझ नहीं आ रहा क्या करूँ',
      'मेरे नियोक्ता ने दो महीने से वेतन नहीं दिया',
      'ऑनलाइन भुगतान में मेरे साथ धोखाधड़ी हुई',
    ],
  },
  ta: {
    heading: 'எப்படி தொடங்குவது என்று தெரியவில்லையா? இவற்றில் ஒன்றைத் தேர்ந்தெடுக்கவும்',
    items: [
      'வீட்டு உரிமையாளர் என் முன்பணத்தைத் திருப்பித் தர மறுக்கிறார்',
      'எனக்கு சட்ட அறிவிப்பு வந்துள்ளது, என்ன செய்வது என்று தெரியவில்லை',
      'என் முதலாளி இரண்டு மாதங்களாக சம்பளம் தரவில்லை',
      'ஆன்லைன் பணப் பரிவர்த்தனையில் நான் ஏமாற்றப்பட்டேன்',
    ],
  },
  bn: {
    heading: 'কীভাবে শুরু করবেন বুঝতে পারছেন না? এগুলোর একটি বেছে নিন',
    items: [
      'বাড়িওয়ালা আমার সিকিউরিটি ডিপোজিট ফেরত দিচ্ছেন না',
      'আমি একটি আইনি নোটিশ পেয়েছি, কী করব বুঝতে পারছি না',
      'আমার নিয়োগকর্তা দুই মাস ধরে বেতন দেননি',
      'অনলাইন পেমেন্টে আমার সঙ্গে প্রতারণা হয়েছে',
    ],
  },
};

export function getAskExamples(shortCode: string) {
  return EXAMPLES[shortCode] ?? EXAMPLES.en;
}
