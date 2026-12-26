export const STAGES = {
  preferences: "Understanding your preferences",
  opportunities: "Identifying product opportunities",
  demand: "Investigating market demand",
  competitors: "Analyzing competitors",
  suppliers: "Investigating suppliers",
  profitability: "Calculating profitability",
  risks: "Evaluating risks",
  ranking: "Ranking the best opportunities",
  reports: "Preparing market intelligence reports",
} as const;
export type Stage = keyof typeof STAGES;
export const STAGE_KEYS = Object.keys(STAGES) as Stage[];
