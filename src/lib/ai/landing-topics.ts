/** Public topic ids, never legal conclusions or a citizen's private statement. */
export const LANDING_TOPICS = [
  { id: 'tenancy', en: 'Rent & property', hi: 'किराया और संपत्ति', prompt: 'I have a question about rent or property: ', promptHi: 'किराये या संपत्ति से जुड़ा मेरा प्रश्न: ' },
  { id: 'labour', en: 'Work & salary', hi: 'काम और वेतन', prompt: 'I have a question about work or salary: ', promptHi: 'काम या वेतन से जुड़ा मेरा प्रश्न: ' },
  { id: 'family', en: 'Family matters', hi: 'पारिवारिक मामले', prompt: 'I have a question about a family matter: ', promptHi: 'पारिवारिक मामले से जुड़ा मेरा प्रश्न: ' },
  { id: 'consumer', en: 'Consumer', hi: 'उपभोक्ता', prompt: 'I have a question about a purchase or service: ', promptHi: 'खरीद या सेवा से जुड़ा मेरा प्रश्न: ' },
  { id: 'criminal', en: 'Police & FIR', hi: 'पुलिस और FIR', prompt: 'I have a question about the police or an FIR: ', promptHi: 'पुलिस या FIR से जुड़ा मेरा प्रश्न: ' },
  { id: 'cyber', en: 'Cyber fraud', hi: 'साइबर धोखाधड़ी', prompt: 'I have a question about online fraud: ', promptHi: 'ऑनलाइन धोखाधड़ी से जुड़ा मेरा प्रश्न: ' },
  { id: 'other', en: 'Something else', hi: 'कोई और विषय', prompt: '', promptHi: '' },
] as const;
export function landingTopic(id: string | null) { return LANDING_TOPICS.find(topic => topic.id === id); }
