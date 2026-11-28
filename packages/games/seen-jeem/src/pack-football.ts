// Football categories. Written for Pingo; `review` = please double-check the fact.
import { M } from "./compact";
import type { Question } from "./kit";

export const FOOTBALL: Question[] = [
  // ---- كرة قدم عالمية (world-football)
  M("world-football", 1, ["من يلقّب بـ«الملك» في كرة القدم؟", "Who is nicknamed «The King» in football?"], ["بيليه", "Pelé"], [["مارادونا", "Maradona"], ["زيدان", "Zidane"], ["ميسي", "Messi"]]),
  M("world-football", 1, ["أي نادٍ يُلقّب بـ«الشياطين الحمر»؟", "Which club is nicknamed «The Red Devils»?"], ["مانشستر يونايتد", "Manchester United"], [["ليفربول", "Liverpool"], ["إشبيلية", "Sevilla"], ["ميلان", "AC Milan"]]),
  M("world-football", 2, ["أي نادٍ فاز بدوري أبطال أوروبا في موسم 2023؟", "Which club won the Champions League in 2023?"], ["مانشستر سيتي", "Manchester City"], [["إنتر ميلان", "Inter Milan"], ["ريال مدريد", "Real Madrid"], ["بايرن ميونخ", "Bayern Munich"]]),
  M("world-football", 2, ["في أي دولة يقع نادي أياكس؟", "Which country is Ajax from?"], ["هولندا", "Netherlands"], [["بلجيكا", "Belgium"], ["ألمانيا", "Germany"], ["البرتغال", "Portugal"]]),
  M("world-football", 3, ["من فاز بالكرة الذهبية عام 2024؟", "Who won the Ballon d'Or in 2024?"], ["رودري", "Rodri"], [["فينيسيوس", "Vinícius Júnior"], ["هالاند", "Haaland"], ["بلينغهام", "Bellingham"]], true),
  M("world-football", 3, ["من هو أفضل هداف في تاريخ الدوري الإنجليزي؟", "Who is the record scorer in the Premier League?"], ["هاري كين", "Harry Kane"], [["ألان شيرر", "Alan Shearer"], ["ويين روني", "Wayne Rooney"], ["تيري هنري", "Thierry Henry"]], true),
  M("world-football", 4, ["ما اللقب الذي يُمنح لأفضل هداف في الدوري الإنجليزي؟", "What award goes to the top scorer in the Premier League?"], ["الحذاء الذهبي", "Golden Boot"], [["الكرة الذهبية", "Golden Ball"], ["القفاز الذهبي", "Golden Glove"], ["الجائزة الفضية", "Silver award"]]),
  M("world-football", 4, ["أي ملعب يُعد الأكبر في إنجلترا؟", "Which stadium is the largest in England?"], ["ويمبلي", "Wembley"], [["أولد ترافورد", "Old Trafford"], ["أنفيلد", "Anfield"], ["الإمارات", "Emirates"]], true),
  M("world-football", 5, ["من الهداف التاريخي لدوري أبطال أوروبا؟", "Who is the all-time top scorer in the Champions League?"], ["كريستيانو رونالدو", "Cristiano Ronaldo"], [["ليفاندوفسكي", "Lewandowski"], ["بنزيما", "Benzema"], ["ميسي", "Messi"]], true),
  M("world-football", 5, ["أي نادٍ يُلقّب بـ«الملكي»؟", "Which club is nicknamed «El Real»?"], ["ريال مدريد", "Real Madrid"], [["برشلونة", "Barcelona"], ["أتلتيكو مدريد", "Atlético Madrid"], ["فالنسيا", "Valencia"]]),

  // ---- كأس عالم (world-cup)
  M("world-cup", 1, ["كم مرة فازت البرازيل بكأس العالم؟", "How many times has Brazil won the World Cup?"], ["5", "5"], [["3", "3"], ["4", "4"], ["6", "6"]]),
  M("world-cup", 1, ["أين أُقيمت أول بطولة لكأس العالم عام 1930؟", "Where was the first World Cup held in 1930?"], ["الأوروغواي", "Uruguay"], [["البرازيل", "Brazil"], ["إيطاليا", "Italy"], ["فرنسا", "France"]]),
  M("world-cup", 2, ["أي منتخب فاز بكأس العالم 1998؟", "Which team won the 1998 World Cup?"], ["فرنسا", "France"], [["البرازيل", "Brazil"], ["إيطاليا", "Italy"], ["ألمانيا", "Germany"]]),
  M("world-cup", 2, ["أي منتخب عربي كان أول من تأهل لكأس العالم؟", "Which Arab team was the first to qualify for the World Cup?"], ["مصر", "Egypt"], [["المغرب", "Morocco"], ["السعودية", "Saudi Arabia"], ["تونس", "Tunisia"]], true),
  M("world-cup", 3, ["في أي عام أُقيمت أول بطولة لكأس العالم للسيدات؟", "In which year was the first Women's World Cup held?"], ["1991", "1991"], [["1995", "1995"], ["1987", "1987"], ["2003", "2003"]], true),
  M("world-cup", 3, ["من أكثر لاعب سجل أهدافاً في تاريخ كأس العالم؟", "Who has scored the most goals in World Cup history?"], ["ميروسلاف كلوزه", "Miroslav Klose"], [["رونالدو البرازيلي", "Ronaldo Nazário"], ["ميسي", "Messi"], ["بيليه", "Pelé"]], true),
  M("world-cup", 4, ["كم منتخباً سيشارك في كأس العالم 2026؟", "How many teams will play in the 2026 World Cup?"], ["48", "48"], [["32", "32"], ["24", "24"], ["40", "40"]]),
  M("world-cup", 4, ["كم مرة شاركت البرازيل في كأس العالم حتى 2022؟", "How many times has Brazil played in the World Cup up to 2022?"], ["22", "22"], [["18", "18"], ["20", "20"], ["24", "24"]], true),
  M("world-cup", 5, ["في أي عام أُقيمت أول كأس عالم في قارة آسيا؟", "In which year was the first World Cup held in Asia?"], ["2002", "2002"], [["1998", "1998"], ["2006", "2006"], ["1994", "1994"]]),
  M("world-cup", 5, ["أي دولة استضافت كأس العالم 2010؟", "Which country hosted the 2010 World Cup?"], ["جنوب أفريقيا", "South Africa"], [["البرازيل", "Brazil"], ["روسيا", "Russia"], ["ألمانيا", "Germany"]]),

  // ---- كأس العالم ٢٠٢٢ (wc2022)
  M("wc2022", 1, ["في أي دولة أُقيمت كأس العالم 2022؟", "Which country hosted the 2022 World Cup?"], ["قطر", "Qatar"], [["السعودية", "Saudi Arabia"], ["الإمارات", "UAE"], ["المغرب", "Morocco"]]),
  M("wc2022", 2, ["من فاز بالحذاء الذهبي في كأس العالم 2022؟", "Who won the Golden Boot at the 2022 World Cup?"], ["كيليان مبابي", "Kylian Mbappé"], [["ليونيل ميسي", "Lionel Messi"], ["أنطوان غريزمان", "Antoine Griezmann"], ["ريتشارليسون", "Richarlison"]]),
  M("wc2022", 2, ["أي منتخب عربي وصل إلى نصف نهائي كأس العالم 2022؟", "Which Arab team reached the 2022 World Cup semi-finals?"], ["المغرب", "Morocco"], [["تونس", "Tunisia"], ["السعودية", "Saudi Arabia"], ["مصر", "Egypt"]]),
  M("wc2022", 3, ["من كان مدرب الأرجنتين في كأس العالم 2022؟", "Who coached Argentina at the 2022 World Cup?"], ["ليونيل سكالوني", "Lionel Scaloni"], [["خورخي سامباولي", "Jorge Sampaoli"], ["خوسيه ماريا باسانيغا", "José María Bauza"], ["خوسيه بيكيرمان", "José Pekerman"]], true),
  M("wc2022", 3, ["في أي ملعب أُقيمت المباراة النهائية لكأس العالم 2022؟", "Which stadium hosted the 2022 World Cup final?"], ["لوسيل", "Lusail"], [["الخليفة الدولي", "Khalifa International"], ["البيت", "Al Bayt"], ["الجنوب", "Al Janoub"]]),
  M("wc2022", 4, ["كم هدفاً سجل مبابي في نهائي كأس العالم 2022؟", "How many goals did Mbappé score in the 2022 final?"], ["3", "3"], [["2", "2"], ["1", "1"], ["4", "4"]]),
  M("wc2022", 4, ["كم منتخباً عربياً تأهل إلى كأس العالم 2022؟", "How many Arab teams qualified for the 2022 World Cup?"], ["4", "4"], [["3", "3"], ["5", "5"], ["6", "6"]], true),
  M("wc2022", 5, ["من حارس مرمى الأرجنتين الذي أنقذ ركلات الترجيح في نهائي 2022؟", "Which Argentina goalkeeper saved penalties in the 2022 final shootout?"], ["إيميلiano مارتينيز", "Emiliano Martínez"], [["دوني أونانا", "Yann Sommer"], ["ألفونسو", "Alphonse"], ["أليسون", "Alisson"]], true),

  // ---- ميسي (messi)
  M("messi", 1, ["في أي مدينة وُلد ليونيل ميسي؟", "In which city was Lionel Messi born?"], ["روزاريو", "Rosario"], [["بوينس آيرس", "Buenos Aires"], ["قرطبة", "Córdoba"], ["مار ديل بلاتا", "Mar del Plata"]]),
  M("messi", 1, ["أي نادٍ بدأ فيه ميسي مسيرته الاحترافية؟", "Which club did Messi start his professional career with?"], ["برشلونة", "Barcelona"], [["ريال مدريد", "Real Madrid"], ["بارما", "Parma"], ["أتلتيكو مدريد", "Atlético Madrid"]]),
  M("messi", 2, ["في أي سنة فاز ميسي بكأس العالم؟", "In which year did Messi win the World Cup?"], ["2022", "2022"], [["2014", "2014"], ["2018", "2018"], ["2010", "2010"]]),
  M("messi", 2, ["أي رقم كان يرتديه ميسي مع برشلونة؟", "Which number did Messi wear at Barcelona?"], ["10", "10"], [["7", "7"], ["9", "9"], ["11", "11"]]),
  M("messi", 3, ["أي نادٍ انتقل إليه ميسي عام 2021؟", "Which club did Messi join in 2021?"], ["باريس سان جيرمان", "Paris Saint-Germain"], [["مانشستر سيتي", "Manchester City"], ["يوفنتوس", "Juventus"], ["ريال مدريد", "Real Madrid"]]),
  M("messi", 3, ["كم مرة فاز ميسي بدوري أبطال أوروبا؟", "How many Champions League titles has Messi won?"], ["4", "4"], [["3", "3"], ["5", "5"], ["2", "2"]], true),
  M("messi", 4, ["أي نادٍ أمريكي انضم إليه ميسي عام 2023؟", "Which American club did Messi join in 2023?"], ["إنتر ميامي", "Inter Miami"], [["لوس أنجلوس غالاكسي", "LA Galaxy"], ["نيويورك سيتي", "New York City FC"], ["أتلانتا يونايتد", "Atlanta United"]]),
  M("messi", 4, ["كم كرة ذهبية فاز بها ميسي حتى 2023؟", "How many Ballon d'Or awards had Messi won up to 2023?"], ["8", "8"], [["5", "5"], ["6", "6"], ["7", "7"]], true),
  M("messi", 5, ["من أي دولة فاز ميسي بكوبا أمريكا 2021؟", "Which country did Messi win the 2021 Copa América with?"], ["الأرجنتين", "Argentina"], [["البرازيل", "Brazil"], ["تشيلي", "Chile"], ["أوروغواي", "Uruguay"]]),
  M("messi", 5, ["ما الجائزة التي فاز بها ميسي كأفضل لاعب في كأس العالم 2014؟", "Which award did Messi win as best player at the 2014 World Cup?"], ["الكرة الذهبية", "Golden Ball"], [["الحذاء الذهبي", "Golden Boot"], ["القفاز الذهبي", "Golden Glove"], ["جائزة لاعب المباراة", "Man of the Match"]], true),

  // ---- كريستيانو رونالدو (ronaldo)
  M("ronaldo", 1, ["في أي جزيرة وُلد كريستيانو رونالدو؟", "On which island was Cristiano Ronaldo born?"], ["ماديرا", "Madeira"], [["الأزور", "Azores"], ["كناري", "Canary Islands"], ["مالطا", "Malta"]]),
  M("ronaldo", 1, ["ما الدوري الذي لعب فيه رونالدو مع مانشستر يونايتد؟", "Which league did Ronaldo play in for Manchester United?"], ["البريميرليغ", "Premier League"], [["الليغا", "La Liga"], ["سيري أ", "Serie A"], ["بوندسليغا", "Bundesliga"]]),
  M("ronaldo", 2, ["أي نادٍ لعب فيه رونالدو في إيطاليا؟", "Which Italian club did Ronaldo play for?"], ["يوفنتوس", "Juventus"], [["إنتر ميلان", "Inter Milan"], ["ميلان", "AC Milan"], ["روما", "Roma"]]),
  M("ronaldo", 2, ["في أي عام فاز رونالدو بدوري أبطال أوروبا لأول مرة؟", "In which year did Ronaldo first win the Champions League?"], ["2008", "2008"], [["2007", "2007"], ["2009", "2009"], ["2010", "2010"]]),
  M("ronaldo", 3, ["كم كرة ذهبية فاز بها رونالدو؟", "How many Ballon d'Or awards has Ronaldo won?"], ["5", "5"], [["3", "3"], ["4", "4"], ["6", "6"]], true),
  M("ronaldo", 3, ["أي منتخب قاده رونالدو للقب كأس أوروبا 2016؟", "Which national team did Ronaldo lead to the 2016 European Championship?"], ["البرتغال", "Portugal"], [["إسبانيا", "Spain"], ["فرنسا", "France"], ["ألمانيا", "Germany"]]),
  M("ronaldo", 4, ["كم مرة فاز رونالدو بالدوري الإنجليزي؟", "How many Premier League titles did Ronaldo win?"], ["3", "3"], [["2", "2"], ["4", "4"], ["5", "5"]], true),
  M("ronaldo", 4, ["أي نادٍ انتقل إليه رونالدو عام 2018؟", "Which club did Ronaldo move to in 2018?"], ["يوفنتوس", "Juventus"], [["باريس سان جيرمان", "PSG"], ["بايرن ميونخ", "Bayern Munich"], ["تشيلسي", "Chelsea"]], true),
  M("ronaldo", 5, ["كم هدفاً سجل رونالدو في دوري أبطال أوروبا تقريباً؟", "Roughly how many Champions League goals did Ronaldo score?"], ["140", "140"], [["60", "60"], ["90", "90"], ["200", "200"]], true),
  M("ronaldo", 5, ["أين بدأ رونالدو مسيرته الاحترافية؟", "Where did Ronaldo start his professional career?"], ["سبورتينغ لشبونة", "Sporting CP"], [["بنفيكا", "Benfica"], ["بورتو", "Porto"], ["أياكس", "Ajax"]]),
];
