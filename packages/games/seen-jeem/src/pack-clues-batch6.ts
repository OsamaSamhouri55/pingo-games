// Batch 6 (28 Nov 2026): clue questions. The host reveals the hints one by one. Written for Pingo.
// Hints go from vague to specific and never name the answer. `review` = please double-check the facts.
import { clues, t } from "./kit";
import type { Question } from "./kit";

export const CLUES_BATCH_6: Question[] = [
  // ---- ما هي الدولة (which country)
  clues("which-country", 2, t("ما هي الدولة؟", "Which country?"), t("مصر", "Egypt"), [
    t("تقع في شمال أفريقيا", "Located in North Africa"), t("يمر بها نهر طويل جدًا", "A very long river runs through it"),
    t("عاصمتها القاهرة", "Its capital is Cairo"), t("فيها الأهرامات", "It has the pyramids"),
  ]),
  clues("which-country", 2, t("ما هي الدولة؟", "Which country?"), t("اليابان", "Japan"), [
    t("دولة جزرية في آسيا", "An island nation in Asia"), t("تتكون من أكثر من ستة آلاف جزيرة", "Made up of more than six thousand islands"),
    t("عاصمتها طوكيو", "Its capital is Tokyo"), t("علمها دائرة حمراء على أبيض", "Its flag is a red circle on white"),
  ]),
  clues("which-country", 3, t("ما هي الدولة؟", "Which country?"), t("البرازيل", "Brazil"), [
    t("أكبر دولة في أمريكا الجنوبية", "The largest country in South America"), t("اللغة الرسمية فيها البرتغالية", "Its official language is Portuguese"),
    t("يمر بها نهر الأمازون", "The Amazon runs through it"), t("تقام فيها مهرجانات كرنفال ضخمة", "It hosts huge carnival festivals"),
  ]),
  clues("which-country", 3, t("ما هي الدولة؟", "Which country?"), t("أستراليا", "Australia"), [
    t("قارة وداخلها دولة واحدة", "A continent that is also a single country"), t("فيها الكنغر", "It has kangaroos"),
    t("عاصمتها كانبيرا", "Its capital is Canberra"), t("أغلب سكانها يعيشون على سواحلها", "Most people live along its coasts"),
  ]),
  clues("which-country", 4, t("ما هي الدولة؟", "Which country?"), t("المغرب", "Morocco"), [
    t("تطل على البحر المتوسط والمحيط الأطلسي", "On the Mediterranean and the Atlantic"), t("تفصلها عن أوروبا مضيق صغير", "A narrow strait separates it from Europe"),
    t("عاصمتها الرباط", "Its capital is Rabat"), t("مدينة مراكش من أشهر مدنها", "Marrakesh is one of its best-known cities"),
  ]),
  clues("which-country", 4, t("ما هي الدولة؟", "Which country?"), t("كندا", "Canada"), [
    t("ثاني أكبر دولة في العالم مساحةً", "The second-largest country by area"), t("لها حدود مع دولة واحدة فقط: الولايات المتحدة", "Its only land neighbour is the United States"),
    t("عاصمتها أوتاوا", "Its capital is Ottawa"), t("يشتهر فيها شراب القيقب", "Maple syrup is famous there"),
  ], true),
  // ---- ما هي المدينة (which city)
  clues("which-city", 2, t("ما هي المدينة؟", "Which city?"), t("باريس", "Paris"), [
    t("مدينة عاصمة في أوروبا", "A capital city in Europe"), t("يمر بها نهر السين", "The Seine flows through it"),
    t("فيها برج شهير من الحديد", "It has a famous iron tower"), t("عاصمة فرنسا", "The capital of France"),
  ]),
  clues("which-city", 2, t("ما هي المدينة؟", "Which city?"), t("دبي", "Dubai"), [
    t("مدينة في الخليج العربي", "A city on the Arabian Gulf"), t("فيها أطول برج في العالم", "It has the world's tallest tower"),
    t("إحدى إمارات الاتحاد", "One of the UAE emirates"), t("تشتهر بالتسوق والمطارات الكبيرة", "Known for shopping and a huge airport"),
  ]),
  clues("which-city", 3, t("ما هي المدينة؟", "Which city?"), t("إسطنبول", "Istanbul"), [
    t("مدينة تقع على قارتين", "A city on two continents"), t("يفصل بينها مضيق البوسفور", "The Bosphorus strait divides it"),
    t("كانت عاصمة لدولة عثمانية", "It was the capital of an empire"), t("فيها آيا صوفيا", "It has the Hagia Sophia"),
  ]),
  clues("which-city", 3, t("ما هي المدينة؟", "Which city?"), t("سيدني", "Sydney"), [
    t("أكبر مدينة في أستراليا", "Australia's largest city"), t("فيها دار أوبرا شهيرة بأسقف بيضاء", "It has a famous opera house with white sails"),
    t("لها ميناء كبير على المحيط الهادئ", "It has a large port on the Pacific"), t("ليست عاصمة البلاد", "It is not the capital"),
  ], true),
  clues("which-city", 4, t("ما هي المدينة؟", "Which city?"), t("مراكش", "Marrakesh"), [
    t("مدينة مغربية حمراء", "A red city in Morocco"), t("فيها ساحة الفنا الشهيرة", "It has the famous Jemaa el-Fnaa square"),
    t("تعرف بأسوارها الطينية", "Known for its clay walls"), t("ليست العاصمة", "It is not the capital"),
  ]),
  clues("which-city", 5, t("ما هي المدينة؟", "Which city?"), t("أوليانوفسك", "Ulyanovsk"), [
    t("مدينة روسية على نهر الفولغا", "A Russian city on the Volga"), t("ولد فيها لينين", "Lenin was born there"),
    t("اسم المدينة كان سمبيرسك", "It was once called Simbirsk"), t("في وسط روسيا الأوروبية", "In central European Russia"),
  ], true),
  // ---- خمن اللاعب (guess the player)
  clues("guess-player", 1, t("من هو اللاعب؟", "Which player?"), t("ليونيل ميسي", "Lionel Messi"), [
    t("لاعب كرة قدم", "A football player"), t("من الأرجنتين", "From Argentina"),
    t("لعب معظم مسيرته في برشلونة", "Played most of his career at Barcelona"), t("فاز بكأس العالم 2022", "Won the 2022 World Cup"),
  ]),
  clues("guess-player", 2, t("من هو اللاعب؟", "Which player?"), t("كريستيانو رونالدو", "Cristiano Ronaldo"), [
    t("لاعب كرة قدم", "A football player"), t("من البرتغال", "From Portugal"),
    t("لعب مع مانشستر يونايتد وريال مدريد", "Played for Manchester United and Real Madrid"), t("يلبس رقم 7 مع ريال مدريد", "Wore number 7 at Real Madrid"),
  ], true),
  clues("guess-player", 2, t("من هو اللاعب؟", "Which player?"), t("محمد صلاح", "Mohamed Salah"), [
    t("لاعب كرة قدم", "A football player"), t("من مصر", "From Egypt"),
    t("لعب مع ليفربول", "Played for Liverpool"), t("أحرز جائزة هداف الدوري الإنجليزي أكثر من مرة", "Won the Premier League Golden Boot more than once"),
  ], true),
  clues("guess-player", 3, t("من هو اللاعب؟", "Which player?"), t("زين الدين زيدان", "Zinedine Zidane"), [
    t("لاعب كرة قدم سابق ومدرب", "A former footballer and coach"), t("من فرنسا من أصل جزائري", "French, of Algerian origin"),
    t("لعب في ريال مدريد", "Played for Real Madrid"), t("سجل هدف الفوز في نهائي دوري أبطال أوروبا 2002", "Scored the winning goal in the 2002 Champions League final"),
  ], true),
  clues("guess-player", 4, t("من هو اللاعب؟", "Which player?"), t("رونالدينيو", "Ronaldinho"), [
    t("لاعب كرة قدم برازيلي", "A Brazilian footballer"), t("اشتهر بمهاراته الاستثنائية والابتسامة", "Famous for his exceptional skills and smile"),
    t("لعب مع برشلونة", "Played for Barcelona"), t("فاز بالكرة الذهبية عام 2005", "Won the Ballon d'Or in 2005"),
  ], true),
  clues("guess-player", 5, t("من هو اللاعب؟", "Which player?"), t("ياسين بونو", "Yassine Bounou"), [
    t("لاعب كرة قدم مغربي", "A Moroccan footballer"), t("حارس مرمى", "A goalkeeper"),
    t("لعب في إشبيلية", "Played for Sevilla"), t("اختير أفضل حارس في كأس العالم 2022", "Named best goalkeeper at the 2022 World Cup"),
  ], true),
];
