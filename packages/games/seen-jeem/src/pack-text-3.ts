// Batch 3 of the text categories. Written for Pingo; `review` = please double-check the fact.
import { M } from "./compact";
import type { Question } from "./kit";

export const TEXT_3: Question[] = [
  // ---- مدربين (coaches)
  M("coaches", 1, ["من مدرب برشلونة الشهير الذي لعب للنادي أيضاً؟", "Which famous coach also played for Barcelona?"], ["بيب غوارديولا", "Pep Guardiola"], [["خوسيه مورينيو", "José Mourinho"], ["كارلو أنشيلوتي", "Carlo Ancelotti"], ["يورغن كلوب", "Jürgen Klopp"]]),
  M("coaches", 1, ["من مدرب ليفربول الذي قاده للقب دوري أبطال أوروبا 2019؟", "Which coach led Liverpool to the 2019 Champions League?"], ["يورغن كلوب", "Jürgen Klopp"], [["بيب غوارديولا", "Pep Guardiola"], ["أنجي بوستيكوغلو", "Mauricio Pochettino"], ["أوليه غونار سولشار", "Ole Gunnar Solskjær"]]),
  M("coaches", 2, ["من قاد ريال مدريد إلى ثلاث بطولات متتالية لدوري الأبطال؟", "Who led Real Madrid to three straight Champions League titles?"], ["زيدان", "Zidane"], [["أنشيلوتي", "Ancelotti"], ["مورينيو", "Mourinho"], ["بنيتيز", "Benítez"]]),
  M("coaches", 2, ["من مدرب مانشستر يونايتد الأسبق الذي لُقّب بالسير؟", "Which former Manchester United manager is known as «Sir»?"], ["أليكس فيرغسون", "Alex Ferguson"], [["ديفيد مويس", "David Moyes"], ["لويس فان خال", "Louis van Gaal"], ["جوزيه مورينيو", "José Mourinho"]]),
  M("coaches", 3, ["من مدرب إنترميلان في موسم الثلاثية 2010؟", "Who coached Inter Milan to the 2010 treble?"], ["جوزيه مورينيو", "José Mourinho"], [["كارلو أنشيلوتي", "Carlo Ancelotti"], ["ماسيميليانو أليغري", "Massimiliano Allegri"], ["فابيو كابيلو", "Fabio Capello"]], true),
  M("coaches", 3, ["من قاد البرازيل للفوز بكأس العالم 2002؟", "Who led Brazil to the 2002 World Cup title?"], ["لويز فيليبي سكولاري", "Luiz Felipe Scolari"], [["كارلوس ألبرتو باريرا", "Carlos Alberto Parreira"], ["تيتي", "Tite"], ["زاغالو", "Zagallo"]], true),
  M("coaches", 4, ["من قاد إسبانيا للفوز بكأس أوروبا 2008 و2012؟", "Who led Spain to the 2008 and 2012 European Championships?"], ["لويس أراغونيس", "Vicente del Bosque"], [["فيسينتي ديل بوسكي", "Vicente del Bosque"], ["لويس إنريكي", "Luis Enrique"], ["خوسيه أنطونيو كاماتشو", "José Antonio Camacho"]], true),
  M("coaches", 4, ["من قاد ألمانيا للفوز بكأس العالم 2014؟", "Who coached Germany to the 2014 World Cup?"], ["يواكيم لوف", "Joachim Löw"], [["يورغن كلينسمان", "Jürgen Klinsmann"], ["بيرند شوستر", "Berti Vogts"], ["هانسي فليك", "Hansi Flick"]]),
  M("coaches", 5, ["من مدرب إنجلترا في كأس العالم 2018؟", "Who coached England at the 2018 World Cup?"], ["جاريث ساوثغيت", "Gareth Southgate"], [["فابيو كابيلو", "Fabio Capello"], ["ستيف هودجسون", "Steve Hodgson"], ["روي هودجسون", "Roy Hodgson"]], true),
  M("coaches", 5, ["من مدرب منتخب مصر في كأس العالم 2018؟", "Who coached Egypt at the 2018 World Cup?"], ["héctor Cúper", "Héctor Cúper"], [["حسام البدري", "Hossam El-Badry"], ["أحمد حسام ميدو", "Ahmed Hossam Mido"], ["كارلوس كيروش", "Carlos Queiroz"]], true),

  // ---- مسيرة لاعب (player-career)
  M("player-career", 1, ["في أي نادٍ بدأ ليونيل ميسي مسيرته؟", "At which club did Messi start his career?"], ["برشلونة", "Barcelona"], [["ريال مدريد", "Real Madrid"], ["بارما", "Parma"], ["أتلتيكو مدريد", "Atlético Madrid"]]),
  M("player-career", 1, ["في أي نادٍ لعب زين الدين زيدان قبل ريال مدريد؟", "Which club did Zidane play for before Real Madrid?"], ["يوفنتوس", "Juventus"], [["بوردو", "Bordeaux"], ["مارسيليا", "Marseille"], ["ليون", "Lyon"]]),
  M("player-career", 2, ["أي لاعب انتقل من ليفربول إلى برشلونة عام 2018؟", "Which player moved from Liverpool to Barcelona in 2018?"], ["فيليبي كوتينيو", "Philippe Coutinho"], [["لويس سواريز", "Luis Suárez"], ["ساديو ماني", "Sadio Mané"], ["محمد صلاح", "Mohamed Salah"]], true),
  M("player-career", 2, ["ماذا لعب نيمار قبل باريس سان جيرمان؟", "Which club did Neymar play for before PSG?"], ["برشلونة", "Barcelona"], [["سانتوس", "Santos"], ["ريال مدريد", "Real Madrid"], ["تشيلسي", "Chelsea"]]),
  M("player-career", 3, ["أي لاعب بدأ مسيرته في سانتوس؟", "Which player started his career at Santos?"], ["نيمار", "Neymar"], [["روبينيو", "Robinho"], ["كاكا", "Kaká"], ["رونالدو البرازيلي", "Ronaldo Nazário"]], true),
  M("player-career", 3, ["أي لاعب انتقل من ريال مدريد إلى يوفنتوس عام 2018؟", "Which player moved from Real Madrid to Juventus in 2018?"], ["كريستيانو رونالدو", "Cristiano Ronaldo"], [["كريم بنزيما", "Karim Benzema"], ["غاريث بيل", "Gareth Bale"], ["لوكا مودريتش", "Luka Modrić"]], true),
  M("player-career", 4, ["أي لاعب انتقل من برشلونة إلى ريال مدريد عام 2000؟", "Which player moved from Barcelona to Real Madrid in 2000?"], ["لويس فيغو", "Luís Figo"], [["ديفيد بيكهام", "David Beckham"], ["زين الدين زيدان", "Zinedine Zidane"], ["رونالدو البرازيلي", "Ronaldo Nazário"]], true),
  M("player-career", 4, ["في أي نادٍ بدأ كريستيانو رونالدو مسيرته؟", "At which club did Cristiano Ronaldo start his career?"], ["سبورتينغ لشبونة", "Sporting CP"], [["بنفيكا", "Benfica"], ["بورتو", "Porto"], ["أياكس", "Ajax"]]),
  M("player-career", 5, ["أي نادٍ لعب فيه زلاتان إبراهيموفيتش قبل مانشستر يونايتد؟", "Which club did Zlatan Ibrahimović play for before Manchester United?"], ["باريس سان جيرمان", "Paris Saint-Germain"], [["ميلان", "AC Milan"], ["أياكس", "Ajax"], ["يوفنتوس", "Juventus"]], true),
  M("player-career", 5, ["أي لاعب لعب في أياكس ثم يوفنتوس ثم برشلونة؟", "Which player played for Ajax, then Juventus, then Barcelona?"], ["لويس سواريز", "Luis Suárez"], [["أندريس إنييستا", "Andrés Iniesta"], ["دافيد فيا", "David Villa"], ["جيرار بيكيه", "Gerard Piqué"]], true),

  // ---- رقم اللاعب (player-numbers)
  M("player-numbers", 1, ["ما الرقم الذي كان يرتديه ميسي مع برشلونة؟", "What number did Messi wear at Barcelona?"], ["10", "10"], [["7", "7"], ["9", "9"], ["11", "11"]]),
  M("player-numbers", 1, ["ما الرقم الذي كان يرتديه كريستيانو رونالدو مع البرتغال؟", "What number did Cristiano Ronaldo wear for Portugal?"], ["7", "7"], [["10", "10"], ["9", "9"], ["11", "11"]], true),
  M("player-numbers", 2, ["ما الرقم الذي كان يرتديه بيليه مع البرازيل؟", "What number did Pelé wear for Brazil?"], ["10", "10"], [["7", "7"], ["9", "9"], ["11", "11"]], true),
  M("player-numbers", 2, ["ما الرقم الذي ارتداه ديفيد بيكهام في مانشستر يونايتد؟", "What number did David Beckham wear at Manchester United?"], ["7", "7"], [["10", "10"], ["8", "8"], ["11", "11"]], true),
  M("player-numbers", 3, ["ما الرقم الذي ارتداه زيدان في ريال مدريد؟", "What number did Zidane wear at Real Madrid?"], ["5", "5"], [["7", "7"], ["10", "10"], ["11", "11"]], true),
  M("player-numbers", 3, ["ما الرقم الذي ارتداه كريم بنزيما في ريال مدريد؟", "What number did Karim Benzema wear at Real Madrid?"], ["9", "9"], [["10", "10"], ["7", "7"], ["11", "11"]], true),
  M("player-numbers", 4, ["ما الرقم الذي ارتداه نيمار مع البرازيل؟", "What number did Neymar wear for Brazil?"], ["10", "10"], [["11", "11"], ["9", "9"], ["7", "7"]], true),
  M("player-numbers", 4, ["ما الرقم الذي ارتداه إيكر كاسياس مع ريال مدريد؟", "What number did Iker Casillas wear at Real Madrid?"], ["1", "1"], [["13", "13"], ["12", "12"], ["14", "14"]], true),
  M("player-numbers", 5, ["ما الرقم الذي ارتداه كريستيانو رونالدو في ريال مدريد؟", "What number did Cristiano Ronaldo wear at Real Madrid?"], ["7", "7"], [["9", "9"], ["10", "10"], ["8", "8"]], true),
  M("player-numbers", 5, ["ما الرقم الذي ارتداه مارادونا مع منتخب الأرجنتين؟", "What number did Maradona wear for Argentina?"], ["10", "10"], [["9", "9"], ["7", "7"], ["11", "11"]], true),

  // ---- اسم الدوري (league-names)
  M("league-names", 1, ["ما اسم الدوري الإسباني الرسمي؟", "What is the official name of the Spanish top league?"], ["لا ليغا", "La Liga"], [["سيري أ", "Serie A"], ["بريميرليغ", "Premier League"], ["بوندسليغا", "Bundesliga"]]),
  M("league-names", 1, ["ما اسم الدوري الإنجليزي الممتاز؟", "What is the English top league called?"], ["بريميرليغ", "Premier League"], [["لا ليغا", "La Liga"], ["ليغ 1", "Ligue 1"], ["سيري أ", "Serie A"]]),
  M("league-names", 2, ["ما اسم الدوري الإيطالي؟", "What is the Italian top league called?"], ["سيري أ", "Serie A"], [["لا ليغا", "La Liga"], ["بوندسليغا", "Bundesliga"], ["ليغ 1", "Ligue 1"]]),
  M("league-names", 2, ["ما اسم الدوري الألماني؟", "What is the German top league called?"], ["بوندسليغا", "Bundesliga"], [["سيري أ", "Serie A"], ["لا ليغا", "La Liga"], ["ليغ 1", "Ligue 1"]]),
  M("league-names", 3, ["ما اسم الدوري الفرنسي؟", "What is the French top league called?"], ["ليغ 1", "Ligue 1"], [["سيري أ", "Serie A"], ["بوندسليغا", "Bundesliga"], ["لا ليغا", "La Liga"]]),
  M("league-names", 3, ["ما اسم الدوري البرتغالي الممتاز؟", "What is the Portuguese top league called?"], ["بريميرا ليغا", "Primeira Liga"], [["لا ليغا", "La Liga"], ["سيري أ", "Serie A"], ["بوندسليغا", "Bundesliga"]], true),
  M("league-names", 4, ["ما اسم مسابقة الأندية الأوروبية الأولى؟", "What is the top European club competition called?"], ["دوري أبطال أوروبا", "UEFA Champions League"], [["الدوري الأوروبي", "Europa League"], ["كأس الاتحاد الأوروبي", "Conference League"], ["كأس أمم أوروبا", "European Championship"]]),
  M("league-names", 4, ["ما اسم مسابقة الأندية الآسيوية الأولى؟", "What is the top Asian club competition called?"], ["دوري أبطال آسيا", "AFC Champions League"], [["كأس الاتحاد الآسيوي", "AFC Cup"], ["كأس آسيا", "Asian Cup"], ["الدوري الآسيوي", "Asian League"]], true),
  M("league-names", 5, ["ما اسم الدوري الهولندي؟", "What is the Dutch top league called?"], ["الإيريديفيزي", "Eredivisie"], [["الإيريديفيزي البلجيكي", "Jupiler Pro League"], ["سيري أ", "Serie A"], ["بريميرا ليغا", "Primeira Liga"]], true),
  M("league-names", 5, ["ما اسم الدوري السعودي الأول؟", "What is the Saudi top league called?"], ["دوري روشن", "Roshn Saudi League"], [["دوري نجوم", "Stars League"], ["الدوري الممتاز", "Premier League"], ["دوري المحترفين", "Professional League"]], true),

  // ---- برشلونة (barcelona)
  M("barcelona", 1, ["ما المدينة التي يقع فيها نادي برشلونة؟", "Which city is Barcelona club based in?"], ["برشلونة", "Barcelona"], [["مدريد", "Madrid"], ["فالنسيا", "Valencia"], ["إشبيلية", "Seville"]]),
  M("barcelona", 1, ["ما اللقب الشائع لنادي برشلونة؟", "What is Barcelona's nickname?"], ["البلوغرانا", "Blaugrana"], [["الشياطين الحمر", "Red Devils"], ["الملكي", "Los Blancos"], ["النسور", "Eagles"]]),
  M("barcelona", 2, ["في أي سنة فاز برشلونة بدوري أبطال أوروبا لأول مرة؟", "In which year did Barcelona first win the Champions League?"], ["1992", "1992"], [["1989", "1989"], ["1995", "1995"], ["1999", "1999"]]),
  M("barcelona", 2, ["من هو مدرب برشلونة الذي فاز بالدوري وكان لاعباً في النادي؟", "Which Barcelona coach was also a player for the club?"], ["بيب غوارديولا", "Pep Guardiola"], [["لويس فان خال", "Louis van Gaal"], ["يوهان كرويف", "Johan Cruyff"], ["فرانك رايكارد", "Frank Rijkaard"]], true),
  M("barcelona", 3, ["كم مرة فاز برشلونة بدوري أبطال أوروبا؟", "How many times has Barcelona won the Champions League?"], ["5", "5"], [["3", "3"], ["4", "4"], ["6", "6"]], true),
  M("barcelona", 3, ["ما اسم أكاديمية برشلونة لتخريج اللاعبين؟", "What is Barcelona's youth academy called?"], ["لا ماسيا", "La Masia"], [["لا فابريكا", "La Fábrica"], ["لا كانتيرا", "La Cantera"], ["لا فيليتا", "La Ciudad"]], true),
  M("barcelona", 4, ["من هو اللاعب الذي تخرج من أكاديمية لا ماسيا وصار هدافاً تاريخياً للنادي؟", "Which La Masia graduate became Barcelona's record scorer?"], ["ليونيل ميسي", "Lionel Messi"], [["شافي", "Xavi"], ["أندريس إنييستا", "Andrés Iniesta"], ["سيرجيو بوسكيتس", "Sergio Busquets"]], true),
  M("barcelona", 4, ["ما اللقب الذي لُقّب به رونالدينيو في برشلونة؟", "What was Ronaldinho's nickname at Barcelona?"], ["الساحر", "The Wizard"], [["الملك", "The King"], ["الفلاح", "The Farmer"], ["الصقر", "The Falcon"]], true),
  M("barcelona", 5, ["في أي سنة افتُتح ملعب كامب نو؟", "In which year did Camp Nou open?"], ["1957", "1957"], [["1945", "1945"], ["1960", "1960"], ["1975", "1975"]], true),
  M("barcelona", 5, ["من هو مؤسس نادي برشلونة؟", "Who founded Barcelona?"], ["يوان غامبر", "Joan Gamper"], [["خوسيه كويكوريل", "José Cuquerella"], ["بيب كامبوس", "Pep Campos"], ["فرانسيسك فالس", "Francesc Valls"]], true),

  // ---- ريال مدريد (real-madrid)
  M("real-madrid", 1, ["ما اللقب الشائع لنادي ريال مدريد؟", "What is Real Madrid's nickname?"], ["الملكي", "Los Blancos"], [["البلوغرانا", "Blaugrana"], ["الشياطين الحمر", "Red Devils"], ["النسور", "Eagles"]]),
  M("real-madrid", 1, ["ما اسم ملعب ريال مدريد؟", "What is Real Madrid's stadium called?"], ["سانتياغو برنابيو", "Santiago Bernabéu"], [["كامب نو", "Camp Nou"], ["ميتروبوليتانو", "Metropolitano"], ["أوليمبيكو", "Olímpico"]]),
  M("real-madrid", 2, ["في أي سنة فاز ريال مدريد بدوري أبطال أوروبا لأول مرة؟", "In which year did Real Madrid first win the European Cup?"], ["1956", "1956"], [["1960", "1960"], ["1958", "1958"], ["1962", "1962"]]),
  M("real-madrid", 2, ["كم مرة فاز ريال مدريد بدوري أبطال أوروبا؟", "How many times has Real Madrid won the Champions League?"], ["15", "15"], [["10", "10"], ["12", "12"], ["13", "13"]], true),
  M("real-madrid", 3, ["من هو الهداف التاريخي لريال مدريد؟", "Who is Real Madrid's all-time top scorer?"], ["كريستيانو رونالدو", "Cristiano Ronaldo"], [["كريم بنزيما", "Karim Benzema"], ["راؤول", "Raúl"], ["ألفريدو دي ستيفانو", "Alfredo Di Stéfano"]], true),
  M("real-madrid", 3, ["ما الدوري الذي يلعب فيه ريال مدريد؟", "Which league does Real Madrid play in?"], ["لا ليغا", "La Liga"], [["بريميرليغ", "Premier League"], ["سيري أ", "Serie A"], ["ليغ 1", "Ligue 1"]]),
  M("real-madrid", 4, ["من هو الحارس الذي لعب لريال مدريد لمدة 16 عاماً تقريباً؟", "Which goalkeeper played for Real Madrid for about 16 years?"], ["إيكر كاسياس", "Iker Casillas"], [["أنطونيو نافاس", "Antonio Navas"], ["دييغو لوبيز", "Diego López"], ["كيكو", "Kiko"]], true),
  M("real-madrid", 4, ["ما برنامج ريال مدريد الذي جمع نجوماً كبار بداية الألفية؟", "What name was given to Real Madrid's star-signing policy in the early 2000s?"], ["الغالاكتيكوس", "Galácticos"], [["الملكي", "Los Blancos"], ["البلانكوس", "Blancos"], ["الجماهير", "Madridistas"]], true),
  M("real-madrid", 5, ["من فاز بالكرة الذهبية 2017 وهو لاعب ريال مدريد؟", "Which Real Madrid player won the Ballon d'Or in 2017?"], ["كريستيانو رونالدو", "Cristiano Ronaldo"], [["كريم بنزيما", "Karim Benzema"], ["لوكا مودريتش", "Luka Modrić"], ["توني كروس", "Toni Kroos"]], true),
  M("real-madrid", 5, ["من هو الرئيس التاريخي لريال مدريد الذي يحمل اسم الملعب؟", "Which historic Real Madrid president gives his name to the stadium?"], ["سانتياغو برنابيو", "Santiago Bernabéu"], [["فلورنتينو بيريز", "Florentino Pérez"], ["راموند كالديرون", "Ramón Calderón"], ["لورينزو سانز", "Lorenzo Sanz"]], true),

  // ---- الكلاسيكو (clasico)
  M("clasico", 1, ["بين أي فريقين تُقام مباراة الكلاسيكو؟", "Which two clubs play El Clásico?"], ["ريال مدريد وبرشلونة", "Real Madrid and Barcelona"], [["أتلتيكو وريال", "Atlético and Real"], ["إشبيلية وبيتيس", "Sevilla and Betis"], ["فالنسيا وريال", "Valencia and Real"]]),
  M("clasico", 1, ["في أي دولة يُقام الكلاسيكو؟", "In which country is El Clásico played?"], ["إسبانيا", "Spain"], [["البرتغال", "Portugal"], ["إيطاليا", "Italy"], ["فرنسا", "France"]]),
  M("clasico", 2, ["ما ملعب ريال مدريد؟", "What is Real Madrid's home ground?"], ["سانتياغو برنابيو", "Santiago Bernabéu"], [["كامب نو", "Camp Nou"], ["ميتروبوليتانو", "Metropolitano"], ["سان ماميس", "San Mamés"]]),
  M("clasico", 2, ["ما ملعب برشلونة؟", "What is Barcelona's home ground?"], ["كامب نو", "Camp Nou"], [["سانتياغو برنابيو", "Santiago Bernabéu"], ["ميتروبوليتانو", "Metropolitano"], ["ريازور", "Riazor"]]),
  M("clasico", 3, ["ما اللون الأساسي لقميص ريال مدريد؟", "What is Real Madrid's main kit colour?"], ["أبيض", "White"], [["أحمر", "Red"], ["أزرق", "Blue"], ["أسود", "Black"]]),
  M("clasico", 3, ["ما ألوان قميص برشلونة الأساسية؟", "What are Barcelona's main kit colours?"], ["الأزرق والأحمر", "Blue and red"], [["الأبيض والأسود", "White and black"], ["الأخضر والأبيض", "Green and white"], ["الأصفر والأزرق", "Yellow and blue"]]),
  M("clasico", 4, ["من هو الهداف التاريخي للكلاسيكو؟", "Who is the all-time top scorer in El Clásico?"], ["ليونيل ميسي", "Lionel Messi"], [["كريستيانو رونالدو", "Cristiano Ronaldo"], ["بيليه", "Pelé"], ["كريم بنزيما", "Karim Benzema"]], true),
  M("clasico", 4, ["أي لاعب سجل أكبر عدد أهداف في الكلاسيكو مع ريال مدريد؟", "Which player scored the most El Clásico goals for Real Madrid?"], ["كريستيانو رونالدو", "Cristiano Ronaldo"], [["كريم بنزيما", "Karim Benzema"], ["غاريث بيل", "Gareth Bale"], ["راؤول", "Raúl"]], true),
  M("clasico", 5, ["في أي عام تأسس نادي ريال مدريد؟", "In which year was Real Madrid founded?"], ["1902", "1902"], [["1899", "1899"], ["1910", "1910"], ["1928", "1928"]], true),
  M("clasico", 5, ["في أي عام تأسس نادي برشلونة؟", "In which year was Barcelona founded?"], ["1899", "1899"], [["1902", "1902"], ["1920", "1920"], ["1910", "1910"]], true),

  // ---- دوري أبطال أوروبا (champions-league)
  M("champions-league", 1, ["أي نادٍ إنجليزي فاز بدوري أبطال أوروبا عام 2019؟", "Which English club won the Champions League in 2019?"], ["ليفربول", "Liverpool"], [["توتنهام", "Tottenham"], ["مانشستر سيتي", "Manchester City"], ["تشيلسي", "Chelsea"]]),
  M("champions-league", 1, ["أي نادٍ فاز بدوري أبطال أوروبا عام 2024؟", "Which club won the Champions League in 2024?"], ["ريال مدريد", "Real Madrid"], [["بايرن ميونخ", "Bayern Munich"], ["مانشستر سيتي", "Manchester City"], ["إنتر ميلان", "Inter Milan"]], true),
  M("champions-league", 2, ["أي نادٍ فاز بالبطولة عام 2023؟", "Which club won the Champions League in 2023?"], ["مانشستر سيتي", "Manchester City"], [["إنتر ميلان", "Inter Milan"], ["ريال مدريد", "Real Madrid"], ["ليفربول", "Liverpool"]], true),
  M("champions-league", 2, ["أي نادٍ إسباني فاز بالبطولة أكثر من غيره؟", "Which Spanish club has won the most titles?"], ["ريال مدريد", "Real Madrid"], [["برشلونة", "Barcelona"], ["أتلتيكو مدريد", "Atlético Madrid"], ["إشبيلية", "Sevilla"]], true),
  M("champions-league", 3, ["أي نادٍ إيطالي فاز بدوري الأبطال سبع مرات؟", "Which Italian club has won the Champions League seven times?"], ["ميلان", "AC Milan"], [["يوفنتوس", "Juventus"], ["إنتر ميلان", "Inter Milan"], ["روما", "Roma"]], true),
  M("champions-league", 3, ["أي نادٍ فاز بالبطولة أول مرة عام 1956؟", "Which club won the first European Cup in 1956?"], ["ريال مدريد", "Real Madrid"], [["أيندهوفن", "Eindhoven"], ["بنفيكا", "Benfica"], ["ميلان", "AC Milan"]], true),
  M("champions-league", 4, ["في أي مدينة أُقيم نهائي دوري أبطال أوروبا 2024؟", "In which city was the 2024 Champions League final played?"], ["لندن", "London"], [["ميونخ", "Munich"], ["مدريد", "Madrid"], ["باريس", "Paris"]], true),
  M("champions-league", 4, ["أي فريق خسر نهائي دوري الأبطال عام 2005 أمام ليفربول؟", "Which team lost the 2005 final to Liverpool?"], ["ميلان", "AC Milan"], [["برشلونة", "Barcelona"], ["إنتر ميلان", "Inter Milan"], ["ريال مدريد", "Real Madrid"]], true),
  M("champions-league", 5, ["في أي موسم فاز بايرن ميونخ بالبطولة لأول مرة؟", "In which season did Bayern Munich first win the European Cup?"], ["1974", "1974"], [["1970", "1970"], ["1976", "1976"], ["1982", "1982"]], true),
  M("champions-league", 5, ["ما اسم الكأس الذي كان يُسمى قبل تغيير الاسم إلى دوري الأبطال؟", "What was the competition called before it became the Champions League?"], ["كأس الأندية الأوروبية البطلة", "European Champion Clubs' Cup"], [["كأس أمم أوروبا", "European Championship"], ["كأس الاتحاد الأوروبي", "UEFA Cup"], ["كأس الدوري الأوروبي", "Europa Cup"]], true),
];
