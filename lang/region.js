// Works out where the visitor is and which language to open in. Nothing is sent anywhere and no permission is asked.
// Order: a language in the address (#hi), then the visitor's earlier choice, then the phone or browser language, then the region.
(function () {
  // The order here is the order in the picker.
  var names = { en: 'English', mr: 'मराठी', gu: 'ગુજરાતી', bn: 'বাংলা', kn: 'ಕನ್ನಡ', ta: 'தமிழ்', hi: 'हिन्दी', ne: 'नेपाली', si: 'සිංහල', ur: 'اردو', ar: 'العربية', he: 'עברית' };
  var eng = { en: 'English', mr: 'Marathi', gu: 'Gujarati', bn: 'Bangla', kn: 'Kannada', ta: 'Tamil', hi: 'Hindi', ne: 'Nepali', si: 'Sinhala', ur: 'Urdu', ar: 'Arabic', he: 'Hebrew' };
  var india = ['en', 'mr', 'gu', 'bn', 'kn', 'ta', 'hi'];                    // first group in the picker; the rest follow, then International (English)
  var note = { en: 'India', si: 'Sinhala, Sri Lanka', he: 'Hebrew, Israel' };   // small line under the name, where the English name alone is not enough
  // Region comes from the device's time zone. India has one time zone, so this gives the country, not the state.
  var zone = { 'Asia/Calcutta': 'IN', 'Asia/Kolkata': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Dacca': 'BD', 'Asia/Karachi': 'PK', 'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP', 'Asia/Colombo': 'LK', 'Asia/Jerusalem': 'IL', 'Asia/Tel_Aviv': 'IL', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Muscat': 'OM', 'Asia/Bahrain': 'BH', 'Africa/Cairo': 'EG' };
  var home = { BD: 'bn', NP: 'ne', LK: 'si', IL: 'he', PK: 'ur', AE: 'ar', SA: 'ar', QA: 'ar', KW: 'ar', OM: 'ar', BH: 'ar', EG: 'ar' };   // main language of the region
  var also = { IN: 'hi' };                                                  // offered in the bar at the top
  var local = { NP: { ne: 'नेपाल' }, LK: { si: 'ශ්‍රී ලංකාව' }, IL: { he: 'ישראל' } };   // names some browsers do not have
  function get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) {}
  var region = zone[tz] || '';
  if (!region) { var m = /-([A-Z]{2})\b/.exec(navigator.language || ''); region = m && !/^(Asia\/|Africa\/Cairo)/.test(tz) ? m[1] : '' }
  var at = region; if (get('pearl_region') === 'INT') region = 'INT';                  // the visitor picked International
  var hash = location.hash.slice(1), saved = get('pearl_lang'), chosen = names[hash] ? hash : names[saved] ? saved : '';
  var mine = (navigator.languages || [navigator.language || 'en']).map(function (l) { return String(l).toLowerCase().replace(/^iw/, 'he').split('-')[0] }).filter(function (l) { return names[l] })[0] || '';
  var lang = chosen || (mine && mine !== 'en' ? mine : home[region] || 'en');
  var offer = chosen || get('pearl_rib') ? '' : lang !== 'en' ? 'en' : also[region] || '';
  window.L10N = { names: names, eng: eng, region: region, at: at, lang: lang, offer: offer, india: india, note: note, local: local, known: function (r) { return r === 'IN' || !!home[r] }, rtl: ['ur', 'ar', 'he'], bar: {"en": ["Read this site in another language", "Continue", "India"], "mr": ["ही साइट दुसऱ्या भाषेत वाचा", "पुढे जा", "भारत"], "gu": ["આ સાઇટ બીજી ભાષામાં વાંચો", "આગળ વધો", "ભારત"], "bn": ["সাইটটি অন্য ভাষায় পড়ুন", "এগিয়ে যান", "ভারত"], "kn": ["ಈ ಸೈಟ್ ಅನ್ನು ಬೇರೆ ಭಾಷೆಯಲ್ಲಿ ಓದಿ", "ಮುಂದುವರಿಸಿ", "ಭಾರತ"], "ta": ["இந்தத் தளத்தை வேறு மொழியில் படியுங்கள்", "தொடரவும்", "இந்தியா"], "hi": ["यह साइट दूसरी भाषा में पढ़ें", "आगे बढ़ें", "भारत"], "ne": ["यो साइट अर्को भाषामा पढ्नुहोस्", "अगाडि बढ्नुहोस्", "भारत"], "si": ["මේ අඩවිය වෙනත් භාෂාවකින් කියවන්න", "ඉදිරියට", "ඉන්දියාව"], "ur": ["یہ سائٹ کسی اور زبان میں پڑھیں", "آگے بڑھیں", "بھارت"], "ar": ["اقرأ هذا الموقع بلغة أخرى", "متابعة", "الهند"], "he": ["קראו את האתר בשפה אחרת", "המשך", "הודו"]} };
  var r = document.documentElement; r.lang = lang; r.dir = window.L10N.rtl.indexOf(lang) < 0 ? 'ltr' : 'rtl';
  // Stops the browser from translating a language the visitor chose back into English. English can still be translated.
  (window.L10N.own = function (l) { var m = document.querySelector('meta[name=google]'); r.translate = l === 'en';
    if (l === 'en') { if (m) m.remove() } else if (!m) { m = document.createElement('meta'); m.name = 'google'; m.content = 'notranslate'; document.head.appendChild(m) } })(lang);
  if (lang !== 'en') { r.classList.add('wait'); setTimeout(function () { r.classList.remove('wait') }, 2500) }   // avoids a flash of English
})();
