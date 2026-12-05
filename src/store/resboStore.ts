import { useSyncExternalStore } from 'react';
import { DEFAULT_USER_PROFILE, SEED_RESPONSES, SEED_SURVEYS } from '../data/seedData';
import { isAnswerFilled } from '../domain/analytics';
import {
  AchievementDef,
  calculateSurveyXp,
  evaluateAchievements,
  getLocalCalendarDate,
} from '../domain/gamification';
import {
  AnswerValue,
  AppMode,
  AvatarConfig,
  CompletedSurveyRecord,
  InProgressSurvey,
  PersistedState,
  Question,
  RouteView,
  Survey,
  SurveyCategory,
  SurveyResponse,
  SurveyStatus,
  UserProfile,
} from '../domain/types';

export const STORAGE_KEY = 'resbo_data_v2';

function createInitialState(): PersistedState {
  return {
    version: 2,
    user: {
      ...DEFAULT_USER_PROFILE,
      avatar: { ...DEFAULT_USER_PROFILE.avatar },
      activeDates: [],
      unlockedAchievementIds: [],
      completedHistory: [],
    },
    surveys: SEED_SURVEYS.map((s) => ({
      ...s,
      questions: s.questions.map((q) => ({
        ...q,
        options: q.options ? [...q.options] : undefined,
      })),
    })),
    responses: SEED_RESPONSES.map((r) => ({
      ...r,
      answers: { ...r.answers },
    })),
    inProgress: {},
  };
}

function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    let loaded: PersistedState;
    if (!raw) {
      loaded = createInitialState();
    } else {
      const parsed = JSON.parse(raw) as Partial<PersistedState> | null;
      if (
        !parsed ||
        parsed.version !== 2 ||
        !parsed.user ||
        !Array.isArray(parsed.surveys) ||
        !Array.isArray(parsed.responses)
      ) {
        loaded = createInitialState();
      } else {
        loaded = {
          version: 2,
          user: {
            ...DEFAULT_USER_PROFILE,
            ...parsed.user,
            avatar: {
              ...DEFAULT_USER_PROFILE.avatar,
              ...(parsed.user.avatar ?? {}),
            },
            activeDates: Array.isArray(parsed.user.activeDates) ? parsed.user.activeDates : [],
            unlockedAchievementIds: Array.isArray(parsed.user.unlockedAchievementIds)
              ? parsed.user.unlockedAchievementIds
              : [],
            completedHistory: Array.isArray(parsed.user.completedHistory)
              ? parsed.user.completedHistory
              : [],
          },
          surveys: parsed.surveys,
          responses: parsed.responses,
          inProgress: parsed.inProgress && typeof parsed.inProgress === 'object' ? parsed.inProgress : {},
        };
      }
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !loaded.user.onboarded) {
      loaded = {
        ...loaded,
        user: {
          ...loaded.user,
          displayName: loaded.user.displayName || 'Guest',
          onboarded: true,
        },
      };
    }
    return loaded;
  } catch {
    return createInitialState();
  }
}

function parseHashRoute(hash: string): RouteView {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean || clean === 'surveys') return { name: 'feed' };
  const parts = clean.split('/').map((p) => decodeURIComponent(p));

  if (parts[0] === 'surveys' && parts[1]) {
    if (parts[2] === 'preview') {
      return { name: 'take', surveyId: parts[1], preview: true };
    }
    if (parts[2] === 'take' || !parts[2]) {
      return { name: 'take', surveyId: parts[1], preview: false };
    }
  }
  if (parts[0] === 'progress') return { name: 'progress' };
  if (parts[0] === 'profile') return { name: 'profile' };
  if (parts[0] === 'research') {
    if (parts[1] === 'new') return { name: 'builder' };
    if (parts[1] && parts[2] === 'edit') return { name: 'builder', surveyId: parts[1] };
    if (parts[1] && parts[2] === 'analytics') return { name: 'analytics', surveyId: parts[1] };
    return { name: 'research' };
  }
  return { name: 'feed' };
}

function serializeRouteHash(route: RouteView): string {
  switch (route.name) {
    case 'feed':
      return '#/surveys';
    case 'take':
      return route.preview
        ? `#/surveys/${encodeURIComponent(route.surveyId)}/preview`
        : `#/surveys/${encodeURIComponent(route.surveyId)}/take`;
    case 'progress':
      return '#/progress';
    case 'profile':
      return '#/profile';
    case 'research':
      return '#/research';
    case 'builder':
      return route.surveyId
        ? `#/research/${encodeURIComponent(route.surveyId)}/edit`
        : '#/research/new';
    case 'analytics':
      return `#/research/${encodeURIComponent(route.surveyId)}/analytics`;
  }
}

function deriveModeForRoute(route: RouteView, currentMode: AppMode): AppMode {
  if (route.name === 'research' || route.name === 'builder' || route.name === 'analytics') {
    return 'researcher';
  }
  if (route.name === 'feed' || route.name === 'progress') {
    return 'participant';
  }
  if (route.name === 'take') {
    return route.preview ? 'researcher' : 'participant';
  }
  return currentMode;
}

type SliceKey = 'user' | 'surveys' | 'responses' | 'inProgress' | 'route' | 'mode';

let state: PersistedState = loadPersistedState();
let routeState: RouteView =
  typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { name: 'feed' };
let modeState: AppMode = deriveModeForRoute(routeState, 'participant');

const listeners: Record<SliceKey, Set<() => void>> = {
  user: new Set(),
  surveys: new Set(),
  responses: new Set(),
  inProgress: new Set(),
  route: new Set(),
  mode: new Set(),
};

function notify(keys: SliceKey[]): void {
  for (const key of keys) {
    for (const cb of listeners[key]) {
      cb();
    }
  }
}

function subscribeSlice(key: SliceKey, cb: () => void): () => void {
  listeners[key].add(cb);
  return () => {
    listeners[key].delete(cb);
  };
}

let persistTimer: number | null = null;
let persistDirty = false;

export function flushPersist(): void {
  if (typeof window === 'undefined') return;
  if (persistTimer !== null) {
    window.clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (!persistDirty) return;
  persistDirty = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function schedulePersist(): void {
  persistDirty = true;
  if (typeof window === 'undefined') return;
  if (persistTimer !== null) {
    window.clearTimeout(persistTimer);
  }
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    flushPersist();
  }, 300);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPersist);
  window.addEventListener('beforeunload', flushPersist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPersist();
    }
  });
  window.addEventListener('hashchange', () => {
    const nextRoute = parseHashRoute(window.location.hash);
    routeState = nextRoute;
    const nextMode = deriveModeForRoute(nextRoute, modeState);
    const changed: SliceKey[] = ['route'];
    if (nextMode !== modeState) {
      modeState = nextMode;
      changed.push('mode');
    }
    notify(changed);
  });
}

// External store hooks
export function useUser(): UserProfile {
  return useSyncExternalStore(
    (cb) => subscribeSlice('user', cb),
    () => state.user,
    () => state.user,
  );
}

export function useSurveys(): Survey[] {
  return useSyncExternalStore(
    (cb) => subscribeSlice('surveys', cb),
    () => state.surveys,
    () => state.surveys,
  );
}

export function useResponses(): SurveyResponse[] {
  return useSyncExternalStore(
    (cb) => subscribeSlice('responses', cb),
    () => state.responses,
    () => state.responses,
  );
}

export function useInProgressMap(): Record<string, InProgressSurvey> {
  return useSyncExternalStore(
    (cb) => subscribeSlice('inProgress', cb),
    () => state.inProgress,
    () => state.inProgress,
  );
}

export function useRoute(): RouteView {
  return useSyncExternalStore(
    (cb) => subscribeSlice('route', cb),
    () => routeState,
    () => routeState,
  );
}

export function useAppMode(): AppMode {
  return useSyncExternalStore(
    (cb) => subscribeSlice('mode', cb),
    () => modeState,
    () => modeState,
  );
}

// Navigation & Mode Actions
export function navigateTo(route: RouteView): void {
  routeState = route;
  const targetHash = serializeRouteHash(route);
  if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
  const nextMode = deriveModeForRoute(route, modeState);
  const changed: SliceKey[] = ['route'];
  if (nextMode !== modeState) {
    modeState = nextMode;
    changed.push('mode');
  }
  notify(changed);
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function switchAppMode(nextMode: AppMode): void {
  if (nextMode === 'researcher') {
    modeState = 'researcher';
    if (
      routeState.name !== 'research' &&
      routeState.name !== 'builder' &&
      routeState.name !== 'analytics'
    ) {
      navigateTo({ name: 'research' });
      return;
    }
    notify(['mode']);
  } else {
    modeState = 'participant';
    if (
      routeState.name === 'research' ||
      routeState.name === 'builder' ||
      routeState.name === 'analytics' ||
      (routeState.name === 'take' && routeState.preview)
    ) {
      navigateTo({ name: 'feed' });
      return;
    }
    notify(['mode']);
  }
}

// User Actions
export function completeOnboarding(displayName: string, avatar: AvatarConfig): void {
  const trimmed = displayName.trim();
  if (!trimmed) return;
  state = {
    ...state,
    user: {
      ...state.user,
      displayName: trimmed,
      avatar: { ...avatar },
      onboarded: true,
    },
  };
  notify(['user']);
  schedulePersist();
  flushPersist();
}

export function updateProfile(displayName: string, avatar: AvatarConfig): void {
  const trimmed = displayName.trim();
  if (!trimmed) return;
  state = {
    ...state,
    user: {
      ...state.user,
      displayName: trimmed,
      avatar: { ...avatar },
    },
  };
  notify(['user']);
  schedulePersist();
}

// Survey Participation Actions
export function startOrResumeSurvey(surveyId: string): void {
  const existing = state.inProgress[surveyId];
  const now = new Date().toISOString();

  if (existing && existing.startedRecorded) {
    return;
  }

  const nextDraft: InProgressSurvey = existing
    ? { ...existing, startedRecorded: true, updatedAt: now }
    : {
        surveyId,
        currentIndex: 0,
        answers: {},
        startedRecorded: true,
        updatedAt: now,
      };

  const nextSurveys = state.surveys.map((s) =>
    s.id === surveyId ? { ...s, startedCount: s.startedCount + 1 } : s,
  );

  state = {
    ...state,
    surveys: nextSurveys,
    inProgress: {
      ...state.inProgress,
      [surveyId]: nextDraft,
    },
  };
  notify(['inProgress', 'surveys']);
  schedulePersist();
}

export function saveSurveyDraftProgress(
  surveyId: string,
  currentIndex: number,
  answers: Record<string, AnswerValue>,
): void {
  const existing = state.inProgress[surveyId];
  const nextDraft: InProgressSurvey = {
    surveyId,
    currentIndex,
    answers: { ...answers },
    startedRecorded: existing?.startedRecorded ?? true,
    updatedAt: new Date().toISOString(),
  };

  state = {
    ...state,
    inProgress: {
      ...state.inProgress,
      [surveyId]: nextDraft,
    },
  };
  notify(['inProgress']);
  schedulePersist();
}

export interface SubmitSurveyResult {
  response: SurveyResponse;
  xpEarned: number;
  answeredCount: number;
  previousXp: number;
  newXp: number;
  newlyUnlocked: AchievementDef[];
  nextSurveyId: string | null;
}

export function submitSurveyResponse(
  surveyId: string,
  answers: Record<string, AnswerValue>,
): SubmitSurveyResult | null {
  const survey = state.surveys.find((s) => s.id === surveyId);
  if (!survey) return null;

  const nowIso = new Date().toISOString();
  const todayDate = getLocalCalendarDate(new Date());

  let answeredCount = 0;
  for (const q of survey.questions) {
    if (isAnswerFilled(answers[q.id])) {
      answeredCount += 1;
    }
  }

  const xpEarned = calculateSurveyXp(answeredCount);
  const previousXp = state.user.xp;
  const newXp = previousXp + xpEarned;

  const response: SurveyResponse = {
    id: `resp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    surveyId: survey.id,
    respondentName: state.user.displayName || 'Participant',
    submittedAt: nowIso,
    answers: { ...answers },
    answeredCount,
    xpEarned,
  };

  const nextResponses = [response, ...state.responses];
  const nextSurveys = state.surveys.map((s) =>
    s.id === survey.id
      ? {
          ...s,
          startedCount: Math.max(s.startedCount, s.responseCount + 1),
          responseCount: s.responseCount + 1,
        }
      : s,
  );

  const historyItem: CompletedSurveyRecord = {
    responseId: response.id,
    surveyId: survey.id,
    surveyTitle: survey.title,
    category: survey.category,
    xpEarned,
    answeredCount,
    totalQuestions: survey.questions.length,
    completedAt: nowIso,
  };

  const nextActiveDates = state.user.activeDates.includes(todayDate)
    ? state.user.activeDates
    : [...state.user.activeDates, todayDate];

  const preliminaryUser: UserProfile = {
    ...state.user,
    xp: newXp,
    totalQuestionsAnswered: state.user.totalQuestionsAnswered + answeredCount,
    completedSurveysCount: state.user.completedSurveysCount + 1,
    activeDates: nextActiveDates,
    completedHistory: [historyItem, ...state.user.completedHistory],
  };

  const { allUnlockedIds, newlyUnlocked } = evaluateAchievements({
    user: preliminaryUser,
    surveys: nextSurveys,
    responses: nextResponses,
  });

  const nextUser: UserProfile = {
    ...preliminaryUser,
    unlockedAchievementIds: allUnlockedIds,
  };

  const nextInProgress = { ...state.inProgress };
  delete nextInProgress[surveyId];

  state = {
    ...state,
    user: nextUser,
    surveys: nextSurveys,
    responses: nextResponses,
    inProgress: nextInProgress,
  };

  const completedIds = new Set(nextUser.completedHistory.map((h) => h.surveyId));
  const unansweredLive = nextSurveys.find(
    (s) => s.status === 'live' && s.id !== survey.id && !completedIds.has(s.id),
  );
  const fallbackLive = nextSurveys.find((s) => s.status === 'live' && s.id !== survey.id);

  notify(['user', 'surveys', 'responses', 'inProgress']);
  schedulePersist();
  flushPersist();

  return {
    response,
    xpEarned,
    answeredCount,
    previousXp,
    newXp,
    newlyUnlocked,
    nextSurveyId: (unansweredLive ?? fallbackLive)?.id ?? null,
  };
}

// Researcher Actions
export interface SaveSurveyInput {
  id?: string;
  title: string;
  description: string;
  category: SurveyCategory;
  status: SurveyStatus;
  questions: Question[];
}

export function saveResearcherSurvey(input: SaveSurveyInput): {
  survey: Survey;
  newlyUnlocked: AchievementDef[];
} {
  const nowIso = new Date().toISOString();
  const existing = input.id ? state.surveys.find((s) => s.id === input.id) : undefined;

  const savedSurvey: Survey = existing
    ? {
        ...existing,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        status: input.status,
        questions: input.questions.map((q) => ({
          ...q,
          text: q.text.trim(),
          options: q.options?.map((o) => o.trim()),
        })),
        updatedAt: nowIso,
      }
    : {
        id: `survey-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        status: input.status,
        questions: input.questions.map((q) => ({
          ...q,
          text: q.text.trim(),
          options: q.options?.map((o) => o.trim()),
        })),
        createdAt: nowIso,
        updatedAt: nowIso,
        isUserCreated: true,
        startedCount: 0,
        responseCount: 0,
      };

  const nextSurveys = existing
    ? state.surveys.map((s) => (s.id === existing.id ? savedSurvey : s))
    : [savedSurvey, ...state.surveys];

  const { allUnlockedIds, newlyUnlocked } = evaluateAchievements({
    user: state.user,
    surveys: nextSurveys,
    responses: state.responses,
  });

  const nextUser: UserProfile =
    allUnlockedIds.length !== state.user.unlockedAchievementIds.length
      ? { ...state.user, unlockedAchievementIds: allUnlockedIds }
      : state.user;

  state = {
    ...state,
    surveys: nextSurveys,
    user: nextUser,
  };

  notify(nextUser !== state.user ? ['surveys', 'user'] : ['surveys', 'user']);
  schedulePersist();
  flushPersist();

  return { survey: savedSurvey, newlyUnlocked };
}

export function duplicateSurvey(surveyId: string): Survey | null {
  const source = state.surveys.find((s) => s.id === surveyId);
  if (!source) return null;
  const nowIso = new Date().toISOString();
  const copyId = `survey-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const duplicated: Survey = {
    ...source,
    id: copyId,
    title: `${source.title} (Copy)`,
    status: 'draft',
    createdAt: nowIso,
    updatedAt: nowIso,
    isUserCreated: true,
    startedCount: 0,
    responseCount: 0,
    questions: source.questions.map((q, idx) => ({
      ...q,
      id: `${copyId}-q-${idx + 1}`,
      options: q.options ? [...q.options] : undefined,
    })),
  };

  const nextSurveys = [duplicated, ...state.surveys];
  const { allUnlockedIds } = evaluateAchievements({
    user: state.user,
    surveys: nextSurveys,
    responses: state.responses,
  });

  state = {
    ...state,
    surveys: nextSurveys,
    user: { ...state.user, unlockedAchievementIds: allUnlockedIds },
  };
  notify(['surveys', 'user']);
  schedulePersist();
  return duplicated;
}

export function setSurveyStatus(surveyId: string, status: SurveyStatus): void {
  const nowIso = new Date().toISOString();
  state = {
    ...state,
    surveys: state.surveys.map((s) => (s.id === surveyId ? { ...s, status, updatedAt: nowIso } : s)),
  };
  notify(['surveys']);
  schedulePersist();
}

export function deleteSurvey(surveyId: string): void {
  const nextInProgress = { ...state.inProgress };
  delete nextInProgress[surveyId];
  state = {
    ...state,
    surveys: state.surveys.filter((s) => s.id !== surveyId),
    responses: state.responses.filter((r) => r.surveyId !== surveyId),
    inProgress: nextInProgress,
  };
  notify(['surveys', 'responses', 'inProgress']);
  schedulePersist();
  flushPersist();
}
