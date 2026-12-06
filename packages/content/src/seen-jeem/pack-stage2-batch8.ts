// Question bank expansion, stage 2 (batch 8): categories still short of 20. Every question is flagged for owner review.
import { M } from "./compact";
import type { Question } from "./kit";

export const STAGE2_BATCH8: Question[] = [
  M("player-names", 2, ["ما الاسم الأول للاعب فينيسيوس جونيور؟", "What is the first name of Vinícius Júnior?"], ["فينيسيوس", "Vinícius"], [["رودريغو", "Rodrygo"], ["غابرييل", "Gabriel"], ["لوكاس", "Lucas"]], true),
  M("player-names", 3, ["ما الاسم الأول للاعب ساديو ماني؟", "What is the first name of Sadio Mané?"], ["ساديو", "Sadio"], [["محمد", "Mohamed"], ["إبراهيما", "Ibrahima"], ["عثمان", "Ousmane"]], true),
  M("player-names", 2, ["ما الاسم الأول للاعب كيفن دي بروينه؟", "What is the first name of Kevin De Bruyne?"], ["كيفن", "Kevin"], [["كيليان", "Kylian"], ["توماس", "Thomas"], ["جوردان", "Jordan"]], true),
  M("where-jo", 3, ["في أي مدينة تقع جامعة اليرموك؟", "In which city is Yarmouk University?"], ["إربد", "Irbid"], [["عمّان", "Amman"], ["الزرقاء", "Zarqa"], ["الكرك", "Karak"]], true),
  M("where-jo", 1, ["ما أكبر مدينة في الأردن؟", "What is the largest city in Jordan?"], ["عمّان", "Amman"], [["الزرقاء", "Zarqa"], ["إربد", "Irbid"], ["العقبة", "Aqaba"]], true),
  M("wc2026", 3, ["أي ملعب يستضيف نهائي كأس العالم 2026؟", "Which stadium hosts the 2026 World Cup final?"], ["ملعب ميتلايف", "MetLife Stadium"], [["ملعب سوفي", "SoFi Stadium"], ["ملعب روز بول", "Rose Bowl"], ["ملعب الأزتيكا", "Estadio Azteca"]], true),
  M("wc2026", 4, ["كم ملعباً يستضيف مباريات كأس العالم 2026؟", "How many stadiums host matches at the 2026 World Cup?"], ["16", "16"], [["12", "12"], ["20", "20"], ["8", "8"]], true),
  M("ronaldo", 3, ["كم مرة فاز كريستيانو رونالدو بالكرة الذهبية؟", "How many times has Cristiano Ronaldo won the Ballon d'Or?"], ["5", "5"], [["3", "3"], ["4", "4"], ["6", "6"]], true),
  M("ronaldo", 3, ["مع أي نادٍ فاز كريستيانو رونالدو بدوري أبطال أوروبا لأول مرة عام 2008؟", "With which club did Cristiano Ronaldo first win the Champions League, in 2008?"], ["مانشستر يونايتد", "Manchester United"], [["ريال مدريد", "Real Madrid"], ["يوفنتوس", "Juventus"], ["تشيلسي", "Chelsea"]], true),
  M("world-cup", 3, ["أي منتخب فاز بكأس العالم 1990؟", "Which team won the 1990 World Cup?"], ["ألمانيا الغربية", "West Germany"], [["الأرجنتين", "Argentina"], ["إيطاليا", "Italy"], ["إنجلترا", "England"]], true),
  M("world-cup", 2, ["أي منتخب فاز بكأس العالم 2014؟", "Which team won the 2014 World Cup?"], ["ألمانيا", "Germany"], [["الأرجنتين", "Argentina"], ["هولندا", "Netherlands"], ["البرازيل", "Brazil"]], true),
  M("leaders", 4, ["من كان أول رئيس للهند؟", "Who was the first President of India?"], ["راجيندرا براساد", "Rajendra Prasad"], [["ماهاتما غاندي", "Mahatma Gandhi"], ["سردار باتيل", "Sardar Patel"], ["بي آر أمبيدكار", "B. R. Ambedkar"]], true),
  M("leaders", 4, ["من أسس الإمبراطورية المغولية في الهند عام 1526؟", "Who founded the Mughal Empire in India in 1526?"], ["بابر", "Babur"], [["أكبر", "Akbar"], ["شاه جهان", "Shah Jahan"], ["همايون", "Humayun"]], true),
];
