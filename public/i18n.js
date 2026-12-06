// Every piece of on-screen text, in English, Hindi and Gujarati.
// Add a language: add its code to LANGS and one more entry to every row.
export const LANGS = { en: 'English', hi: 'हिन्दी', gu: 'ગુજરાતી' };
const ORDER = Object.keys(LANGS);

const T = {
  // ---------- landing ----------
  'land.title': ['QuizManch — Live quiz game', 'QuizManch — लाइव क्विज़ गेम', 'QuizManch — લાઇવ ક્વિઝ ગેમ'],
  'land.kicker': ['LIVE QUIZ GAME SHOW', 'लाइव क्विज़ गेम शो', 'લાઇવ ક્વિઝ ગેમ શો'],
  'land.h1': ['Turn your questions into a', 'अपने सवालों को बनाइए एक', 'તમારા પ્રશ્નોને બનાવો એક'],
  'land.h1em': ['live game show.', 'लाइव गेम शो।', 'લાઇવ ગેમ શો.'],
  'land.sub': [
    'Upload questions from Word or PowerPoint. Everyone plays on their phone, and the scores show on the big screen.',
    'Word या PowerPoint से सवाल अपलोड करें। सब अपने फ़ोन पर खेलें, और स्कोर बड़ी स्क्रीन पर दिखें।',
    'Word અથવા PowerPoint માંથી પ્રશ્નો અપલોડ કરો. બધા પોતાના ફોન પર રમે, અને સ્કોર મોટી સ્ક્રીન પર દેખાય.',
  ],
  'land.joinT': ['Join a game', 'गेम में जुड़ें', 'ગેમમાં જોડાઓ'],
  'land.joinD': ['Got a code from the host? Enter it here.', 'होस्ट से कोड मिला? यहाँ डालें।', 'હોસ્ટ પાસેથી કોડ મળ્યો? અહીં નાખો.'],
  'land.joinBtn': ['Join', 'जुड़ें', 'જોડાઓ'],
  'land.hostT': ['Host a game', 'गेम चलाएँ', 'ગેમ ચલાવો'],
  'land.hostD': [
    'For teachers and organisers. Upload your questions and control the whole game.',
    'शिक्षकों और आयोजकों के लिए। सवाल अपलोड करें और पूरा गेम चलाएँ।',
    'શિક્ષકો અને આયોજકો માટે. પ્રશ્નો અપલોડ કરો અને આખી ગેમ ચલાવો.',
  ],
  'land.hostBtn': ['Open control room', 'कंट्रोल रूम खोलें', 'કંટ્રોલ રૂમ ખોલો'],
  'land.s1T': ['Upload', 'अपलोड', 'અપલોડ'],
  'land.s1': ['The host uploads questions from Word, PowerPoint or Excel.', 'होस्ट Word, PowerPoint या Excel से सवाल अपलोड करता है।', 'હોસ્ટ Word, PowerPoint અથવા Excel માંથી પ્રશ્નો અપલોડ કરે છે.'],
  'land.s2T': ['Join', 'जुड़ें', 'જોડાઓ'],
  'land.s2': ['Players scan the QR code or enter the 4-digit code.', 'खिलाड़ी QR कोड स्कैन करें या 4 अंकों का कोड डालें।', 'ખેલાડીઓ QR કોડ સ્કેન કરે અથવા 4 અંકનો કોડ નાખે.'],
  'land.s3T': ['Play', 'खेलें', 'રમો'],
  'land.s3': ['Answer against the clock. Fast right answers score the most.', 'घड़ी के साथ जवाब दें। तेज़ सही जवाब को सबसे ज़्यादा अंक।', 'ઘડિયાળ સામે જવાબ આપો. ઝડપી સાચા જવાબને સૌથી વધુ પોઈન્ટ.'],
  'land.foot': ['Works in any phone browser. Nothing to install.', 'किसी भी फ़ोन ब्राउज़र में चलता है। कुछ इंस्टॉल नहीं करना।', 'કોઈપણ ફોન બ્રાઉઝરમાં ચાલે છે. કંઈ ઇન્સ્ટોલ કરવાનું નથી.'],
  'land.previewLabel': ['PREVIEW · WHAT THE ROOM SEES', 'पूर्वावलोकन · सब यही देखते हैं', 'પૂર્વાવલોકન · બધા આ જુએ છે'],
  'land.liveFeed': ['HAPPENING NOW', 'अभी हो रहा है', 'હમણાં થઈ રહ્યું છે'],
  'land.joined': ['joined the game', 'गेम में जुड़े', 'ગેમમાં જોડાયા'],
  'land.answered': ['answered', 'जवाब दिया', 'જવાબ આપ્યો'],

  // ---------- player ----------
  'play.title': ['QuizManch — Play', 'QuizManch — खेलें', 'QuizManch — રમો'],
  'play.h1': ['Get on the', 'आइए', 'આવો'],
  'play.h1em': ['hot seat.', 'हॉट सीट पर।', 'હોટ સીટ પર.'],
  'play.code': ['Game code', 'गेम कोड', 'ગેમ કોડ'],
  'play.name': ['Your name', 'आपका नाम', 'તમારું નામ'],
  'play.namePh': ['e.g. Priya', 'जैसे प्रिया', 'જેમ કે પ્રિયા'],
  'play.join': ['Join game', 'गेम में जुड़ें', 'ગેમમાં જોડાઓ'],
  'play.home': ['← Home', '← होम', '← હોમ'],
  'play.paused': ['Timer paused', 'टाइमर रुका है', 'ટાઇમર અટક્યું છે'],
  'play.in': ["You're in.", 'आप जुड़ गए!', 'તમે જોડાઈ ગયા!'],
  'play.watch': ['Watch the big screen. The host will start soon', 'बड़ी स्क्रीन देखें। होस्ट जल्द शुरू करेंगे', 'મોટી સ્ક્રીન જુઓ. હોસ્ટ જલ્દી શરૂ કરશે'],
  'play.joined': ['{n} joined', '{n} जुड़े', '{n} જોડાયા'],
  'play.q': ['Q{n} / {total}', 'सवाल {n} / {total}', 'પ્રશ્ન {n} / {total}'],
  'play.pts': ['{n} pts', '{n} अंक', '{n} પોઈન્ટ'],
  'play.optsSoon': ['Options coming up', 'विकल्प आने वाले हैं', 'વિકલ્પો આવી રહ્યા છે'],
  'play.noAnswer': ['No answer', 'कोई जवाब नहीं', 'કોઈ જવાબ નથી'],
  'play.noAnswerSub': ["You didn't lock in this time.", 'इस बार आपने जवाब लॉक नहीं किया।', 'આ વખતે તમે જવાબ લૉક ન કર્યો.'],
  'play.correct': ['Correct!', 'सही जवाब!', 'સાચો જવાબ!'],
  'play.wrong': ['Not quite', 'गलत जवाब', 'ખોટો જવાબ'],
  'play.bonus': ['Including speed bonus', 'तेज़ी का बोनस शामिल', 'ઝડપ બોનસ સહિત'],
  'play.answerWas': ['Answer was {l}', 'सही जवाब था {l}', 'સાચો જવાબ હતો {l}'],
  'play.lockedIn': ['Locked in {l}. Waiting for the reveal', '{l} लॉक हो गया। नतीजे का इंतज़ार', '{l} લૉક થઈ ગયો. પરિણામની રાહ'],
  'play.readFirst': ['Read carefully. Answering opens when the clock starts.', 'ध्यान से पढ़ें। घड़ी शुरू होते ही जवाब दे सकेंगे।', 'ધ્યાનથી વાંચો. ઘડિયાળ શરૂ થતાં જ જવાબ આપી શકશો.'],
  'play.timeUp': ["Time's up — answers are closed.", 'समय खत्म — जवाब बंद।', 'સમય પૂરો — જવાબ બંધ.'],
  'play.lockBtn': ['Lock answer {l}', 'जवाब {l} लॉक करें', 'જવાબ {l} લૉક કરો'],
  'play.final': ['FINAL RESULT', 'अंतिम नतीजा', 'અંતિમ પરિણામ'],
  'play.standings': ['STANDINGS', 'स्कोरबोर्ड', 'સ્કોરબોર્ડ'],
  'play.points': ['{n} points', '{n} अंक', '{n} પોઈન્ટ'],
  'play.kicked': ['You were removed by the host', 'होस्ट ने आपको हटा दिया', 'હોસ્ટે તમને દૂર કર્યા'],

  // ---------- big screen ----------
  'scr.title': ['QuizManch — Big screen', 'QuizManch — बड़ी स्क्रीन', 'QuizManch — મોટી સ્ક્રીન'],
  'scr.players': ['players', 'खिलाड़ी', 'ખેલાડીઓ'],
  'scr.soundOn': ['Sound on', 'आवाज़ चालू', 'અવાજ ચાલુ'],
  'scr.soundOff': ['Sound off', 'आवाज़ बंद', 'અવાજ બંધ'],
  'scr.joinHint': ['Join: {url} · code {code}', 'जुड़ें: {url} · कोड {code}', 'જોડાઓ: {url} · કોડ {code}'],
  'scr.kicker': ['{n} QUESTIONS · LIVE', '{n} सवाल · लाइव', '{n} પ્રશ્નો · લાઇવ'],
  'scr.grab': ['Grab your phone.', 'फ़ोन उठाइए!', 'ફોન ઉપાડો!'],
  'scr.waiting': ['Waiting for players…', 'खिलाड़ियों का इंतज़ार…', 'ખેલાડીઓની રાહ…'],
  'scr.scan': ['Scan, or open the address and enter the code', 'स्कैन करें, या पता खोलकर कोड डालें', 'સ્કેન કરો, અથવા સરનામું ખોલીને કોડ નાખો'],
  'scr.qr': ['QR code to join', 'जुड़ने का QR कोड', 'જોડાવાનો QR કોડ'],
  'scr.answerNow': ['ANSWER NOW', 'अभी जवाब दें', 'હવે જવાબ આપો'],
  'scr.paused': ['PAUSED', 'रुका है', 'અટક્યું'],
  'scr.ready': ['READY', 'तैयार', 'તૈયાર'],
  'scr.answer': ['ANSWER', 'जवाब', 'જવાબ'],
  'scr.timeUp': ["TIME'S UP", 'समय खत्म', 'સમય પૂરો'],
  'scr.qOf': ['QUESTION {n} OF {total}', 'सवाल {n} / {total}', 'પ્રશ્ન {n} / {total}'],
  'scr.lockedIn': ['{n} / {total} locked in', '{n} / {total} ने जवाब दिया', '{n} / {total} એ જવાબ આપ્યો'],
  'scr.for': ['FOR {n} PTS', '{n} अंकों के लिए', '{n} પોઈન્ટ માટે'],
  'scr.standings': ['Standings', 'स्कोरबोर्ड', 'સ્કોરબોર્ડ'],
  'scr.noPlayers': ['No players yet.', 'अभी कोई खिलाड़ी नहीं।', 'હજી કોઈ ખેલાડી નથી.'],
  'scr.final': ['FINAL RESULTS', 'अंतिम नतीजे', 'અંતિમ પરિણામ'],
  'scr.open': ['Open screen', 'स्क्रीन खोलें', 'સ્ક્રીન ખોલો'],
  'scr.codePh': ['CODE', 'कोड', 'કોડ'],

  // ---------- admin: login + nav ----------
  'adm.title': ['QuizManch — Control room', 'QuizManch — कंट्रोल रूम', 'QuizManch — કંટ્રોલ રૂમ'],
  'adm.loginH': ['Control room', 'कंट्रोल रूम', 'કંટ્રોલ રૂમ'],
  'adm.pin': ['Admin PIN', 'एडमिन पिन', 'એડમિન પિન'],
  'adm.enter': ['Enter', 'प्रवेश करें', 'પ્રવેશ કરો'],
  'adm.pinHelp': [
    'Default PIN is 1234. Set ADMIN_PIN when starting the server to change it.',
    'डिफ़ॉल्ट पिन 1234 है। बदलने के लिए सर्वर शुरू करते समय ADMIN_PIN सेट करें।',
    'ડિફોલ્ટ પિન 1234 છે. બદલવા માટે સર્વર શરૂ કરતી વખતે ADMIN_PIN સેટ કરો.',
  ],
  'adm.backHome': ['← Back to home', '← होम पर वापस', '← હોમ પર પાછા'],
  'adm.navLib': ['Library', 'लाइब्रेरी', 'લાઇબ્રેરી'],
  'adm.navLive': ['Live control', 'लाइव कंट्रोल', 'લાઇવ કંટ્રોલ'],
  'adm.keys': ['Host keys in Live:', 'लाइव में शॉर्टकट:', 'લાઇવમાં શોર્ટકટ:'],
  'adm.kOptions': ['options', 'विकल्प', 'વિકલ્પો'],
  'adm.kClock': ['clock', 'घड़ी', 'ઘડિયાળ'],
  'adm.kLock': ['lock', 'लॉक', 'લૉક'],
  'adm.kReveal': ['reveal', 'जवाब', 'જવાબ'],
  'adm.kPoll': ['poll', 'पोल', 'પોલ'],
  'adm.kBoard': ['board', 'स्कोर', 'સ્કોર'],
  'adm.kNext': ['next', 'अगला', 'આગળ'],

  // ---------- admin: library ----------
  'adm.libH': ['Library', 'लाइब्रेरी', 'લાઇબ્રેરી'],
  'adm.libSub': [
    'Upload a Word or PowerPoint file with your questions. They appear exactly as you wrote them.',
    'अपने सवालों वाली Word या PowerPoint फ़ाइल अपलोड करें। सवाल बिल्कुल वैसे ही दिखेंगे जैसे आपने लिखे।',
    'તમારા પ્રશ્નોવાળી Word અથવા PowerPoint ફાઇલ અપલોડ કરો. પ્રશ્નો તમે લખ્યા છે તેવા જ દેખાશે.',
  ],
  'adm.newBlank': ['+ Write a quiz here', '+ यहीं क्विज़ लिखें', '+ અહીં જ ક્વિઝ લખો'],
  'adm.tabFile': ['Upload file', 'फ़ाइल अपलोड', 'ફાઇલ અપલોડ'],
  'adm.tabPaste': ['Paste questions', 'सवाल पेस्ट करें', 'પ્રશ્નો પેસ્ટ કરો'],
  'adm.drop': ['Drop your Word or PowerPoint file', 'अपनी Word या PowerPoint फ़ाइल यहाँ डालें', 'તમારી Word અથવા PowerPoint ફાઇલ અહીં મૂકો'],
  'adm.dropOr': ['or click to choose · .docx · .pptx · .txt · .csv', 'या चुनने के लिए क्लिक करें · .docx · .pptx · .txt · .csv', 'અથવા પસંદ કરવા ક્લિક કરો · .docx · .pptx · .txt · .csv'],
  'adm.pastePh': [
    '1. What is the capital of India?\nA) Mumbai\nB) New Delhi\nC) Kolkata\nD) Chennai\nAnswer: B\n\n2. Next question…',
    '1. भारत की राजधानी क्या है?\nA) मुंबई\nB) नई दिल्ली\nC) कोलकाता\nD) चेन्नई\nउत्तर: B\n\n2. अगला सवाल…',
    '1. ભારતની રાજધાની કઈ છે?\nA) મુંબઈ\nB) નવી દિલ્હી\nC) કોલકાતા\nD) ચેન્નાઈ\nજવાબ: B\n\n2. આગળનો પ્રશ્ન…',
  ],
  'adm.qname': ['Quiz name (optional)', 'क्विज़ का नाम (वैकल्पिक)', 'ક્વિઝનું નામ (વૈકલ્પિક)'],
  'adm.qnamePh': ['Taken from the file name', 'फ़ाइल के नाम से लिया जाएगा', 'ફાઇલના નામ પરથી લેવાશે'],
  'adm.secs': ['Seconds each', 'हर सवाल के सेकंड', 'દરેક પ્રશ્નની સેકન્ડ'],
  'adm.howMany': ['How many', 'कितने सवाल', 'કેટલા પ્રશ્નો'],
  'adm.whatIn': ["What's in the file", 'फ़ाइल में क्या है', 'ફાઇલમાં શું છે'],
  'adm.myQs': ['My questions', 'मेरे सवाल', 'મારા પ્રશ્નો'],
  'adm.onlyNotes': ['Only notes', 'सिर्फ़ नोट्स', 'ફક્ત નોંધો'],
  'adm.import': ['Import quiz', 'क्विज़ इम्पोर्ट करें', 'ક્વિઝ ઇમ્પોર્ટ કરો'],
  'adm.reading': ['Reading…', 'पढ़ रहे हैं…', 'વાંચી રહ્યા છીએ…'],
  'adm.guideT': ['How to write questions in your file', 'फ़ाइल में सवाल कैसे लिखें', 'ફાઇલમાં પ્રશ્નો કેવી રીતે લખવા'],
  'adm.guideEx': [
    '1. Question text?\nA) option   B) option\nC) option   D) option\nAnswer: B',
    '1. सवाल?\nA) विकल्प   B) विकल्प\nC) विकल्प   D) विकल्प\nउत्तर: B',
    '1. પ્રશ્ન?\nA) વિકલ્પ   B) વિકલ્પ\nC) વિકલ્પ   D) વિકલ્પ\nજવાબ: B',
  ],
  'adm.guide1': [
    "Mark the right answer with <b>Answer: B</b>, <b>Ans: (b)</b>, the option's text, a <b>*</b> or <b>✓</b> after it, <b>bold</b> text, or an answer key at the end (<b>1-B, 2-C</b>).",
    'सही जवाब ऐसे बताएँ: <b>उत्तर: B</b> या <b>Answer: B</b>, विकल्प का पूरा टेक्स्ट, विकल्प के बाद <b>*</b> या <b>✓</b>, <b>बोल्ड</b> टेक्स्ट, या आखिर में उत्तर कुंजी (<b>1-B, 2-C</b>)।',
    'સાચો જવાબ આ રીતે બતાવો: <b>જવાબ: B</b> અથવા <b>Answer: B</b>, વિકલ્પનું પૂરું લખાણ, વિકલ્પ પછી <b>*</b> અથવા <b>✓</b>, <b>બોલ્ડ</b> લખાણ, અથવા છેલ્લે જવાબ ચાવી (<b>1-B, 2-C</b>).',
  ],
  'adm.guide2': [
    'Optional lines: <b>Explanation:</b>, <b>Time: 20</b>, <b>Points: 500</b>. Tables (Question | A | B | C | D | Answer) and one question per slide also work. Hindi and Gujarati work too: प्रश्न / उत्तर / (क)(ख)(ग)(घ) and પ્રશ્ન / જવાબ / (ક)(ખ)(ગ)(ઘ).',
    'वैकल्पिक लाइनें: <b>व्याख्या:</b>, <b>समय: 20</b>, <b>अंक: 500</b>। टेबल (प्रश्न | A | B | C | D | उत्तर) और हर स्लाइड पर एक सवाल भी चलता है। प्रश्न / उत्तर / (क)(ख)(ग)(घ) और गुजराती પ્રશ્ન / જવાબ / (ક)(ખ)(ગ)(ઘ) भी चलते हैं।',
    'વૈકલ્પિક લીટીઓ: <b>સમજૂતી:</b>, <b>સમય: 20</b>, <b>પોઈન્ટ: 500</b>. ટેબલ (પ્રશ્ન | A | B | C | D | જવાબ) અને દરેક સ્લાઇડ પર એક પ્રશ્ન પણ ચાલે છે. પ્રશ્ન / જવાબ / (ક)(ખ)(ગ)(ઘ) અને હિન્દી प्रश्न / उत्तर / (क)(ख)(ग)(घ) પણ ચાલે છે.',
  ],
  'adm.samples': ['Sample files:', 'नमूना फ़ाइलें:', 'નમૂના ફાઇલો:'],
  'adm.running': ['Running now', 'अभी चल रहे गेम', 'અત્યારે ચાલતી ગેમ'],
  'adm.live': ['LIVE', 'लाइव', 'લાઇવ'],
  'adm.nPlayers': ['{n} players', '{n} खिलाड़ी', '{n} ખેલાડીઓ'],
  'adm.openCtl': ['Open controls', 'कंट्रोल खोलें', 'કંટ્રોલ ખોલો'],
  'adm.closeGame': ['Close game', 'गेम बंद करें', 'ગેમ બંધ કરો'],
  'adm.yourQuizzes': ['Your quizzes', 'आपके क्विज़', 'તમારી ક્વિઝ'],
  'adm.nQs': ['{n} questions', '{n} सवाल', '{n} પ્રશ્નો'],
  'adm.needsCheck': ['Needs a check', 'जाँच ज़रूरी', 'તપાસ જરૂરી'],
  'adm.goLive': ['Go live', 'लाइव करें', 'લાઇવ કરો'],
  'adm.edit': ['Edit', 'बदलें', 'ફેરફાર'],
  'adm.duplicate': ['Copy', 'कॉपी', 'કૉપિ'],
  'adm.delete': ['Delete', 'हटाएँ', 'કાઢી નાખો'],
  'adm.noQuizzes': ['No quizzes yet. Upload a file with your questions above.', 'अभी कोई क्विज़ नहीं। ऊपर अपने सवालों की फ़ाइल अपलोड करें।', 'હજી કોઈ ક્વિઝ નથી. ઉપર તમારા પ્રશ્નોની ફાઇલ અપલોડ કરો.'],
  'adm.imported': ['Imported {n} questions', '{n} सवाल इम्पोर्ट हुए', '{n} પ્રશ્નો ઇમ્પોર્ટ થયા'],
  'adm.untitled': ['Untitled quiz', 'बिना नाम का क्विज़', 'નામ વગરની ક્વિઝ'],
  'adm.copyOf': ['{t} (copy)', '{t} (कॉपी)', '{t} (કૉપિ)'],
  'adm.confirmDel': ['Delete this quiz? This cannot be undone.', 'यह क्विज़ हटाएँ? इसे वापस नहीं लाया जा सकेगा।', 'આ ક્વિઝ કાઢી નાખવી? તે પાછી નહીં આવે.'],
  'adm.confirmClose': ['Close this game for everyone?', 'सबके लिए यह गेम बंद करें?', 'બધા માટે આ ગેમ બંધ કરવી?'],

  // ---------- admin: editor ----------
  'adm.slide': ['slide {n}', 'स्लाइड {n}', 'સ્લાઇડ {n}'],
  'adm.question': ['Question', 'सवाल', 'પ્રશ્ન'],
  'adm.markCorrect': ['Mark as correct', 'सही जवाब चुनें', 'સાચો જવાબ પસંદ કરો'],
  'adm.option': ['Option {l}', 'विकल्प {l}', 'વિકલ્પ {l}'],
  'adm.removeOpt': ['Remove option', 'विकल्प हटाएँ', 'વિકલ્પ કાઢો'],
  'adm.seconds': ['Seconds', 'सेकंड', 'સેકન્ડ'],
  'adm.points': ['Points', 'अंक', 'પોઈન્ટ'],
  'adm.expl': ['Explanation (shown after reveal)', 'व्याख्या (जवाब के बाद दिखेगी)', 'સમજૂતી (જવાબ પછી દેખાશે)'],
  'adm.addOpt': ['+ option', '+ विकल्प', '+ વિકલ્પ'],
  'adm.up': ['Move up', 'ऊपर', 'ઉપર'],
  'adm.down': ['Move down', 'नीचे', 'નીચે'],
  'adm.delQ': ['Delete question', 'सवाल हटाएँ', 'પ્રશ્ન કાઢો'],
  'adm.min2': ['A question needs at least 2 options', 'हर सवाल में कम से कम 2 विकल्प चाहिए', 'દરેક પ્રશ્નમાં ઓછામાં ઓછા 2 વિકલ્પ જોઈએ'],
  'adm.back': ['← Library', '← लाइब्रेरी', '← લાઇબ્રેરી'],
  'adm.save': ['Save', 'सेव करें', 'સેવ કરો'],
  'adm.saveLive': ['Save & go live', 'सेव करके लाइव करें', 'સેવ કરી લાઇવ કરો'],
  'adm.saved': ['Saved', 'सेव हो गया', 'સેવ થયું'],
  'adm.edHelp': [
    '{n} questions · click a letter to set the right answer · points rise like a prize ladder unless your file set them',
    '{n} सवाल · सही जवाब चुनने के लिए अक्षर पर क्लिक करें · फ़ाइल में अंक न हों तो हर सवाल के साथ अंक बढ़ते हैं',
    '{n} પ્રશ્નો · સાચો જવાબ પસંદ કરવા અક્ષર પર ક્લિક કરો · ફાઇલમાં પોઈન્ટ ન હોય તો દરેક પ્રશ્ને પોઈન્ટ વધે છે',
  ],
  'adm.allTimers': ['Set all timers', 'सभी टाइमर सेट करें', 'બધા ટાઇમર સેટ કરો'],
  'adm.apply': ['Apply', 'लागू करें', 'લાગુ કરો'],
  'adm.sec': ['sec', 'सेकंड', 'સેકન્ડ'],
  'adm.addQ': ['+ Add question', '+ सवाल जोड़ें', '+ પ્રશ્ન ઉમેરો'],
  'adm.emptyQ': ['Question {n} has an empty question or option', 'सवाल {n} में सवाल या कोई विकल्प खाली है', 'પ્રશ્ન {n} માં પ્રશ્ન અથવા કોઈ વિકલ્પ ખાલી છે'],

  // ---------- admin: live ----------
  'adm.noLive': ['No live game', 'कोई लाइव गेम नहीं', 'કોઈ લાઇવ ગેમ નથી'],
  'adm.noLiveSub': ['Pick a quiz in the Library and press <b>Go live</b>.', 'लाइब्रेरी में क्विज़ चुनें और <b>लाइव करें</b> दबाएँ।', 'લાઇબ્રેરીમાં ક્વિઝ પસંદ કરો અને <b>લાઇવ કરો</b> દબાવો.'],
  'ph.lobby': ['Lobby', 'लॉबी', 'લૉબી'],
  'ph.ready': ['Question', 'सवाल', 'પ્રશ્ન'],
  'ph.live': ['Clock', 'घड़ी', 'ઘડિયાળ'],
  'ph.locked': ['Locked', 'लॉक', 'લૉક'],
  'ph.revealed': ['Revealed', 'जवाब दिखाया', 'જવાબ બતાવ્યો'],
  'ph.leaderboard': ['Board', 'स्कोरबोर्ड', 'સ્કોરબોર્ડ'],
  'ph.ended': ['Ended', 'खत्म', 'પૂર્ણ'],
  'ph.paused': ['(paused)', '(रुका)', '(અટક્યું)'],
  'b.showOpts': ['Show options', 'विकल्प दिखाएँ', 'વિકલ્પો બતાવો'],
  'b.pause': ['Pause', 'रोकें', 'રોકો'],
  'b.resume': ['Resume', 'फिर चलाएँ', 'ફરી ચલાવો'],
  'b.start': ['Start clock', 'घड़ी शुरू', 'ઘડિયાળ શરૂ'],
  'b.lock': ['Lock answers', 'जवाब लॉक', 'જવાબ લૉક'],
  'b.reveal': ['Reveal', 'जवाब दिखाएँ', 'જવાબ બતાવો'],
  'b.first': ['First question', 'पहला सवाल', 'પહેલો પ્રશ્ન'],
  'b.finish': ['Finish', 'खत्म करें', 'પૂર્ણ કરો'],
  'b.next': ['Next question', 'अगला सवाल', 'આગળનો પ્રશ્ન'],
  'b.sec': ['{n} sec', '{n} सेकंड', '{n} સેકન્ડ'],
  'b.resetClock': ['Reset clock', 'घड़ी रीसेट', 'ઘડિયાળ રીસેટ'],
  'b.fifty': ['50 : 50', '50 : 50', '50 : 50'],
  'b.poll': ['Audience poll', 'दर्शक पोल', 'પ્રેક્ષક પોલ'],
  'b.backQ': ['Back to question', 'सवाल पर वापस', 'પ્રશ્ન પર પાછા'],
  'b.board': ['Leaderboard', 'स्कोरबोर्ड', 'સ્કોરબોર્ડ'],
  'b.unreveal': ['Undo reveal', 'जवाब छिपाएँ', 'જવાબ છુપાવો'],
  'b.lobby': ['Show lobby', 'लॉबी दिखाएँ', 'લૉબી બતાવો'],
  'adm.copyLink': ['Copy player link', 'खिलाड़ी लिंक कॉपी करें', 'ખેલાડી લિંક કૉપિ કરો'],
  'adm.openPlayer': ['Open player view ↗', 'खिलाड़ी स्क्रीन ↗', 'ખેલાડી સ્ક્રીન ↗'],
  'adm.openScreen': ['Open big screen ↗', 'बड़ी स्क्रीन ↗', 'મોટી સ્ક્રીન ↗'],
  'adm.endGame': ['End game', 'गेम खत्म करें', 'ગેમ પૂર્ણ કરો'],
  'adm.results': ['Download results', 'नतीजे डाउनलोड करें', 'પરિણામ ડાઉનલોડ કરો'],
  'adm.questions': ['Questions', 'सवाल', 'પ્રશ્નો'],
  'adm.qMeta': ['Q{n} of {total} · {pts} pts', 'सवाल {n} / {total} · {pts} अंक', 'પ્રશ્ન {n} / {total} · {pts} પોઈન્ટ'],
  'adm.optsHidden': [' · options hidden from players', ' · खिलाड़ियों से विकल्प छिपे हैं', ' · ખેલાડીઓથી વિકલ્પો છુપાયેલા છે'],
  'adm.editQ': ['Edit question', 'सवाल बदलें', 'પ્રશ્ન બદલો'],
  'adm.clickCorrect': ['Click to make this the correct answer', 'इसे सही जवाब बनाने के लिए क्लिक करें', 'આને સાચો જવાબ બનાવવા ક્લિક કરો'],
  'adm.correctTag': ['CORRECT', 'सही', 'સાચો'],
  'adm.answered': ['{n}/{total} answered', '{n}/{total} ने जवाब दिया', '{n}/{total} એ જવાબ આપ્યો'],
  'adm.joining': ["Players are joining. When you're ready, press <b>First question</b>.", 'खिलाड़ी जुड़ रहे हैं। तैयार हों तो <b>पहला सवाल</b> दबाएँ।', 'ખેલાડીઓ જોડાઈ રહ્યા છે. તૈયાર હો ત્યારે <b>પહેલો પ્રશ્ન</b> દબાવો.'],
  'adm.nJoined': ['{n} joined', '{n} जुड़े', '{n} જોડાયા'],
  'adm.players': ['Players', 'खिलाड़ी', 'ખેલાડીઓ'],
  'adm.adjust': ['Adjust points', 'अंक बदलें', 'પોઈન્ટ બદલો'],
  'adm.again': ['Let them answer again', 'फिर से जवाब देने दें', 'ફરી જવાબ આપવા દો'],
  'adm.kick': ['Remove player', 'खिलाड़ी हटाएँ', 'ખેલાડી કાઢો'],
  'adm.nobody': ['Nobody yet. Share the code.', 'अभी कोई नहीं। कोड शेयर करें।', 'હજી કોઈ નથી. કોડ શેર કરો.'],
  'adm.rules': ['Rules', 'नियम', 'નિયમો'],
  'adm.rSpeed': ['Speed bonus (up to +50%)', 'तेज़ी बोनस (+50% तक)', 'ઝડપ બોનસ (+50% સુધી)'],
  'adm.rLock': ['Players confirm "lock answer"', 'खिलाड़ी "जवाब लॉक" से पक्का करें', 'ખેલાડીઓ "જવાબ લૉક" થી પાકું કરે'],
  'adm.rLadder': ['Points ladder on big screen', 'बड़ी स्क्रीन पर अंक सीढ़ी', 'મોટી સ્ક્રીન પર પોઈન્ટ સીડી'],
  'adm.rShuffle': ['Shuffle options for each player', 'हर खिलाड़ी के लिए विकल्प मिलाएँ', 'દરેક ખેલાડી માટે વિકલ્પો મિક્સ કરો'],
  'adm.restart': ['Restart game (clear scores)', 'गेम फिर शुरू (स्कोर साफ़)', 'ગેમ ફરી શરૂ (સ્કોર સાફ)'],
  'adm.cRestart': ['Clear all answers and scores and go back to the lobby?', 'सभी जवाब और स्कोर हटाकर लॉबी पर जाएँ?', 'બધા જવાબ અને સ્કોર કાઢીને લૉબી પર જવું?'],
  'adm.cCorrect': ['Make {l} the correct answer?', '{l} को सही जवाब बनाएँ?', '{l} ને સાચો જવાબ બનાવવો?'],
  'adm.cRescore': [' Scores will be recalculated.', ' स्कोर फिर से गिने जाएँगे।', ' સ્કોર ફરીથી ગણાશે.'],
  'adm.cKick': ['Remove this player from the game?', 'इस खिलाड़ी को गेम से हटाएँ?', 'આ ખેલાડીને ગેમમાંથી કાઢવો?'],
  'adm.pAdjust': ['Add or remove points (e.g. 500 or -200)', 'अंक जोड़ें या घटाएँ (जैसे 500 या -200)', 'પોઈન્ટ ઉમેરો અથવા ઘટાડો (જેમ કે 500 અથવા -200)'],
  'adm.copied': ['Player link copied', 'खिलाड़ी लिंक कॉपी हुआ', 'ખેલાડી લિંક કૉપિ થઈ'],
  'adm.cEnd': ['End the game and show final results?', 'गेम खत्म करके अंतिम नतीजे दिखाएँ?', 'ગેમ પૂર્ણ કરી અંતિમ પરિણામ બતાવવું?'],
  'adm.cCloseGame': ['Close this game? Players will be disconnected.', 'यह गेम बंद करें? खिलाड़ी हट जाएँगे।', 'આ ગેમ બંધ કરવી? ખેલાડીઓ નીકળી જશે.'],
  'adm.editLive': ['Edit question {n} (this game only)', 'सवाल {n} बदलें (सिर्फ़ इस गेम में)', 'પ્રશ્ન {n} બદલો (ફક્ત આ ગેમમાં)'],
  'adm.cancel': ['Cancel', 'रद्द करें', 'રદ કરો'],
  'adm.updateLive': ['Update live', 'लाइव अपडेट करें', 'લાઇવ અપડેટ કરો'],
  'adm.fillAll': ['Fill in the question and every option', 'सवाल और हर विकल्प भरें', 'પ્રશ્ન અને દરેક વિકલ્પ ભરો'],

  // ---------- messages from the server ----------
  'err.enterName': ['Enter your name', 'अपना नाम लिखें', 'તમારું નામ લખો'],
  'err.nameTaken': ['That name is taken in this game', 'यह नाम इस गेम में पहले से है', 'આ નામ આ ગેમમાં પહેલેથી છે'],
  'err.noGame': ['No game with that code', 'इस कोड का कोई गेम नहीं है', 'આ કોડની કોઈ ગેમ નથી'],
  'err.noQuestion': ['No active question', 'अभी कोई सवाल नहीं', 'હમણાં કોઈ પ્રશ્ન નથી'],
  'err.paused': ['Timer is paused', 'टाइमर रुका है', 'ટાઇમર અટક્યું છે'],
  'err.closed': ['Answers are closed', 'जवाब बंद हैं', 'જવાબ બંધ છે'],
  'err.already': ['Answer already locked', 'जवाब पहले ही लॉक है', 'જવાબ પહેલેથી લૉક છે'],
  'err.invalid': ['Invalid option', 'गलत विकल्प', 'ખોટો વિકલ્પ'],
  'err.unknown': ['Unknown command', 'अनजान कमांड', 'અજાણ્યો કમાન્ડ'],
  'err.notInGame': ['Not in a game', 'आप किसी गेम में नहीं हैं', 'તમે કોઈ ગેમમાં નથી'],
  'err.pin': ['Wrong PIN', 'गलत पिन', 'ખોટો પિન'],
  'err.notFound': ['Not found', 'नहीं मिला', 'મળ્યું નહીં'],
  'err.gameNotFound': ['Game not found', 'गेम नहीं मिला', 'ગેમ મળી નહીં'],
  'err.notConnected': ['Not connected to a game', 'किसी गेम से जुड़े नहीं', 'કોઈ ગેમ સાથે જોડાયેલા નથી'],
  'err.emptyQuiz': ['This quiz has no questions yet', 'इस क्विज़ में अभी कोई सवाल नहीं', 'આ ક્વિઝમાં હજી કોઈ પ્રશ્ન નથી'],
  'err.noFile': ['No file uploaded', 'कोई फ़ाइल अपलोड नहीं हुई', 'કોઈ ફાઇલ અપલોડ થઈ નથી'],
  'err.badType': ['Please choose a .docx, .pptx, .txt or .csv file.', '.docx, .pptx, .txt या .csv फ़ाइल चुनें।', '.docx, .pptx, .txt અથવા .csv ફાઇલ પસંદ કરો.'],
  'err.oldFormat': [
    "Old .doc / .ppt files can't be read. Open the file in Word or PowerPoint and use Save As → .docx / .pptx.",
    'पुरानी .doc / .ppt फ़ाइलें नहीं पढ़ी जा सकतीं। फ़ाइल को Word या PowerPoint में खोलकर Save As → .docx / .pptx करें।',
    'જૂની .doc / .ppt ફાઇલો વાંચી શકાતી નથી. ફાઇલ Word અથવા PowerPoint માં ખોલી Save As → .docx / .pptx કરો.',
  ],
  'err.badDocx': ['This file is not a valid .docx.', 'यह सही .docx फ़ाइल नहीं है।', 'આ યોગ્ય .docx ફાઇલ નથી.'],
  'err.badPptx': ['This file is not a valid .pptx.', 'यह सही .pptx फ़ाइल नहीं है।', 'આ યોગ્ય .pptx ફાઇલ નથી.'],
  'err.noSlides': ['No slides found in this file.', 'इस फ़ाइल में कोई स्लाइड नहीं मिली।', 'આ ફાઇલમાં કોઈ સ્લાઇડ મળી નથી.'],
  'err.imageOnly': [
    'The slides have no readable text (slides that are only pictures cannot be read).',
    'स्लाइड में पढ़ने लायक टेक्स्ट नहीं है (सिर्फ़ तस्वीर वाली स्लाइड नहीं पढ़ी जा सकती)।',
    'સ્લાઇડમાં વાંચી શકાય તેવું લખાણ નથી (ફક્ત ચિત્રવાળી સ્લાઇડ વાંચી શકાતી નથી).',
  ],
  'err.noQuestions': [
    'No questions found in this file. Write them like: 1. Question?  A) …  B) …  C) …  D) …  Answer: B (see the sample files). If the file only has notes, choose "Only notes".',
    'इस फ़ाइल में कोई सवाल नहीं मिला। ऐसे लिखें: 1. सवाल?  A) …  B) …  C) …  D) …  उत्तर: B (नमूना फ़ाइलें देखें)। अगर फ़ाइल में सिर्फ़ नोट्स हैं तो "सिर्फ़ नोट्स" चुनें।',
    'આ ફાઇલમાં કોઈ પ્રશ્ન મળ્યો નથી. આ રીતે લખો: 1. પ્રશ્ન?  A) …  B) …  C) …  D) …  જવાબ: B (નમૂના ફાઇલો જુઓ). જો ફાઇલમાં ફક્ત નોંધો હોય તો "ફક્ત નોંધો" પસંદ કરો.',
  ],
  'err.notesTypes': ['"Only notes" works with .pptx, .docx or .txt files.', '"सिर्फ़ नोट्स" .pptx, .docx या .txt फ़ाइलों के साथ चलता है।', '"ફક્ત નોંધો" .pptx, .docx અથવા .txt ફાઇલો સાથે ચાલે છે.'],
  'err.notesThin': [
    'Not enough text in the file to build questions. Add questions by hand in the editor.',
    'सवाल बनाने के लिए फ़ाइल में काफ़ी टेक्स्ट नहीं है। एडिटर में खुद सवाल जोड़ें।',
    'પ્રશ્નો બનાવવા ફાઇલમાં પૂરતું લખાણ નથી. એડિટરમાં જાતે પ્રશ્નો ઉમેરો.',
  ],
  'err.request': ['Request failed ({n})', 'अनुरोध विफल ({n})', 'વિનંતી નિષ્ફળ ({n})'],
  'err.offline': ['Connection lost. Reconnecting…', 'कनेक्शन टूट गया। फिर से जोड़ रहे हैं…', 'કનેક્શન તૂટ્યું. ફરી જોડાઈ રહ્યા છીએ…'],
  'note.check': [
    'Check the answer for question {list}: it was not clear in the file. Questions to check have a red edge.',
    'सवाल {list} का जवाब जाँचें: फ़ाइल में साफ़ नहीं था। जाँचने वाले सवालों पर लाल किनारा है।',
    'પ્રશ્ન {list} નો જવાબ તપાસો: ફાઇલમાં સ્પષ્ટ નહોતો. તપાસવાના પ્રશ્નો પર લાલ કિનારી છે.',
  ],
  'note.notes': [
    'These questions were built automatically from your notes. Read through them before you go live.',
    'ये सवाल आपके नोट्स से अपने-आप बने हैं। लाइव करने से पहले एक बार पढ़ लें।',
    'આ પ્રશ્નો તમારી નોંધોમાંથી આપમેળે બન્યા છે. લાઇવ કરતાં પહેલાં એક વાર વાંચી લો.',
  ],
  'flag.noAnswer': ['Check the answer: no answer was marked in the file.', 'जवाब जाँचें: फ़ाइल में कोई जवाब नहीं बताया गया।', 'જવાબ તપાસો: ફાઇલમાં કોઈ જવાબ બતાવ્યો નથી.'],
  'flag.noMatch': ['Check the answer: "{a}" in the file did not match any option.', 'जवाब जाँचें: फ़ाइल का "{a}" किसी विकल्प से नहीं मिला।', 'જવાબ તપાસો: ફાઇલનો "{a}" કોઈ વિકલ્પ સાથે મેળ ખાતો નથી.'],
  'flag.noText': ['The question text was not found. Type it in.', 'सवाल का टेक्स्ट नहीं मिला। खुद लिखें।', 'પ્રશ્નનું લખાણ મળ્યું નહીં. જાતે લખો.'],
};

export const KEYS = Object.keys(T);
export const table = T;

const store = typeof localStorage !== 'undefined' ? localStorage : null;
function initial() {
  const saved = store?.getItem('qs-lang');
  if (saved && LANGS[saved]) return saved;
  const nav = typeof navigator !== 'undefined' ? (navigator.language || '').slice(0, 2) : 'en';
  return LANGS[nav] ? nav : 'en';
}
let lang = initial();
const listeners = [];

export const getLang = () => lang;

// t('play.q', {n: 1, total: 10}). Unknown keys come back unchanged, so plain server text still shows.
export function t(key, params = {}) {
  const row = T[key];
  if (!row) return key;
  const s = row[ORDER.indexOf(lang)] ?? row[0];
  return s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? ''));
}

export function setLang(l) {
  if (!LANGS[l] || l === lang) return;
  lang = l;
  store?.setItem('qs-lang', l);
  applyI18n();
  for (const f of listeners) f(l);
}
export const onLang = (f) => listeners.push(f);

// Fills elements marked data-i18n / data-i18n-html / data-i18n-ph / data-i18n-title.
export function applyI18n(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-html]').forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
  root.querySelectorAll('[data-i18n-title]').forEach((el) => (el.title = t(el.dataset.i18nTitle)));
  const titleKey = document.documentElement.dataset.titleKey;
  if (titleKey) document.title = t(titleKey);
  document.querySelectorAll('.langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
}

// <div class="langs"></div> anywhere on the page becomes a language switcher.
export function mountLangSwitchers() {
  document.querySelectorAll('.langs').forEach((box) => {
    box.innerHTML = Object.entries(LANGS)
      .map(([code, name]) => `<button type="button" data-lang="${code}" class="${code === lang ? 'on' : ''}" lang="${code}">${name}</button>`)
      .join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-lang]');
      if (b) setLang(b.dataset.lang);
    });
  });
  applyI18n();
}
