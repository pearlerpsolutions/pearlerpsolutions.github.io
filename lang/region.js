// Works out where the visitor is and which language to open in. Nothing is sent anywhere and no permission is asked.
// Order: a language in the address (#hi), then the visitor's earlier choice, then the phone or browser language, then the region.
(function () {
  var names = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', gu: 'ગુજરાતી', bn: 'বাংলা', ta: 'தமிழ்', ur: 'اردو', ar: 'العربية' };
  var eng = { en: 'English', hi: 'Hindi', mr: 'Marathi', gu: 'Gujarati', bn: 'Bengali', ta: 'Tamil', ur: 'Urdu', ar: 'Arabic' };
  // Region comes from the device's time zone. India has one time zone, so this gives the country, not the state.
  var zone = { 'Asia/Calcutta': 'IN', 'Asia/Kolkata': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Dacca': 'BD', 'Asia/Karachi': 'PK', 'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP', 'Asia/Colombo': 'LK', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Muscat': 'OM', 'Asia/Bahrain': 'BH', 'Africa/Cairo': 'EG' };
  var home = { BD: 'bn', PK: 'ur', AE: 'ar', SA: 'ar', QA: 'ar', KW: 'ar', OM: 'ar', BH: 'ar', EG: 'ar' };   // main language of the region
  var also = { IN: 'hi', NP: 'hi', LK: 'ta' };                                                                  // offered in the bar at the top
  var places = [['IN', ['en', 'hi', 'mr', 'gu', 'bn', 'ta', 'ur']], ['BD', ['bn', 'en']], ['PK', ['ur', 'en']], ['NP', ['en', 'hi']], ['LK', ['en', 'ta']], ['AE', ['ar', 'en']], ['SA', ['ar', 'en']], ['QA', ['ar', 'en']], ['KW', ['ar', 'en']], ['OM', ['ar', 'en']], ['BH', ['ar', 'en']], ['EG', ['ar', 'en']], ['', ['en']]];
  function get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) {}
  var region = get('pearl_region') || zone[tz] || '';
  if (!region) { var m = /-([A-Z]{2})\b/.exec(navigator.language || ''); region = m && !/^(Asia\/|Africa\/Cairo)/.test(tz) ? m[1] : '' }
  var hash = location.hash.slice(1), saved = get('pearl_lang'), chosen = names[hash] ? hash : names[saved] ? saved : '';
  var mine = (navigator.languages || [navigator.language || 'en']).map(function (l) { return String(l).slice(0, 2).toLowerCase() }).filter(function (l) { return names[l] })[0] || '';
  var lang = chosen || (mine && mine !== 'en' ? mine : home[region] || 'en');
  var offer = chosen || get('pearl_rib') ? '' : lang !== 'en' ? 'en' : also[region] || '';
  window.L10N = { names: names, eng: eng, region: region, lang: lang, offer: offer, places: places, rtl: ['ur', 'ar'], bar: {"en": ["Read this site in another language", "Continue"], "hi": ["यह साइट दूसरी भाषा में पढ़ें", "आगे बढ़ें"], "mr": ["ही साइट दुसऱ्या भाषेत वाचा", "पुढे जा"], "gu": ["આ સાઇટ બીજી ભાષામાં વાંચો", "આગળ વધો"], "bn": ["সাইটটি অন্য ভাষায় পড়ুন", "এগিয়ে যান"], "ta": ["இந்தத் தளத்தை வேறு மொழியில் படியுங்கள்", "தொடரவும்"], "ur": ["یہ سائٹ کسی اور زبان میں پڑھیں", "آگے بڑھیں"], "ar": ["اقرأ هذا الموقع بلغة أخرى", "متابعة"]} };
  var r = document.documentElement; r.lang = lang; r.dir = lang === 'ur' || lang === 'ar' ? 'rtl' : 'ltr';
  // Stops the browser from translating a language the visitor chose back into English. English can still be translated.
  (window.L10N.own = function (l) { var m = document.querySelector('meta[name=google]'); r.translate = l === 'en';
    if (l === 'en') { if (m) m.remove() } else if (!m) { m = document.createElement('meta'); m.name = 'google'; m.content = 'notranslate'; document.head.appendChild(m) } })(lang);
  if (lang !== 'en') { r.classList.add('wait'); setTimeout(function () { r.classList.remove('wait') }, 2500) }   // avoids a flash of English
})();
