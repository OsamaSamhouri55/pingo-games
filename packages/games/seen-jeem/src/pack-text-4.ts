// Batch 4: the last text categories. Written for Pingo; `review` = please double-check the fact.
import { M } from "./compact";
import type { Question } from "./kit";

export const TEXT_4: Question[] = [
  // ---- دول وعواصم (countries)
  M("countries", 1, ["ما عاصمة السعودية؟", "What is the capital of Saudi Arabia?"], ["الرياض", "Riyadh"], [["جدة", "Jeddah"], ["الدمام", "Dammam"], ["مكة", "Mecca"]]),
  M("countries", 1, ["ما عاصمة الكويت؟", "What is the capital of Kuwait?"], ["مدينة الكويت", "Kuwait City"], [["الجهراء", "Jahra"], ["حولي", "Hawalli"], ["الأحمدي", "Ahmadi"]]),
  M("countries", 2, ["ما عاصمة تونس؟", "What is the capital of Tunisia?"], ["تونس", "Tunis"], [["صفاقس", "Sfax"], ["سوسة", "Sousse"], ["القيروان", "Kairouan"]]),
  M("countries", 2, ["ما عاصمة سوريا؟", "What is the capital of Syria?"], ["دمشق", "Damascus"], [["حلب", "Aleppo"], ["حمص", "Homs"], ["اللاذقية", "Latakia"]]),
  M("countries", 3, ["ما عاصمة العراق؟", "What is the capital of Iraq?"], ["بغداد", "Baghdad"], [["البصرة", "Basra"], ["الموصل", "Mosul"], ["النجف", "Najaf"]]),
  M("countries", 3, ["ما عاصمة اليمن؟", "What is the capital of Yemen?"], ["صنعاء", "Sanaa"], [["عدن", "Aden"], ["تعز", "Taiz"], ["الحديدة", "Hodeidah"]]),
  M("countries", 4, ["ما عاصمة ليبيا؟", "What is the capital of Libya?"], ["طرابلس", "Tripoli"], [["بنغازي", "Benghazi"], ["سرت", "Sirte"], ["مصراتة", "Misrata"]]),
  M("countries", 4, ["ما عاصمة السودان؟", "What is the capital of Sudan?"], ["الخرطوم", "Khartoum"], [["أم درمان", "Omdurman"], ["بورتسودان", "Port Sudan"], ["الأبيض", "El Obeid"]]),
  M("countries", 5, ["ما عاصمة سلطنة عُمان؟", "What is the capital of Oman?"], ["مسقط", "Muscat"], [["صلالة", "Salalah"], ["صحار", "Sohar"], ["نزوى", "Nizwa"]]),
  M("countries", 5, ["ما عاصمة موريتانيا؟", "What is the capital of Mauritania?"], ["نواكشوط", "Nouakchott"], [["نواذيبو", "Nouadhibou"], ["أطار", "Atar"], ["كيفة", "Kiffa"]]),

  // ---- لغات ولهجات (languages)
  M("languages", 1, ["ما اللغة الرسمية في البرازيل؟", "What is the official language of Brazil?"], ["البرتغالية", "Portuguese"], [["الإسبانية", "Spanish"], ["الإنجليزية", "English"], ["الفرنسية", "French"]]),
  M("languages", 1, ["ما اللغة الرسمية في إيران؟", "What is the official language of Iran?"], ["الفارسية", "Persian"], [["العربية", "Arabic"], ["التركية", "Turkish"], ["الأردية", "Urdu"]]),
  M("languages", 2, ["ما اللغة السائدة في الأرجنتين؟", "What is the main language of Argentina?"], ["الإسبانية", "Spanish"], [["البرتغالية", "Portuguese"], ["الإيطالية", "Italian"], ["الإنجليزية", "English"]]),
  M("languages", 2, ["ما اللهجة العربية الأكثر انتشاراً في الأردن؟", "Which Arabic dialect is most common in Jordan?"], ["الشامية", "Levantine"], [["الخليجية", "Gulf"], ["المغربية", "Maghrebi"], ["الصعيدية", "Upper Egyptian"]]),
  M("languages", 3, ["ما اللغة الرسمية في البرتغال؟", "What is the official language of Portugal?"], ["البرتغالية", "Portuguese"], [["الإسبانية", "Spanish"], ["الكتالونية", "Catalan"], ["الغاليسية", "Galician"]]),
  M("languages", 3, ["ما اللغة الرسمية في ماليزيا؟", "What is the official language of Malaysia?"], ["الماليزية", "Malay"], [["الإندونيسية", "Indonesian"], ["التايلاندية", "Thai"], ["الصينية", "Chinese"]]),
  M("languages", 4, ["ما اللغة الرسمية في أذربيجان؟", "What is the official language of Azerbaijan?"], ["الأذرية", "Azerbaijani"], [["الكازاخية", "Kazakh"], ["التركمانية", "Turkmen"], ["الأرمنية", "Armenian"]]),
  M("languages", 4, ["ما اللغة الرسمية في موزمبيق؟", "What is the official language of Mozambique?"], ["البرتغالية", "Portuguese"], [["الإنجليزية", "English"], ["الفرنسية", "French"], ["الإسبانية", "Spanish"]]),
  M("languages", 5, ["ما اللغة الرسمية في إثيوبيا؟", "What is the official language of Ethiopia?"], ["الأمهرية", "Amharic"], [["السواحيلية", "Swahili"], ["الأوروموية", "Oromo"], ["التيغرينية", "Tigrinya"]], true),
  M("languages", 5, ["ما اللغة الأكثر تحدثاً كلغة أم في العالم؟", "Which language has the most native speakers in the world?"], ["الصينية (الماندرين)", "Mandarin Chinese"], [["الإنجليزية", "English"], ["الإسبانية", "Spanish"], ["الهندية", "Hindi"]], true),

  // ---- ألغاز (riddles)
  M("riddles", 1, ["ما الشيء الذي له رقبة ولا رأس له؟", "What has a neck but no head?"], ["القنينة", "A bottle"], [["الزرافة", "A giraffe"], ["الكأس", "A glass"], ["البطة", "A duck"]]),
  M("riddles", 1, ["ما الشيء الذي كلما زاد نقص؟", "What gets smaller the more you add to it?"], ["العمر", "Age"], [["الظل", "A shadow"], ["الشمعة", "A candle"], ["الثلج", "Snow"]]),
  M("riddles", 2, ["ما الشيء الذي له أيدٍ ولا يصفق؟", "What has hands but cannot clap?"], ["الساعة", "A clock"], [["الشجرة", "A tree"], ["الدمية", "A doll"], ["المكتب", "A desk"]]),
  M("riddles", 2, ["ما الشيء الذي تراه بعينيك ولا تلمسه؟", "What can you see but never touch?"], ["الهواء", "Air"], [["الماء", "Water"], ["الصوت", "Sound"], ["الدخان", "Smoke"]]),
  M("riddles", 3, ["ما الشيء الذي يحترق ولا ينطفئ؟", "What burns but never goes out?"], ["الشمس", "The sun"], [["القمر", "The moon"], ["المصباح", "A lamp"], ["النار", "Fire"]]),
  M("riddles", 3, ["ما الشيء الذي يملك مدناً ولا يسكنها؟", "What has cities but no people live in them?"], ["الخريطة", "A map"], [["الطيار", "A pilot"], ["المدير", "A manager"], ["الكتاب", "A book"]]),
  M("riddles", 4, ["ما الشيء الذي يتكلم كل اللغات؟", "What speaks every language?"], ["المترجم", "A translator"], [["الكتاب", "A book"], ["الراديو", "A radio"], ["الهاتف", "A phone"]], true),
  M("riddles", 4, ["ما الشيء الذي يكون في الماء ولا يبتل؟", "What is in the water but never gets wet?"], ["الظل", "A shadow"], [["الحوت", "A whale"], ["الصخرة", "A rock"], ["السمكة", "A fish"]]),
  M("riddles", 5, ["ما الشيء الذي إن جاء أضاء وإن ذهب أظلم؟", "What lights up when it arrives and goes dark when it leaves?"], ["الكهرباء", "Electricity"], [["الهواء", "Air"], ["الماء", "Water"], ["الكتاب", "A book"]], true),
  M("riddles", 5, ["ما الشيء الذي له عين ولا يرى؟", "What has an eye but cannot see?"], ["الإبرة", "A needle"], [["المصباح", "A lamp"], ["الكاميرا", "A camera"], ["الطبيب", "A doctor"]]),

  // ---- أمثال وألغاز (proverbs-riddles)
  M("proverbs-riddles", 1, ["أكمل المثل: «الصيف ضيّعت…»", "Complete the saying: «You missed the summer…»"], ["اللبن", "the milk"], [["الماء", "the water"], ["الشمس", "the sun"], ["الكتاب", "the book"]]),
  M("proverbs-riddles", 1, ["أكمل المثل: «من جدّ وجد، ومن زرع…»", "Complete the saying: «Whoever works hard finds, and whoever plants…»"], ["حصد", "harvests"], [["أكل", "eats"], ["سقى", "waters"], ["باع", "sells"]]),
  M("proverbs-riddles", 2, ["أكمل المثل: «على قد لحافك…»", "Complete the saying: «Stretch your legs according to…»"], ["مدّ رجليك", "stretch your legs"], [["ارفع رأسك", "raise your head"], ["اشتر ثوبك", "buy a robe"], ["نام", "sleep"]]),
  M("proverbs-riddles", 2, ["أكمل المثل: «العين بصيرة و…»", "Complete the saying: «The eye sees, but the…»"], ["اليد قصيرة", "hand is short"], [["الرجل طويلة", "leg is long"], ["القلب كبير", "heart is big"], ["العين مكسورة", "eye is broken"]], true),
  M("proverbs-riddles", 3, ["أكمل المثل: «العلم في الصغر كالنقش على…»", "Complete the saying: «Learning in youth is like carving on…»"], ["الحجر", "stone"], [["الماء", "water"], ["الرمل", "sand"], ["الخشب", "wood"]]),
  M("proverbs-riddles", 3, ["أكمل المثل: «الحاجة أم…»", "Complete the saying: «Necessity is the mother of…»"], ["الاختراع", "invention"], [["الكسل", "laziness"], ["الشطارة", "cleverness"], ["الفقر", "poverty"]]),
  M("proverbs-riddles", 4, ["ما الشيء الذي كلما أخذت منه كبر؟", "What gets bigger the more you take from it?"], ["الحفرة", "A hole"], [["الشمس", "The sun"], ["الظل", "A shadow"], ["الكلام", "Speech"]]),
  M("proverbs-riddles", 4, ["ما الشيء الذي له أسنان ولا يعض؟", "What has teeth but cannot bite?"], ["المشط", "A comb"], [["المنشار", "A saw"], ["المفتاح", "A key"], ["القلم", "A pen"]]),
  M("proverbs-riddles", 5, ["ما الشيء الذي يمشي ولا يجري؟", "What walks but never runs?"], ["الساعة", "A clock"], [["النهر", "A river"], ["الغيمة", "A cloud"], ["السيارة", "A car"]]),
  M("proverbs-riddles", 5, ["ما الشيء الذي يكتب ولا يقرأ؟", "What writes but cannot read?"], ["القلم", "A pen"], [["الكتاب", "A book"], ["الحاسوب", "A computer"], ["المعلم", "A teacher"]], true),

  // ---- قصة فيلم عربي (arab-film): facts only, no plots quoted
  M("arab-film", 1, ["من بطل فيلم «اللمبي»؟", "Who starred in the film «El Lambi»?"], ["محمد سعد", "Mohamed Saad"], [["محمد هنيدي", "Mohamed Henedy"], ["أحمد حلمي", "Ahmed Helmy"], ["عادل إمام", "Adel Emam"]], true),
  M("arab-film", 1, ["من بطل فيلم «صعيدي في الجامعة الأمريكية»؟", "Who starred in «A Sa'idi at the American University»?"], ["محمد هنيدي", "Mohamed Henedy"], [["محمد سعد", "Mohamed Saad"], ["أحمد حلمي", "Ahmed Helmy"], ["عادل إمام", "Adel Emam"]], true),
  M("arab-film", 2, ["من بطل فيلم «العيال كبرت»؟", "Who starred in «The Kids Grew Up»?"], ["عادل إمام", "Adel Emam"], [["محمود عبد العزيز", "Mahmoud Abdel Aziz"], ["أحمد زكي", "Ahmed Zaki"], ["نور الشريف", "Nour El-Sherif"]], true),
  M("arab-film", 2, ["من مخرج فيلم «الزوجة الثانية» (1967)؟", "Who directed «The Second Wife» (1967)?"], ["صلاح أبو سيف", "Salah Abu Seif"], [["يوسف شاهين", "Youssef Chahine"], ["حسام الدين مصطفى", "Hossam El-Din Mostafa"], ["محمد خان", "Mohamed Khan"]], true),
  M("arab-film", 3, ["من مخرج فيلم «المومياء» (1969)؟", "Who directed «The Mummy» (1969)?"], ["شادي عبد السلام", "Shadi Abdel Salam"], [["يوسف شاهين", "Youssef Chahine"], ["صلاح أبو سيف", "Salah Abu Seif"], ["توفيق صالح", "Tawfik Saleh"]], true),
  M("arab-film", 3, ["من مؤلف رواية «الحرافيش» التي تحولت إلى مسلسل؟", "Who wrote the novel «Harafish», adapted into a TV series?"], ["نجيب محفوظ", "Naguib Mahfouz"], [["توفيق الحكيم", "Tawfiq al-Hakim"], ["يوسف إدريس", "Youssef Idris"], ["طه حسين", "Taha Hussein"]], true),
  M("arab-film", 4, ["من مخرج فيلم «الأرض» (1970)؟", "Who directed «The Land» (1970)?"], ["يوسف شاهين", "Youssef Chahine"], [["كمال الشيخ", "Kamal El Sheikh"], ["صلاح أبو سيف", "Salah Abu Seif"], ["حسين كمال", "Hussein Kamal"]], true),
  M("arab-film", 4, ["من بطل فيلم «البيه البواب»؟", "Who starred in «The Doorman Gentleman»?"], ["عادل إمام", "Adel Emam"], [["أحمد زكي", "Ahmed Zaki"], ["فؤاد المهندس", "Fouad El-Mohandes"], ["محمود ياسين", "Mahmoud Yassin"]], true),
  M("arab-film", 5, ["في أي عام عُرض فيلم «المومياء»؟", "In which year was «The Mummy» released?"], ["1969", "1969"], [["1960", "1960"], ["1975", "1975"], ["1980", "1980"]], true),
  M("arab-film", 5, ["من مؤلف رواية «الحرافيش» التي تحولت إلى مسلسل؟", "Who wrote «Harafish»?"], ["نجيب محفوظ", "Naguib Mahfouz"], [["طه حسين", "Taha Hussein"], ["يوسف إدريس", "Youssef Idris"], ["إحسان عبد القدوس", "Ihsan Abdel Quddous"]], true),

  // ---- كأس العالم ٢٠٢٦ (wc2026)
  M("wc2026", 1, ["في أي دول سيُقام كأس العالم 2026؟", "Which countries will host the 2026 World Cup?"], ["الولايات المتحدة وكندا والمكسيك", "USA, Canada and Mexico"], [["البرازيل والأرجنتين", "Brazil and Argentina"], ["قطر", "Qatar"], ["إنجلترا", "England"]]),
  M("wc2026", 1, ["كم دولة تستضيف كأس العالم 2026 معاً؟", "How many countries are hosting the 2026 World Cup together?"], ["3", "3"], [["2", "2"], ["4", "4"], ["5", "5"]]),
  M("wc2026", 2, ["كم منتخباً سيشارك في كأس العالم 2026؟", "How many teams will play in the 2026 World Cup?"], ["48", "48"], [["32", "32"], ["24", "24"], ["40", "40"]]),
  M("wc2026", 2, ["في أي شهر تقريباً تُقام كأس العالم 2026؟", "Roughly which months is the 2026 World Cup played in?"], ["يونيو ويوليو", "June and July"], [["يناير وفبراير", "January and February"], ["أكتوبر ونوفمبر", "October and November"], ["ديسمبر ويناير", "December and January"]], true),
  M("wc2026", 3, ["كم ملعباً سيستضيف مباريات كأس العالم 2026؟", "How many stadiums will host 2026 World Cup matches?"], ["16", "16"], [["12", "12"], ["20", "20"], ["8", "8"]], true),
  M("wc2026", 3, ["أي مدينة كندية ستستضيف مباريات كأس العالم 2026؟", "Which Canadian city will host 2026 World Cup matches?"], ["تورنتو", "Toronto"], [["كالجاري", "Calgary"], ["مونتريال", "Montreal"], ["فانكوفر", "Vancouver"]], true),
  M("wc2026", 4, ["أي مدينة مكسيكية ستستضيف افتتاح كأس العالم 2026؟", "Which Mexican city will host the 2026 opening match?"], ["مدينة المكسيك", "Mexico City"], [["غوادالاخارا", "Guadalajara"], ["مونتيري", "Monterrey"], ["كانكون", "Cancún"]], true),
  M("wc2026", 4, ["كم مرة شاركت الأردن في كأس العالم قبل 2026؟", "How many times had Jordan played in the World Cup before 2026?"], ["0", "0"], [["1", "1"], ["2", "2"], ["3", "3"]], true),
  M("wc2026", 5, ["ما أول كأس عالم تُقام بثلاث دول مستضيفة؟", "Which World Cup is the first to have three host nations?"], ["2026", "2026"], [["2002", "2002"], ["1994", "1994"], ["2014", "2014"]], true),
  M("wc2026", 5, ["كم منتخباً آسيوياً سيشارك في كأس العالم 2026؟", "How many Asian teams will play in the 2026 World Cup?"], ["9", "9"], [["6", "6"], ["8", "8"], ["10", "10"]], true),

  // ---- كباتن كأس العالم (wc-captains)
  M("wc-captains", 1, ["من كان كابتن البرازيل في كأس العالم 2002؟", "Who captained Brazil at the 2002 World Cup?"], ["كافو", "Cafu"], [["رونالدو البرازيلي", "Ronaldo"], ["روبيرتو كارلوس", "Roberto Carlos"], ["ريفالدو", "Rivaldo"]], true),
  M("wc-captains", 1, ["من كان كابتن الأرجنتين في كأس العالم 2022؟", "Who captained Argentina at the 2022 World Cup?"], ["ليونيل ميسي", "Lionel Messi"], [["أغويرو", "Agüero"], ["دي ماريا", "Di María"], ["ديبالا", "Dybala"]], true),
  M("wc-captains", 2, ["من كان كابتن فرنسا في كأس العالم 2018؟", "Who captained France at the 2018 World Cup?"], ["هوغو لوريس", "Hugo Lloris"], [["رافائيل فاران", "Raphaël Varane"], ["بول بوغبا", "Paul Pogba"], ["كيليان مبابي", "Kylian Mbappé"]], true),
  M("wc-captains", 2, ["من كان كابتن ألمانيا في كأس العالم 2014؟", "Who captained Germany at the 2014 World Cup?"], ["فيليب لام", "Philipp Lahm"], [["بيرتي فوغتس", "Bertie Vogts"], ["توماس مولر", "Thomas Müller"], ["مانويل نوير", "Manuel Neuer"]], true),
  M("wc-captains", 3, ["من كان كابتن إنجلترا في كأس العالم 2006؟", "Who captained England at the 2006 World Cup?"], ["ديفيد بيكهام", "David Beckham"], [["ستيفن جيرارد", "Steven Gerrard"], ["فرانك لامبارد", "Frank Lampard"], ["جون تيري", "John Terry"]], true),
  M("wc-captains", 3, ["من كان كابتن إيطاليا في كأس العالم 2006؟", "Who captained Italy at the 2006 World Cup?"], ["فابيو كانافارو", "Fabio Cannavaro"], [["فرانشيسكو توتي", "Francesco Totti"], ["جانلويجي بوفون", "Gianluigi Buffon"], ["أليساندرو نيستا", "Alessandro Nesta"]], true),
  M("wc-captains", 4, ["من كان كابتن إسبانيا في كأس العالم 2010؟", "Who captained Spain at the 2010 World Cup?"], ["إيكر كاسياس", "Iker Casillas"], [["سيرجيو بوسكيتس", "Sergio Busquets"], ["شافي", "Xavi"], ["جيرار بيكيه", "Gerard Piqué"]], true),
  M("wc-captains", 4, ["من كان كابتن الأوروغواي في كأس العالم 2010؟", "Who captained Uruguay at the 2010 World Cup?"], ["دييغو لوغانو", "Diego Lugano"], [["لويس سواريز", "Luis Suárez"], ["دييغو فورلان", "Diego Forlán"], ["إدينسون كافاني", "Edinson Cavani"]], true),
  M("wc-captains", 5, ["من كان كابتن البرتغال في كأس العالم 2006؟", "Who captained Portugal at the 2006 World Cup?"], ["لويس فيغو", "Luís Figo"], [["ريكاردو كاريسو", "Ricardo Carvalho"], ["بيتو", "Pepe"], ["كوستينيا", "Costinha"]], true),
  M("wc-captains", 5, ["من كان كابتن المغرب في كأس العالم 2022؟", "Who captained Morocco at the 2022 World Cup?"], ["رومان سايس", "Romain Saïss"], [["أشرف حكيمي", "Achraf Hakimi"], ["يحيى عطية الله", "Yahya Attiyat Allah"], ["حكيم زياش", "Hakim Ziyech"]], true),

  // ---- خمن الأسماء الأولى (player-names)
  M("player-names", 1, ["ما الاسم الأول للاعب ليونيل ميسي؟", "What is Lionel Messi's first name?"], ["ليونيل", "Lionel"], [["كريستيان", "Cristian"], ["نيمار", "Neymar"], ["كيليان", "Kylian"]]),
  M("player-names", 1, ["ما الاسم الأول لكريستيانو رونالدو؟", "What is Cristiano Ronaldo's first name?"], ["كريستيانو", "Cristiano"], [["جوناثان", "Jonathan"], ["ريكاردو", "Ricardo"], ["فابيو", "Fabio"]]),
  M("player-names", 2, ["ما الاسم الأول للاعب زين الدين زيدان؟", "What is Zidane's first name?"], ["زين الدين", "Zinedine"], [["زياد", "Ziad"], ["زكريا", "Zakaria"], ["زيدون", "Zaidoun"]], true),
  M("player-names", 2, ["ما الاسم الأول للاعب كيليان مبابي؟", "What is Kylian Mbappé's first name?"], ["كيليان", "Kylian"], [["كريستوفر", "Christopher"], ["كيفن", "Kevin"], ["كالفين", "Calvin"]]),
  M("player-names", 3, ["ما الاسم الأول للاعب أندريس إنييستا؟", "What is Iniesta's first name?"], ["أندريس", "Andrés"], [["أنتونيو", "Antonio"], ["خورخي", "Jorge"], ["دافيد", "David"]], true),
  M("player-names", 3, ["ما الاسم الأول للاعب كيفن دي بروين؟", "What is Kevin De Bruyne's first name?"], ["كيفن", "Kevin"], [["كريستيان", "Christian"], ["كايل", "Kyle"], ["كارل", "Karl"]]),
  M("player-names", 4, ["ما الاسم الأول للاعب إيرلينغ هالاند؟", "What is Erling Haaland's first name?"], ["إيرلينغ", "Erling"], [["إيريك", "Eric"], ["إيلي", "Elie"], ["إيدين", "Eden"]], true),
  M("player-names", 4, ["ما الاسم الأول للاعب روبرت ليفاندوفسكي؟", "What is Robert Lewandowski's first name?"], ["روبرت", "Robert"], [["روبن", "Ruben"], ["رافائيل", "Rafael"], ["رامون", "Ramón"]], true),
  M("player-names", 5, ["ما الاسم الأول للاعب توني كروس؟", "What is Toni Kroos's first name?"], ["توني", "Toni"], [["توماس", "Thomas"], ["تيمو", "Timo"], ["تيم", "Tim"]], true),
  M("player-names", 5, ["ما الاسم الأول للاعب ماركو رويس؟", "What is Marco Reus's first name?"], ["ماركو", "Marco"], [["ماريو", "Mario"], ["لوكاس", "Lukas"], ["كيفن", "Kevin"]], true),

  // ---- حروف إنجليزية (english-letters): general knowledge in English
  M("english-letters", 1, ["What is the capital of Italy?", "What is the capital of Italy?"], ["Rome", "Rome"], [["Milan", "Milan"], ["Naples", "Naples"], ["Florence", "Florence"]]),
  M("english-letters", 1, ["How many continents are there?", "How many continents are there?"], ["7", "7"], [["5", "5"], ["6", "6"], ["8", "8"]]),
  M("english-letters", 2, ["Which planet is known as the Red Planet?", "Which planet is known as the Red Planet?"], ["Mars", "Mars"], [["Venus", "Venus"], ["Jupiter", "Jupiter"], ["Saturn", "Saturn"]]),
  M("english-letters", 2, ["What is the largest mammal?", "What is the largest mammal?"], ["Blue whale", "Blue whale"], [["Elephant", "Elephant"], ["Giraffe", "Giraffe"], ["Polar bear", "Polar bear"]]),
  M("english-letters", 3, ["Who wrote 'Pride and Prejudice'?", "Who wrote 'Pride and Prejudice'?"], ["Jane Austen", "Jane Austen"], [["Charles Dickens", "Charles Dickens"], ["Mark Twain", "Mark Twain"], ["Emily Brontë", "Emily Brontë"]]),
  M("english-letters", 3, ["What is the currency of the UK?", "What is the currency of the UK?"], ["Pound sterling", "Pound sterling"], [["Euro", "Euro"], ["Dollar", "Dollar"], ["Franc", "Franc"]]),
  M("english-letters", 4, ["Which element has the symbol Fe?", "Which element has the symbol Fe?"], ["Iron", "Iron"], [["Silver", "Silver"], ["Fluorine", "Fluorine"], ["Phosphorus", "Phosphorus"]]),
  M("english-letters", 4, ["What is the hardest natural substance?", "What is the hardest natural substance?"], ["Diamond", "Diamond"], [["Iron", "Iron"], ["Quartz", "Quartz"], ["Granite", "Granite"]]),
  M("english-letters", 5, ["What is the smallest country in the world?", "What is the smallest country in the world?"], ["Vatican City", "Vatican City"], [["Monaco", "Monaco"], ["San Marino", "San Marino"], ["Liechtenstein", "Liechtenstein"]]),
  M("english-letters", 5, ["Who painted 'The Starry Night'?", "Who painted 'The Starry Night'?"], ["Vincent van Gogh", "Vincent van Gogh"], [["Pablo Picasso", "Pablo Picasso"], ["Salvador Dalí", "Salvador Dalí"], ["Claude Monet", "Claude Monet"]]),
];
