import { Suspense, lazy } from 'react';
import { BrandMark, ChartBarIcon, ClipboardIcon } from './components/Icons';
import { SurveyFeed } from './components/SurveyFeed';
import { SurveyRunner } from './components/SurveyRunner';
import { navigateTo, useRoute } from './store/resboStore';

const ResearcherDashboard = lazy(() => import('./components/researcher/ResearcherDashboard'));
const SurveyBuilder = lazy(() => import('./components/researcher/SurveyBuilder'));
const SurveyAnalytics = lazy(() => import('./components/researcher/SurveyAnalytics'));

function ResearcherFallback() {
  return (
    <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center text-sm text-[#575B5E]">
      Loading survey tools...
    </div>
  );
}

export function App() {
  const route = useRoute();

  const surveysActive =
    route.name === 'feed' || (route.name === 'take' && !route.preview);
  const researchActive =
    route.name === 'research' ||
    route.name === 'builder' ||
    route.name === 'analytics' ||
    (route.name === 'take' && Boolean(route.preview));

  const tabClasses = (active: boolean) =>
    `min-h-[44px] px-3.5 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
      active
        ? 'bg-[#0F766E]/10 text-[#0F766E]'
        : 'text-[#575B5E] hover:text-[#17191A] hover:bg-[#F7F6F3]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F3] text-[#17191A]">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'feed' })}
            className="inline-flex items-center gap-2.5 min-h-[44px] pr-2 rounded-xl cursor-pointer shrink-0"
          >
            <BrandMark className="w-7 h-7" />
            <span className="font-display text-xl font-bold tracking-tight text-[#17191A]">
              Resbo
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#B45309] text-xs font-bold uppercase tracking-wide">
              Demo
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => navigateTo({ name: 'feed' })}
              className={tabClasses(surveysActive)}
            >
              Surveys
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'research' })}
              className={tabClasses(researchActive)}
            >
              My surveys
            </button>
          </nav>
        </div>
        <div className="bg-[#FEF3C7] border-t border-[#F59E0B]/30">
          <p className="max-w-6xl mx-auto px-4 sm:px-6 py-2 text-xs sm:text-sm text-[#92400E]">
            <span className="font-bold">Demo:</span> surveys and answers stay only in this
            browser. There is no share link or online collection yet.
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {route.name === 'feed' && <SurveyFeed />}
        {route.name === 'take' && (
          <SurveyRunner
            key={`${route.surveyId}-${route.preview ? 'preview' : 'demo'}`}
            surveyId={route.surveyId}
            preview={route.preview}
          />
        )}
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

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E5E2DC]"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-2 pb-[env(safe-area-inset-bottom)]">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'feed' })}
            className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              surveysActive ? 'text-[#0F766E]' : 'text-[#575B5E]'
            }`}
          >
            <ClipboardIcon className="w-5 h-5" />
            <span>Surveys</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'research' })}
            className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              researchActive ? 'text-[#0F766E]' : 'text-[#575B5E]'
            }`}
          >
            <ChartBarIcon className="w-5 h-5" />
            <span>My surveys</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
