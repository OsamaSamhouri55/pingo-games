// Jordanian categories. Written for Pingo; `review` marks facts the owner should double-check.
import { mcq, open, t, type Question } from "./kit";

const GOV = { amman: t("عمّان", "Amman"), irbid: t("إربد", "Irbid"), zarqa: t("الزرقاء", "Zarqa"), aqaba: t("العقبة", "Aqaba"), madaba: t("مادبا", "Madaba"),
  tafilah: t("الطفيلة", "Tafilah"), maan: t("معان", "Ma'an"), ajloun: t("عجلون", "Ajloun"), jerash: t("جرش", "Jerash"), karak: t("الكرك", "Karak"),
  balqa: t("البلقاء", "Balqa"), mafraq: t("المفرق", "Mafraq") };

export const JORDAN: Question[] = [
  // ---- الأردن
  mcq("jordan", 2, t("ما عملة الأردن؟", "What is Jordan's currency?"), t("الدينار", "The dinar"), [t("الليرة", "The lira"), t("الريال", "The riyal"), t("الدرهم", "The dirham")]),
  mcq("jordan", 3, t("ما اسم شركة الطيران الوطنية الأردنية؟", "What is Jordan's national airline?"), t("الملكية الأردنية", "Royal Jordanian"), [t("العربية للطيران", "Air Arabia"), t("طيران الخليج", "Gulf Air"), t("طيران ناس", "flynas")]),
  mcq("jordan", 4, t("في أي سنة تولّى الملك عبدالله الثاني الحكم؟", "In which year did King Abdullah II come to the throne?"), t("1999", "1999"), [t("1995", "1995"), t("2001", "2001"), t("1989", "1989")]),
  open("jordan", 4, t("ما أعلى جبل في الأردن؟", "What is the highest mountain in Jordan?"), t("جبل أم الدامي", "Jabal Umm al-Dami")),
  mcq("jordan", 5, t("ما اسم النشيد الوطني الأردني؟", "What is the name of Jordan's national anthem?"), t("عاش المليك", "Long Live the King"), [t("موطني", "Mawtini"), t("بلادي بلادي", "Biladi Biladi"), t("حماة الديار", "Humat ad-Diyar")]),

  // ---- وين بالأردن
  mcq("where-jo", 1, t("في أي محافظة يقع المدرّج الروماني؟", "In which governorate is the Roman Theatre?"), GOV.amman, [GOV.zarqa, GOV.balqa, GOV.madaba]),
  mcq("where-jo", 1, t("في أي محافظة يقع وادي رم؟", "In which governorate is Wadi Rum?"), GOV.aqaba, [GOV.maan, GOV.tafilah, GOV.karak]),
  mcq("where-jo", 2, t("في أي محافظة تقع أم قيس؟", "In which governorate is Umm Qais?"), GOV.irbid, [GOV.ajloun, GOV.jerash, GOV.mafraq]),
  mcq("where-jo", 2, t("في أي محافظة تقع قلعة الربض؟", "In which governorate is Ajloun Castle (Qal'at ar-Rabad)?"), GOV.ajloun, [GOV.irbid, GOV.jerash, GOV.balqa]),
  mcq("where-jo", 3, t("في أي محافظة تقع حمامات ماعين؟", "In which governorate are the Ma'in hot springs?"), GOV.madaba, [GOV.karak, GOV.balqa, GOV.amman]),
  mcq("where-jo", 3, t("في أي محافظة تقع محمية ضانا؟", "In which governorate is the Dana reserve?"), GOV.tafilah, [GOV.maan, GOV.karak, GOV.aqaba]),
  mcq("where-jo", 4, t("في أي محافظة تقع قلعة الشوبك؟", "In which governorate is Shobak Castle?"), GOV.maan, [GOV.tafilah, GOV.karak, GOV.aqaba]),
  mcq("where-jo", 4, t("في أي محافظة تقع واحة الأزرق؟", "In which governorate is the Azraq oasis?"), GOV.zarqa, [GOV.mafraq, GOV.amman, GOV.maan]),
  mcq("where-jo", 5, t("في أي محافظة يقع قصير عمرة؟", "In which governorate is Qusayr Amra?"), GOV.zarqa, [GOV.amman, GOV.mafraq, GOV.madaba]),
  mcq("where-jo", 5, t("في أي محافظة يقع سد الملك طلال؟", "In which governorate is the King Talal Dam?"), GOV.zarqa, [GOV.balqa, GOV.ajloun, GOV.irbid], true),

  // ---- شارع الجوعانين
  mcq("hungry", 1, t("ما الطبق الأردني المطبوخ بالجميد واللحم ويُقدّم على الأرز والشراك؟", "Which Jordanian dish is lamb cooked in jameed, served on rice and shrak?"), t("المنسف", "Mansaf"), [t("المقلوبة", "Maqluba"), t("المسخّن", "Musakhan"), t("الكبسة", "Kabsa")]),
  mcq("hungry", 2, t("ما المكوّن الرئيسي في التبّولة؟", "What is the main ingredient of tabbouleh?"), t("البقدونس", "Parsley"), [t("البرغل", "Bulgur"), t("الخس", "Lettuce"), t("النعنع", "Mint")]),
  mcq("hungry", 2, t("من أي بلد أصل السوشي؟", "Which country does sushi come from?"), t("اليابان", "Japan"), [t("الصين", "China"), t("كوريا", "Korea"), t("تايلاند", "Thailand")]),
  mcq("hungry", 3, t("أين يقع مطعم هاشم الشهير في عمّان؟", "Where is the famous Hashem restaurant in Amman?"), t("وسط البلد", "Downtown (al-Balad)"), [t("عبدون", "Abdoun"), t("الصويفية", "Sweifieh"), t("الشميساني", "Shmeisani")]),
  mcq("hungry", 3, t("ما الطبق الإيطالي المصنوع من طبقات العجين واللحم والصلصة؟", "Which Italian dish is layers of pasta, meat and sauce?"), t("اللازانيا", "Lasagne"), [t("الريزوتو", "Risotto"), t("البيتزا", "Pizza"), t("النيوكي", "Gnocchi")]),
  mcq("hungry", 4, t("من أي بلد أصل الشاورما (الدونر)؟", "Which country is shawarma (doner) originally from?"), t("تركيا", "Turkey"), [t("لبنان", "Lebanon"), t("مصر", "Egypt"), t("اليونان", "Greece")]),
  mcq("hungry", 5, t("أي شركة شعارها حرف M أصفر؟", "Which fast-food chain has a yellow M as its logo?"), t("ماكدونالدز", "McDonald's"), [t("برغر كينغ", "Burger King"), t("كنتاكي", "KFC"), t("هارديز", "Hardee's")]),

  // ---- سوبرماركت أردني
  mcq("jo-supermarket", 1, t("ما الحلوى المصنوعة من السميد والقطر وتُقطّع إلى معيّنات؟", "Which sweet is made of semolina and syrup and cut into diamonds?"), t("البسبوسة", "Basbousa"), [t("الكنافة", "Knafeh"), t("القطايف", "Qatayef"), t("المعمول", "Ma'amoul")], true),
  mcq("jo-supermarket", 2, t("ما الخلطة المكوّنة من الزعتر والسمّاق والسمسم؟", "What is the mix of thyme, sumac and sesame called?"), t("الزعتر", "Za'atar"), [t("الدقّة", "Dukkah"), t("البهارات السبعة", "Seven spices"), t("الكمّون", "Cumin")]),
  mcq("jo-supermarket", 3, t("ما الجبنة البيضاء المحفوظة في محلول الملح الشائعة في الأردن وفلسطين؟", "Which white cheese, kept in brine, is common in Jordan and Palestine?"), t("الجبنة النابلسية", "Nabulsi cheese"), [t("الشيدر", "Cheddar"), t("الموزاريلا", "Mozzarella"), t("الحلّوم", "Halloumi")], true),
  mcq("jo-supermarket", 3, t("ما الخبز الأردني الدائري السميك نسبياً المخبوز بالفرن؟", "Which round, fairly thick Jordanian bread is baked in an oven?"), t("الكماج", "Kmaj"), [t("الشراك", "Shrak"), t("الصمّون", "Samoon"), t("التورتيلا", "Tortilla")]),
  mcq("jo-supermarket", 4, t("بأي منتج تشتهر منطقة عجلون وجرش في شمال الأردن؟", "Which product is the Ajloun and Jerash area in northern Jordan known for?"), t("زيت الزيتون", "Olive oil"), [t("التمور", "Dates"), t("القهوة", "Coffee"), t("الأرز", "Rice")], true),
  mcq("jo-supermarket", 5, t("ما المنتج المصنوع من اللبن المجفف على شكل كرات ويُباع في المحلات؟", "Which product is dried yoghurt made into balls?"), t("الجميد", "Jameed"), [t("اللبنة", "Labneh"), t("الشنينة", "Shneeneh"), t("القشطة", "Qashta")]),

  // ---- كرة قدم أردنية
  mcq("jo-football", 2, t("أمام أي منتخب خسر الأردن نهائي كأس آسيا 2023 (لُعب في 2024)؟", "Which team beat Jordan in the 2023 Asian Cup final (played in 2024)?"), t("قطر", "Qatar"), [t("كوريا الجنوبية", "South Korea"), t("اليابان", "Japan"), t("السعودية", "Saudi Arabia")]),
  mcq("jo-football", 3, t("من درّب منتخب الأردن في نهائي كأس آسيا 2023؟", "Who coached Jordan in the 2023 Asian Cup final?"), t("حسين عموتة", "Hussein Ammouta"), [t("جمال السلامي", "Jamal Sellami"), t("عدنان حمد", "Adnan Hamad"), t("ري ويلكنز", "Ray Wilkins")]),
  mcq("jo-football", 4, t("أي نادٍ أردني فاز بلقب الدوري أكثر مرة؟", "Which Jordanian club has won the league the most times?"), t("الفيصلي", "Al-Faisaly"), [t("الوحدات", "Al-Wehdat"), t("الرمثا", "Al-Ramtha"), t("الحسين إربد", "Al-Hussein Irbid")], true),
  mcq("jo-football", 4, t("ما أول كأس عالم يتأهل له منتخب الأردن؟", "What was the first World Cup Jordan qualified for?"), t("كأس العالم 2026", "The 2026 World Cup"), [t("كأس العالم 2014", "The 2014 World Cup"), t("كأس العالم 2018", "The 2018 World Cup"), t("كأس العالم 2022", "The 2022 World Cup")], true),
  mcq("jo-football", 5, t("ما اسم الملعب الدولي في عمّان الذي تُقام فيه مباريات المنتخب الأردني؟", "What is the name of the international stadium in Amman where Jordan's national team plays?"), t("ستاد عمّان الدولي", "Amman International Stadium"), [t("ستاد الملك عبدالله الثاني", "King Abdullah II Stadium"), t("ستاد الحسن", "Al-Hassan Stadium"), t("ستاد الأمير محمد", "Prince Mohammed Stadium")], true),
];
