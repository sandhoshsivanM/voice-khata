// Everything the app says or shows, in Tamil, Hindi and English.
// Replies are short: one line the shopkeeper can hear over shop noise.

export const LANGS = {
  ta: { label: 'தமிழ்', speech: 'ta-IN' },
  hi: { label: 'हिंदी', speech: 'hi-IN' },
  en: { label: 'English', speech: 'en-IN' },
};

/** 1240 -> "1,240" (Indian grouping). */
export const num = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const inr = (n) => `₹${num(n)}`;

const REPLIES = {
  credit: {
    ta: (v) => `${v.name}, ${num(v.amount)} ரூபாய் கடன். மொத்தம் ${num(v.balance)}.`,
    hi: (v) => `${v.name}, ${num(v.amount)} रुपये उधार। कुल ${num(v.balance)}।`,
    en: (v) => `${v.name}, ${num(v.amount)} rupees udhaar. Total ${num(v.balance)}.`,
  },
  payment: {
    ta: (v) => `${v.name} ${num(v.amount)} ரூபாய் கொடுத்தார். மீதம் ${num(v.balance)}.`,
    hi: (v) => `${v.name} ने ${num(v.amount)} रुपये दिए। बाकी ${num(v.balance)}।`,
    en: (v) => `${v.name} paid ${num(v.amount)}. Balance ${num(v.balance)}.`,
  },
  balance: {
    ta: (v) => `${v.name} ${num(v.balance)} ரூபாய் தர வேண்டும்.`,
    hi: (v) => `${v.name} के ${num(v.balance)} रुपये बाकी हैं।`,
    en: (v) => `${v.name} owes ${num(v.balance)} rupees.`,
  },
  settled: {
    ta: (v) => `${v.name} பாக்கி எதுவும் இல்லை.`,
    hi: (v) => `${v.name} का कोई बाकी नहीं।`,
    en: (v) => `${v.name} owes nothing.`,
  },
  lastPaid: {
    ta: (v) => `கடைசியாக ${v.days} நாள் முன் கொடுத்தார்.`,
    hi: (v) => `आखिरी भुगतान ${v.days} दिन पहले।`,
    en: (v) => `Last paid ${v.days} days ago.`,
  },
  paidToday: { ta: () => 'இன்று கொடுத்தார்.', hi: () => 'आज भुगतान किया।', en: () => 'Paid today.' },
  neverPaid: {
    ta: () => 'இதுவரை பணம் கொடுக்கவில்லை.',
    hi: () => 'अभी तक कोई भुगतान नहीं।',
    en: () => 'No payment yet.',
  },
  today: {
    ta: (v) => `இன்று ${v.count} பேருக்கு ${num(v.total)} ரூபாய் கடன்.`,
    hi: (v) => `आज ${v.count} ग्राहकों को ${num(v.total)} रुपये उधार।`,
    en: (v) => `Today, ${num(v.total)} rupees udhaar to ${v.count} customers.`,
  },
  todayNone: {
    ta: () => 'இன்று இன்னும் கடன் இல்லை.',
    hi: () => 'आज अभी तक कोई उधार नहीं।',
    en: () => 'No udhaar today yet.',
  },
  top: {
    ta: (v) => `அதிக பாக்கி: ${v.list}.`,
    hi: (v) => `सबसे ज़्यादा बाकी: ${v.list}।`,
    en: (v) => `Top dues: ${v.list}.`,
  },
  noDues: { ta: () => 'யாருக்கும் பாக்கி இல்லை.', hi: () => 'किसी का बाकी नहीं।', en: () => 'Nobody owes anything.' },
  remindConfirm: {
    ta: (v) => `${v.count} பேருக்கு, மொத்தம் ${num(v.total)} ரூபாய், வாட்ஸ்அப் நினைவூட்டல் அனுப்பவா? ஆமாம் என்று சொல்லுங்கள்.`,
    hi: (v) => `${v.count} ग्राहकों को, कुल ${num(v.total)} रुपये, व्हाट्सऐप रिमाइंडर भेजूँ? हाँ बोलिए।`,
    en: (v) => `Send WhatsApp reminders to ${v.count} customers, total ${num(v.total)} rupees? Say yes.`,
  },
  remindOpen: {
    ta: () => 'ஒவ்வொருவருக்கும் அனுப்பு பொத்தானைத் தட்டுங்கள்.',
    hi: () => 'हर ग्राहक के आगे भेजें दबाइए।',
    en: () => 'Tap Send for each customer.',
  },
  again: { ta: () => 'மன்னிக்கவும், மீண்டும் சொல்லுங்கள்.', hi: () => 'माफ़ कीजिए, फिर से बोलिए।', en: () => 'Sorry, say again.' },
  fix: {
    ta: () => 'சரியாக கேட்கவில்லை. திரையில் திருத்துங்கள்.',
    hi: () => 'ठीक से सुनाई नहीं दिया। स्क्रीन पर सुधार दीजिए।',
    en: () => 'I could not catch that. Please fix it on screen.',
  },
  howMuch: { ta: () => 'எவ்வளவு?', hi: () => 'कितने रुपये?', en: () => 'How much?' },
  forWhom: { ta: () => 'யாருக்கு?', hi: () => 'किसके नाम?', en: () => 'For whom?' },
  newCustomer: {
    ta: (v) => `புதிய வாடிக்கையாளர் ${v.name}? ஆமாம் அல்லது இல்லை.`,
    hi: (v) => `नए ग्राहक ${v.name}? हाँ या ना बोलिए।`,
    en: (v) => `New customer ${v.name}? Say yes or no.`,
  },
  cancelled: { ta: () => 'ரத்து செய்யப்பட்டது.', hi: () => 'रद्द कर दिया।', en: () => 'Cancelled.' },
  undone: {
    ta: (v) => `${v.name} ${num(v.amount)} ரூபாய் பதிவு திரும்பப் பெறப்பட்டது.`,
    hi: (v) => `${v.name} की ${num(v.amount)} रुपये की एंट्री वापस ली।`,
    en: (v) => `Removed ${v.name}'s ${num(v.amount)} rupee entry.`,
  },
  noCustomer: {
    ta: (v) => `${v.name} என்ற வாடிக்கையாளர் இல்லை.`,
    hi: (v) => `${v.name} नाम का कोई ग्राहक नहीं।`,
    en: (v) => `No customer named ${v.name}.`,
  },
  micBlocked: {
    ta: () => 'மைக் அனுமதி இல்லை. தட்டச்சு செய்யுங்கள்.',
    hi: () => 'माइक की अनुमति नहीं है। टाइप कीजिए।',
    en: () => 'Microphone is blocked. Please type instead.',
  },
  noMic: {
    ta: () => 'மைக்கில் சத்தம் வரவில்லை. மைக் mute ஆக இல்லை என்று பாருங்கள்.',
    hi: () => 'माइक से आवाज़ नहीं आई। देखिए माइक म्यूट तो नहीं है।',
    en: () => 'No sound from the microphone. Check that it is not muted.',
  },
  speechUnavailable: {
    ta: () => 'இந்த பிரவுசரில் பேச்சு வசதி இல்லை. Google Chrome-ல் திறங்கள்.',
    hi: () => 'इस ब्राउज़र में बोलने की सुविधा नहीं है। Google Chrome में खोलिए।',
    en: () => 'Speech is not available in this browser. Open it in Google Chrome.',
  },
  speechOffline: {
    ta: () => 'பேச்சுக்கு இணையம் தேவை. தட்டச்சு செய்யுங்கள்.',
    hi: () => 'बोलने के लिए इंटरनेट चाहिए। टाइप कीजिए।',
    en: () => 'Speech needs internet in this browser. Please type instead.',
  },
};

/** A reply in all three languages: { key, ta, hi, en }. The app picks one to speak. */
export function reply(key, vars = {}) {
  const r = REPLIES[key];
  if (!r) throw new Error(`no reply named ${key}`);
  return { key, ta: r.ta(vars), hi: r.hi(vars), en: r.en(vars) };
}

/** Join two replies into one spoken line ("Murugan owes 1,240. Last paid 10 days ago."). */
export function joinReplies(a, b) {
  return { key: `${a.key}+${b.key}`, ta: `${a.ta} ${b.ta}`, hi: `${a.hi} ${b.hi}`, en: `${a.en} ${b.en}` };
}

// ---------------------------------------------------------------- reminders

export function upiLink({ upiId, shopName, amount, note }) {
  if (!upiId) return '';
  const q = new URLSearchParams({ pa: upiId, pn: shopName || 'Shop', am: String(amount), cu: 'INR', tn: note || 'Khata' });
  return `upi://pay?${q.toString()}`;
}

/** A polite month-end message in the customer's own language. Never threatening. */
export function reminderMessage({ lang, name, shopName, balance, upi }) {
  const pay = upi ? ` UPI: ${upi}` : '';
  const shop = shopName || 'our shop';
  if (lang === 'ta') return `வணக்கம் ${name}, ${shop} கடையில் உங்கள் பாக்கி ${inr(balance)}. வசதியான போது செலுத்துங்கள்.${pay} நன்றி!`;
  if (lang === 'hi') return `नमस्ते ${name} जी, ${shop} में आपका बाकी ${inr(balance)} है। सुविधा हो तो भुगतान कर दीजिए।${pay} धन्यवाद!`;
  return `Hello ${name}, your balance at ${shop} is ${inr(balance)}. Please pay when convenient.${pay} Thank you!`;
}

/** wa.me link. Without a phone number WhatsApp asks the shopkeeper to pick a contact. */
export function whatsappLink(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '');
  const to = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

// ---------------------------------------------------------------- screen labels

export const UI = {
  ta: {
    today: 'இன்று', customers: 'வாடிக்கையாளர்கள்', settings: 'அமைப்புகள்',
    tapToSpeak: 'தட்டி பேசுங்கள்', listening: 'கேட்கிறேன்…', typeInstead: 'தட்டச்சு செய்ய',
    ok: 'சரி', heard: 'கேட்டது', credit: 'கடன்', payment: 'வரவு', undo: 'திரும்பப் பெறு',
    saveNow: 'இப்போதே சேமி', cancel: 'ரத்து', owes: 'பாக்கி', search: 'பெயர் தேடு',
    noEntries: 'இன்னும் பதிவு இல்லை. மைக்கைத் தட்டி பேசுங்கள்.',
    sendReminders: 'நினைவூட்டல் அனுப்பு', shopName: 'கடை பெயர்', upiId: 'UPI ID', language: 'மொழி',
    speakReplies: 'பதிலை பேசு', resetDemo: 'டெமோ தரவை மீட்டமை', exportData: 'காப்பு பதிவிறக்கம்',
    close: 'மூடு', phone: 'போன் எண்', history: 'வரலாறு', send: 'அனுப்பு',
    upiHint: 'பணம் செலுத்தும் லிங்க் சேர்க்க அமைப்புகளில் UPI ID சேர்க்கவும்.',
    offline: 'இணையம் இல்லை', fixHint: 'திருத்தி சரி அழுத்துங்கள்.',
    amountMissing: 'தொகை கேட்கவில்லை', customerMissing: 'பெயர் கேட்கவில்லை',
    reversed: 'ரத்து', newTotal: 'புதிய மொத்தம்', todayTotal: 'இன்று கடன்', people: 'பேர்',
    typeHere: 'எ.கா. முருகன் 180 ரூபாய் கடன்', yes: 'ஆமாம்', no: 'இல்லை', save: 'சேமி',
    sent: 'அனுப்பியது', customerLang: 'வாடிக்கையாளர் மொழி', noHistory: 'பதிவு இல்லை',
    confirmReset: 'எல்லா பதிவுகளையும் அழித்து டெமோ தரவை மீண்டும் ஏற்றவா?',
    helpTitle: 'மைக் வேலை செய்ய:',
    helpBlocked: ['முகவரிப் பட்டையில் உள்ள பூட்டு / அமைப்பு ஐகானைத் தட்டி, Microphone → Allow தேர்ந்தெடுத்து, பக்கத்தை reload செய்யுங்கள்.', 'Mac: System Settings → Privacy & Security → Microphone → Google Chrome ஆன் செய்து, Chrome-ஐ மூடி மீண்டும் திறங்கள்.'],
    helpNoMic: ['Mac-ன் மைக் mute ஆக இல்லை என்றும், System Settings → Sound → Input-ல் சரியான மைக் தேர்ந்திருக்கிறது என்றும் பாருங்கள்.', 'வேறு app (Zoom, Meet) மைக்கைப் பயன்படுத்தினால் அதை மூடுங்கள்.'],
    helpUnavailable: ['Google Chrome-ல் (Brave, Edge அல்லது VS Code உள் பிரவுசரில் அல்ல) http://localhost:8080 திறங்கள்.'],
    helpNotSecure: ['மைக் localhost அல்லது https-ல் மட்டும் வேலை செய்யும். http://localhost:8080 திறங்கள் (0.0.0.0 அல்லது IP முகவரி வேண்டாம்).'],
    fieldTest: 'கள சோதனை பதிவு', fieldTestHint: 'ஒவ்வொரு பேச்சும் எப்படி முடிந்தது என்று இந்த போனில் மட்டும் பதியும்.',
    exportLog: 'சோதனை பதிவு பதிவிறக்கம்', clearLog: 'சோதனை பதிவை அழி', confirmClearLog: 'கள சோதனை பதிவை அழிக்கவா?',
    statEntries: 'பேசிய பதிவுகள்', statFirstTime: 'முதல் முறையே சரி', statCorrected: 'திருத்தியவை',
    statCancelled: 'ரத்து', statFailed: 'புரியாதவை', statMedian: 'சேமிக்க நேரம் (நடுநிலை)', statTyped: 'தட்டச்சு செய்தவை',
  },
  hi: {
    today: 'आज', customers: 'ग्राहक', settings: 'सेटिंग्स',
    tapToSpeak: 'दबाकर बोलिए', listening: 'सुन रहा हूँ…', typeInstead: 'टाइप करें',
    ok: 'ठीक', heard: 'सुना', credit: 'उधार', payment: 'जमा', undo: 'वापस लें',
    saveNow: 'अभी सेव करें', cancel: 'रद्द', owes: 'बाकी', search: 'नाम खोजें',
    noEntries: 'अभी कोई एंट्री नहीं। माइक दबाकर बोलिए।',
    sendReminders: 'रिमाइंडर भेजें', shopName: 'दुकान का नाम', upiId: 'UPI ID', language: 'भाषा',
    speakReplies: 'जवाब बोलकर सुनाएँ', resetDemo: 'डेमो डेटा रीसेट करें', exportData: 'बैकअप डाउनलोड करें',
    close: 'बंद करें', phone: 'फ़ोन नंबर', history: 'हिसाब', send: 'भेजें',
    upiHint: 'पेमेंट लिंक जोड़ने के लिए सेटिंग्स में UPI ID डालें।',
    offline: 'इंटरनेट नहीं', fixHint: 'सुधारकर ठीक दबाएँ।',
    amountMissing: 'रकम सुनाई नहीं दी', customerMissing: 'नाम सुनाई नहीं दिया',
    reversed: 'रद्द', newTotal: 'नया कुल', todayTotal: 'आज उधार', people: 'ग्राहक',
    typeHere: 'जैसे: रमेश 50 रुपये उधार', yes: 'हाँ', no: 'नहीं', save: 'सेव करें',
    sent: 'भेजा', customerLang: 'ग्राहक की भाषा', noHistory: 'कोई एंट्री नहीं',
    confirmReset: 'सारी एंट्री मिटाकर डेमो डेटा फिर से लोड करें?',
    helpTitle: 'माइक चालू करने के लिए:',
    helpBlocked: ['एड्रेस बार में ताले / सेटिंग आइकन पर क्लिक करें, Microphone → Allow चुनें, फिर पेज reload करें।', 'Mac: System Settings → Privacy & Security → Microphone → Google Chrome चालू करें, फिर Chrome बंद करके दोबारा खोलें।'],
    helpNoMic: ['देखें कि Mac का माइक म्यूट नहीं है और System Settings → Sound → Input में सही माइक चुना है।', 'Zoom या Meet जैसा कोई और ऐप माइक इस्तेमाल कर रहा हो तो उसे बंद करें।'],
    helpUnavailable: ['Google Chrome में http://localhost:8080 खोलें (Brave, Edge या VS Code के अंदर वाले ब्राउज़र में नहीं)।'],
    helpNotSecure: ['माइक सिर्फ़ localhost या https पर चलता है। http://localhost:8080 खोलें (0.0.0.0 या IP पता नहीं)।'],
    fieldTest: 'फ़ील्ड टेस्ट लॉग', fieldTestHint: 'हर बोली गई बात का नतीजा सिर्फ़ इसी फ़ोन में दर्ज होता है।',
    exportLog: 'टेस्ट लॉग डाउनलोड करें', clearLog: 'टेस्ट लॉग मिटाएँ', confirmClearLog: 'फ़ील्ड टेस्ट लॉग मिटाएँ?',
    statEntries: 'बोली गई एंट्री', statFirstTime: 'पहली बार में सही', statCorrected: 'सुधारी गई',
    statCancelled: 'रद्द', statFailed: 'समझ नहीं आई', statMedian: 'सेव होने का समय (मीडियन)', statTyped: 'टाइप की गई',
  },
  en: {
    today: 'Today', customers: 'Customers', settings: 'Settings',
    tapToSpeak: 'Tap and speak', listening: 'Listening…', typeInstead: 'Type instead',
    ok: 'OK', heard: 'Heard', credit: 'Udhaar', payment: 'Paid', undo: 'Undo',
    saveNow: 'Save now', cancel: 'Cancel', owes: 'Owes', search: 'Search name',
    noEntries: 'No entries yet. Tap the mic and speak.',
    sendReminders: 'Send reminders', shopName: 'Shop name', upiId: 'UPI ID', language: 'Language',
    speakReplies: 'Speak replies', resetDemo: 'Reset demo data', exportData: 'Download backup',
    close: 'Close', phone: 'Phone number', history: 'History', send: 'Send',
    upiHint: 'Add your UPI ID in Settings to include a payment link.',
    offline: 'Offline', fixHint: 'Fix it and press OK.',
    amountMissing: 'Amount not heard', customerMissing: 'Name not heard',
    reversed: 'Undone', newTotal: 'New total', todayTotal: 'Udhaar today', people: 'customers',
    typeHere: 'e.g. Murugan 180 rupees udhaar', yes: 'Yes', no: 'No', save: 'Save',
    sent: 'Sent', customerLang: 'Customer language', noHistory: 'No entries',
    confirmReset: 'Delete all entries and load the demo data again?',
    helpTitle: 'To get the microphone working:',
    helpBlocked: ['Click the lock / settings icon at the left of the address bar, set Microphone to Allow, then reload the page.', 'On a Mac: System Settings → Privacy & Security → Microphone → turn on Google Chrome, then quit and reopen Chrome.'],
    helpNoMic: ['Check the Mac microphone is not muted, and that System Settings → Sound → Input has the right microphone selected.', 'Close other apps that may be using the microphone (Zoom, Meet).'],
    helpUnavailable: ['Open http://localhost:8080 in Google Chrome (not Brave, Edge, or the browser inside VS Code).'],
    helpNotSecure: ['The microphone only works on localhost or https. Open http://localhost:8080 (not 0.0.0.0 or an IP address).'],
    fieldTest: 'Field-test log', fieldTestHint: 'Records how each spoken turn ended, on this phone only.',
    exportLog: 'Download test log', clearLog: 'Clear test log', confirmClearLog: 'Delete the field-test log?',
    statEntries: 'Spoken entries', statFirstTime: 'Right first time', statCorrected: 'Corrected',
    statCancelled: 'Cancelled', statFailed: 'Not understood', statMedian: 'Time to save (median)', statTyped: 'Typed (not counted)',
  },
};
