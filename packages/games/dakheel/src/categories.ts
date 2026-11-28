// Al-Dakheel word lists: Jordanian and local culture, 50 items per category.
// Written for Pingo; the owner should review wording. Editable in admin from Milestone 3.
export interface Word { ar: string; en: string }
export interface Category { id: string; ar: string; en: string; items: Word[] }

const w = (ar: string, en: string): Word => ({ ar, en });

export const CATEGORIES: Category[] = [
  {
    id: "places", ar: "أماكن", en: "Places", items: [
      w("البتراء", "Petra"), w("وادي رم", "Wadi Rum"), w("البحر الميت", "Dead Sea"), w("العقبة", "Aqaba"),
      w("جرش", "Jerash"), w("شارع الرينبو", "Rainbow Street"), w("وسط البلد", "Downtown (Al-Balad)"), w("جبل القلعة", "Amman Citadel"),
      w("المدرج الروماني", "Roman Theatre"), w("بوليفارد العبدلي", "Abdali Boulevard"), w("دوار الداخلية", "Interior Circle"), w("قلعة عجلون", "Ajloun Castle"),
      w("قلعة الكرك", "Karak Castle"), w("حمامات ماعين", "Ma'in Hot Springs"), w("محمية ضانا", "Dana Reserve"), w("حدائق الحسين", "King Hussein Park"),
      w("مادبا", "Madaba"), w("أم قيس", "Umm Qais"), w("الأزرق", "Azraq"), w("وادي الموجب", "Wadi Mujib"),
      w("الجامعة الأردنية", "University of Jordan"), w("مطار الملكة علياء", "Queen Alia Airport"), w("مدينة الحسين للشباب", "Sports City"), w("مكة مول", "Mecca Mall"),
      w("سيتي مول", "City Mall"), w("مطعم هاشم", "Hashem Restaurant"), w("حلويات حبيبة", "Habibah Sweets"), w("الدوار السابع", "7th Circle"),
      w("جسر عبدون", "Abdoun Bridge"), w("السلط القديمة", "Old Salt"), w("الأغوار", "Jordan Valley"), w("إربد", "Irbid"),
      w("الزرقاء", "Zarqa"), w("قاعة أفراح", "Wedding hall"), w("مدينة ملاهي", "Amusement park"), w("فرن", "Bakery"),
      w("محل فلافل", "Falafel shop"), w("كوستر", "Coaster bus"), w("تاكسي أصفر", "Yellow taxi"), w("مزرعة", "Farm"),
      w("ملعب حارة", "Neighbourhood pitch"), w("حلّاق", "Barber shop"), w("صالون نسائي", "Ladies' salon"), w("مدرسة", "School"),
      w("سوق الخضار", "Vegetable market"), w("كازية", "Petrol station"), w("دائرة الترخيص", "Licensing department"), w("مقهى أرجيلة", "Shisha café"),
      w("مخيم بدوي", "Bedouin camp"), w("سطح بيت", "Rooftop"),
    ],
  },
  {
    id: "food", ar: "أكلات ومشروبات", en: "Food & drinks", items: [
      w("منسف", "Mansaf"), w("مقلوبة", "Maqluba"), w("مسخّن", "Musakhan"), w("كنافة", "Knafeh"),
      w("قطايف", "Qatayef"), w("فلافل", "Falafel"), w("حمّص", "Hummus"), w("فول", "Foul"),
      w("متبّل", "Mutabbal"), w("شاورما", "Shawarma"), w("زرب", "Zarb"), w("قلاية بندورة", "Galayet bandora"),
      w("مجدّرة", "Mujaddara"), w("ورق دوالي", "Stuffed vine leaves"), w("كبّة", "Kibbeh"), w("ملوخية", "Mulukhiyah"),
      w("فتّة حمّص", "Fatteh"), w("رشوف", "Rashouf"), w("شيشبرك", "Shishbarak"), w("كعك بسمسم", "Sesame ka'ak"),
      w("مناقيش زعتر", "Za'atar manakish"), w("لبنة", "Labneh"), w("جميد", "Jameed"), w("هريسة", "Harissa (sweet)"),
      w("عوّامة", "Awameh"), w("حلاوة", "Halawa"), w("بقلاوة", "Baklava"), w("معمول", "Ma'amoul"),
      w("كرابيج", "Karabeej"), w("محشي", "Mahshi"), w("صفيحة", "Sfiha"), w("فطاير سبانخ", "Spinach fatayer"),
      w("تبّولة", "Tabbouleh"), w("فتّوش", "Fattoush"), w("شوربة عدس", "Lentil soup"), w("فريكة", "Freekeh"),
      w("مفتول", "Maftool"), w("سحلب", "Sahlab"), w("قهوة سادة", "Arabic coffee"), w("شاي بالنعنع", "Mint tea"),
      w("تمر هندي", "Tamarind juice"), w("جلّاب", "Jallab"), w("لبن عيران", "Ayran"), w("زعتر وزيت", "Za'atar and oil"),
      w("بطاطا حرّة", "Batata harra"), w("شيش طاووق", "Shish tawook"), w("كباب", "Kebab"), w("مشاوي", "Mixed grill"),
      w("بوظة بكداش", "Bakdash ice cream"), w("ترمس", "Lupini beans"),
    ],
  },
  {
    id: "people", ar: "أشخاص ومهن", en: "People & jobs", items: [
      w("سائق تاكسي", "Taxi driver"), w("بيّاع فلافل", "Falafel seller"), w("قهوجي", "Coffee server"), w("حلّاق", "Barber"),
      w("حارس عمارة", "Building caretaker"), w("أستاذ مدرسة", "Schoolteacher"), w("دكتور", "Doctor"), w("ممرّضة", "Nurse"),
      w("مهندس", "Engineer"), w("شرطي سير", "Traffic police"), w("جندي", "Soldier"), w("راعي غنم", "Shepherd"),
      w("بدوي", "Bedouin"), w("مزارع", "Farmer"), w("مختار", "Mukhtar"), w("خيّاط", "Tailor"),
      w("لحّام", "Butcher"), w("فرّان", "Baker"), w("ميكانيكي", "Mechanic"), w("سبّاك", "Plumber"),
      w("كهربجي", "Electrician"), w("نجّار", "Carpenter"), w("أبو الغاز", "Gas cylinder seller"), w("بيّاع خضرة", "Vegetable seller"),
      w("بيّاع بوظة", "Ice-cream seller"), w("صانع كنافة", "Knafeh maker"), w("مطرب أعراس", "Wedding singer"), w("راقص دبكة", "Dabke dancer"),
      w("مصوّر", "Photographer"), w("دليل سياحي", "Tour guide"), w("صاحب جمل", "Camel owner"), w("منقذ", "Lifeguard"),
      w("طالب توجيهي", "Tawjihi student"), w("دكتور جامعة", "University professor"), w("صحفي", "Journalist"), w("مذيع أخبار", "News anchor"),
      w("لاعب كرة", "Footballer"), w("حكم", "Referee"), w("صيدلاني", "Pharmacist"), w("طبيب أسنان", "Dentist"),
      w("محامي", "Lawyer"), w("قاضي", "Judge"), w("موظف بنك", "Bank clerk"), w("محاسب", "Accountant"),
      w("عامل توصيل", "Delivery driver"), w("يوتيوبر", "YouTuber"), w("تيتا", "Grandma (Teta)"), w("جدّو", "Grandpa (Jiddo)"),
      w("عريس", "Groom"), w("عروس", "Bride"),
    ],
  },
  {
    id: "things", ar: "أغراض وأشياء", en: "Things & objects", items: [
      w("دلّة", "Coffee pot (dallah)"), w("فنجان", "Coffee cup (finjan)"), w("شماغ", "Shemagh"), w("عقال", "Igal"),
      w("ثوب", "Thobe"), w("ولّاعة", "Lighter"), w("أرجيلة", "Shisha"), w("طاولة زهر", "Backgammon"),
      w("ورق شدّة", "Playing cards"), w("صوبة", "Heater (sobba)"), w("جرّة غاز", "Gas cylinder"), w("طنجرة ضغط", "Pressure cooker"),
      w("سدر منسف", "Mansaf tray"), w("خزّان ماء", "Rooftop water tank"), w("ستلايت", "Satellite dish"), w("كرسي بلاستيك", "Plastic chair"),
      w("كاسة شاي", "Tea glass"), w("ترمس", "Thermos"), w("إبريق", "Kettle"), w("ريموت", "Remote control"),
      w("تلفزيون", "TV"), w("طابة", "Football"), w("علم الأردن", "Jordanian flag"), w("دينار", "Dinar note"),
      w("قرش", "Piastre coin"), w("مفتاح", "Key"), w("شاحن", "Phone charger"), w("سمّاعات", "Earphones"),
      w("نظّارة شمسية", "Sunglasses"), w("مظلّة", "Umbrella"), w("شبشب", "Flip-flops"), w("منقل", "Charcoal grill"),
      w("قطّاعة", "Cutter knife"), w("مخدّة", "Pillow"), w("فرشة إسفنج", "Floor mattress"), w("حرام", "Blanket"),
      w("كاسة ماء", "Water glass"), w("صحن", "Plate"), w("ملعقة", "Spoon"), w("كيس خبز", "Bread bag"),
      w("بطّيخة", "Watermelon"), w("زيت زيتون", "Olive oil"), w("مكنسة", "Broom"), w("دلو", "Bucket"),
      w("صندوق عدّة", "Toolbox"), w("كاميرا", "Camera"), w("ساعة حائط", "Wall clock"), w("مرآة", "Mirror"),
      w("شنطة مدرسة", "School bag"), w("بخّور", "Incense"),
    ],
  },
];
