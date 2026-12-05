import { useMemo } from 'react';
import {
  ACHIEVEMENTS,
  calculateDistinctStreakDays,
  calculatePotentialXp,
  estimateMinutes,
  getLevelInfo,
} from '../domain/gamification';
import { navigateTo, useSurveys, useUser } from '../store/resboStore';
import { AchievementGlyph, BoltIcon, CheckIcon, ClockIcon } from './Icons';

export function ProgressView() {
  const user = useUser();
  const surveys = useSurveys();

  const levelInfo = useMemo(() => getLevelInfo(user.xp), [user.xp]);
  const streakDays = useMemo(
    () => calculateDistinctStreakDays(user.activeDates),
    [user.activeDates],
  );
  const unlockedSet = useMemo(
    () => new Set(user.unlockedAchievementIds),
    [user.unlockedAchievementIds],
  );

  const nextSurveys = useMemo(() => {
    const doneIds = new Set(user.completedHistory.map((h) => h.surveyId));
    return surveys.filter((s) => s.status === 'live' && !doneIds.has(s.id)).slice(0, 3);
  }, [surveys, user.completedHistory]);

  return (
    <div className="resbo-enter space-y-6">
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              Your Research Journey
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#17191A]">
              Level {levelInfo.level} · {levelInfo.title}
            </h1>
          </div>
          <div className="px-4 py-2 rounded-xl bg-[#FEF3C7] text-[#B45309] font-display text-xl font-bold tabular-nums self-start sm:self-auto">
            {user.xp} XP
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-3 rounded-full bg-[#F1EFEA] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D97706] transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#575B5E] tabular-nums">
            <span>{levelInfo.progressPct}% toward next level</span>
            <span>
              {levelInfo.isMaxLevel
                ? 'Maximum level reached'
                : `${levelInfo.xpToNext} XP to Level ${levelInfo.level + 1}`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4">
            <p className="text-xs font-semibold text-[#575B5E]">Surveys completed</p>
            <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
              {user.completedSurveysCount}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4">
            <p className="text-xs font-semibold text-[#575B5E]">Questions answered</p>
            <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
              {user.totalQuestionsAnswered}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4">
            <p className="text-xs font-semibold text-[#575B5E]">Active streak</p>
            <div className="mt-1 flex items-center gap-2">
              <BoltIcon className="w-5 h-5 text-[#0F766E]" />
              <span className="text-2xl font-display font-bold text-[#17191A] tabular-nums">
                {streakDays} {streakDays === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Recommended Next Surveys */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#17191A]">Suggested next surveys</h2>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'feed' })}
            className="min-h-[44px] px-3 text-sm font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            Browse all
          </button>
        </div>

        {nextSurveys.length === 0 ? (
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center mx-auto">
              <CheckIcon className="w-5 h-5" />
            </div>
            <p className="text-base font-bold text-[#17191A]">
              You have completed every live survey!
            </p>
            <p className="text-sm text-[#575B5E]">
              Switch to Researcher mode to create a new survey, or revisit any topic from the feed.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {nextSurveys.map((survey) => (
              <article
                key={survey.id}
                className="bg-white border border-[#E5E2DC] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#F1EFEA] text-[#575B5E] text-xs font-semibold">
                      {survey.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#B45309] text-xs font-semibold tabular-nums">
                      +{calculatePotentialXp(survey.questions.length)} XP
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#17191A]">{survey.title}</h3>
                  <p className="mt-1 text-xs text-[#575B5E] inline-flex items-center gap-1.5">
                    <ClockIcon className="w-3.5 h-3.5" />~
                    {estimateMinutes(survey.questions.length)} min · {survey.questions.length}{' '}
                    questions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'take', surveyId: survey.id })}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  Start survey
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Achievement Snapshot */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#17191A]">Achievements</h2>
            <p className="text-xs text-[#575B5E] tabular-nums">
              {user.unlockedAchievementIds.length} of {ACHIEVEMENTS.length} unlocked
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'profile' })}
            className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] cursor-pointer"
          >
            View full profile
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ACHIEVEMENTS.slice(0, 4).map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                  unlocked
                    ? 'bg-[#FEF3C7]/45 border-[#D97706]/35'
                    : 'bg-[#F7F6F3] border-[#E5E2DC] opacity-75'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    unlocked ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#E5E2DC] text-[#575B5E]'
                  }`}
                >
                  <AchievementGlyph iconKey={ach.iconKey} className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17191A] truncate">{ach.title}</p>
                  <p className="text-xs text-[#575B5E]">{ach.conditionText}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
