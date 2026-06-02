// types/analysis.ts
// AI response schema — stub for Phase 5.
// Shape mirrors the Claude API prompt JSON schema in the spec.

export interface PostTheme {
  theme: string;
  insight: string;
  supportingData: string;
}

export interface HiddenWin {
  postContent: string;
  whyItMatters: string;
}

export interface NextPost {
  hook: string;
  angle: string;
  whyItWillWork: string;
}

export interface OptimalSchedule {
  bestDays: string[];
  recommendedFrequency: string;
  increaseOrMaintain: string;
}

export interface PerformanceAnalysis {
  topThemes: PostTheme[];
  engagementPatterns: string;
  whatFellFlat: string;
  hiddenWins: HiddenWin[];
}

export interface Recommendations {
  nextThreePosts: NextPost[];
  optimalSchedule: OptimalSchedule;
  oneThingToStop: string;
  formatTip: string;
}

export interface AnalysisResponse {
  performanceAnalysis: PerformanceAnalysis;
  recommendations: Recommendations;
}
