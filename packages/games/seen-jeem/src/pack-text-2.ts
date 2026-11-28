// Batch 2 of the text categories. Written for Pingo; `review` = please double-check the fact.
import { M } from "./compact";
import type { Question } from "./kit";

export const TEXT_2: Question[] = [
  // ---- عطور عالمية (perfumes)
  M("perfumes", 1, ["من صمّم عطر شانيل رقم 5؟", "Who designed Chanel No. 5?"], ["كوكو شانيل", "Coco Chanel"], [["إيف سان لوران", "Yves Saint Laurent"], ["كريستيان ديور", "Christian Dior"], ["جورجيو أرماني", "Giorgio Armani"]]),
  M("perfumes", 1, ["أي دار أزياء أطلقت عطر «سوفاج»؟", "Which fashion house launched «Sauvage»?"], ["ديور", "Dior"], [["شانيل", "Chanel"], ["غوتشي", "Gucci"], ["برادا", "Prada"]]),
  M("perfumes", 2, ["أي دار عطور فرنسية أطلقت عطر «جوي»؟", "Which French perfume house launched «Joy»?"], ["جان باتو", "Jean Patou"], [["كارتييه", "Cartier"], ["هيرميس", "Hermès"], ["إيلي صعب", "Elie Saab"]], true),
  M("perfumes", 2, ["أي ماركة أطلقت عطر «إيروس»؟", "Which brand launched «Eros»?"], ["فيرساتشي", "Versace"], [["بولغاري", "Bulgari"], ["غيفنشي", "Givenchy"], ["ديسكو", "Diesel"]], true),
  M("perfumes", 3, ["أي ماركة تشتهر بعطر «أفينتوس»؟", "Which brand is known for «Aventus»?"], ["كريد", "Creed"], [["لا مير", "La Mer"], ["فيرساتشي", "Versace"], ["إيف سان لوران", "YSL"]]),
  M("perfumes", 3, ["ما المادة الأساسية التي تُعطي العطر رائحة قوية وثابتة مثل العنبر؟", "Which material gives perfume a strong, lasting base note like amber?"], ["المسك", "Musk"], [["الليمون", "Lemon"], ["النعناع", "Mint"], ["الفانيليا الخضراء", "Green tea"]], true),
  M("perfumes", 4, ["ما اسم الجزء الذي يظهر أولاً من العطر ويتبخر بسرعة؟", "What is the perfume note that appears first and evaporates quickest?"], ["النفحة العليا", "Top note"], [["النفحة القاعدية", "Base note"], ["النفحة الوسطى", "Heart note"], ["الكحول", "Alcohol"]]),
  M("perfumes", 4, ["ما الدار التي أطلقت عطر «بلاك أوبيوم»؟", "Which house launched «Black Opium»?"], ["إيف سان لوران", "Yves Saint Laurent"], [["ديور", "Dior"], ["شانيل", "Chanel"], ["لانكوم", "Lancôme"]]),
  M("perfumes", 5, ["ما اسم العطر الشهير المصنوع من زهر الياسمين والعنبر لشانيل؟", "Which Chanel perfume is built on jasmine and amber?"], ["شانيل رقم 5", "Chanel No. 5"], [["شانيل أليور", "Chanel Allure"], ["شانيل كوكو", "Chanel Coco"], ["شانيل إيغوتيست", "Chanel Égoïste"]], true),
  M("perfumes", 5, ["ما عدد النفحات التي يتكون منها الهرم العطري عادةً؟", "How many layers does a perfume pyramid usually have?"], ["3", "3"], [["2", "2"], ["5", "5"], ["7", "7"]]),

  // ---- طب عام (medicine)
  M("medicine", 1, ["ما الجهاز المسؤول عن ضخ الدم في الجسم؟", "Which organ pumps blood through the body?"], ["القلب", "Heart"], [["الكلى", "Kidneys"], ["الكبد", "Liver"], ["الرئة", "Lungs"]]),
  M("medicine", 1, ["ما الفيتامين الذي يُصنع في الجسم بفعل ضوء الشمس؟", "Which vitamin does the body make with sunlight?"], ["فيتامين د", "Vitamin D"], [["فيتامين أ", "Vitamin A"], ["فيتامين ب12", "Vitamin B12"], ["فيتامين ك", "Vitamin K"]]),
  M("medicine", 2, ["كم درجة مئوية تقريباً حرارة الجسم الطبيعية؟", "About what body temperature in °C is normal?"], ["37", "37"], [["35", "35"], ["39", "39"], ["41", "41"]]),
  M("medicine", 2, ["ما الجزء المسؤول عن التنفس؟", "Which organ is responsible for breathing?"], ["الرئتان", "The lungs"], [["الكبد", "The liver"], ["المعدة", "The stomach"], ["الكلى", "The kidneys"]]),
  M("medicine", 3, ["ما المرض الذي يسببه نقص فيتامين C؟", "Which disease is caused by a lack of vitamin C?"], ["الإسقربوط", "Scurvy"], [["الكساح", "Rickets"], ["فقر الدم", "Anaemia"], ["البري بيري", "Beriberi"]]),
  M("medicine", 3, ["أي عضو يُنتج الأنسولين؟", "Which organ produces insulin?"], ["البنكرياس", "The pancreas"], [["الكبد", "The liver"], ["الطحال", "The spleen"], ["الغدة الدرقية", "The thyroid"]]),
  M("medicine", 4, ["ما أكبر عظمة في جسم الإنسان؟", "What is the largest bone in the human body?"], ["عظم الفخذ", "The femur"], [["عظم القص", "The sternum"], ["عظم الساق", "The tibia"], ["عظم الترقوة", "The clavicle"]]),
  M("medicine", 4, ["ما الخلايا التي تنقل الأكسجين في الدم؟", "Which cells carry oxygen in the blood?"], ["كريات الدم الحمراء", "Red blood cells"], [["الصفائح الدموية", "Platelets"], ["الخلايا الليمفاوية", "Lymphocytes"], ["الخلايا العصبية", "Neurons"]]),
  M("medicine", 5, ["ما الجهاز الذي يرشّح الدم ويُكوّن البول؟", "Which organ filters blood and makes urine?"], ["الكلى", "The kidneys"], [["المثانة", "The bladder"], ["الكبد", "The liver"], ["الطحال", "The spleen"]]),
  M("medicine", 5, ["ما الغدة التي تنظّم سرعة الأيض في الجسم؟", "Which gland regulates metabolic rate?"], ["الغدة الدرقية", "The thyroid gland"], [["الغدة النخامية", "The pituitary gland"], ["الغدة الكظرية", "The adrenal gland"], ["البنكرياس", "The pancreas"]], true),

  // ---- سيارات (cars)
  M("cars", 1, ["أي شركة تصنع سيارة «موديل T»؟", "Which company made the «Model T»?"], ["فورد", "Ford"], [["شيفروليه", "Chevrolet"], ["تويوتا", "Toyota"], ["كرايسلر", "Chrysler"]]),
  M("cars", 1, ["أي شركة تصنع سيارة «كامارو»؟", "Which company makes the «Camaro»?"], ["شيفروليه", "Chevrolet"], [["دودج", "Dodge"], ["بيوك", "Buick"], ["كرايسلر", "Chrysler"]]),
  M("cars", 2, ["من أي بلد أصل سيارات فولفو؟", "Which country is Volvo from?"], ["السويد", "Sweden"], [["النرويج", "Norway"], ["الدنمارك", "Denmark"], ["فنلندا", "Finland"]]),
  M("cars", 2, ["من أي بلد أصل سيارات كيا؟", "Which country is Kia from?"], ["كوريا الجنوبية", "South Korea"], [["اليابان", "Japan"], ["الصين", "China"], ["تايوان", "Taiwan"]]),
  M("cars", 3, ["أي شركة تصنع سيارة «بورشه 911»؟", "Which company makes the «Porsche 911»?"], ["بورشه", "Porsche"], [["أودي", "Audi"], ["فولفو", "Volvo"], ["فيات", "Fiat"]]),
  M("cars", 3, ["ما السيارة الأكثر مبيعاً في التاريخ تقريباً؟", "Which car is roughly the best-selling in history?"], ["تويوتا كورولا", "Toyota Corolla"], [["فورد F-150", "Ford F-150"], ["هوندا سيفيك", "Honda Civic"], ["فولكس فاغن غولف", "VW Golf"]], true),
  M("cars", 4, ["أي شركة تصنع سيارة «لامبورغيني أوروس»؟", "Which company makes the «Lamborghini Urus»?"], ["لامبورغيني", "Lamborghini"], [["فيراري", "Ferrari"], ["أستون مارتن", "Aston Martin"], ["بوغاتي", "Bugatti"]]),
  M("cars", 4, ["أي شركة صنعت أول سيارة تعمل بالبنزين عام 1886؟", "Which company built the first petrol-powered car in 1886?"], ["مرسيدس-بنز", "Mercedes-Benz"], [["فورد", "Ford"], ["بيجو", "Peugeot"], ["فولكس فاغن", "Volkswagen"]], true),
  M("cars", 5, ["ما شعار شركة فيراري؟", "What is Ferrari's emblem?"], ["حصان أسود منتصب", "A rearing black horse"], [["نسر", "An eagle"], ["أسد", "A lion"], ["ثور", "A bull"]], true),
  M("cars", 5, ["من أي بلد أصل سيارات «مازيراتي»؟", "Which country is Maserati from?"], ["إيطاليا", "Italy"], [["ألمانيا", "Germany"], ["فرنسا", "France"], ["إسبانيا", "Spain"]]),

  // ---- عالم الساعات (watches)
  M("watches", 1, ["كم عقرباً في الساعة العادية؟", "How many hands does a typical clock have?"], ["3", "3"], [["2", "2"], ["4", "4"], ["5", "5"]]),
  M("watches", 1, ["ما الأداة القديمة التي تقيس الوقت بالرمل؟", "What old timekeeper uses sand?"], ["ساعة الرمل", "Hourglass"], [["البوصلة", "Compass"], ["الميزان", "Scales"], ["المنظار", "Telescope"]]),
  M("watches", 2, ["كم ساعة في اليوم الكامل؟", "How many hours are in a full day?"], ["24", "24"], [["12", "12"], ["18", "18"], ["36", "36"]]),
  M("watches", 2, ["أي شركة سويسرية تصنع ساعة «سوبمارينر»؟", "Which Swiss company makes the «Submariner»?"], ["رولكس", "Rolex"], [["أوميغا", "Omega"], ["تاغ هوير", "TAG Heuer"], ["تيسوت", "Tissot"]], true),
  M("watches", 3, ["ما الجزء الذي يحدد دقة الساعة الكوارتز بذبذبته؟", "What part keeps a quartz watch accurate by vibrating?"], ["بلورة الكوارتز", "The quartz crystal"], [["الزنبرك", "The mainspring"], ["الترس", "The gear"], ["العقرب", "The hand"]]),
  M("watches", 3, ["أي ساعة تعمل بالشحن اليدوي عبر تدوير التاج؟", "Which watch is wound by turning the crown?"], ["الميكانيكية", "Mechanical"], [["الإلكترونية", "Electronic"], ["الرقمية", "Digital"], ["الذكية", "Smartwatch"]]),
  M("watches", 4, ["أي شركة تصنع ساعة «G-Shock»؟", "Which company makes the «G-Shock»?"], ["كاسيو", "Casio"], [["سيكو", "Seiko"], ["سيتيزن", "Citizen"], ["سواتش", "Swatch"]]),
  M("watches", 4, ["كم هرتز تهتز بلورة الكوارتز في الساعة الشائعة؟", "How many hertz does a typical quartz crystal oscillate at?"], ["32768", "32,768"], [["1000", "1,000"], ["60", "60"], ["100000", "100,000"]], true),
  M("watches", 5, ["في أي سنة اختُرع الساعة الكوارتز التجارية الأولى؟", "In which year was the first commercial quartz watch launched?"], ["1969", "1969"], [["1959", "1959"], ["1979", "1979"], ["1989", "1989"]], true),
  M("watches", 5, ["ما اسم الساعة الرقمية الأولى التي شاعت في السبعينيات؟", "What was the early digital watch craze of the 1970s?"], ["الساعة ذات الشاشة الحمراء", "LED digital watch"], [["الساعة الشمسية", "Solar watch"], ["الساعة المائية", "Water clock"], ["الساعة الصوتية", "Talking watch"]], true),

  // ---- سياحة وسفر (tourism)
  M("tourism", 1, ["أي مدينة تشتهر بالبرج المائل؟", "Which city is famous for its leaning tower?"], ["بيزا", "Pisa"], [["روما", "Rome"], ["فلورنسا", "Florence"], ["البندقية", "Venice"]]),
  M("tourism", 1, ["أي مدينة تشتهر ببرج إيفل؟", "Which city is famous for the Eiffel Tower?"], ["باريس", "Paris"], [["لندن", "London"], ["برلين", "Berlin"], ["روما", "Rome"]]),
  M("tourism", 2, ["أي دولة فيها الفاتيكان؟", "Which country contains Vatican City?"], ["إيطاليا", "Italy"], [["فرنسا", "France"], ["إسبانيا", "Spain"], ["اليونان", "Greece"]]),
  M("tourism", 2, ["أين يقع جزيرة سانتوريني؟", "Where is the island of Santorini?"], ["اليونان", "Greece"], [["إيطاليا", "Italy"], ["قبرص", "Cyprus"], ["كرواتيا", "Croatia"]]),
  M("tourism", 3, ["في أي مدينة توجد القلعة الحمراء؟", "In which city is the Red Fort?"], ["دلهي", "Delhi"], [["آغرا", "Agra"], ["جايبور", "Jaipur"], ["مومباي", "Mumbai"]]),
  M("tourism", 3, ["في أي دولة يقع تاج محل؟", "In which country is the Taj Mahal?"], ["الهند", "India"], [["باكستان", "Pakistan"], ["بنغلاديش", "Bangladesh"], ["نيبال", "Nepal"]]),
  M("tourism", 4, ["أي مدينة تُلقّب بمدينة الملائكة؟", "Which city is nicknamed the City of Angels?"], ["لوس أنجلوس", "Los Angeles"], [["سان دييغو", "San Diego"], ["سان فرانسيسكو", "San Francisco"], ["لاس فيغاس", "Las Vegas"]]),
  M("tourism", 4, ["في أي دولة توجد جزيرة بالي؟", "In which country is the island of Bali?"], ["إندونيسيا", "Indonesia"], [["ماليزيا", "Malaysia"], ["تايلاند", "Thailand"], ["الفلبين", "The Philippines"]]),
  M("tourism", 5, ["أي دولة تشتهر بمدينة كيوتو؟", "Which country is Kyoto in?"], ["اليابان", "Japan"], [["الصين", "China"], ["كوريا", "Korea"], ["فيتنام", "Vietnam"]]),
  M("tourism", 5, ["أي مدينة تشتهر بمعبد الذهب؟", "Which city is known for its Golden Temple?"], ["أمريتسار", "Amritsar"], [["دلهي", "Delhi"], ["لاهور", "Lahore"], ["كراتشي", "Karachi"]], true),

  // ---- عالم الطيران (aviation)
  M("aviation", 1, ["ما الجزء الذي يسمح للطائرة بالتحليق؟", "Which part lets an aircraft fly?"], ["الجناح", "The wing"], [["الذيل", "The tail"], ["المحرك", "The engine"], ["العجلات", "The wheels"]]),
  M("aviation", 1, ["ما الجهاز الذي يقيس ارتفاع الطائرة؟", "Which instrument shows the aircraft's altitude?"], ["مقياس الارتفاع", "Altimeter"], [["مقياس السرعة", "Airspeed indicator"], ["البوصلة", "Compass"], ["المحرك", "Engine gauge"]]),
  M("aviation", 2, ["ما الطائرة المزدوجة الطابقين الأكبر للركاب؟", "Which double-decker airliner is the largest for passengers?"], ["إيرباص A380", "Airbus A380"], [["بوينغ 737", "Boeing 737"], ["بوينغ 787", "Boeing 787"], ["إمبراير", "Embraer"]]),
  M("aviation", 2, ["أي شركة تصنع طائرة 737؟", "Which company makes the 737?"], ["بوينغ", "Boeing"], [["إيرباص", "Airbus"], ["بومباردييه", "Bombardier"], ["إمبراير", "Embraer"]]),
  M("aviation", 3, ["ما اسم مطار الملكة علياء؟", "Which city is Queen Alia Airport in?"], ["عمّان", "Amman"], [["دبي", "Dubai"], ["بيروت", "Beirut"], ["القاهرة", "Cairo"]]),
  M("aviation", 3, ["ما الجهاز الذي يرشد الطائرات للهبوط والإقلاع من برج المطار؟", "Which unit at an airport directs aircraft takeoff and landing?"], ["برج المراقبة", "Control tower"], [["الحظيرة", "Hangar"], ["المدرج", "Runway"], ["المحطة", "Terminal"]]),
  M("aviation", 4, ["ما السرعة الصوتية تقريباً بالكيلومتر في الساعة عند سطح البحر؟", "About how fast is the speed of sound at sea level, in km/h?"], ["1235", "1,235"], [["500", "500"], ["2000", "2,000"], ["800", "800"]], true),
  M("aviation", 4, ["ما الجهاز الذي يقيس سرعة الهواء بجانب الطائرة؟", "Which instrument measures the air speed beside the aircraft?"], ["أنبوب بيتو", "Pitot tube"], [["مقياس الارتفاع", "Altimeter"], ["الجيروسكوب", "Gyroscope"], ["البوصلة", "Compass"]]),
  M("aviation", 5, ["من أول من عبر المحيط الأطلسي وحده دون توقف بطائرة؟", "Who was the first to fly the Atlantic alone non-stop?"], ["تشارلز ليندبيرغ", "Charles Lindbergh"], [["أمليا إيرهارت", "Amelia Earhart"], ["الأخوان رايت", "The Wright brothers"], ["إيغور سيكورسكي", "Igor Sikorsky"]]),
  M("aviation", 5, ["في أي سنة طار الأخوان رايت أول رحلة؟", "In which year did the Wright brothers make their first flight?"], ["1903", "1903"], [["1890", "1890"], ["1910", "1910"], ["1925", "1925"]]),

  // ---- عملات (currencies)
  M("currencies", 1, ["ما عملة الهند؟", "What is India's currency?"], ["الروبية", "Rupee"], [["الدولار", "Dollar"], ["الين", "Yen"], ["اليورو", "Euro"]]),
  M("currencies", 1, ["ما عملة بريطانيا؟", "What is the currency of the UK?"], ["الجنيه الإسترليني", "Pound sterling"], [["اليورو", "Euro"], ["الدولار", "Dollar"], ["الفرنك", "Franc"]]),
  M("currencies", 2, ["ما عملة الصين؟", "What is China's currency?"], ["اليوان", "Yuan"], [["الين", "Yen"], ["الوون", "Won"], ["الروبل", "Ruble"]]),
  M("currencies", 2, ["ما عملة السعودية؟", "What is Saudi Arabia's currency?"], ["الريال", "Riyal"], [["الدينار", "Dinar"], ["الدرهم", "Dirham"], ["الجنيه", "Pound"]]),
  M("currencies", 3, ["ما عملة سويسرا؟", "What is Switzerland's currency?"], ["الفرنك السويسري", "Swiss franc"], [["اليورو", "Euro"], ["الكرونة", "Krona"], ["الزلوتي", "Złoty"]]),
  M("currencies", 3, ["ما عملة تركيا؟", "What is Turkey's currency?"], ["الليرة التركية", "Turkish lira"], [["الدينار", "Dinar"], ["الدرهم", "Dirham"], ["الريال", "Riyal"]]),
  M("currencies", 4, ["ما عملة كوريا الجنوبية؟", "What is South Korea's currency?"], ["الوون", "Won"], [["الين", "Yen"], ["اليوان", "Yuan"], ["الدونغ", "Dong"]]),
  M("currencies", 4, ["ما عملة روسيا؟", "What is Russia's currency?"], ["الروبل", "Ruble"], [["الهريفنا", "Hryvnia"], ["الزلوتي", "Złoty"], ["الليرة", "Lira"]]),
  M("currencies", 5, ["ما العملة المعتمدة في الإمارات؟", "What is the currency of the UAE?"], ["الدرهم", "Dirham"], [["الريال", "Riyal"], ["الدينار", "Dinar"], ["الليرة", "Lira"]]),
  M("currencies", 5, ["ما عملة البرازيل؟", "What is Brazil's currency?"], ["الريال البرازيلي", "Brazilian real"], [["الدولار", "Dollar"], ["البيزو", "Peso"], ["السول", "Sol"]]),

  // ---- رؤساء الدول (leaders)
  M("leaders", 1, ["من كان أول رئيس للولايات المتحدة؟", "Who was the first US president?"], ["جورج واشنطن", "George Washington"], [["توماس جيفرسون", "Thomas Jefferson"], ["أبراهام لينكولن", "Abraham Lincoln"], ["جون آدامز", "John Adams"]]),
  M("leaders", 1, ["من كان رئيس الولايات المتحدة خلال الحرب العالمية الثانية؟", "Who was US president during WWII?"], ["فرانكلين روزفلت", "Franklin D. Roosevelt"], [["هاري ترومان", "Harry Truman"], ["دوايت أيزنهاور", "Dwight Eisenhower"], ["جون كينيدي", "John F. Kennedy"]]),
  M("leaders", 2, ["من قاد بريطانيا خلال الحرب العالمية الثانية؟", "Who led Britain during WWII?"], ["ونستون تشرشل", "Winston Churchill"], [["كليمنت أتلي", "Clement Attlee"], ["نيفيل تشامبرلين", "Neville Chamberlain"], ["مارغريت تاتشر", "Margaret Thatcher"]]),
  M("leaders", 2, ["من أول رئيس لجنوب أفريقيا بعد نهاية الفصل العنصري؟", "Who was South Africa's first president after apartheid?"], ["نيلسون مانديلا", "Nelson Mandela"], [["ديزموند توتو", "Desmond Tutu"], ["ثابو مبيكي", "Thabo Mbeki"], ["جاكوب زوما", "Jacob Zuma"]]),
  M("leaders", 3, ["من قاد مصر في حرب 1973؟", "Who led Egypt in the 1973 war?"], ["أنور السادات", "Anwar Sadat"], [["جمال عبد الناصر", "Gamal Abdel Nasser"], ["حسني مبارك", "Hosni Mubarak"], ["محمد نجيب", "Muhammad Naguib"]]),
  M("leaders", 3, ["من كان زعيم الاتحاد السوفيتي الذي أطلق البيريسترويكا؟", "Who launched perestroika in the Soviet Union?"], ["ميخائيل غورباتشوف", "Mikhail Gorbachev"], [["بوريس يلتسين", "Boris Yeltsin"], ["ليونيد بريجنيف", "Leonid Brezhnev"], ["نيكيتا خروتشوف", "Nikita Khrushchev"]]),
  M("leaders", 4, ["من أسس الجمهورية الخامسة في فرنسا؟", "Who founded the Fifth Republic in France?"], ["شارل ديغول", "Charles de Gaulle"], [["فرانسوا ميتران", "François Mitterrand"], ["جورج بومبيدو", "Georges Pompidou"], ["نيكولا ساركوزي", "Nicolas Sarkozy"]]),
  M("leaders", 4, ["من أسس جمهورية الصين الشعبية؟", "Who founded the People's Republic of China?"], ["ماو تسي تونغ", "Mao Zedong"], [["دينغ شياو بينغ", "Deng Xiaoping"], ["تشيانغ كاي شيك", "Chiang Kai-shek"], ["شي جين بينغ", "Xi Jinping"]]),
  M("leaders", 5, ["من قاد مصر بعد ثورة 1952 حتى 1970؟", "Who led Egypt from 1952 to 1970?"], ["جمال عبد الناصر", "Gamal Abdel Nasser"], [["محمد نجيب", "Muhammad Naguib"], ["أنور السادات", "Anwar Sadat"], ["عبد الحكيم عامر", "Abdel Hakim Amer"]]),
  M("leaders", 5, ["من كان أول رئيس لأوكرانيا المستقلة؟", "Who was the first president of independent Ukraine?"], ["ليونيد كرافتشوك", "Leonid Kravchuk"], [["ليونيد كوتشما", "Leonid Kuchma"], ["فيكتور يانوكوفيتش", "Viktor Yanukovych"], ["فيكتور يوشينكو", "Viktor Yushchenko"]], true),

  // ---- لون العلم (flag colours)
  M("flag-colours", 1, ["ما ألوان علم الأردن؟", "What are the colours of Jordan's flag?"], ["أسود وأبيض وأخضر وأحمر", "Black, white, green and red"], [["أزرق وأبيض وأحمر", "Blue, white and red"], ["أخضر وأبيض وأصفر", "Green, white and yellow"], ["أسود وأحمر وأزرق", "Black, red and blue"]]),
  M("flag-colours", 1, ["ما ألوان علم البرازيل؟", "What are the colours of Brazil's flag?"], ["أخضر وأصفر وأزرق", "Green, yellow and blue"], [["أحمر وأبيض وأزرق", "Red, white and blue"], ["أخضر وأبيض وأحمر", "Green, white and red"], ["أزرق وأصفر وأبيض", "Blue, yellow and white"]]),
  M("flag-colours", 2, ["ما ألوان علم فرنسا؟", "What are the colours of France's flag?"], ["أزرق وأبيض وأحمر", "Blue, white and red"], [["أحمر وأبيض وأخضر", "Red, white and green"], ["أزرق وأخضر", "Blue and green"], ["أسود وأصفر وأحمر", "Black, yellow and red"]]),
  M("flag-colours", 2, ["ما ألوان علم ألمانيا؟", "What are the colours of Germany's flag?"], ["أسود وأحمر وأصفر", "Black, red and gold"], [["أحمر وأبيض وأسود", "Red, white and black"], ["أخضر وأبيض", "Green and white"], ["أزرق وأحمر وأبيض", "Blue, red and white"]]),
  M("flag-colours", 3, ["ما ألوان علم اليابان؟", "What are the colours of Japan's flag?"], ["أبيض وأحمر", "White and red"], [["أحمر وأصفر", "Red and yellow"], ["أبيض وأزرق", "White and blue"], ["أحمر وأسود", "Red and black"]]),
  M("flag-colours", 3, ["ما ألوان علم الإمارات؟", "What are the colours of the UAE's flag?"], ["أحمر وأخضر وأبيض وأسود", "Red, green, white and black"], [["أزرق وأبيض وأحمر", "Blue, white and red"], ["أخضر وأبيض وأسود", "Green, white and black"], ["أحمر وأصفر وأزرق", "Red, yellow and blue"]]),
  M("flag-colours", 4, ["ما ألوان علم إيطاليا؟", "What are the colours of Italy's flag?"], ["أخضر وأبيض وأحمر", "Green, white and red"], [["أزرق وأبيض وأحمر", "Blue, white and red"], ["أحمر وأصفر", "Red and yellow"], ["أخضر وأصفر", "Green and yellow"]]),
  M("flag-colours", 4, ["ما ألوان علم المغرب؟", "What are the colours of Morocco's flag?"], ["أحمر وأخضر", "Red and green"], [["أحمر وأبيض", "Red and white"], ["أخضر وأبيض", "Green and white"], ["أحمر وأصفر", "Red and yellow"]]),
  M("flag-colours", 5, ["ما ألوان علم كندا؟", "What are the colours of Canada's flag?"], ["أحمر وأبيض", "Red and white"], [["أحمر وأزرق", "Red and blue"], ["أحمر وأصفر", "Red and yellow"], ["أزرق وأبيض", "Blue and white"]]),
  M("flag-colours", 5, ["كم عدد الألوان في علم جنوب أفريقيا؟", "How many colours are on South Africa's flag?"], ["6", "6"], [["4", "4"], ["5", "5"], ["7", "7"]]),

  // ---- عواصم (capitals)
  M("capitals", 1, ["ما عاصمة فرنسا؟", "What is the capital of France?"], ["باريس", "Paris"], [["ليون", "Lyon"], ["مرسيليا", "Marseille"], ["نيس", "Nice"]]),
  M("capitals", 1, ["ما عاصمة إسبانيا؟", "What is the capital of Spain?"], ["مدريد", "Madrid"], [["برشلونة", "Barcelona"], ["إشبيلية", "Seville"], ["فالنسيا", "Valencia"]]),
  M("capitals", 2, ["ما عاصمة ألمانيا؟", "What is the capital of Germany?"], ["برلين", "Berlin"], [["ميونخ", "Munich"], ["هامبورغ", "Hamburg"], ["فرانكفورت", "Frankfurt"]]),
  M("capitals", 2, ["ما عاصمة المغرب؟", "What is the capital of Morocco?"], ["الرباط", "Rabat"], [["الدار البيضاء", "Casablanca"], ["مراكش", "Marrakesh"], ["فاس", "Fes"]]),
  M("capitals", 3, ["ما عاصمة نيجيريا؟", "What is the capital of Nigeria?"], ["أبوجا", "Abuja"], [["لاغوس", "Lagos"], ["كانو", "Kano"], ["إبادان", "Ibadan"]]),
  M("capitals", 3, ["ما عاصمة كينيا؟", "What is the capital of Kenya?"], ["نيروبي", "Nairobi"], [["ممباسا", "Mombasa"], ["كيسومو", "Kisumu"], ["كامبالا", "Kampala"]]),
  M("capitals", 4, ["ما عاصمة نيوزيلندا؟", "What is the capital of New Zealand?"], ["ويلينغتون", "Wellington"], [["أوكلاند", "Auckland"], ["كرايست تشيرش", "Christchurch"], ["دنيدن", "Dunedin"]]),
  M("capitals", 4, ["ما عاصمة الفلبين؟", "What is the capital of the Philippines?"], ["مانيلا", "Manila"], [["سيبو", "Cebu"], ["دافاو", "Davao"], ["كيزون", "Quezon City"]]),
  M("capitals", 5, ["ما عاصمة بوتسوانا؟", "What is the capital of Botswana?"], ["غابورون", "Gaborone"], [["ماسيرو", "Maseru"], ["فرانسيستاون", "Francistown"], ["ليمبي", "Lobatse"]], true),
  M("capitals", 5, ["ما العاصمة الدستورية لبوليفيا؟", "What is Bolivia's constitutional capital?"], ["سوكري", "Sucre"], [["لاباز", "La Paz"], ["سانتا كروز", "Santa Cruz"], ["كوشابامبا", "Cochabamba"]], true),
];
