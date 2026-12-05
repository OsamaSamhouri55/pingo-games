// Strings for Board quiz, Arabic and English. Split from games.ts by game (ARCH-009).
export const BOARD_QUIZ_STRINGS = {
  ar: {
    bqNobody: "ما حدا",
    bqCategories: "اختر 6 فئات ({n}/6)",
    bqNames: "أسماء الفرق",
    bqTeamName: "اسم الفريق {n}",
    bqPickNumber: "اختر رقماً",
    bqTurnPick: "دور {team} يختار رقماً",
    bqPhoneYourPick: "دورك! اختر رقماً من اللوحة",
  },
  en: {
    bqNobody: "Nobody",
    bqCategories: "Choose 6 categories ({n}/6)",
    bqNames: "Team names",
    bqTeamName: "Team {n} name",
    bqPickNumber: "Pick a number",
    bqTurnPick: "{team}'s turn to pick",
    bqPhoneYourPick: "Your turn! Pick a number on the board",
  },
} as const;
