import { Survey, SurveyResponse, UserProfile } from './types';

export const XP_PER_QUESTION = 10;
export const XP_COMPLETION_BONUS = 50;

export interface LevelThreshold {
  level: number;
  title: string;
  minXp: number;
}

export const LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 1, title: 'Curious', minXp: 0 },
  { level: 2, title: 'Explorer', minXp: 150 },
  { level: 3, title: 'Contributor', minXp: 400 },
  { level: 4, title: 'Insight Hunter', minXp: 800 },
  { level: 5, title: 'Research Star', minXp: 1400 },
  { level: 6, title: 'Mastermind', minXp: 2200 },
];

export interface LevelInfo {
  level: number;
  title: string;
  currentMinXp: number;
  nextMinXp: number | null;
  xpIntoLevel: number;
  xpSpan: number;
  progressPct: number;
  xpToNext: number;
  isMaxLevel: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  conditionText: string;
  iconKey: 'flag' | 'bolt' | 'compass' | 'layers' | 'sparkles' | 'calendar' | 'edit' | 'database';
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-steps',
    title: 'First Steps',
    description: 'Completed your very first research survey.',
    conditionText: 'Finish 1 survey',
    iconKey: 'flag',
  },
  {
    id: 'on-a-roll',
    title: 'On a Roll',
    description: 'Built steady momentum across multiple studies.',
    conditionText: 'Finish 3 surveys',
    iconKey: 'bolt',
  },
  {
    id: 'survey-regular',
    title: 'Survey Regular',
    description: 'A dependable contributor to community research.',
    conditionText: 'Finish 10 surveys',
    iconKey: 'compass',
  },
  {
    id: 'centurion',
    title: 'Centurion',
    description: 'Shared 100 thoughtful answers across surveys.',
    conditionText: 'Answer 100 questions in total',
    iconKey: 'layers',
  },
  {
    id: 'sharp-mind',
    title: 'Sharp Mind',
    description: 'Reached 250 answered questions across topics.',
    conditionText: 'Answer 250 questions in total',
    iconKey: 'sparkles',
  },
  {
    id: 'three-day-streak',
    title: 'Three-Day Streak',
    description: 'Participated on three different calendar days.',
    conditionText: 'Answer on 3 different days',
    iconKey: 'calendar',
  },
  {
    id: 'helpful-hand',
    title: 'Helpful Hand',
    description: 'Designed and published or saved your own survey.',
    conditionText: 'Create your first survey as a researcher',
    iconKey: 'edit',
  },
  {
    id: 'data-collector',
    title: 'Data Collector',
    description: 'Gathered 10 real responses on your own surveys.',
    conditionText: 'Receive 10 responses on your own surveys',
    iconKey: 'database',
  },
];

export function calculateSurveyXp(answeredQuestionsCount: number): number {
  const safeCount = Math.max(0, Math.floor(answeredQuestionsCount));
  return safeCount * XP_PER_QUESTION + XP_COMPLETION_BONUS;
}

export function calculatePotentialXp(totalQuestionsCount: number): number {
  const safeCount = Math.max(0, Math.floor(totalQuestionsCount));
  return safeCount * XP_PER_QUESTION + XP_COMPLETION_BONUS;
}

export function estimateMinutes(questionCount: number): number {
  return Math.max(1, Math.ceil((Math.max(1, questionCount) * 20) / 60));
}

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let idx = 0;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      idx = i;
      break;
    }
  }
  const current = LEVEL_THRESHOLDS[idx];
  const next = LEVEL_THRESHOLDS[idx + 1] ?? null;

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      currentMinXp: current.minXp,
      nextMinXp: null,
      xpIntoLevel: safeXp - current.minXp,
      xpSpan: 1,
      progressPct: 100,
      xpToNext: 0,
      isMaxLevel: true,
    };
  }

  const xpSpan = next.minXp - current.minXp;
  const xpIntoLevel = safeXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((xpIntoLevel / xpSpan) * 100)));

  return {
    level: current.level,
    title: current.title,
    currentMinXp: current.minXp,
    nextMinXp: next.minXp,
    xpIntoLevel,
    xpSpan,
    progressPct,
    xpToNext: Math.max(0, next.minXp - safeXp),
    isMaxLevel: false,
  };
}

export function getLocalCalendarDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateDistinctStreakDays(activeDates: string[]): number {
  return new Set(activeDates.filter(Boolean)).size;
}

export function evaluateAchievements(params: {
  user: Pick<
    UserProfile,
    'completedSurveysCount' | 'totalQuestionsAnswered' | 'activeDates' | 'unlockedAchievementIds'
  >;
  surveys: Survey[];
  responses: SurveyResponse[];
}): { allUnlockedIds: string[]; newlyUnlocked: AchievementDef[] } {
  const existing = new Set(params.user.unlockedAchievementIds);
  const userSurveyIds = new Set(
    params.surveys.filter((s) => s.isUserCreated).map((s) => s.id),
  );
  const userCreatedCount = userSurveyIds.size;
  const ownResponsesCount = params.responses.filter((r) => userSurveyIds.has(r.surveyId)).length;
  const distinctDays = calculateDistinctStreakDays(params.user.activeDates);

  const earnedMap: Record<string, boolean> = {
    'first-steps': params.user.completedSurveysCount >= 1,
    'on-a-roll': params.user.completedSurveysCount >= 3,
    'survey-regular': params.user.completedSurveysCount >= 10,
    centurion: params.user.totalQuestionsAnswered >= 100,
    'sharp-mind': params.user.totalQuestionsAnswered >= 250,
    'three-day-streak': distinctDays >= 3,
    'helpful-hand': userCreatedCount >= 1,
    'data-collector': ownResponsesCount >= 10,
  };

  const newlyUnlocked: AchievementDef[] = [];
  for (const def of ACHIEVEMENTS) {
    if (earnedMap[def.id] && !existing.has(def.id)) {
      existing.add(def.id);
      newlyUnlocked.push(def);
    }
  }

  return {
    allUnlockedIds: Array.from(existing),
    newlyUnlocked,
  };
}
