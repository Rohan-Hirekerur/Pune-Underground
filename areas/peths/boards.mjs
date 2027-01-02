// Shop boards that only the Peths have, painted onto public/areas/peths/signs.webp: node tools/build-signs.mjs signs --area=peths
// `over` is the board whose place it takes: twins of shops that stand in Deccan and have no business here.
import { shop } from '../../tools/city/street.mjs';
import { BOARDS as KOTHRUD } from '../kothrud/boards.mjs';
import { BOARDS as KARVE } from '../karve-road/boards.mjs';
import { BOARDS as SHIVAJINAGAR } from '../shivajinagar/boards.mjs';
const from = (list, id, over, o) => ({ ...list.find((b) => b.id === id), over, ...o });
// A board with an emblem of its own on the left, drawn in a square of 172, on any of the surfaces
const own = (art, mat = 'flex') => (k, s, w, h) =>
  k.S[mat](w, h, s.bg, ...(mat === 'flex' ? [s.bg2 ?? s.bg] : [])) +
  `<g transform="translate(20 12)">${art}</g>` +
  k.T(s.mr, [212, 18, 576, 88], { f: s.fm, fx: k.sticker(s.fg), a: 'l' }) +
  k.T(s.en, [212, mat === 'enamel' ? 112 : 118, 440, 34], { f: s.fe, fx: k.sticker(s.hi), a: 'l', ls: 0.03 }) +
  k.tag(s.j, 212, mat === 'enamel' ? 156 : 163, 560, 22, s.jc ?? s.fg, 'mukta8', 'l');
// a round vessel with a neck, as it stands in every kitchen: body, its dark side, and a light
const lota = (c, dark, light) =>
  `<path d="M58 30H114L108 52C146 62 160 92 152 118 144 146 118 158 86 158 54 158 28 146 20 118 12 92 26 62 64 52z" fill="${c}" stroke="${dark}" stroke-width="5" stroke-linejoin="round"/><path d="M116 62C140 76 148 98 140 120 132 140 112 150 90 152 122 134 130 98 116 62z" fill="${dark}" opacity=".45"/><path d="M36 104C34 86 46 72 62 66" fill="none" stroke="${light}" stroke-width="8" stroke-linecap="round"/><path d="M24 104H148" stroke="${dark}" stroke-width="4" opacity=".6"/><rect x="50" y="20" width="72" height="14" rx="7" fill="${light}" stroke="${dark}" stroke-width="4"/>`;
// a hexagonal nut with its thread, and a screw across the corner
const nut =
  '<path d="M46 24H118L156 86 118 148H46L8 86z" fill="#8b95a0" stroke="#1c1c1c" stroke-width="6" stroke-linejoin="round"/><path d="M46 24H118L134 50H30z" fill="#dfe5ea" opacity=".8"/><circle cx="82" cy="86" r="36" fill="#1c1c1c"/><circle cx="82" cy="86" r="36" fill="none" stroke="#5a646e" stroke-width="6"/><path d="M60 74A26 26 0 0 1 104 74M58 90A26 26 0 0 0 106 90" fill="none" stroke="#8b95a0" stroke-width="5"/>';
// a brass tap with one drop
const tap =
  '<path d="M8 62H92C128 62 146 82 146 116H110C110 104 104 98 90 98H8z" fill="#e0a63a" stroke="#4a2c08" stroke-width="5" stroke-linejoin="round"/><path d="M14 72H92C112 72 126 80 132 94" fill="none" stroke="#ffe9a8" stroke-width="7" stroke-linecap="round"/><path d="M58 62V38H78V62z" fill="#b87c1e" stroke="#4a2c08" stroke-width="5"/><rect x="30" y="20" width="76" height="18" rx="9" fill="#d8101c" stroke="#4a0a0a" stroke-width="5"/><rect x="104" y="112" width="48" height="12" rx="4" fill="#b87c1e" stroke="#4a2c08" stroke-width="4"/><path d="M128 130C138 144 140 150 140 154A12 12 0 0 1 116 154C116 150 118 144 128 130z" fill="#dff4ff"/>';
// a steel patela with a ladle in it
const patela =
  '<path d="M112 74L140 10C146 -2 164 8 156 20" fill="none" stroke="#5a646e" stroke-width="9" stroke-linecap="round"/><path d="M22 70H146L138 138C134 152 34 152 30 138z" fill="#aeb8c2" stroke="#2c3640" stroke-width="5" stroke-linejoin="round"/><path d="M8 66H160V78H8z" fill="#dfe5ea" stroke="#2c3640" stroke-width="5" stroke-linejoin="round"/><path d="M44 88L50 132" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/><path d="M120 88L114 136" stroke="#6a7682" stroke-width="10" stroke-linecap="round" opacity=".6"/>';
// a wide pan of milk on the fire
const milk =
  '<path d="M14 66H158L146 130C142 146 30 146 26 130z" fill="#b9c2cc" stroke="#3a4650" stroke-width="5" stroke-linejoin="round"/><ellipse cx="86" cy="66" rx="74" ry="20" fill="#8e99a5" stroke="#3a4650" stroke-width="5"/><ellipse cx="86" cy="68" rx="62" ry="13" fill="#fff6e2"/><path d="M60 40C50 28 70 22 60 8M88 40C78 28 98 22 88 8M116 40C106 28 126 22 116 8" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M40 92L46 124" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>';
const dhol =
  '<path d="M40 30C70 14 110 14 136 30V138C110 156 70 156 40 138z" fill="#b5541a" stroke="#3a1400" stroke-width="5"/><path d="M40 34L64 142 88 38 112 142 136 34" fill="none" stroke="#fff1cf" stroke-width="5" stroke-linejoin="round"/><ellipse cx="88" cy="30" rx="50" ry="17" fill="#fff1cf" stroke="#3a1400" stroke-width="5"/><ellipse cx="88" cy="30" rx="17" ry="6" fill="#3a1400"/><path d="M6 8L74 28M168 4L108 26" stroke="#ffe14d" stroke-width="8" stroke-linecap="round"/>';
const umbrella =
  '<path d="M86 18V140C86 160 58 160 58 142" fill="none" stroke="#ffe9b8" stroke-width="8" stroke-linecap="round"/><path d="M10 92C14 46 48 24 86 24 124 24 158 46 162 92 148 78 128 78 118 92 108 78 64 78 54 92 44 78 24 78 10 92z" fill="#ffe14d" stroke="#0a1118" stroke-width="5" stroke-linejoin="round"/><path d="M86 24C66 40 56 64 54 92M86 24C106 40 116 64 118 92" fill="none" stroke="#0a1118" stroke-width="4"/><path d="M128 40l16 14m-2-17l-12 20" stroke="#c8102e" stroke-width="6" stroke-linecap="round"/>';
const lantern =
  '<path d="M86 4V20" stroke="#fff" stroke-width="5"/><path d="M86 18L134 46V96L86 124 38 96V46z" fill="#ff8a3a" stroke="#5a1a00" stroke-width="5" stroke-linejoin="round"/><path d="M86 18L112 46V96L86 124 60 96V46z" fill="#ffd21a"/><path d="M38 46H134M38 96H134" stroke="#5a1a00" stroke-width="4"/><path d="M48 104V156M67 116V166M86 124V170M105 116V166M124 104V156" stroke="#ff5a9d" stroke-width="7" stroke-linecap="round"/>';
// Places of worship carry their real name and no joke. The general board is a Ganpati mandir, so every other one needs its own.
const mandir = (id, mr, en, of, over, [on, bg, fg, hi, logo] = ['marble', '#f7f1e4', '#8a2b1a', '#8a6a1a', 'diya']) =>
  shop(id, 'temple', mr, en, on, 'F', bg, fg, hi, logo, 'rozha', 'cinzel', '', { of, over });
const SAFFRON = ['tin', '#e8590c', '#ffffff', '#ffe14d', 'bell'];
// Letters that light up drown in their own glow at night, so names are painted, outlined or golden here.
export const BOARDS = [
  // --- where people queue
  // Bedekar Misal. बेधडक: without fear.
  shop('bedhadak', 'misal', 'बेधडक मिसळ', 'BEDHADAK MISAL', 'flex', 'A', '#c8102e', '#ffffff', '#ffd21a', 'chilli', 'baloo8', 'anton', 'पहिला घास बेधडक. दुसरा पाण्यासोबत.', { of: /^Bedekar Misal/i, over: 'CAFE FOODLUCK', edge: '#5a0410' }),
  // Shrimanti Misal. शिस्तीत: in an orderly way, and "properly" in the slang of the city.
  shop('shistit', 'misal', 'शिस्तीत मिसळ', 'SHISTIT MISAL', 'tin', 'C', '#f6d21c', '#8a0a0a', '#8a0a0a', '', 'yatra', 'anton', 'रांगेत या. घाम पुसत जा.', { of: /^Shrimanti Misal/i, over: 'surali', edge: '#ffffff' }),
  // Sudamache Pohe. सुट्टी is a holiday.
  shop('suttiche', 'misal', 'सुट्टीचे पोहे', 'SUTTICHE POHE', 'flex', 'A', '#ffc60a', '#6a1a00', '#c8102e', 'plate', 'baloo8', 'fredoka', 'रविवारी गर्दी. सोमवारी पश्चात्ताप.', { of: /^Sudamache/i, over: 'khabar', edge: '#ffffff' }),
  // Vaidya Upahar Gruha. वैद्य is a doctor of the old school, so this one has studied.
  shop('doctorupahar', 'misal', 'डॉक्टर उपहारगृह', 'DOCTOR UPAHAR GRUHA', 'tin', 'A', '#0a4f3a', '#fff3c4', '#ffd21a', 'mortar', 'rozha', 'play', 'एक मिसळ. दिवसातून दोनदा.', { of: /^Vaidya Upahar/i, over: 'VAISHAKHI' }),
  // Shree Upahar Gruh. हुश्श is the sigh of sitting down at last.
  shop('hushsh', 'restaurant', 'हुश्श उपहारगृह', 'HUSHSH UPAHAR GRUHA', 'tin', 'A', '#7a1420', '#ffe9b8', '#ffffff', 'chair', 'yatra', 'jost6', 'बसा. हुश्श करा. मग सांगा.', { of: /^Shree Upahar/i, over: 'ROOPERI' }),
  // Shri Krishna Bhuvan
  shop('gokulbhuvan', 'misal', 'श्री गोकुळ भुवन', 'SHREE GOKUL BHUVAN', 'wood', 'A', '#123a6b', '#ffe9b8', '#ffd21a', 'pot', 'vesper', 'cinzel', 'पत्ता विचारू नका. वासावर या.', { of: /^(Shree|Shri) ?Krishna Bhuvan|^श्री ?कृष्ण भुवन/i, over: 'IDLISHWAR' }),
  // Pushkarini Bhel. पुष्कळ: plenty.
  shop('pushkalni', 'fastfood', 'पुष्कळणी भेळ', 'PUSHKALNI BHEL', 'flex', 'A', '#0a7d4b', '#ffffff', '#ffe14d', 'handi', 'baloo8', 'anton', 'भेळ पुष्कळ. शेव मोजून.', { of: /^Pushkarini/i, over: 'merarakesh', edge: '#04331f' }),
  // SP's Biryani, among the rooms where the whole state studies for one exam
  shop('mpscbiryani', 'restaurant', 'एम.पी.एस.सी. बिर्याणी', 'M.P.S.C. BIRYANI', 'flex', 'A', '#5a0c1e', '#ffd98a', '#ffffff', 'handi', 'baloo8', 'anton', 'बिर्याणी आली. निकाल यायचाय.', { of: /^S\.?P'?s Biryani/i, over: 'SUPREME KOPRA', edge: '#2a0008' }),
  // --- a full plate
  // Baadshahi. बाकी: what you still owe.
  shop('baakishahi', 'restaurant', 'बाकीशाही बोर्डिंग', 'BAAKISHAHI BOARDING', 'tin', 'A', '#8c1119', '#ffffff', '#ffd21a', 'crown', 'rozha', 'play', 'पानात आणि खात्यात बाकी ठेवू नये.', { of: /^Ba+dshahi/i, over: 'lajjat' }),
  // Durvankur. दुपार is the afternoon.
  shop('duparankur', 'restaurant', 'दुपारांकुर थाळी', 'DUPARANKUR THALI', 'acp', 'A', '#0a5a3a', '#ffffff', '#b9e35a', 'leaf', 'rozha', 'mont8', 'दुपारी जेवण. नंतर काहीच नाही.', { of: /^Durvankur/i, over: 'vrindavan' }),
  // Phadke Dining Hall. वाढणे is to serve food, and nobody asks whether you want more.
  shop('vadhke', 'restaurant', 'वाढके डायनिंग हॉल', 'VADHKE DINING HALL', 'wood', 'A', '#4a1a0a', '#ffe08a', '#ffffff', 'plate', 'vesper', 'play', 'नको म्हणालात? अजून एक वाढतो.', { of: /^Phadke Dining/i, over: 'ambapoli' }),
  // New Poona Boarding House
  shop('junepoona', 'restaurant', 'जुने पूना बोर्डिंग हाऊस', 'OLD POONA BOARDING HOUSE', 'tin', 'A', '#123a6b', '#ffe9b8', '#ffffff', 'handi', 'hind7', 'play', 'घरच्यासारखं. भांडी मात्र आम्ही घासतो.', { of: /^New Poona Boarding/i, over: 'yena' }),
  // --- something sweet
  // Pawar Basundiwale. आटवली: boiled down.
  shop('patele', 'sweets', 'पातेले बासुंदीवाले', 'PATELE BASUNDIWALE', 'flex', 'A', '#fff0d2', '#8a2b1a', '#e0762a', 'pot', 'yatra', 'play', 'दूध आटवलं. गिऱ्हाईक आटलं नाही.', { of: /^पवार बासुंदी|^Pawar Basundi/i, over: 'chahahouse', edge: '#ffffff', draw: own(milk) }),
  // Ganu Shinde ice cream. गार: cold.
  shop('gaarganu', 'icecream', 'गारगणू आईस्क्रीम', 'GAARGANU ICE CREAM', 'tin', 'C', '#1a6ab0', '#ffffff', '#ffe14d', '', 'baloo8', 'fredoka', 'पावसातही मिळेल. आईला सांगू नका.', { of: /^Ganu Shinde/i, over: 'NAISARGIK', edge: '#08305a' }),
  from(KARVE, 'junipune', 'MADHYANTAR TALKIES', { of: /^New Poona Bakery/i }),
  // --- Appa Balwant Chowk, where every schoolbook of the state is sold
  // Rasik Sahitya: for lovers of literature. अरसिक is one who has no taste for it.
  shop('arasik', 'books', 'अरसिक साहित्य', 'ARASIK SAHITYA', 'wood', 'A', '#5a1a2e', '#ffe9b8', '#ffffff', 'book', 'rozha', 'play', 'कविता मागच्या कपाटात. हळू उघडा.', { of: /^Rasik Sahitya/i, over: 'thirdbell' }),
  // Pragati Book Centre. A प्रगतीपुस्तक is the school report.
  shop('pragati', 'books', 'प्रगतीपुस्तक केंद्र', 'PRAGATIPUSTAK BOOK CENTRE', 'tin', 'A', '#0a5aa8', '#ffffff', '#ffe000', 'pen', 'mukta8', 'anton', 'पालकांची सही आणावी.', { of: /^Pragati Book/i, over: 'royaltea', edge: '#04264a' }),
  // New Pradeep Book Depot. प्रताप: feats, and what the teacher calls mischief.
  shop('pratap', 'books', 'नवा प्रताप बुक डेपो', 'NAVA PRATAP BOOK DEPOT', 'flex', 'A', '#ffd21a', '#b3001b', '#0a3fa8', 'book', 'baloo8', 'anton', 'तुमचे प्रताप घरी कळवले जातील.', { of: /^New Pradeep/i, over: 'timesofpune', edge: '#ffffff' }),
  // Varma Book Centre. मर्म: the heart of the matter.
  shop('marma', 'books', 'मर्म बुक सेंटर', 'MARMA BOOK CENTRE', 'tin', 'C', '#a8101c', '#ffffff', '#ffe14d', '', 'mukta8', 'mont8', 'उत्तरं गाईडमध्ये. मर्म पुस्तकात.', { of: /^वर्मा बुक|^Varma Book/i, over: 'pwd', edge: '#4a0408' }),
  // Mehta Publishing House. मेहनत: hard work.
  shop('mehnat', 'books', 'मेहनत पब्लिशिंग हाऊस', 'MEHNAT PUBLISHING HOUSE', 'acp', 'A', '#1c2b3a', '#ffe9b8', '#ffffff', 'pen', 'vesper', 'play', 'लेखकाची मेहनत. वाचकाची परीक्षा.', { of: /^Mehta Publishing/i, over: 'khurchi' }),
  // Natraj Book Depot
  shop('natakraj', 'books', 'नाटकराज बुक डेपो', 'NATAKRAJ BOOK DEPOT', 'flex', 'C', '#5a2a8a', '#ffffff', '#ffd21a', '', 'yatra', 'right', 'पाठांतर करा. नाटकं नकोत.', { of: /^Natraj Book/i, over: 'sleep', edge: '#2a0a4a' }),
  shop('ardhi', 'books', 'अर्ध्या किमतीत पुस्तकं', 'HALF PRICE BOOKS', 'tin', 'F', '#f6f0dc', '#0a3a7a', '#c8102e', 'book', 'kalam', 'anton', 'आधीच्या मालकाच्या खुणा मोफत.', { over: 'chetuk', edge: '#ffffff' }),
  shop('lastyear', 'books', 'मागच्या वर्षीचे पेपर', "LAST YEAR'S PAPERS", 'flex', 'C', '#0d6a4a', '#ffffff', '#ffe14d', '', 'baloo8', 'anton', 'यंदा हेच येणार. दर वर्षी सांगतो.', { over: 'coffeemh', edge: '#04331f' }),
  // --- three cinemas
  // Alka Talkies. हलका: light.
  shop('halka', 'cinema', 'हलका टॉकीज', 'HALKA TALKIES', 'tin', 'A', '#b3101c', '#ffe14d', '#ffffff', 'film', 'yatra', 'lime', 'पिक्चर जड असला तरी.', { of: /^Alka Talkies/i, over: 'JUMBO RAJA' }),
  // Limaye Natya-Chitra Mandir, the old Vijay Talkies
  shop('housefull', 'cinema', 'हाऊसफुल्ल टॉकीज', 'HOUSEFULL TALKIES', 'flex', 'A', '#1a1a5a', '#ffd21a', '#ffffff', 'film', 'rozha', 'lime', 'खिडकी उघडी. तिकीट संपलं.', { of: /^Limaye Natya|^Vijay Talkies/i, over: 'ushna', edge: '#05051f' }),
  // Kibe Laxmi Theatre, for decades Prabhat. प्रभातफेरी: the procession at dawn.
  shop('prabhatpheri', 'cinema', 'प्रभातफेरी टॉकीज', 'PRABHATPHERI TALKIES', 'wood', 'A', '#4a0d16', '#f0cf82', '#ffffff', 'film', 'rozha', 'lime', 'पहिला खेळ सकाळी सहाला.', { of: /^Kibe Laxmi|^Prabhat (Talkies|Theatre)/i, over: 'pasara' }),
  // --- old firms
  // Govind Daji Joshi, perfumes. नाकासमोर चालणे: to follow your nose, to lead a straight life.
  shop('naksamor', 'grocery', 'नाकासमोर सुगंधी', 'NAKASAMOR SUGANDHI · ATTAR', 'wood', 'A', '#3a1a4a', '#f2d28a', '#ffffff', 'lotus', 'yatra', 'cinzel', 'पत्ता सोपा. नाकासमोर चाला.', { of: /^गोविंद दाजी/, over: 'pairadise' }),
  // Master Leather Works
  shop('headmaster', 'bags', 'हेडमास्तर लेदर वर्क्स', 'HEADMASTER LEATHER WORKS', 'tin', 'A', '#5a3010', '#ffe9b8', '#ffffff', 'sack', 'mukta8', 'play', 'दप्तर मिळेल. छडी बंद केली.', { of: /^Master Leather/i, over: 'SAMAAN NITE' }),
  // Grahak Peth
  shop('girhaik', 'grocery', 'गिऱ्हाईक पेठ', 'GIRHAIK PETH', 'acp', 'A', '#e8590c', '#ffffff', '#ffe14d', 'sack', 'baloo8', 'mont8', 'अठरावी पेठ. पिशवी घरून आणा.', { of: /^Grahak Peth/i, over: 'EASTSIDE' }),
  // Agraj: the elder brother. अनुज is the younger one.
  shop('anuj', 'grocery', 'अनुज कोकण मेवा', 'ANUJ KOKAN MEVA', 'flex', 'A', '#0a5a3a', '#ffffff', '#ffb000', 'mango', 'baloo8', 'fredoka', 'मोठा भाऊ पलीकडच्या चौकात.', { of: /^Agraj$/i, over: 'mforwoman', edge: '#04331f' }),
  from(KARVE, 'jaiho', 'JAMBHUL'),
  from(KARVE, 'mananiya', 'Anna Solly'),
  from(KARVE, 'laghu', 'jpg'),
  from(KARVE, 'doordhwani', 'tapri', { of: /Telephone Exchange|एक्सचेंज/i }),
  // --- what only the Peths sell
  shop('bhatukli', 'books', 'भातुकली', 'BHATUKLI · TOY KITCHENS', 'flex', 'A', '#d81e6a', '#ffffff', '#ffe14d', 'pot', 'baloo8', 'fredoka', 'संसार छोटा. भांडी पूर्ण.', { over: 'smallforall', edge: '#6a0430', draw: own(lota('#e9c04a', '#6a4a00', '#fff1b0')) }),
  shop('tambya', 'hardware', 'तांब्या-पितळ भांडी', 'TAMBYA · BRASS & COPPER', 'wood', 'A', '#3a1408', '#ffb56a', '#ffd98a', 'pot', 'rozha', 'cinzel', 'तांब्या आमचा. पाणी तुमचं.', { over: 'LOUIS PHADKE', draw: own(lota('#d2763a', '#5a2408', '#ffd0a0'), 'wood') }),
  shop('dholtasha', 'electronics', 'ढोल-ताशा केंद्र', 'DHOL TASHA KENDRA', 'flex', 'A', '#e8590c', '#ffffff', '#ffe14d', 'bell', 'baloo8', 'anton', 'वाजवून बघा. शेजारी उठलेलेच आहेत.', { over: 'BHARVASA DIGITAL', edge: '#5a1a00', draw: own(dhol) }),
  shop('pheta', 'clothes', 'फेटेवाले', 'PHETEWALE · TURBANS', 'tin', 'A', '#a8101c', '#ffe14d', '#ffffff', 'turban', 'yatra', 'play', 'बांधून मिळेल. मान ताठ ठेवा.', { over: 'tees' }),
  shop('nauvari', 'saree', 'नऊवारी', 'NAUVARI SAREES', 'wood', 'A', '#0a4a3a', '#ffe08a', '#ffffff', 'peacock', 'rozha', 'cinzel', 'नऊ वार. मोजून घ्या.', { over: 'trial' }),
  shop('khan', 'saree', 'खणाचे कापड', 'KHAN FABRICS & BLOUSES', 'flex', 'C', '#6a0a5a', '#ffe08a', '#ffffff', '', 'yatra', 'cinzel', 'शिंपी उद्या देतो. कुठल्या उद्या, विचारू नका.', { over: 'dhagal' }),
  shop('patrika', 'copy', 'लग्नपत्रिका', 'LAGNA PATRIKA · CARDS', 'flex', 'A', '#fff0d2', '#a8101c', '#8a6a1a', 'printer', 'rozha', 'cinzel', 'नावं तपासा. नवरा बदलणार नाही.', { over: 'inktoli', edge: '#ffffff' }),
  shop('godamasala', 'grocery', 'गोडा मसाला', 'GODA MASALA', 'tin', 'A', '#8a3a0a', '#ffe9b8', '#ffd21a', 'mortar', 'baloo8', 'right', 'गोडा आहे. गोड नाही.', { over: 'BLUE TOPI COFFEE' }),
  shop('chhatri', 'hardware', 'छत्री दुरुस्ती', 'UMBRELLA REPAIR', 'tin', 'F', '#1c2b3a', '#ffe14d', '#ffffff', 'drop', 'mukta8', 'anton', 'पाऊस थांबला की तयार.', { over: 'Café Coffee Divas', draw: own(umbrella, 'enamel') }),
  shop('kandil', 'hardware', 'आकाशकंदील', 'AKASHKANDIL · LANTERNS', 'flex', 'A', '#2a0a5a', '#ffd21a', '#ff8a3a', 'diya', 'yatra', 'right', 'दिवाळी कधीही येऊ शकते.', { over: 'BHUYARI MARG', edge: '#0a0020', draw: own(lantern) }),
  shop('chakka', 'sweets', 'चक्का · दूध · दही', 'CHAKKA DAIRY', 'tin', 'A', '#f2f6fa', '#0a4f9a', '#c8102e', 'pot', 'baloo8', 'mont8', 'चक्का मिळेल. धक्का नको.', { over: 'KOMBDI XPRESS', edge: '#ffffff', draw: own(milk, 'enamel') }),
  shop('wadarooms', 'hotel', 'वाड्यात खोली', 'WADA ROOMS TO LET', 'wood', 'F', '#2a1408', '#ffe9b8', '#ffffff', 'key', 'vesper', 'play', 'मालक वर राहतात. सगळं ऐकतात.', { over: 'PIZZA WADA' }),
  shop('pooja', 'flowers', 'पूजा साहित्य भांडार', 'POOJA SAHITYA BHANDAR', 'flex', 'A', '#b3300a', '#ffffff', '#ffe14d', 'diya', 'rozha', 'cinzel', 'समई · उदबत्ती · कापूर', { over: 'cuttocut', edge: '#4a0e00' }),
  // --- public places, with their real names
  shop('tehsil', 'office', 'तहसीलदार कार्यालय', 'TEHSILDAR OFFICE', 'tin', 'F', '#123a6b', '#ffffff', '#ffd21a', '', 'mukta8', 'mont8', 'पुणे शहर', { of: /^Tehsildar/i, over: 'malvani' }),
  shop('mamledar', 'office', 'मामलेदार कचेरी', 'MAMLEDAR KACHERI', 'tin', 'F', '#5a1a10', '#ffe9b8', '#ffffff', '', 'mukta8', 'mont8', 'पुणे शहर', { of: /^Mamledar/i, over: 'HO BANK' }),
  // --- places of worship
  mandir('sonyamaruti', 'सोन्या मारुती मंदिर', 'SONYA MARUTI MANDIR', /^Sonya Maruti/i, 'SHIVLAHAR PURE VEG', SAFFRON),
  mandir('dakshinmukhi', 'दक्षिणमुखी मारुती मंदिर', 'DAKSHINMUKHI MARUTI MANDIR', /^Dakshinmukhi Maruti/i, 'CHULIVAR NATION', SAFFRON),
  mandir('patryamaruti', 'पत्र्या मारुती मंदिर', 'PATRYA MARUTI MANDIR', /^Patrya Maruti/i, "HALDIKUNKU'S", SAFFRON),
  mandir('khunya', 'खुन्या मुरलीधर मंदिर', 'KHUNYA MURLIDHAR MANDIR', /^Khunya Murlidhar/i, 'centralpeth'),
  mandir('belbag', 'बेलबाग मंदिर', 'BELBAG MANDIR', /^Belba+g/i, 'KINARA BANK'),
  mandir('shani', 'श्री शनि मंदिर', 'SHANI MANDIR', /Shani Mandir|Nav ?Graha/i, 'pivale', ['stone', '#1c2b3a', '#ffe9a8', '#ffd21a', 'diya']),
  mandir('mahadev', 'श्री महादेव मंदिर', 'MAHADEV MANDIR', /^(Nilkantheshwar|Vishweshwar)/i, 'CHECK SPORTS'),
  from(KOTHRUD, 'datta', "McDhondu's", { of: /Datta/i }),
  // after the ones with names of their own: the first that fits is taken
  from(KOTHRUD, 'maruti', 'ushira', { of: /Maruti|Hanuman/i }),
  mandir('vitthal', 'श्री विठ्ठल मंदिर', 'VITTHAL MANDIR', /Vitthal|Vithoba/i, 'race', ['stone', '#1c2b3a', '#ffe9a8', '#ffd21a', 'diya']),
  mandir('ram', 'श्रीराम मंदिर', 'SHRIRAM MANDIR', /Shri ?ram Mandir|Ram Temple/i, 'oxidised', SAFFRON),
  mandir('ashtabhuja', 'श्री अष्टभुजा मंदिर', 'ASHTABHUJA MANDIR', /^Ashtabhuja/i, 'kurti'),
  mandir('tambolimasjid', 'तांबोळी मशीद', 'TAMBOLI MASJID', /^Tamboli (Masjid|Mosque)/i, 'STARPAISA COFFEE', ['marble', '#f2f6ee', '#0a5a3a', '#0a5a3a', '']),
  mandir('adambag', 'आदमबाग मशीद', 'ADAMBAG MASJID', /^Adam ?ba+g/i, 'MAD OVER VADA', ['marble', '#f2f6ee', '#0a5a3a', '#0a5a3a', '']),
  mandir('jainmandir', 'श्री जैन मंदिर', 'SHREE JAIN MANDIR', /Jain (Temple|Mandir)|^Shri ?kunthunath/i, 'AKSHA BANK'),
  // Yamaha
  shop('yamaha', 'bikes', 'यमाहा!', 'YAMA-HA!', 'acp', 'A', '#0d2a8a', '#ffffff', '#ff3a30', 'fire', 'baloo8', 'anton', 'हेल्मेट घाला. यम हसतोय.', { of: /Yamaha/i, over: 'aajoba' }),
  // Vijay Sales
  shop('parajay', 'electronics', 'पराजय सेल्स', 'PARAJAY SALES', 'flex', 'A', '#d8101c', '#ffffff', '#ffe14d', 'thumb', 'baloo8', 'anton', 'किंमत बघितली, हरलात.', { of: /^Vijay Sales/i, over: 'yoga' }),
  // Tanishq
  shop('tanishkarsh', 'jewel', 'तनिष्कर्ष', 'TANISHKARSH', 'acp', 'A', '#6a1028', '#f0cf8a', '#ffffff', 'crown', 'baloo8', 'anton', 'निष्कर्ष: महाग आहे.', { of: /^Tanishq/i, over: 'aadhidas' }),
  from(SHIVAJINAGAR, 'mogrinis', 'wifi'),
  // --- what the lanes are known for
  shop('chalubandh', 'electronics', 'चालू-बंद इलेक्ट्रॉनिक्स', 'CHALU-BANDH ELECTRONICS', 'flex', 'A', '#0b2f6b', '#ffffff', '#ffe14d', 'spark', 'baloo8', 'anton', 'गॅरंटी दुकानाच्या दारापर्यंत.', { over: 'PUNE NATIONAL BANK' }),
  shop('lakhlakhat', 'electronics', 'लखलखाट लाइट्स', 'LAKHLAKHAT LIGHTS', 'acp', 'A', '#1a0a3a', '#ffd21a', '#ff8a3a', 'diya', 'baloo8', 'anton', 'दिवाळी संपली. बिल चालू.', { over: 'BANK OF SAHYADRI' }),
  shop('nalbolt', 'hardware', 'नट-बोल्ट भांडार', 'NUT-BOLT BHANDAR', 'tin', 'A', '#ffd21a', '#1c1c1c', '#a8101c', 'wheel', 'baloo8', 'anton', 'एक स्क्रू ढिला? इथे मिळेल.', { over: 'sneaker', draw: own(nut, 'enamel') }),
  shop('nalpipe', 'hardware', 'पाईप व नळ', 'PIPES & TAPS', 'flex', 'A', '#0a5a8a', '#ffffff', '#9ce0ff', 'waves', 'baloo8', 'anton', 'नळ आमचा. पाणी महापालिकेचं.', { over: 'jutti', draw: own(tap) }),
  shop('tambat', 'hardware', 'तांबट काम', 'TAMBAT · HAND BEATEN', 'wood', 'A', '#2a0e06', '#ffb56a', '#ffd98a', 'pot', 'rozha', 'cinzel', 'ठोक भाव. ठोकून भाव.', { over: 'CAKE JATRA', draw: own(lota('#d2763a', '#5a2408', '#ffd0a0'), 'wood') }),
  shop('palipatela', 'hardware', 'पळी-पातेलं', 'PALI-PATELA · VESSELS', 'tin', 'A', '#f2f6fa', '#0a4f9a', '#c8102e', 'kettle', 'baloo8', 'anton', 'झाकण वेगळं. पैसे वेगळे.', { over: "SONYA'S GYM", draw: own(patela, 'enamel') }),
];
