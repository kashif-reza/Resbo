import React, { useEffect, useMemo, useState } from 'react';
import {
  calculateDistinctStreakDays,
  calculatePotentialXp,
  estimateMinutes,
  getLevelInfo,
} from '../domain/gamification';
import { SURVEY_CATEGORIES, Survey, SurveyCategory } from '../domain/types';
import {
  navigateTo,
  useInProgressMap,
  useSurveys,
  useUser,
} from '../store/resboStore';
import { BoltIcon, CheckIcon, ClockIcon, SearchIcon } from './Icons';

type SortOption = 'newest' | 'most_answered' | 'most_xp';
const PAGE_SIZE = 24;

interface SurveyCardProps {
  survey: Survey;
  completedXp: number | null;
  inProgressQuestionNumber: number | null;
  onStart: (surveyId: string) => void;
}

const SurveyCard = React.memo(function SurveyCard({
  survey,
  completedXp,
  inProgressQuestionNumber,
  onStart,
}: SurveyCardProps) {
  const qCount = survey.questions.length;
  const mins = estimateMinutes(qCount);
  const potentialXp = calculatePotentialXp(qCount);
  const isCompleted = completedXp !== null;

  return (
    <article className="bg-white border border-[#E5E2DC] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#0F766E]/40 transition-colors">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#F1EFEA] text-[#575B5E] text-xs font-semibold">
            {survey.category}
          </span>
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#B45309] text-xs font-semibold tabular-nums">
            +{potentialXp} XP
          </span>
        </div>

        <h2 className="text-lg font-bold text-[#17191A] leading-snug">{survey.title}</h2>
        <p className="mt-1.5 text-sm text-[#575B5E] leading-relaxed line-clamp-2">
          {survey.description}
        </p>
      </div>

      <div className="space-y-3 pt-2 border-t border-[#F1EFEA]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#575B5E] tabular-nums">
          <span>
            {qCount} {qCount === 1 ? 'question' : 'questions'}
          </span>
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="w-3.5 h-3.5" />
            ~{mins} min
          </span>
          <span>
            {survey.responseCount} {survey.responseCount === 1 ? 'response' : 'responses'}
          </span>
        </div>

        {isCompleted ? (
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
              <CheckIcon className="w-4 h-4" />
              Completed · +{completedXp} XP
            </span>
            <button
              type="button"
              onClick={() => onStart(survey.id)}
              className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] cursor-pointer transition-colors"
            >
              Re-answer
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onStart(survey.id)}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {inProgressQuestionNumber !== null
              ? `Continue (Q${inProgressQuestionNumber}/${qCount})`
              : 'Start survey'}
          </button>
        )}
      </div>
    </article>
  );
});

export function SurveyFeed() {
  const user = useUser();
  const surveys = useSurveys();
  const inProgress = useInProgressMap();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SurveyCategory>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim().toLowerCase());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  const completedMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of user.completedHistory) {
      if (!map.has(item.surveyId)) {
        map.set(item.surveyId, item.xpEarned);
      }
    }
    return map;
  }, [user.completedHistory]);

  const liveSurveys = useMemo(
    () => surveys.filter((s) => s.status === 'live'),
    [surveys],
  );

  const filteredSurveys = useMemo(() => {
    const list = liveSurveys.filter((s) => {
      if (selectedCategory !== 'All' && s.category !== selectedCategory) return false;
      if (debouncedQuery) {
        const hay = `${s.title} ${s.description} ${s.category}`.toLowerCase();
        if (!hay.includes(debouncedQuery)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'most_answered') {
      sorted.sort((a, b) => b.responseCount - a.responseCount);
    } else if (sortBy === 'most_xp') {
      sorted.sort((a, b) => b.questions.length - a.questions.length);
    } else {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return sorted;
  }, [liveSurveys, selectedCategory, debouncedQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredSurveys.length / PAGE_SIZE));
  const pagedSurveys = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSurveys.slice(start, start + PAGE_SIZE);
  }, [filteredSurveys, page, totalPages]);

  const levelInfo = useMemo(() => getLevelInfo(user.xp), [user.xp]);
  const streakDays = useMemo(
    () => calculateDistinctStreakDays(user.activeDates),
    [user.activeDates],
  );

  const handleStartSurvey = (surveyId: string) => {
    navigateTo({ name: 'take', surveyId, preview: false });
  };

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setSelectedCategory('All');
    setPage(1);
  };

  return (
    <div className="resbo-enter space-y-6">
      {/* Compact Header Summary */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#17191A] tracking-tight">
            Available Surveys
          </h1>
          <p className="mt-1 text-sm text-[#575B5E]">
            Answer one question at a time to contribute real insights and earn XP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3 py-2 rounded-xl bg-[#FEF3C7] text-[#B45309] text-sm font-semibold tabular-nums">
            Lv {levelInfo.level} · {user.xp} XP
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F1EFEA] text-[#17191A] text-sm font-semibold tabular-nums">
            <BoltIcon className="w-4 h-4 text-[#0F766E]" />
            <span>
              {streakDays} {streakDays === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>
      </section>

      {/* Search, Sort & Category Filters */}
      <section className="space-y-3" aria-label="Filter surveys">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-[#575B5E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search surveys by topic or keyword..."
              aria-label="Search surveys"
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-[#E5E2DC] bg-white text-sm text-[#17191A] placeholder:text-[#888C90]"
            />
          </div>

          <div className="sm:w-52">
            <label htmlFor="survey-sort" className="sr-only">
              Sort surveys
            </label>
            <select
              id="survey-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="w-full min-h-[44px] pl-3.5 pr-8 rounded-xl border border-[#E5E2DC] bg-white text-sm font-medium text-[#17191A] cursor-pointer"
            >
              <option value="newest">Sort: Newest</option>
              <option value="most_answered">Sort: Most answered</option>
              <option value="most_xp">Sort: Most XP</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(['All', ...SURVEY_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                aria-pressed={active}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : 'bg-white border-[#E5E2DC] text-[#575B5E] hover:text-[#17191A] hover:bg-[#F1EFEA]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Survey Grid */}
      {pagedSurveys.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center">
          <h2 className="text-lg font-bold text-[#17191A]">No surveys match those filters</h2>
          <p className="mt-1 text-sm text-[#575B5E]">
            Try a different keyword or switch back to all categories.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pagedSurveys.map((survey) => {
              const draft = inProgress[survey.id];
              const inProgressQuestionNumber =
                draft && survey.questions.length > 0
                  ? Math.min(draft.currentIndex + 1, survey.questions.length)
                  : null;
              return (
                <SurveyCard
                  key={survey.id}
                  survey={survey}
                  completedXp={completedMap.get(survey.id) ?? null}
                  inProgressQuestionNumber={inProgressQuestionNumber}
                  onStart={handleStartSurvey}
                />
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white text-sm font-semibold text-[#17191A] disabled:opacity-45 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-[#575B5E] tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white text-sm font-semibold text-[#17191A] disabled:opacity-45 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
