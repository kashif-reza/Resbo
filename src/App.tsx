import { Suspense, lazy } from 'react';
import { Avatar } from './components/Avatar';
import {
  BoltIcon,
  BrandMark,
  ChartBarIcon,
  ClipboardIcon,
  UserIcon,
} from './components/Icons';
import { OnboardingModal } from './components/OnboardingModal';
import { ProfileView } from './components/ProfileView';
import { ProgressView } from './components/ProgressView';
import { SurveyFeed } from './components/SurveyFeed';
import { SurveyRunner } from './components/SurveyRunner';
import {
  navigateTo,
  switchAppMode,
  useAppMode,
  useRoute,
  useUser,
} from './store/resboStore';

const ResearcherDashboard = lazy(() => import('./components/researcher/ResearcherDashboard'));
const SurveyBuilder = lazy(() => import('./components/researcher/SurveyBuilder'));
const SurveyAnalytics = lazy(() => import('./components/researcher/SurveyAnalytics'));

function ResearcherFallback() {
  return (
    <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center text-sm text-[#575B5E]">
      Loading research tools...
    </div>
  );
}

export function App() {
  const user = useUser();
  const route = useRoute();
  const mode = useAppMode();

  const isTabActive = (tab: 'surveys' | 'progress' | 'research' | 'profile'): boolean => {
    if (tab === 'surveys') {
      return route.name === 'feed' || (route.name === 'take' && !route.preview);
    }
    if (tab === 'progress') {
      return route.name === 'progress';
    }
    if (tab === 'research') {
      return (
        route.name === 'research' ||
        route.name === 'builder' ||
        route.name === 'analytics' ||
        (route.name === 'take' && Boolean(route.preview))
      );
    }
    return route.name === 'profile';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F3] text-[#17191A]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigateTo(mode === 'researcher' ? { name: 'research' } : { name: 'feed' })}
            className="inline-flex items-center gap-2.5 min-h-[44px] pr-2 rounded-xl cursor-pointer shrink-0"
          >
            <BrandMark className="w-7 h-7" />
            <span className="font-display text-xl font-bold tracking-tight text-[#17191A]">
              Resbo
            </span>
          </button>

          {/* Desktop 4-view Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => navigateTo({ name: 'feed' })}
              className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                isTabActive('surveys')
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-[#575B5E] hover:text-[#17191A] hover:bg-[#F7F6F3]'
              }`}
            >
              Surveys
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'progress' })}
              className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                isTabActive('progress')
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-[#575B5E] hover:text-[#17191A] hover:bg-[#F7F6F3]'
              }`}
            >
              My Progress
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'research' })}
              className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                isTabActive('research')
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-[#575B5E] hover:text-[#17191A] hover:bg-[#F7F6F3]'
              }`}
            >
              Research
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'profile' })}
              className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                isTabActive('profile')
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-[#575B5E] hover:text-[#17191A] hover:bg-[#F7F6F3]'
              }`}
            >
              Profile
            </button>
          </nav>

          {/* Instant Role Switch + User Avatar */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center rounded-xl border border-[#E5E2DC] bg-[#F7F6F3] p-1"
              role="group"
              aria-label="Switch mode"
            >
              <button
                type="button"
                onClick={() => switchAppMode('participant')}
                aria-pressed={mode === 'participant'}
                className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  mode === 'participant'
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#575B5E] hover:text-[#17191A]'
                }`}
              >
                Participant
              </button>
              <button
                type="button"
                onClick={() => switchAppMode('researcher')}
                aria-pressed={mode === 'researcher'}
                className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  mode === 'researcher'
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#575B5E] hover:text-[#17191A]'
                }`}
              >
                Researcher
              </button>
            </div>

            {user.onboarded && (
              <button
                type="button"
                onClick={() => navigateTo({ name: 'profile' })}
                aria-label="Open profile"
                className="hidden sm:inline-flex items-center justify-center rounded-full cursor-pointer"
              >
                <Avatar name={user.displayName} avatar={user.avatar} size="sm" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {route.name === 'feed' && <SurveyFeed />}
        {route.name === 'take' && (
          <SurveyRunner
            key={`${route.surveyId}-${route.preview ? 'preview' : 'live'}`}
            surveyId={route.surveyId}
            preview={route.preview}
          />
        )}
        {route.name === 'progress' && <ProgressView />}
        {route.name === 'profile' && <ProfileView />}

        {route.name === 'research' && (
          <Suspense fallback={<ResearcherFallback />}>
            <ResearcherDashboard />
          </Suspense>
        )}
        {route.name === 'builder' && (
          <Suspense fallback={<ResearcherFallback />}>
            <SurveyBuilder key={route.surveyId ?? 'new'} surveyId={route.surveyId} />
          </Suspense>
        )}
        {route.name === 'analytics' && (
          <Suspense fallback={<ResearcherFallback />}>
            <SurveyAnalytics key={route.surveyId} surveyId={route.surveyId} />
          </Suspense>
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E5E2DC]"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'feed' })}
            className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              isTabActive('surveys') ? 'text-[#0F766E]' : 'text-[#575B5E]'
            }`}
          >
            <ClipboardIcon className="w-5 h-5" />
            <span>Surveys</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo({ name: 'progress' })}
            className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              isTabActive('progress') ? 'text-[#0F766E]' : 'text-[#575B5E]'
            }`}
          >
            <BoltIcon className="w-5 h-5" />
            <span>My Progress</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo({ name: 'research' })}
            className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              isTabActive('research') ? 'text-[#0F766E]' : 'text-[#575B5E]'
            }`}
          >
            <ChartBarIcon className="w-5 h-5" />
            <span>Research</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo({ name: 'profile' })}
            className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              isTabActive('profile') ? 'text-[#0F766E]' : 'text-[#575B5E]'
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span>Profile</span>
          </button>
        </div>
      </nav>

      {/* First-Visit Onboarding */}
      {!user.onboarded && <OnboardingModal />}
    </div>
  );
}

export default App;
