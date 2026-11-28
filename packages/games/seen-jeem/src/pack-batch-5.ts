// Batch 5 (28 Nov 2026): categories that had no questions yet. Written for Pingo.
// `review` = a statistic or date the owner should double-check.
import { M } from "./compact";
import type { Question } from "./kit";

export const BATCH_5: Question[] = [
  // ---- ألغاز (riddles)
  M("riddles", 1, ["ما الشيء الذي له أسنان ولا يعض؟", "What has teeth but cannot bite?"], ["المشط", "A comb"], [["المنشار", "A saw"], ["الفرشاة", "A brush"], ["المفتاح", "A key"]]),
  M("riddles", 1, ["ما الشيء الذي يكتب ولا يقرأ؟", "What writes but cannot read?"], ["القلم", "A pen"], [["الورقة", "A paper"], ["الكتاب", "A book"], ["الحاسوب", "A computer"]]),
  M("riddles", 2, ["ما الشيء الذي له عين ولا يرى؟", "What has an eye but cannot see?"], ["الإبرة", "A needle"], [["الكاميرا", "A camera"], ["البطاطا", "A potato"], ["الفأس", "An axe"]]),
  M("riddles", 2, ["ما الشيء الذي كلما أخذت منه كبر؟", "What gets bigger the more you take away?"], ["الحفرة", "A hole"], [["الكرة", "A ball"], ["الشجرة", "A tree"], ["الجبل", "A mountain"]]),
  M("riddles", 3, ["ما الشيء الذي له مفاتيح ولا يفتح الأبواب؟", "What has keys but cannot open doors?"], ["البيانو", "A piano"], [["الخزنة", "A safe"], ["الجرس", "A bell"], ["السيارة", "A car"]]),
  // ---- أمثال وألغاز (proverbs & riddles)
  M("proverbs-riddles", 1, ["أكمل المثل: من زرع ...", "Complete the proverb: he who sows ..."], ["حصد", "reaps"], [["سقى", "waters"], ["باع", "sells"], ["نسي", "forgets"]]),
  M("proverbs-riddles", 2, ["أكمل المثل: الصبر ...", "Complete the proverb: patience is ..."], ["مفتاح الفرج", "the key to relief"], [["مفتاح البيت", "the key to the house"], ["طريق النجاح", "the road to success"], ["زاد المسافر", "the traveller's food"]]),
  M("proverbs-riddles", 2, ["أكمل المثل: الصيف ضيعت ...", "Complete the proverb: you lost the summer ..."], ["اللبن", "the milk"], [["الفرصة", "the chance"], ["الحصاد", "the harvest"], ["المال", "the money"]]),
  M("proverbs-riddles", 3, ["أكمل المثل: اللي يخاف من العفريت ...", "Complete the proverb: whoever fears the ghost ..."], ["يطلع له", "meets him"], [["يسكن معه", "lives with him"], ["يتبعه", "follows him"], ["يكلمه", "talks to him"]]),
  // ---- لغات ولهجات (languages)
  M("languages", 1, ["بأي لغة يتحدث أهل البرازيل؟", "What language is spoken in Brazil?"], ["البرتغالية", "Portuguese"], [["الإسبانية", "Spanish"], ["الفرنسية", "French"], ["الإيطالية", "Italian"]]),
  M("languages", 1, ["ما اللغة الرسمية في إيران؟", "What is the official language of Iran?"], ["الفارسية", "Persian"], [["التركية", "Turkish"], ["الأردية", "Urdu"], ["الكردية", "Kurdish"]]),
  M("languages", 2, ["بأي لغة يتحدث أهل النمسا؟", "What is the main language of Austria?"], ["الألمانية", "German"], [["الهولندية", "Dutch"], ["السويدية", "Swedish"], ["البولندية", "Polish"]]),
  M("languages", 2, ["ما اللغة الرسمية في الأرجنتين؟", "What is the official language of Argentina?"], ["الإسبانية", "Spanish"], [["البرتغالية", "Portuguese"], ["الإيطالية", "Italian"], ["الإنجليزية", "English"]]),
  M("languages", 3, ["ما اللغة الأكثر تحدثًا في العالم بحسب عدد المتحدثين بها؟", "Which language has the most native speakers?"], ["الصينية (الماندرين)", "Mandarin Chinese"], [["الإنجليزية", "English"], ["الإسبانية", "Spanish"], ["الهندية", "Hindi"]], true),
  // ---- قصة فيلم عربي (Arab film)
  M("arab-film", 2, ["من مخرج فيلم \"الكيت كات\"؟", "Who directed the film \"The Kit Kat Club\"?"], ["داود عبد السيد", "Daoud Abdel Sayed"], [["شادي عبد السلام", "Shadi Abdel Salam"], ["يوسف شاهين", "Youssef Chahine"], ["محمد خان", "Mohamed Khan"]]),
  M("arab-film", 3, ["من مخرج فيلم \"المومياء\"؟", "Who directed the film \"The Mummy\" (Al-Mummia)?"], ["شادي عبد السلام", "Shadi Abdel Salam"], [["داود عبد السيد", "Daoud Abdel Sayed"], ["يوسف شاهين", "Youssef Chahine"], ["صلاح أبو سيف", "Salah Abu Seif"]]),
  M("arab-film", 3, ["من بطل فيلم \"عمارة يعقوبيان\"؟", "Who starred in the film \"The Yacoubian Building\"?"], ["عادل إمام", "Adel Imam"], [["أحمد زكي", "Ahmed Zaki"], ["محمود عبد العزيز", "Mahmoud Abdel Aziz"], ["نور الشريف", "Nour El-Sherif"]], true),
  // ---- كأس عالم (World Cup)
  M("world-cup", 1, ["أين أقيمت بطولة كأس العالم 2022؟", "Where was the 2022 World Cup held?"], ["قطر", "Qatar"], [["الإمارات", "UAE"], ["السعودية", "Saudi Arabia"], ["مصر", "Egypt"]]),
  M("world-cup", 2, ["من فاز بكأس العالم 2018؟", "Who won the 2018 World Cup?"], ["فرنسا", "France"], [["كرواتيا", "Croatia"], ["بلجيكا", "Belgium"], ["البرازيل", "Brazil"]]),
  M("world-cup", 2, ["كم مرة فازت البرازيل بكأس العالم؟", "How many times has Brazil won the World Cup?"], ["5 مرات", "5 times"], [["4 مرات", "4 times"], ["3 مرات", "3 times"], ["6 مرات", "6 times"]], true),
  M("world-cup", 3, ["ما الدولة العربية التي وصلت إلى نصف نهائي كأس العالم 2022 لأول مرة؟", "Which Arab country reached the 2022 World Cup semi-finals for the first time?"], ["المغرب", "Morocco"], [["تونس", "Tunisia"], ["السعودية", "Saudi Arabia"], ["الجزائر", "Algeria"]]),
  M("world-cup", 3, ["من هداف كأس العالم 2022؟", "Who was the top scorer at the 2022 World Cup?"], ["كيليان مبابي", "Kylian Mbappé"], [["ليونيل ميسي", "Lionel Messi"], ["أولفييه جيرو", "Olivier Giroud"], ["هاري كين", "Harry Kane"]], true),
  M("world-cup", 2, ["في أي ثلاث دول تقام بطولة كأس العالم 2026؟", "Which three countries host the 2026 World Cup?"], ["أمريكا وكندا والمكسيك", "USA, Canada and Mexico"], [["البرازيل والأرجنتين والأوروغواي", "Brazil, Argentina and Uruguay"], ["المغرب وإسبانيا والبرتغال", "Morocco, Spain and Portugal"], ["قطر والسعودية والإمارات", "Qatar, Saudi Arabia and UAE"]], true),
  // ---- دوري أبطال أوروبا (Champions League)
  M("champions-league", 2, ["أي نادٍ فاز بدوري أبطال أوروبا 2024؟", "Which club won the Champions League in 2024?"], ["ريال مدريد", "Real Madrid"], [["بوروسيا دورتموند", "Borussia Dortmund"], ["مانشستر سيتي", "Manchester City"], ["بايرن ميونخ", "Bayern Munich"]]),
  M("champions-league", 3, ["أي نادٍ فاز بدوري أبطال أوروبا أكثر من غيره؟", "Which club has won the Champions League the most times?"], ["ريال مدريد", "Real Madrid"], [["ميلان", "AC Milan"], ["برشلونة", "Barcelona"], ["ليفربول", "Liverpool"]], true),
  M("champions-league", 1, ["ما الكأس الذي يتنافس عليه الأندية الأوروبية الكبيرة كل موسم؟", "Which cup do Europe's top clubs compete for each season?"], ["دوري أبطال أوروبا", "the Champions League"], [["كأس الاتحاد الأوروبي", "the Europa League"], ["كأس السوبر", "the Super Cup"], ["كأس الاتحاد الإنجليزي", "the FA Cup"]]),
  // ---- مدربين (coaches)
  M("coaches", 2, ["من هو المدرب الذي قاد الأرجنتين للفوز بكأس العالم 2022؟", "Who coached Argentina to the 2022 World Cup?"], ["ليونيل سكالوني", "Lionel Scaloni"], [["مارتينو", "Gerardo Martino"], ["بيليغريني", "Manuel Pellegrini"], ["سامباولي", "Jorge Sampaoli"]]),
  M("coaches", 2, ["من هو المدرب الذي لقب بـ\"السير\" وقاد مانشستر يونايتد لسنوات طويلة؟", "Which manager was known as \"Sir\" and led Manchester United for decades?"], ["أليكس فيرغسون", "Alex Ferguson"], [["بوبي تشارلتون", "Bobby Charlton"], ["أرسين فينغر", "Arsène Wenger"], ["جوزيه مورينيو", "José Mourinho"]]),
  M("coaches", 3, ["من المدرب الذي قاد برشلونة إلى ثلاثية تاريخية في موسم 2008-2009؟", "Who led Barcelona to the historic treble in 2008-09?"], ["بيب غوارديولا", "Pep Guardiola"], [["لويس فان خال", "Louis van Gaal"], ["فرانك رايكارد", "Frank Rijkaard"], ["تيتو فيلانوفا", "Tito Vilanova"]], true),
  M("coaches", 3, ["من مدرب منتخب فرنسا الذي قاد الفريق للقب كأس العالم 2018؟", "Who coached France to the 2018 World Cup title?"], ["ديدييه ديشامب", "Didier Deschamps"], [["زين الدين زيدان", "Zinedine Zidane"], ["لوران بلان", "Laurent Blanc"], ["رايمون دومينيك", "Raymond Domenech"]]),
  // ---- مسيرة لاعب (player careers)
  M("player-career", 1, ["مع أي نادٍ بدأ ليونيل ميسي مسيرته الاحترافية؟", "Which club did Lionel Messi start his professional career with?"], ["برشلونة", "Barcelona"], [["ريال مدريد", "Real Madrid"], ["نيوويلز", "Newell's Old Boys"], ["إنتر ميلان", "Inter Milan"]]),
  M("player-career", 2, ["مع أي نادٍ بدأ كريستيانو رونالدو مسيرته الاحترافية؟", "Which club did Cristiano Ronaldo start his professional career with?"], ["سبورتينغ لشبونة", "Sporting CP"], [["بنفيكا", "Benfica"], ["بورتو", "Porto"], ["مانشستر يونايتد", "Manchester United"]]),
  M("player-career", 2, ["إلى أي نادٍ انتقل نيمار من برشلونة عام 2017؟", "Which club did Neymar leave Barcelona for in 2017?"], ["باريس سان جيرمان", "Paris Saint-Germain"], [["ريال مدريد", "Real Madrid"], ["مانشستر سيتي", "Manchester City"], ["تشيلسي", "Chelsea"]]),
  M("player-career", 3, ["مع أي نادٍ لعب زين الدين زيدان معظم مسيرته الكروية؟", "Which club did Zinedine Zidane play most of his career with?"], ["ريال مدريد", "Real Madrid"], [["يوفنتوس", "Juventus"], ["بوردو", "Bordeaux"], ["كان", "Cannes"]]),
  // ---- رقم اللاعب (player numbers)
  M("player-numbers", 1, ["ما رقم قميص ميسي الشهير مع برشلونة؟", "What number did Messi wear at Barcelona?"], ["10", "10"], [["7", "7"], ["9", "9"], ["11", "11"]]),
  M("player-numbers", 2, ["ما رقم قميص كريستيانو رونالدو مع ريال مدريد؟", "What number did Cristiano Ronaldo wear at Real Madrid?"], ["7", "7"], [["9", "9"], ["11", "11"], ["10", "10"]]),
  M("player-numbers", 2, ["ما رقم قميص بيليه مع منتخب البرازيل؟", "What number did Pelé wear for Brazil?"], ["10", "10"], [["9", "9"], ["11", "11"], ["7", "7"]], true),
  M("player-numbers", 3, ["ما رقم قميص زين الدين زيدان الشهير مع ريال مدريد؟", "What number did Zinedine Zidane wear at Real Madrid?"], ["5", "5"], [["10", "10"], ["7", "7"], ["6", "6"]], true),
  // ---- اسم الدوري (league names)
  M("league-names", 1, ["ما اسم الدوري الإنجليزي الممتاز؟", "What is the name of the English top division?"], ["البريميرليغ", "Premier League"], [["الليغا", "La Liga"], ["البوندسليغا", "Bundesliga"], ["الكالتشيو", "Serie A"]]),
  M("league-names", 1, ["ما اسم الدوري الإسباني؟", "What is the name of the Spanish top division?"], ["الليغا", "La Liga"], [["البريميرليغ", "Premier League"], ["الليغ 1", "Ligue 1"], ["السيريا أ", "Serie A"]]),
  M("league-names", 1, ["ما اسم الدوري الألماني؟", "What is the name of the German top division?"], ["البوندسليغا", "Bundesliga"], [["الليغا", "La Liga"], ["الكالتشيو", "Serie A"], ["البريميرليغ", "Premier League"]]),
  M("league-names", 2, ["ما اسم الدوري الإيطالي؟", "What is the name of the Italian top division?"], ["الكالتشيو", "Serie A"], [["الليغا", "La Liga"], ["البوندسليغا", "Bundesliga"], ["الليغ 1", "Ligue 1"]]),
  M("league-names", 2, ["ما اسم الدوري الفرنسي؟", "What is the name of the French top division?"], ["الليغ 1", "Ligue 1"], [["الليغا", "La Liga"], ["السيريا أ", "Serie A"], ["البريميرليغ", "Premier League"]]),
  M("league-names", 2, ["ما اسم دوري المحترفين السعودي؟", "What is the name of the Saudi top division?"], ["دوري روشن السعودي", "Saudi Pro League"], [["دوري الخليج العربي", "Gulf Cup League"], ["الدوري الكويتي", "Kuwaiti league"], ["دوري نجوم قطر", "Qatar Stars League"]], true),
  // ---- كباتن كأس العالم (World Cup captains)
  M("wc-captains", 1, ["من كان كابتن الأرجنتين عند فوزها بكأس العالم 2022؟", "Who captained Argentina when they won the 2022 World Cup?"], ["ليونيل ميسي", "Lionel Messi"], [["أنخيل دي ماريا", "Ángel Di María"], ["خوليان ألفاريز", "Julián Álvarez"], ["نيكولاس أوتامندي", "Nicolás Otamendi"]]),
  M("wc-captains", 2, ["من كان كابتن فرنسا عند فوزها بكأس العالم 2018؟", "Who captained France when they won the 2018 World Cup?"], ["هوغو لوريس", "Hugo Lloris"], [["كيليان مبابي", "Kylian Mbappé"], ["باسكال جينياك", "Paul Pogba"], ["رافائيل فاران", "Raphaël Varane"]]),
  M("wc-captains", 3, ["من كان كابتن ألمانيا عند فوزها بكأس العالم 2014؟", "Who captained Germany when they won the 2014 World Cup?"], ["فيليب لام", "Philipp Lahm"], [["باستيان شفاينشتايغر", "Bastian Schweinsteiger"], ["مانويل نوير", "Manuel Neuer"], ["ميروسلاف كلوزه", "Miroslav Klose"]], true),
  M("wc-captains", 3, ["من كان كابتن إسبانيا عند فوزها بكأس العالم 2010؟", "Who captained Spain when they won the 2010 World Cup?"], ["إيكر كاسياس", "Iker Casillas"], [["تشابي ألونسو", "Xabi Alonso"], ["سيرجيو راموس", "Sergio Ramos"], ["كارلوس بويول", "Carles Puyol"]], true),
  // ---- ميسي (Messi)
  M("messi", 1, ["ما جنسية ليونيل ميسي؟", "What is Lionel Messi's nationality?"], ["أرجنتيني", "Argentine"], [["إسباني", "Spanish"], ["برازيلي", "Brazilian"], ["أوروغوياني", "Uruguayan"]]),
  M("messi", 2, ["في أي عام بدأ ميسي اللعب الرسمي مع برشلونة؟", "In which year did Messi make his official debut for Barcelona?"], ["2004", "2004"], [["2000", "2000"], ["2007", "2007"], ["2010", "2010"]], true),
  M("messi", 2, ["مع أي منتخب فاز ميسي بكأس العالم 2022؟", "Which national team did Messi win the 2022 World Cup with?"], ["الأرجنتين", "Argentina"], [["إسبانيا", "Spain"], ["البرازيل", "Brazil"], ["فرنسا", "France"]]),
  M("messi", 3, ["كم مرة فاز ميسي بجائزة الكرة الذهبية؟", "How many times did Messi win the Ballon d'Or?"], ["8 مرات", "8 times"], [["5 مرات", "5 times"], ["6 مرات", "6 times"], ["7 مرات", "7 times"]], true),
  M("messi", 3, ["كم هدفًا سجل ميسي في بطولة كأس العالم 2022؟", "How many goals did Messi score at the 2022 World Cup?"], ["7 أهداف", "7 goals"], [["5 أهداف", "5 goals"], ["4 أهداف", "4 goals"], ["8 أهداف", "8 goals"]], true),
  // ---- رونالدو (Ronaldo)
  M("ronaldo", 1, ["مع أي منتخب يلعب كريستيانو رونالدو؟", "Which national team does Cristiano Ronaldo play for?"], ["البرتغال", "Portugal"], [["إسبانيا", "Spain"], ["البرازيل", "Brazil"], ["إيطاليا", "Italy"]]),
  M("ronaldo", 2, ["كم كرة ذهبية حصل عليها رونالدو؟", "How many Ballon d'Or awards has Ronaldo won?"], ["5", "5"], [["3", "3"], ["4", "4"], ["6", "6"]], true),
  M("ronaldo", 3, ["كم بطولة لدوري أبطال أوروبا فاز بها رونالدو؟", "How many Champions League titles did Ronaldo win?"], ["5", "5"], [["3", "3"], ["4", "4"], ["6", "6"]], true),
  M("ronaldo", 2, ["في أي نادٍ فاز رونالدو بأول دوري أبطال أوروبا؟", "With which club did Ronaldo win his first Champions League?"], ["مانشستر يونايتد", "Manchester United"], [["ريال مدريد", "Real Madrid"], ["يوفنتوس", "Juventus"], ["سبورتينغ", "Sporting"]], true),
  // ---- الكلاسيكو (El Clásico)
  M("clasico", 1, ["بين أي ناديين يُقام الكلاسيكو؟", "Between which two clubs is El Clásico played?"], ["ريال مدريد وبرشلونة", "Real Madrid and Barcelona"], [["أتلتيكو مدريد وإشبيلية", "Atlético Madrid and Sevilla"], ["فالنسيا وبيتيس", "Valencia and Real Betis"], ["برشلونة وإسبانيول", "Barcelona and Espanyol"]]),
  M("clasico", 2, ["ما اسم ملعب برشلونة؟", "What is the name of Barcelona's stadium?"], ["كامب نو", "Camp Nou"], [["سانتياغو برنابيو", "Santiago Bernabéu"], ["ميستايا", "Mestalla"], ["الوانداما", "Wanda Metropolitano"]]),
  M("clasico", 2, ["ما اسم ملعب ريال مدريد؟", "What is the name of Real Madrid's stadium?"], ["سانتياغو برنابيو", "Santiago Bernabéu"], [["كامب نو", "Camp Nou"], ["ميستايا", "Mestalla"], ["سان ماميس", "San Mamés"]]),
  M("clasico", 3, ["في أي مدينة يقع ملعب الكامب نو؟", "In which city is Camp Nou?"], ["برشلونة", "Barcelona"], [["فالنسيا", "Valencia"], ["مدريد", "Madrid"], ["إشبيلية", "Seville"]]),
  // ---- برشلونة (Barcelona)
  M("barcelona", 2, ["متى تأسس نادي برشلونة؟", "In which year was FC Barcelona founded?"], ["1899", "1899"], [["1902", "1902"], ["1920", "1920"], ["1880", "1880"]], true),
  M("barcelona", 2, ["ما لقب فريق برشلونة بالإنجليزية؟", "What is Barcelona's nickname in English?"], ["Blaugrana (the Blue and Claret)", "Blaugrana"], [["Los Blancos", "Los Blancos"], ["The Reds", "The Reds"], ["The Magpies", "The Magpies"]]),
  M("barcelona", 3, ["في أي دولة يقع نادي برشلونة؟", "In which country is FC Barcelona based?"], ["إسبانيا", "Spain"], [["فرنسا", "France"], ["البرتغال", "Portugal"], ["إيطاليا", "Italy"]]),
  // ---- ريال مدريد (Real Madrid)
  M("real-madrid", 2, ["متى تأسس نادي ريال مدريد؟", "In which year was Real Madrid founded?"], ["1902", "1902"], [["1899", "1899"], ["1910", "1910"], ["1925", "1925"]], true),
  M("real-madrid", 2, ["ما لقب ريال مدريد بالإنجليزية؟", "What is Real Madrid's nickname in English?"], ["Los Blancos", "Los Blancos"], [["Blaugrana", "Blaugrana"], ["The Gunners", "The Gunners"], ["The Toffees", "The Toffees"]]),
  M("real-madrid", 3, ["في أي مدينة يقع نادي ريال مدريد؟", "In which city is Real Madrid based?"], ["مدريد", "Madrid"], [["برشلونة", "Barcelona"], ["إشبيلية", "Seville"], ["فالنسيا", "Valencia"]]),
];
