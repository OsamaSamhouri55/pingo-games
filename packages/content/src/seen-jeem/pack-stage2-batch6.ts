// Question bank expansion, stage 2 (batch 6): general-knowledge categories near 20. Every question is flagged for owner review.
import { M } from "./compact";
import type { Question } from "./kit";

export const STAGE2_BATCH6: Question[] = [
  M("which-country", 1, ["ما الدولة التي تشتهر بالسامبا والكرنفال وتستضيف تمثال المسيح المخلّص؟", "Which country is famous for samba and carnival and hosts the Christ the Redeemer statue?"], ["البرازيل", "Brazil"], [["الأرجنتين", "Argentina"], ["البيرو", "Peru"], ["كولومبيا", "Colombia"]], true),
  M("which-country", 1, ["ما الدولة التي تضم الأهرامات وبحيرة ناصر؟", "Which country has the pyramids and Lake Nasser?"], ["مصر", "Egypt"], [["السودان", "Sudan"], ["ليبيا", "Libya"], ["تونس", "Tunisia"]], true),
  M("which-country", 1, ["في أي دولة توجد ساعة بيغ بن؟", "Which country is home to Big Ben?"], ["المملكة المتحدة", "United Kingdom"], [["أيرلندا", "Ireland"], ["أستراليا", "Australia"], ["كندا", "Canada"]], true),
  M("which-country", 2, ["في أي دولة تقع مدينة البتراء الأثرية؟", "Which country has the ancient city of Petra?"], ["الأردن", "Jordan"], [["لبنان", "Lebanon"], ["سوريا", "Syria"], ["العراق", "Iraq"]], true),
  M("which-city", 1, ["في أي مدينة يقع برج إيفل؟", "In which city is the Eiffel Tower?"], ["باريس", "Paris"], [["ليون", "Lyon"], ["مرسيليا", "Marseille"], ["نيس", "Nice"]], true),
  M("which-city", 1, ["في أي مدينة تقع الكعبة المشرفة؟", "In which city is the Kaaba?"], ["مكة المكرمة", "Mecca"], [["المدينة المنورة", "Medina"], ["الرياض", "Riyadh"], ["جدة", "Jeddah"]], true),
  M("which-city", 1, ["في أي مدينة يقع تمثال الحرية؟", "In which city is the Statue of Liberty?"], ["نيويورك", "New York"], [["بوسطن", "Boston"], ["واشنطن", "Washington"], ["فيلادلفيا", "Philadelphia"]], true),
  M("which-city", 2, ["في أي مدينة تقع أيا صوفيا؟", "In which city is Hagia Sophia?"], ["إسطنبول", "Istanbul"], [["أنقرة", "Ankara"], ["إزمير", "Izmir"], ["بورصة", "Bursa"]], true),
  M("medicine", 1, ["ما الفيتامين الذي يصنعه الجسم من أشعة الشمس؟", "Which vitamin does the body make from sunlight?"], ["فيتامين د", "Vitamin D"], [["فيتامين سي", "Vitamin C"], ["فيتامين أ", "Vitamin A"], ["فيتامين ك", "Vitamin K"]], true),
  M("medicine", 1, ["ما العضو المسؤول عن ضخ الدم في الجسم؟", "Which organ pumps blood around the body?"], ["القلب", "The heart"], [["الكبد", "The liver"], ["الرئتان", "The lungs"], ["الكلى", "The kidneys"]], true),
  M("medicine", 3, ["كم عظمة تقريباً في جسم الإنسان البالغ؟", "Roughly how many bones does an adult human have?"], ["206", "206"], [["180", "180"], ["250", "250"], ["300", "300"]], true),
  M("medicine", 2, ["أي هرمون يُنظّم سكر الدم ويفرزه البنكرياس؟", "Which hormone regulating blood sugar is made by the pancreas?"], ["الإنسولين", "Insulin"], [["الأدرينالين", "Adrenaline"], ["الثيروكسين", "Thyroxine"], ["الميلاتونين", "Melatonin"]], true),
  M("hungry", 1, ["ما الطبق الإيطالي المكوّن من طبقات المعكرونة واللحم المفروم وصلصة البشاميل؟", "Which Italian dish has layers of pasta, minced meat and béchamel?"], ["اللازانيا", "Lasagna"], [["البيتزا", "Pizza"], ["الريزوتو", "Risotto"], ["الكاربونارا", "Carbonara"]], true),
  M("hungry", 1, ["ما الطبق الياباني المكوّن من السمك النيء فوق الأرز؟", "Which Japanese dish is raw fish served on rice?"], ["السوشي", "Sushi"], [["الرامن", "Ramen"], ["التيمبورا", "Tempura"], ["الياكيتوري", "Yakitori"]], true),
  M("hungry", 2, ["ما الطبق المكسيكي الذي يُحشى ويُلف في التورتيلا؟", "Which Mexican dish is filling wrapped in a tortilla?"], ["التاكو", "Tacos"], [["الغواكامولي", "Guacamole"], ["التشوروس", "Churros"], ["الكاتشب", "Ketchup"]], true),
  M("hungry", 3, ["ما الحلوى الهندية المقلية المغموسة في القطر؟", "Which Indian sweet is fried dough soaked in syrup?"], ["غولاب جامون", "Gulab jamun"], [["الكهير", "Kheer"], ["اللادو", "Ladoo"], ["البرفي", "Barfi"]], true),
  M("cars", 1, ["أي دولة تصنع سيارات تويوتا؟", "Which country makes Toyota cars?"], ["اليابان", "Japan"], [["كوريا الجنوبية", "South Korea"], ["ألمانيا", "Germany"], ["الصين", "China"]], true),
  M("cars", 3, ["أي شركة أنتجت سيارة «موديل تي» عام 1908؟", "Which company produced the Model T in 1908?"], ["فورد", "Ford"], [["جنرال موتورز", "General Motors"], ["كرايسلر", "Chrysler"], ["شيفروليه", "Chevrolet"]], true),
  M("aviation", 2, ["ما الطائرة المدنية الأسرع من الصوت التي خدمت حتى عام 2003؟", "Which supersonic airliner flew until 2003?"], ["الكونكورد", "Concorde"], [["بوينغ 747", "Boeing 747"], ["إيرباص A380", "Airbus A380"], ["بوينغ 707", "Boeing 707"]], true),
  M("geography", 1, ["ما أكبر محيط في العالم؟", "What is the largest ocean?"], ["المحيط الهادئ", "Pacific Ocean"], [["المحيط الأطلسي", "Atlantic Ocean"], ["المحيط الهندي", "Indian Ocean"], ["المحيط المتجمد الشمالي", "Arctic Ocean"]], true),
  M("biography", 1, ["من مخترع المصباح الكهربائي المتوهج العملي؟", "Who invented the practical incandescent light bulb?"], ["توماس إديسون", "Thomas Edison"], [["نيكولا تيسلا", "Nikola Tesla"], ["ألكسندر غراهام بيل", "Alexander Graham Bell"], ["مايكل فاراداي", "Michael Faraday"]], true),
  M("animals", 3, ["كم قلباً لدى الأخطبوط؟", "How many hearts does an octopus have?"], ["ثلاثة", "Three"], [["واحد", "One"], ["اثنان", "Two"], ["أربعة", "Four"]], true),
  M("watches", 1, ["في أي دولة تقع شركة رولكس؟", "In which country is the Rolex company based?"], ["سويسرا", "Switzerland"], [["ألمانيا", "Germany"], ["فرنسا", "France"], ["اليابان", "Japan"]], true),
  M("watches", 2, ["أي شركة يابانية تصنع ساعات «جي شوك»؟", "Which Japanese company makes G-Shock watches?"], ["كاسيو", "Casio"], [["تيسوت", "Tissot"], ["أوميغا", "Omega"], ["سواتش", "Swatch"]], true),
];
