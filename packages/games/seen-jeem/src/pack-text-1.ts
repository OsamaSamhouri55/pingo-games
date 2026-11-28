// Batch 1 of the empty text categories. Written for Pingo; `review` = please double-check the fact.
import { M } from "./compact";
import type { Question } from "./kit";

export const TEXT_1: Question[] = [
  // ---- نحو وإعراب (grammar)
  M("grammar", 1, ["ما إعراب «خالدٌ» في جملة «جاء خالدٌ»؟", "What is the case role of «Khalid» in «Khalid came»?"], ["فاعل", "Subject (fa'il)"], [["مفعول به", "Object"], ["خبر", "Predicate"], ["نعت", "Adjective"]]),
  M("grammar", 1, ["ما نوع «ذهب» في «ذهب الولد»؟", "What type of word is «dhahaba» in «the boy went»?"], ["فعل ماضٍ", "Past verb"], [["فعل مضارع", "Present verb"], ["اسم", "Noun"], ["حرف", "Particle"]]),
  M("grammar", 2, ["ما جمع المؤنث السالم لكلمة «طالب»؟", "What is the feminine sound plural of «student»?"], ["طالبات", "Students (feminine plural)"], [["طلاب", "Students (plural)"], ["طلبة", "Students (collective)"], ["مطالب", "Demands"]]),
  M("grammar", 2, ["ما علامة رفع جمع المذكر السالم؟", "What marks the nominative of the masculine sound plural?"], ["الواو", "The waw"], [["الضمة", "The damma"], ["الألف", "The alif"], ["الياء", "The ya"]]),
  M("grammar", 3, ["ما نوع «إنّ» في الجملة؟", "What is the grammatical type of «inna»?"], ["حرف توكيد ونصب", "Emphasis particle that governs accusative"], [["فعل أمر", "Imperative verb"], ["اسم إشارة", "Demonstrative noun"], ["ظرف", "Adverb of time/place"]]),
  M("grammar", 3, ["ما علامة نصب الفعل المضارع الذي يسبقه «لن»؟", "What marks the accusative of a present verb after «lan»?"], ["الفتحة", "A fatha"], [["الكسرة", "A kasra"], ["السكون", "Sukun"], ["الواو", "The waw"]]),
  M("grammar", 4, ["ما المفعول المطلق في «ضربتُ ضرباً شديداً»؟", "What is the absolute object in «I hit a severe hit»?"], ["ضرباً", "«darban» (a hit)"], [["شديداً", "«shadidan» (severe)"], ["ضربتُ", "«darabtu» (I hit)"], ["التاء", "The ta"]]),
  M("grammar", 4, ["ما نوع «الذي» في «جاء الذي نجح»؟", "What type of word is «alladhi» in «the one who succeeded came»?"], ["اسم موصول", "Relative pronoun"], [["اسم استفهام", "Interrogative"], ["اسم شرط", "Conditional"], ["حرف جر", "Preposition"]]),
  M("grammar", 5, ["ما الحال في «جاء الطالبُ مسرعاً»؟", "What is the circumstantial (hal) in «the student came hurrying»?"], ["مسرعاً", "«musri'an» (hurrying)"], [["الطالب", "The student"], ["جاء", "Came"], ["الفاعل", "The subject"]], true),
  M("grammar", 5, ["ما إعراب «كلاهما» في «كلاهما ناجح»؟", "What is the case role of «kilahuma» in «both of them are successful»?"], ["مبتدأ", "Subject of nominal sentence"], [["خبر", "Predicate"], ["توكيد", "Emphasis"], ["فاعل", "Subject of verb"]], true),

  // ---- سيرة ذاتية (biography)
  M("biography", 1, ["من مخترع المصباح الكهربائي العملي؟", "Who made the practical electric light bulb?"], ["توماس إديسون", "Thomas Edison"], [["ألكسندر بيل", "Alexander Bell"], ["إسحاق نيوتن", "Isaac Newton"], ["غاليليو", "Galileo"]]),
  M("biography", 1, ["من كتب رواية «مئة عام من العزلة»؟", "Who wrote «One Hundred Years of Solitude»?"], ["غابرييل غارسيا ماركيز", "Gabriel García Márquez"], [["ماريو فارغاس يوسا", "Mario Vargas Llosa"], ["خورخي بورخيس", "Jorge Luis Borges"], ["باولو كويلو", "Paulo Coelho"]]),
  M("biography", 2, ["من شارك في تأسيس شركة آبل مع ستيف ووزنياك؟", "Who co-founded Apple with Steve Wozniak?"], ["ستيف جوبز", "Steve Jobs"], [["بيل غيتس", "Bill Gates"], ["جيف بيزوس", "Jeff Bezos"], ["إيلون ماسك", "Elon Musk"]]),
  M("biography", 2, ["من هي أول امرأة تحصل على جائزة نوبل؟", "Who was the first woman to win a Nobel Prize?"], ["ماري كوري", "Marie Curie"], [["أنجيلا ميركل", "Angela Merkel"], ["مارغريت تاتشر", "Margaret Thatcher"], ["جين أوستن", "Jane Austen"]]),
  M("biography", 3, ["من قاد حركة الحقوق المدنية في أمريكا ويُعرف بخطاب «لدي حلم»؟", "Who led the US civil rights movement and gave the «I have a dream» speech?"], ["مارتن لوثر كينغ", "Martin Luther King Jr."], [["مالكوم إكس", "Malcolm X"], ["نيلسون مانديلا", "Nelson Mandela"], ["روزا باركس", "Rosa Parks"]]),
  M("biography", 3, ["من صاحب نظرية النسبية؟", "Who developed the theory of relativity?"], ["ألبرت أينشتاين", "Albert Einstein"], [["نيوتن", "Newton"], ["نيلز بور", "Niels Bohr"], ["ستيفن هوكينغ", "Stephen Hawking"]]),
  M("biography", 4, ["من هو أول إنسان صعد إلى الفضاء؟", "Who was the first human in space?"], ["يوري غاغارين", "Yuri Gagarin"], [["نيل أرمسترونغ", "Neil Armstrong"], ["ألكسي ليونوف", "Alexei Leonov"], ["جون غلين", "John Glenn"]]),
  M("biography", 4, ["من كتب كتاب «الأمير» عن فن الحكم؟", "Who wrote «The Prince» about statecraft?"], ["نيكولو مكيافيلي", "Niccolò Machiavelli"], [["جان جاك روسو", "Jean-Jacques Rousseau"], ["توماس هوبز", "Thomas Hobbes"], ["جون لوك", "John Locke"]]),
  M("biography", 5, ["من هو العالم الذي يُنسب إليه علم الجبر ومعه اسم «الخوارزمي»؟", "Which scholar's name gave us the word «algorithm»?"], ["الخوارزمي", "Al-Khwarizmi"], [["ابن سينا", "Avicenna"], ["ابن الهيثم", "Ibn al-Haytham"], ["الفارابي", "Al-Farabi"]], true),
  M("biography", 5, ["من هي المخترعة التي طوّرت أول برنامج حاسوب معروف في التاريخ؟", "Who wrote what is often called the first computer program?"], ["آدا لوفليس", "Ada Lovelace"], [["غريس هوبر", "Grace Hopper"], ["ماري كوري", "Marie Curie"], ["هيديه لامار", "Hedy Lamarr"]], true),

  // ---- عالم الحيوان (animals)
  M("animals", 1, ["أي حيوان يحمل صغاره في جيب؟", "Which animal carries its young in a pouch?"], ["الكنغر", "Kangaroo"], [["الكوالا", "Koala"], ["الفأر", "Mouse"], ["القنفذ", "Hedgehog"]]),
  M("animals", 1, ["كم رِجلاً للحشرات البالغة؟", "How many legs does an adult insect have?"], ["6", "6"], [["4", "4"], ["8", "8"], ["10", "10"]]),
  M("animals", 2, ["ما الحيوان الذي يُلقّب بملك الغابة؟", "Which animal is called the king of the jungle?"], ["الأسد", "Lion"], [["النمر", "Tiger"], ["الفيل", "Elephant"], ["الدب", "Bear"]]),
  M("animals", 2, ["ما أكبر حيوان على وجه الأرض؟", "What is the largest animal on Earth?"], ["الحوت الأزرق", "Blue whale"], [["الفيل الأفريقي", "African elephant"], ["الزرافة", "Giraffe"], ["الدب القطبي", "Polar bear"]]),
  M("animals", 3, ["ما الحيوان الوحيد الذي يطير ويرضع صغاره من الثدي؟", "Which flying animal nurses its young with milk?"], ["الخفاش", "Bat"], [["العصفور", "Sparrow"], ["النسر", "Eagle"], ["البطريق", "Penguin"]]),
  M("animals", 3, ["أي طائر لا يطير ويعيش في القطب الجنوبي؟", "Which flightless bird lives in the Antarctic?"], ["البطريق", "Penguin"], [["النعامة", "Ostrich"], ["الحمامة", "Pigeon"], ["الببغاء", "Parrot"]]),
  M("animals", 4, ["ما أسرع سمكة في البحر؟", "What is the fastest fish in the sea?"], ["أبو سيف", "Sailfish"], [["القرش الأبيض", "Great white shark"], ["التونة", "Tuna"], ["السلمون", "Salmon"]], true),
  M("animals", 4, ["كم سنة قد تعيش السلحفاة العملاقة تقريباً؟", "About how long can giant tortoises live?"], ["أكثر من 100 سنة", "More than 100 years"], [["20 سنة", "20 years"], ["50 سنة", "50 years"], ["10 سنوات", "10 years"]]),
  M("animals", 5, ["أي حيوان بري له أكبر عين؟", "Which land animal has the largest eye?"], ["النعامة", "Ostrich"], [["الفيل", "Elephant"], ["الزرافة", "Giraffe"], ["الثور", "Bull"]], true),
  M("animals", 5, ["أي حيوان يغيّر لون جلده بحسب المحيط؟", "Which animal changes its skin colour to match its surroundings?"], ["الحرباء", "Chameleon"], [["الضفدع", "Frog"], ["الثعبان", "Snake"], ["السحلية", "Lizard"]]),

  // ---- تطبيقات (apps)
  M("apps", 1, ["ما التطبيق المستخدم لإرسال الرسائل النصية والصوتية؟", "Which app is used for text and voice messages?"], ["واتساب", "WhatsApp"], [["تيك توك", "TikTok"], ["إنستغرام", "Instagram"], ["سناب شات", "Snapchat"]]),
  M("apps", 1, ["ما التطبيق المعروف بالفيديوهات القصيرة الصينية؟", "Which app is known for short videos and comes from China?"], ["تيك توك", "TikTok"], [["فيسبوك", "Facebook"], ["لينكد إن", "LinkedIn"], ["تيليغرام", "Telegram"]]),
  M("apps", 2, ["أي تطبيق يُستخدم لعرض الخرائط والتنقل؟", "Which app shows maps and navigation?"], ["خرائط جوجل", "Google Maps"], [["زوم", "Zoom"], ["نتفليكس", "Netflix"], ["أوبر", "Uber"]]),
  M("apps", 2, ["أي تطبيق يبث الأفلام والمسلسلات باشتراك؟", "Which app streams films and series on subscription?"], ["نتفليكس", "Netflix"], [["زوم", "Zoom"], ["سبوتيفاي", "Spotify"], ["لينكد إن", "LinkedIn"]]),
  M("apps", 3, ["ما تطبيق الموسيقى الشهير الذي يبث الأغاني؟", "Which popular music app streams songs?"], ["سبوتيفاي", "Spotify"], [["تويتر", "Twitter"], ["وورد", "Word"], ["إكسل", "Excel"]]),
  M("apps", 3, ["أي تطبيق يُستخدم للاجتماعات المرئية؟", "Which app is used for video meetings?"], ["زوم", "Zoom"], [["بينترست", "Pinterest"], ["فيفر", "Vevo"], ["سناب شات", "Snapchat"]]),
  M("apps", 4, ["أي تطبيق لتعديل الصور من شركة أدوبي؟", "Which Adobe app edits photos?"], ["فوتوشوب", "Photoshop"], [["كانفا", "Canva"], ["إكسل", "Excel"], ["ليتل", "Lightroom"]], true),
  M("apps", 4, ["ما التطبيق الصيني الشامل للرسائل والدفع والألعاب؟", "Which Chinese app combines messaging, payments and games?"], ["وي تشات", "WeChat"], [["فيسبوك", "Facebook"], ["مسنجر", "Messenger"], ["لاين", "Line"]]),
  M("apps", 5, ["أي تطبيق للتواصل المهني أطلقته مايكروسوفت؟", "Which professional networking app does Microsoft own?"], ["لينكد إن", "LinkedIn"], [["سلاك", "Slack"], ["تويتر", "Twitter"], ["بينترست", "Pinterest"]]),
  M("apps", 5, ["أي تطبيق يُعلّم اللغات عبر الألعاب القصيرة؟", "Which app teaches languages through short games?"], ["دولينغو", "Duolingo"], [["أنكي", "Anki"], ["بابل", "Babbel"], ["كوليرا", "Coursera"]], true),

  // ---- منتجات (products)
  M("products", 1, ["ما المشروب الغازي الأشهر في العالم؟", "What is the most famous soft drink in the world?"], ["كوكاكولا", "Coca-Cola"], [["بيبسي", "Pepsi"], ["سبرايت", "Sprite"], ["فانتا", "Fanta"]]),
  M("products", 1, ["ما اسم الشوكولاتة السويسرية المثلثة الشكل؟", "What is the Swiss triangular chocolate called?"], ["توبلرون", "Toblerone"], [["كيندر", "Kinder"], ["تويكس", "Twix"], ["مارس", "Mars"]]),
  M("products", 2, ["ما المنتج الأشهر لشركة نستله؟", "Which product is Nestlé famous for?"], ["النسكافيه", "Nescafé"], [["الشاي الأخضر", "Green tea"], ["الحليب المكثف", "Condensed milk"], ["العسل", "Honey"]]),
  M("products", 2, ["أي معجون أسنان يشتهر بالعلامة الأبيض؟", "Which toothpaste is famous for the white brand?"], ["كولجيت", "Colgate"], [["سيستيما", "Sensodyne"], ["أورال بي", "Oral-B"], ["بيبسودنت", "Pepsodent"]], true),
  M("products", 3, ["أي منتج تشتهر به شركة دايسون؟", "What is Dyson famous for?"], ["المكانس الكهربائية بدون كيس", "Bagless vacuum cleaners"], [["الثلاجات", "Fridges"], ["مكيفات الهواء", "Air conditioners"], ["الأحذية", "Shoes"]]),
  M("products", 3, ["ما المنتج الذي تشتهر به شركة أيكيا؟", "What is IKEA known for?"], ["الأثاث", "Furniture"], [["الأدوات الكهربائية", "Electrical appliances"], ["العطور", "Perfumes"], ["الأحذية", "Shoes"]]),
  M("products", 4, ["ما المنتج الذي تشتهر به شركة لوريال؟", "What is L'Oréal known for?"], ["مستحضرات التجميل", "Cosmetics"], [["السيارات", "Cars"], ["الأدوية", "Medicines"], ["الساعات", "Watches"]]),
  M("products", 4, ["ما المكعبات البلاستيكية المتشابكة التي تشتهر بها شركة ليغو؟", "What are the interlocking plastic bricks LEGO is famous for?"], ["المكعبات البلاستيكية", "Plastic building bricks"], [["الساعات", "Watches"], ["الدراجات", "Bicycles"], ["الأحذية", "Shoes"]]),
  M("products", 5, ["ما مشروب الطاقة الذي يحمل اللون الأزرق وشعار ثورين؟", "Which energy drink has a blue can and two bulls on its logo?"], ["ريد بول", "Red Bull"], [["مونستر", "Monster"], ["ماونتن ديو", "Mountain Dew"], ["بيبسي", "Pepsi"]], true),
  M("products", 5, ["أي علامة تجارية تشتهر بالقلم الأزرق الجاف الشهير؟", "Which brand is famous for the blue ballpoint pen?"], ["بيك", "BIC"], [["باركر", "Parker"], ["باي مكسي", "Pilot"], ["شيفر", "Sheaffer"]], true),
];
