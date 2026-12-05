export type AppMode = 'participant' | 'researcher';

export type AppTab = 'surveys' | 'progress' | 'research' | 'profile';

export type SurveyCategory =
  | 'Education'
  | 'Technology'
  | 'Food and Lifestyle'
  | 'Transport'
  | 'Wellbeing'
  | 'Careers'
  | 'Other';

export const SURVEY_CATEGORIES: SurveyCategory[] = [
  'Education',
  'Technology',
  'Food and Lifestyle',
  'Transport',
  'Wellbeing',
  'Careers',
  'Other',
];

export type SurveyStatus = 'draft' | 'live' | 'closed';

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'rating'
  | 'likert'
  | 'yes_no'
  | 'short_text';

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  category: SurveyCategory;
  status: SurveyStatus;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
  isUserCreated: boolean;
  startedCount: number;
  responseCount: number;
}

export type AnswerValue = string | string[] | number | null;

export interface SurveyAnswer {
  questionId: string;
  value: AnswerValue;
  skipped?: boolean;
}

export interface SurveyResponse {
  id: string;
  surveyId: string;
  respondentName: string;
  submittedAt: string;
  answers: Record<string, AnswerValue>;
  answeredCount: number;
  xpEarned: number;
}

export interface InProgressSurvey {
  surveyId: string;
  currentIndex: number;
  answers: Record<string, AnswerValue>;
  startedRecorded: boolean;
  updatedAt: string;
}

export interface CompletedSurveyRecord {
  responseId: string;
  surveyId: string;
  surveyTitle: string;
  category: SurveyCategory;
  xpEarned: number;
  answeredCount: number;
  totalQuestions: number;
  completedAt: string;
}

export interface AvatarConfig {
  color: string;
  mode: 'initials' | 'emoji';
  emoji: string;
}

export interface UserProfile {
  displayName: string;
  avatar: AvatarConfig;
  onboarded: boolean;
  xp: number;
  totalQuestionsAnswered: number;
  completedSurveysCount: number;
  activeDates: string[];
  unlockedAchievementIds: string[];
  completedHistory: CompletedSurveyRecord[];
}

export interface PersistedState {
  version: 2;
  user: UserProfile;
  surveys: Survey[];
  responses: SurveyResponse[];
  inProgress: Record<string, InProgressSurvey>;
}

export type RouteView =
  | { name: 'feed' }
  | { name: 'take'; surveyId: string; preview?: boolean }
  | { name: 'progress' }
  | { name: 'profile' }
  | { name: 'research' }
  | { name: 'builder'; surveyId?: string }
  | { name: 'analytics'; surveyId: string };
