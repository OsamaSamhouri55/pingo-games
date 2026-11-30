// Seen Jeem setup defaults. Kept out of seen-jeem.tsx so the setup screen does not load the game screen (PERF-001).
export interface SJSetupValue { teams: number; quick: boolean; board: boolean; final: boolean; quickCount: number; doubles: number; answerSeconds: number; judgeId: string | null }
export const SJ_DEFAULTS: SJSetupValue = { teams: 2, quick: true, board: true, final: true, quickCount: 10, doubles: 1, answerSeconds: 30, judgeId: null };
