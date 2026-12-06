// Question bank expansion, stage 2 (batch 7): categories still short of 20. Every question is flagged for owner review.
import { M } from "./compact";
import type { Question } from "./kit";

export const STAGE2_BATCH7: Question[] = [
  M("champions-league", 3, ["أي نادٍ فاز بدوري أبطال أوروبا عام 2012 في نهائي ميونخ؟", "Which club won the 2012 Champions League final in Munich?"], ["تشيلسي", "Chelsea"], [["بايرن ميونخ", "Bayern Munich"], ["برشلونة", "Barcelona"], ["مانشستر يونايتد", "Manchester United"]], true),
  M("champions-league", 3, ["في أي ملعب أُقيم نهائي دوري أبطال أوروبا 2024؟", "At which stadium was the 2024 Champions League final held?"], ["ويمبلي", "Wembley"], [["أليانز أرينا", "Allianz Arena"], ["سانتياغو بيرنابيو", "Santiago Bernabéu"], ["كامب نو", "Camp Nou"]], true),
  M("champions-league", 3, ["كم مرة فاز ليفربول بدوري أبطال أوروبا؟", "How many times has Liverpool won the Champions League?"], ["6", "6"], [["4", "4"], ["5", "5"], ["7", "7"]], true),
  M("world-cup", 3, ["أي منتخب فاز بكأس العالم 1966؟", "Which team won the 1966 World Cup?"], ["إنجلترا", "England"], [["ألمانيا", "Germany"], ["البرازيل", "Brazil"], ["الأرجنتين", "Argentina"]], true),
  M("world-cup", 3, ["أي منتخب فاز بكأس العالم 1974؟", "Which team won the 1974 World Cup?"], ["ألمانيا الغربية", "West Germany"], [["هولندا", "Netherlands"], ["بولندا", "Poland"], ["إيطاليا", "Italy"]], true),
  M("barcelona", 2, ["من هو هداف برشلونة التاريخي؟", "Who is Barcelona's all-time top scorer?"], ["ليونيل ميسي", "Lionel Messi"], [["تشافي هيرنانديز", "Xavi Hernández"], ["أندريس إنييستا", "Andrés Iniesta"], ["يوهان كرويف", "Johan Cruyff"]], true),
  M("languages", 1, ["ما اللغة الرسمية في كوريا الجنوبية؟", "What is the official language of South Korea?"], ["الكورية", "Korean"], [["اليابانية", "Japanese"], ["الصينية", "Chinese"], ["التايلاندية", "Thai"]], true),
  M("languages", 1, ["ما اللغة الرسمية في الصين؟", "What is the official language of China?"], ["الماندرين", "Mandarin Chinese"], [["اليابانية", "Japanese"], ["الكورية", "Korean"], ["التايلاندية", "Thai"]], true),
  M("riddles", 2, ["ما الشيء الذي له مفاتيح ولا يفتح أي قفل؟", "What has keys but cannot open any lock?"], ["البيانو", "A piano"], [["الآلة الكاتبة", "A typewriter"], ["الحاسوب", "A computer"], ["المفتاح", "A key"]], true),
  M("riddles", 3, ["ما الشيء الذي يُمسَك ولا يُرمى؟", "What can you catch but not throw?"], ["الزكام", "A cold"], [["الكرة", "A ball"], ["الحجر", "A stone"], ["الكلمة", "A word"]], true),
  M("proverbs-riddles", 2, ["ما المثل الذي معناه أن الشيء المضمون خير من الوعد؟", "Which proverb means a sure thing in hand beats a promise of more?"], ["عصفور في اليد خير من عشرة على الشجرة", "A bird in the hand is worth ten in the bush"], [["من جدّ وجد", "Whoever strives, finds"], ["الصبر مفتاح الفرج", "Patience is the key to relief"], ["ليس كل ما يلمع ذهباً", "Not all that glitters is gold"]], true),
  M("animals", 2, ["أي حيوان ينام بعين واحدة مفتوحة؟", "Which animal sleeps with one eye open?"], ["الدولفين", "Dolphin"], [["الحصان", "Horse"], ["الزرافة", "Giraffe"], ["الفيل", "Elephant"]], true),
  M("league-names", 3, ["ما اسم الدوري البرتغالي الممتاز؟", "What is the name of the Portuguese top league?"], ["الدوري البرتغالي (بريميرا ليغا)", "Primeira Liga"], [["الإيريديفيزي", "Eredivisie"], ["السوبر ليغ التركي", "Süper Lig"], ["الاسكتلندي الممتاز", "Scottish Premiership"]], true),
  M("league-names", 3, ["ما اسم الدوري الهولندي الممتاز؟", "What is the name of the Dutch top league?"], ["الإيريديفيزي", "Eredivisie"], [["بريميرا ليغا", "Primeira Liga"], ["السوبر ليغ التركي", "Süper Lig"], ["الاسكتلندي الممتاز", "Scottish Premiership"]], true),
  M("world-football", 2, ["أي منتخب فاز بكأس العالم 2010؟", "Which team won the 2010 World Cup?"], ["إسبانيا", "Spain"], [["هولندا", "Netherlands"], ["ألمانيا", "Germany"], ["أوروغواي", "Uruguay"]], true),
  M("world-football", 3, ["أي دولة فازت بكأس أمم أوروبا 2004؟", "Which country won the 2004 European Championship?"], ["اليونان", "Greece"], [["البرتغال", "Portugal"], ["التشيك", "Czech Republic"], ["الدنمارك", "Denmark"]], true),
  M("world-football", 4, ["أي منتخب فاز بأول بطولة لكأس الأمم الأفريقية عام 1957؟", "Which team won the first Africa Cup of Nations in 1957?"], ["مصر", "Egypt"], [["غانا", "Ghana"], ["إثيوبيا", "Ethiopia"], ["المغرب", "Morocco"]], true),
];
