// Fill the List starter lists, written for Pingo (PLAN 5.4). Closed lists only (every answer is known).
// Aliases cover other spellings; matching already ignores hamza forms, ة/ه, ى/ي, tashkeel and "ال".

export interface Text { ar: string; en: string }
export interface ListAnswer { ar: string; en: string; aliases?: string[] }
export interface ListDef { id: string; title: Text; answers: ListAnswer[] }

const a = (ar: string, en: string, ...aliases: string[]): ListAnswer => ({ ar, en, ...(aliases.length ? { aliases } : {}) });

export const LISTS: ListDef[] = [
  { id: "jo-governorates", title: { ar: "محافظات الأردن", en: "Jordan's governorates" }, answers: [
    a("عمّان", "Amman"), a("إربد", "Irbid"), a("الزرقاء", "Zarqa", "Zarka"), a("البلقاء", "Balqa", "Balqaa"), a("المفرق", "Mafraq"),
    a("الكرك", "Karak", "Kerak"), a("الطفيلة", "Tafilah", "Tafila", "Tafileh"), a("معان", "Ma'an", "Maan"), a("العقبة", "Aqaba"),
    a("جرش", "Jerash", "Jarash"), a("عجلون", "Ajloun", "Ajlun"), a("مادبا", "Madaba", "Madeba") ] },
  { id: "levant-months", title: { ar: "أسماء الأشهر الشامية", en: "Levantine month names" }, answers: [
    a("كانون الثاني", "Kanun al-Thani", "kanoon al thani"), a("شباط", "Shubat", "shbat"), a("آذار", "Adhar", "azar", "athar"), a("نيسان", "Nisan", "neesan"),
    a("أيار", "Ayyar", "ayar"), a("حزيران", "Haziran", "huzairan"), a("تموز", "Tammuz", "tamooz"), a("آب", "Ab", "aab"),
    a("أيلول", "Aylul", "ailool"), a("تشرين الأول", "Tishreen al-Awwal", "tishrin al awal"), a("تشرين الثاني", "Tishreen al-Thani", "tishrin al thani"),
    a("كانون الأول", "Kanun al-Awwal", "kanoon al awal") ] },
  { id: "gcc", title: { ar: "دول مجلس التعاون الخليجي", en: "Gulf Cooperation Council countries" }, answers: [
    a("السعودية", "Saudi Arabia", "المملكة العربية السعودية", "KSA", "Saudi"), a("الإمارات", "UAE", "الإمارات العربية المتحدة", "United Arab Emirates", "Emirates"),
    a("قطر", "Qatar"), a("الكويت", "Kuwait"), a("البحرين", "Bahrain"), a("عُمان", "Oman", "سلطنة عمان") ] },
  { id: "gcc-capitals", title: { ar: "عواصم دول الخليج العربي", en: "Capitals of the Gulf states" }, answers: [
    a("الرياض", "Riyadh"), a("أبوظبي", "Abu Dhabi"), a("الدوحة", "Doha"), a("الكويت", "Kuwait City", "مدينة الكويت", "Kuwait"),
    a("المنامة", "Manama"), a("مسقط", "Muscat") ] },
  { id: "continents", title: { ar: "قارات العالم", en: "The continents" }, answers: [
    a("آسيا", "Asia"), a("أفريقيا", "Africa", "إفريقيا"), a("أوروبا", "Europe"), a("أمريكا الشمالية", "North America", "امريكا الشماليه"),
    a("أمريكا الجنوبية", "South America"), a("أستراليا", "Australia", "أوقيانوسيا", "Oceania"), a("القارة القطبية الجنوبية", "Antarctica", "أنتاركتيكا", "القطب الجنوبي") ] },
  { id: "planets", title: { ar: "كواكب المجموعة الشمسية", en: "Planets of the solar system" }, answers: [
    a("عطارد", "Mercury"), a("الزهرة", "Venus"), a("الأرض", "Earth"), a("المريخ", "Mars"), a("المشتري", "Jupiter"),
    a("زحل", "Saturn"), a("أورانوس", "Uranus"), a("نبتون", "Neptune") ] },
  { id: "rainbow", title: { ar: "ألوان قوس قزح", en: "Colours of the rainbow" }, answers: [
    a("أحمر", "Red"), a("برتقالي", "Orange"), a("أصفر", "Yellow"), a("أخضر", "Green"), a("أزرق", "Blue"), a("نيلي", "Indigo"), a("بنفسجي", "Violet", "Purple") ] },
  { id: "oceans", title: { ar: "محيطات العالم", en: "The world's oceans" }, answers: [
    a("المحيط الهادئ", "Pacific", "الهادئ", "الهادي", "Pacific Ocean"), a("المحيط الأطلسي", "Atlantic", "الأطلسي", "الأطلنطي", "Atlantic Ocean"),
    a("المحيط الهندي", "Indian", "الهندي", "Indian Ocean"), a("المحيط المتجمد الشمالي", "Arctic", "المتجمد الشمالي", "Arctic Ocean"),
    a("المحيط المتجمد الجنوبي", "Southern", "المتجمد الجنوبي", "Southern Ocean", "Antarctic Ocean") ] },
  { id: "arab-africa", title: { ar: "الدول العربية في أفريقيا", en: "Arab countries in Africa" }, answers: [
    a("مصر", "Egypt"), a("السودان", "Sudan"), a("ليبيا", "Libya"), a("تونس", "Tunisia"), a("الجزائر", "Algeria"), a("المغرب", "Morocco"),
    a("موريتانيا", "Mauritania"), a("الصومال", "Somalia"), a("جيبوتي", "Djibouti"), a("جزر القمر", "Comoros", "القمر") ] },
  { id: "arab-asia", title: { ar: "الدول العربية في آسيا", en: "Arab countries in Asia" }, answers: [
    a("السعودية", "Saudi Arabia", "KSA", "Saudi"), a("الإمارات", "UAE", "Emirates"), a("قطر", "Qatar"), a("الكويت", "Kuwait"), a("البحرين", "Bahrain"),
    a("عُمان", "Oman"), a("اليمن", "Yemen"), a("العراق", "Iraq"), a("سوريا", "Syria", "سورية"), a("الأردن", "Jordan"), a("لبنان", "Lebanon"),
    a("فلسطين", "Palestine") ] },
  { id: "levant", title: { ar: "دول بلاد الشام", en: "Countries of the Levant (Bilad al-Sham)" }, answers: [
    a("سوريا", "Syria", "سورية"), a("لبنان", "Lebanon"), a("الأردن", "Jordan"), a("فلسطين", "Palestine") ] },
  { id: "arab-league-founders", title: { ar: "الدول المؤسسة لجامعة الدول العربية (1945)", en: "Founding members of the Arab League (1945)" }, answers: [
    a("مصر", "Egypt"), a("العراق", "Iraq"), a("الأردن", "Jordan", "شرق الأردن", "Transjordan"), a("لبنان", "Lebanon"),
    a("السعودية", "Saudi Arabia", "Saudi"), a("سوريا", "Syria", "سورية"), a("اليمن", "Yemen") ] },
  { id: "jo-kings", title: { ar: "ملوك الأردن", en: "Kings of Jordan" }, answers: [
    a("عبدالله الأول", "Abdullah I", "عبدالله الاول", "abdullah the first", "عبدالله"), a("طلال", "Talal"), a("الحسين", "Hussein", "حسين", "Hussain"),
    a("عبدالله الثاني", "Abdullah II", "abdullah the second", "عبدالله") ] },
  { id: "world-cup-winners", title: { ar: "الدول التي فازت بكأس العالم", en: "Countries that have won the World Cup" }, answers: [
    a("البرازيل", "Brazil"), a("ألمانيا", "Germany"), a("إيطاليا", "Italy"), a("الأرجنتين", "Argentina"), a("فرنسا", "France"),
    a("الأوروغواي", "Uruguay", "أوروجواي"), a("إنجلترا", "England", "انكلترا"), a("إسبانيا", "Spain") ] },
  { id: "olympic-rings", title: { ar: "ألوان حلقات الأولمبياد", en: "Colours of the Olympic rings" }, answers: [
    a("أزرق", "Blue"), a("أصفر", "Yellow"), a("أسود", "Black"), a("أخضر", "Green"), a("أحمر", "Red") ] },
  { id: "jo-flag", title: { ar: "ألوان علم الأردن", en: "Colours of Jordan's flag" }, answers: [
    a("أسود", "Black"), a("أبيض", "White"), a("أخضر", "Green"), a("أحمر", "Red") ] },
  { id: "senses", title: { ar: "الحواس الخمس", en: "The five senses" }, answers: [
    a("البصر", "Sight", "النظر", "Vision", "Seeing"), a("السمع", "Hearing"), a("الشم", "Smell"), a("التذوق", "Taste", "الذوق"), a("اللمس", "Touch") ] },
  { id: "chess", title: { ar: "قطع الشطرنج", en: "Chess pieces" }, answers: [
    a("الملك", "King", "الشاه"), a("الوزير", "Queen", "الملكة"), a("القلعة", "Rook", "Castle", "الطابية", "الرخ"), a("الفيل", "Bishop"),
    a("الحصان", "Knight", "الفرس"), a("الجندي", "Pawn", "البيدق") ] },
  { id: "week", title: { ar: "أيام الأسبوع", en: "Days of the week" }, answers: [
    a("السبت", "Saturday"), a("الأحد", "Sunday"), a("الاثنين", "Monday", "الإثنين"), a("الثلاثاء", "Tuesday"), a("الأربعاء", "Wednesday"),
    a("الخميس", "Thursday"), a("الجمعة", "Friday") ] },
  { id: "stans", title: { ar: "دول ينتهي اسمها بـ«ستان»", en: "Countries ending in \"-stan\"" }, answers: [
    a("كازاخستان", "Kazakhstan"), a("أوزبكستان", "Uzbekistan"), a("تركمانستان", "Turkmenistan"), a("قيرغيزستان", "Kyrgyzstan", "قرغيزستان"),
    a("طاجيكستان", "Tajikistan"), a("أفغانستان", "Afghanistan"), a("باكستان", "Pakistan") ] },
  { id: "g7", title: { ar: "دول مجموعة السبع", en: "The G7 countries" }, answers: [
    a("أمريكا", "United States", "الولايات المتحدة", "USA", "US", "America", "أميركا"), a("بريطانيا", "United Kingdom", "المملكة المتحدة", "UK", "Britain"),
    a("فرنسا", "France"), a("ألمانيا", "Germany"), a("إيطاليا", "Italy"), a("اليابان", "Japan"), a("كندا", "Canada") ] },
  { id: "noble-gases", title: { ar: "الغازات النبيلة", en: "The noble gases" }, answers: [
    a("الهيليوم", "Helium"), a("النيون", "Neon"), a("الأرغون", "Argon"), a("الكريبتون", "Krypton"), a("الزينون", "Xenon"), a("الرادون", "Radon") ] },
  { id: "jp-cars", title: { ar: "ماركات سيارات يابانية", en: "Japanese car brands" }, answers: [
    a("تويوتا", "Toyota"), a("هوندا", "Honda"), a("نيسان", "Nissan"), a("مازدا", "Mazda"), a("ميتسوبيشي", "Mitsubishi"), a("سوبارو", "Subaru"),
    a("سوزوكي", "Suzuki"), a("لكزس", "Lexus"), a("إنفينيتي", "Infiniti"), a("إيسوزو", "Isuzu"), a("دايهاتسو", "Daihatsu"), a("أكيورا", "Acura") ] },
  { id: "de-cars", title: { ar: "ماركات سيارات ألمانية", en: "German car brands" }, answers: [
    a("مرسيدس", "Mercedes", "Mercedes-Benz", "بنز", "مرسيدس بنز", "Benz"), a("بي إم دبليو", "BMW", "بي ام"), a("أودي", "Audi"),
    a("فولكس فاغن", "Volkswagen", "VW", "فولكس واجن", "فولكسفاجن"), a("بورش", "Porsche", "بورشه"), a("أوبل", "Opel") ] },
  { id: "kr-cars", title: { ar: "ماركات سيارات كورية", en: "Korean car brands" }, answers: [
    a("هيونداي", "Hyundai", "هونداي"), a("كيا", "Kia"), a("جينيسيس", "Genesis"), a("سانغ يونغ", "SsangYong", "KGM") ] },
  { id: "friends", title: { ar: "الشخصيات الرئيسية في مسلسل «فريندز»", en: "The six main characters of Friends" }, answers: [
    a("رايتشل", "Rachel", "ريتشل"), a("مونيكا", "Monica"), a("فيبي", "Phoebe"), a("جوي", "Joey"), a("تشاندلر", "Chandler", "شاندلر"), a("روس", "Ross") ] },
  { id: "avengers", title: { ar: "أبطال «المنتقمون» الستة الأصليون (2012)", en: "The original six Avengers (2012)" }, answers: [
    a("الرجل الحديدي", "Iron Man", "آيرون مان"), a("كابتن أمريكا", "Captain America"), a("ثور", "Thor"), a("هالك", "Hulk"),
    a("الأرملة السوداء", "Black Widow", "بلاك ويدو"), a("هوك آي", "Hawkeye", "عين الصقر") ] },
];
