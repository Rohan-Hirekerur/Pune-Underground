// Shop boards that only Shivajinagar has, painted onto public/areas/shivajinagar/signs.webp: node tools/build-signs.mjs signs --area=shivajinagar
// `over` is the board whose place it takes: twins of shops that stand in Deccan and have no business here.
import { shop } from '../../tools/city/street.mjs';
import { BOARDS as KOTHRUD } from '../kothrud/boards.mjs';
import { BOARDS as KARVE } from '../karve-road/boards.mjs';
const from = (list, id, over, o) => ({ ...list.find((b) => b.id === id), over, ...o });
// A place of worship carries its real name and no joke. The general board is a Ganpati mandir.
const mandir = (id, mr, en, of, over, [on, bg, fg, hi, logo] = ['marble', '#f7f1e4', '#8a2b1a', '#8a6a1a', 'diya']) =>
  shop(id, 'temple', mr, en, on, 'F', bg, fg, hi, logo, 'rozha', 'cinzel', '', { of, over });
// Letters that light up drown in their own glow at night, so names are painted, outlined or golden here.
export const BOARDS = [
  // --- where people eat
  // Sampurn Satvik Misal. सात्विक: pure and mild, which a misal is not. सात्विक संताप is righteous anger.
  shop('santap', 'misal', 'सात्विक संताप मिसळ', 'SATVIK SANTAP MISAL', 'flex', 'A', '#f7b500', '#8a0a0a', '#0a5a3a', 'chilli', 'baloo8', 'anton', 'कांदा नाही. राग आहे.', { of: /Satvik Misal/i, over: 'CAFE FOODLUCK', edge: '#ffffff' }),
  // Maharaja Wada
  shop('maharajvada', 'fastfood', 'महाराज, वडा!', 'MAHARAJ, VADA!', 'flex', 'A', '#c8102e', '#ffe14d', '#ffffff', 'vada', 'baloo8', 'anton', 'महाराज म्हणतो. तरी रांगेत या.', { of: /^Maharaja Wada/i, over: 'VAISHAKHI', edge: '#4a0008' }),
  // Dragon Cafe and Dragon Chinese. ड्रॅगन, and "drag on".
  shop('dragun', 'fastfood', 'ड्रॅगन आला रे', 'DRAG-ON CHINESE', 'flex', 'A', '#1c0508', '#ffd21a', '#ff4a3a', 'noodle', 'yatra', 'right', 'आग तोंडातून. ग्राहकाच्या.', { of: /^Dragon/i, over: 'ROOPERI', edge: '#5a0a00' }),
  // Poona Food Truck
  shop('foodtrak', 'fastfood', 'फूड ट्रक · जागेवरच', 'PARKED FOOD TRUCK', 'tin', 'A', '#0a7a8a', '#ffffff', '#ffe14d', 'bus', 'baloo8', 'fredoka', 'ट्रक आहे. जात कुठेच नाही.', { of: /^Poona Food Truck/i, over: 'IDLISHWAR', edge: '#04333a' }),
  // IDC Anna
  shop('annaetc', 'udupi', 'अण्णा वगैरे', 'ANNA ETC. · SOUTH INDIAN', 'tin', 'A', '#0a5a3a', '#fff3c4', '#ffd21a', 'coin', 'mukta8', 'mont8', 'सांबार परत मिळेल. चमचा परत द्या.', { of: /^IDC/i, over: 'ambapoli' }),
  // Red Moon Cafe. चतुर्थी: on that evening everybody waits for the moon before eating.
  shop('lalchandra', 'cafe', 'लाल चंद्र कॅफे', 'LAAL CHANDRA CAFE', 'wood', 'A', '#3a0a10', '#ffd98a', '#ffffff', 'moon', 'yatra', 'play', 'चंद्र उगवला. ऑर्डर करा.', { of: /^Red Moon/i, over: 'thirdbell' }),
  // Iceberg
  shop('himnag', 'icecream', 'हिमनगाचं टोक', 'TIP OF THE HIMNAG', 'flex', 'A', '#1a8ac0', '#ffffff', '#d8f4ff', 'kulfi', 'baloo8', 'fredoka', 'दिसतं ते टोक. बिल खाली आहे.', { of: /^Iceberg/i, over: 'NAISARGIK', edge: '#04304a' }),
  // Leela's Restaurant. लीला: the play of the gods, and of cooks.
  shop('leelaagadh', 'restaurant', 'अगाध लीला', "AGAADH LEELA'S", 'wood', 'A', '#4a0d3a', '#ffe08a', '#ffffff', 'handi', 'rozha', 'play', 'भाजीत काय आहे, कोणीच विचारलं नाही.', { of: /^Leela's/i, over: 'lajjat' }),
  // Soul Kitch. किचकिच: nagging.
  shop('soulkitch', 'restaurant', 'सोल किचकिच', 'SOUL KITCHKITCH', 'acp', 'A', '#20242c', '#ffb56a', '#ffffff', 'plate', 'baloo8', 'mont8', 'आत्म्याला शांती. किचनमध्ये नाही.', { of: /^Soul Kitch/i, over: 'yena' }),
  // Ishaan Pure Veg. ईशान्य: the north-east.
  shop('ishanya', 'restaurant', 'ईशान्य प्युअर व्हेज', 'ISHANYA PURE VEG', 'tin', 'A', '#0d6a2a', '#ffffff', '#ffe14d', 'leaf', 'mukta8', 'mont8', 'वायव्येला वळा. तिथेच आहे.', { of: /^Isha+n Pure/i, over: 'surali' }),
  // Tandoor Point. तंद्री: a daydream.
  shop('tandri', 'restaurant', 'तंद्री पॉइंट', 'TANDRI POINT', 'flex', 'A', '#8a1a00', '#ffe14d', '#ffffff', 'fire', 'yatra', 'anton', 'तंद्री लागली की रोटी येते.', { of: /^Tandoor Point/i, over: 'vrindavan', edge: '#3a0800' }),
  // Katraj dairy. कात्रजचा घाट दाखवणे: to lead somebody up the garden path.
  shop('ghat', 'sweets', 'घाट दाखवा डेअरी', 'GHAT DAKHAVA DAIRY', 'flex', 'A', '#0a4f9a', '#ffffff', '#ffe14d', 'glass', 'baloo8', 'mont8', 'दूध खरं. घाट तेवढा दाखवतो.', { of: /^Katraj/i, over: 'chahahouse', edge: '#04264a' }),
  // --- something sweet
  // Monginis. मोगरा is jasmine.
  shop('mogrinis', 'bakery', 'मोगरीणीज', "MOGRINI'S CAKES", 'flex', 'A', '#d8102a', '#ffffff', '#ffe14d', 'cake', 'baloo8', 'fredoka', 'नाव लिहून मिळेल. वय नाही.', { of: /^Monginis/i, over: 'SUPREME KOPRA', edge: '#5a0410' }),
  // WS Bakers. डब्ल्यू.एस. could be anything.
  shop('doubleyes', 'bakery', 'डबल येस बेकर्स', 'DOUBLE YES BAKERS', 'acp', 'A', '#3a1a0a', '#ffe08a', '#ffffff', 'bread', 'baloo8', 'mont8', 'केक हवा? हो. अजून? हो.', { of: /^WS Bakers/i, over: 'JUMBO RAJA' }),
  // --- clothes, machines and a cinema
  // Pantaloons. पाटलोण is what grandfather called his trousers.
  shop('patlon', 'clothes', 'पाटलोण', 'PATLOONS', 'acp', 'A', '#0a6a5a', '#ffffff', '#d8f4c0', 'jeans', 'hind7', 'mont8', 'आजोबांचा शब्द. नातवाचं माप.', { of: /^Pantaloons/i, over: 'JAMBHUL' }),
  // Vijay Sales. विजय is victory.
  shop('vijayotsav', 'electronics', 'विजयोत्सव सेल', 'VIJAYOTSAV SALE', 'flex', 'A', '#d8102a', '#ffffff', '#ffe14d', 'bell', 'baloo8', 'anton', 'टीव्ही जिंकलात. रिमोट बायकोकडे.', { of: /^Vijay Sales/i, over: 'BHARVASA DIGITAL', edge: '#5a0410' }),
  // E-Square.
  shop('csquare', 'cinema', 'सी-स्क्वेअर मल्टिप्लेक्स', 'C-SQUARE MULTIPLEX', 'acp', 'A', '#1a0a2a', '#ff5a4a', '#ffd21a', 'film', 'mukta8', 'right', 'तिकीट स्वस्त. पॉपकॉर्न हप्त्यावर.', { of: /^E-?Square Multi/i, over: 'MADHYANTAR TALKIES' }),
  // Cyclogist Bike Hub
  shop('cyclotajna', 'bikes', 'सायकलतज्ज्ञ', 'DR. CYCLE · SPECIALIST', 'tin', 'A', '#f6d21c', '#1c1a17', '#c8102e', 'wheel', 'mukta8', 'mont8', 'आजार चाकात आहे. चालकात नाही.', { of: /^Cyclogist/i, over: 'pasara' }),
  // Primes & Zooms, which lends out lenses
  shop('zoomzoom', 'copy', 'झूम बराबर झूम', 'ZOOM BARABAR · LENS ON RENT', 'tin', 'A', '#16181c', '#ffffff', '#ffd21a', 'camera', 'baloo8', 'mont8', 'लेन्स परत करा. फोटो ठेवा.', { of: /^Primes/i, over: 'pairadise' }),
  // --- the court and its surroundings
  from(KARVE, 'mylord', 'khabar'),
  shop('notary', 'office', 'नोटरी · प्रतिज्ञापत्र', 'NOTARY · AFFIDAVITS', 'tin', 'A', '#f2ecd8', '#7a0d1e', '#123a6b', 'pen', 'mukta8', 'play', 'खरं सांगेन. खोटं फीमध्ये नाही.', { over: 'merarakesh', edge: '#ffffff' }),
  shop('tarikh', 'tea', 'तारीख पे तारीख चहा', 'NEXT DATE TEA HOUSE', 'wood', 'A', '#2a1408', '#ffe08a', '#ffffff', 'cup', 'yatra', 'play', 'चहा आज. निकाल पुढच्या तारखेला.', { over: 'royaltea' }),
  shop('kalakot', 'clothes', 'काळा कोट भांडार', 'BLACK COAT STORES', 'tin', 'A', '#16181c', '#ffffff', '#c9a040', 'crest', 'hind7', 'cinzel', 'उन्हाळ्यातही काळाच.', { over: 'Anna Solly' }),
  shop('stampvendor', 'office', 'मुद्रांक विक्रेता', 'STAMP VENDOR', 'tin', 'C', '#0a5a3a', '#ffffff', '#ffe14d', '', 'mukta8', 'mont8', 'सुट्टे आणा. मुहूर्त आणू नका.', { over: 'timesofpune' }),
  // --- the university, the farm college, the offices and the station
  shop('thesis', 'copy', 'प्रबंध छपाई', 'THESIS PRINTING · BINDING', 'tin', 'A', '#123a6b', '#ffe9b8', '#ffffff', 'printer', 'hind7', 'play', 'सात वर्षं तुमची. सात मिनिटं आमची.', { over: 'pwd' }),
  shop('biyane', 'grocery', 'बी-बियाणे आणि खते', 'SEEDS & SAPLINGS', 'flex', 'A', '#2a7a1a', '#ffffff', '#ffe14d', 'tree', 'baloo8', 'anton', 'पेरलं तर उगवेल. गॅलरीत पण.', { over: 'khurchi', edge: '#0a3004' }),
  shop('laptop', 'electronics', 'लॅपटॉप वैद्य', 'LAPTOP VAIDYA', 'tin', 'A', '#0a3a6a', '#ffffff', '#7ae0ff', 'phone', 'mukta8', 'mont8', 'बंद करून चालू केलात का?', { over: 'sleep' }),
  shop('wfh', 'cafe', 'घरून काम कॅफे', 'WORK FROM HOME CAFE', 'acp', 'A', '#f2ecd8', '#3a2414', '#0a6a5a', 'cup', 'baloo8', 'mont8', 'मीटिंग चालू आहे. कप हळू ठेवा.', { over: 'coffeemh' }),
  shop('metrosandwich', 'fastfood', 'पुढील स्थानक: सँडविच', 'NEXT STATION: SANDWICH', 'tin', 'A', '#5a2a8a', '#ffffff', '#ffe14d', 'sandwich', 'mukta8', 'mont8', 'दरवाजे उजवीकडे उघडतील.', { over: 'ushna' }),
  shop('fruit', 'juice', 'पेशंटसाठी फळं', 'FRUIT FOR THE PATIENT', 'flex', 'A', '#e8590c', '#ffffff', '#ffe14d', 'orange', 'baloo8', 'anton', 'भेटायला चाललात? रिकाम्या हाताने?', { over: 'tapri', edge: '#5a1a00' }),
  shop('lodge', 'hotel', 'स्टँडजवळचं लॉज', 'LODGE NEAR THE STAND', 'tin', 'A', '#1c2b3a', '#ffe14d', '#ffffff', 'key', 'yatra', 'play', 'गाडी चुकली? खोली आहे.', { over: 'mforwoman' }),
  shop('garva', 'hotel', 'हॉटेल गर्व', 'HOTEL GARVA', 'wood', 'A', '#1a1a2a', '#f0cf82', '#ffffff', 'crown', 'rozha', 'cinzel', 'गर्व आहे. लिफ्ट पण आहे.', { of: /^The Pride|^Pride$/i, over: 'smallforall' }),
  // --- good boards from next door
  from(KOTHRUD, 'badbad', 'HO BANK'),
  from(KOTHRUD, 'amulya', 'SHIVLAHAR PURE VEG'),
  from(KOTHRUD, 'karto', 'jpg'),
  from(KOTHRUD, 'shamsang', 'LOUIS PHADKE'),
  from(KOTHRUD, 'bolto', 'SAMAAN NITE'),
  from(KARVE, 'agnishaman', 'EASTSIDE'),
  from(KARVE, 'mananiya', 'trial'),
  from(KARVE, 'jilebi', 'dhagal'),
  // --- well-known shops, in the colours of their boards
  // Toyota
  shop('toyotta', 'bikes', 'टोयटा-टोयटा', 'TOY-OTTA', 'acp', 'A', '#ffffff', '#d8101c', '#3a3a3a', 'wheel', 'baloo8', 'anton', 'टेस्ट ड्राइव्ह पौड फाट्यापर्यंतच.', { of: /Toyota/i, over: 'onion' }),
  // Hyundai
  shop('hurryundai', 'bikes', 'हुंदाई-घाई', 'HURRYUNDAI', 'acp', 'A', '#0b2f6b', '#ffffff', '#9cc4f0', 'spark', 'baloo8', 'anton', 'घाई आहे? वेटिंग चार महिने.', { of: /^Hyundai/i, over: 'indapur' }),
  // Bharat Petroleum
  shop('petrolone', 'office', 'भारत पेट्रोलोन', 'BHARAT PETROLONE', 'flex', 'A', '#ffd400', '#0a3a8a', '#0a3a8a', 'coin', 'baloo8', 'anton', 'टाकी फुल्ल. हप्ते बारा.', { of: /^Bharat Petroleum/i, over: 'PAITHANI MAHAL' }),
  // Delhivery
  shop('dillivery', 'office', 'दिल्लीवरी', 'DILLI-VERY LATE', 'acp', 'A', '#16161a', '#ffffff', '#e8202a', 'arrows', 'baloo8', 'anton', 'पार्सल निघालं. दिल्लीतच आहे.', { of: /^Delhivery/i, over: 'shalu' }),
  // Oriflame
  shop('orifame', 'salon', 'ओरिफ्लेम-फेम', 'ORIFAME', 'acp', 'A', '#f6f0e6', '#2a2a2a', '#6a8a3a', 'jasmine', 'baloo8', 'anton', 'प्रसिद्ध. आपल्याच सोसायटीत.', { of: /^Oriflame/i, over: 'centralpeth' }),
  // --- places of worship
  mandir('mhasoba', 'श्री म्हसोबा मंदिर', 'MHASOBA MANDIR', /^Mhasoba/i, "HALDIKUNKU'S", ['tin', '#e8590c', '#ffffff', '#ffe14d', 'bell']),
  mandir('anandmayee', 'श्री आनंदमयी आश्रम', 'MA ANANDMAYEE ASHRAM', /Anandmayee/i, 'Café Coffee Divas'),
  from(KOTHRUD, 'datta', 'BHUYARI MARG', { of: /Datta/i }),
  from(KOTHRUD, 'maruti', 'inktoli', { of: /Maruti|Hanuman/i }),
  mandir('masjid', 'मशीद', 'MASJID', /Masjid|Mosque/i, 'KOMBDI XPRESS', ['marble', '#f2f6ee', '#0a5a3a', '#0a5a3a', '']),
  mandir('church', 'चर्च', 'CHURCH', /Church|Chapel/i, 'CHULIVAR NATION', ['stone', '#3a3430', '#ffe9b8', '#ffffff', '']),
];
