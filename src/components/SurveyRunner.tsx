import { useEffect, useMemo, useRef, useState } from 'react';
import { LIKERT_LABELS, RATING_VALUES, isAnswerFilled } from '../domain/analytics';
import {
  AchievementDef,
  XP_COMPLETION_BONUS,
  XP_PER_QUESTION,
  getLevelInfo,
} from '../domain/gamification';
import { AnswerValue, Question } from '../domain/types';
import {
  SubmitSurveyResult,
  navigateTo,
  saveSurveyDraftProgress,
  startOrResumeSurvey,
  submitSurveyResponse,
  useInProgressMap,
  useSurveys,
  useUser,
} from '../store/resboStore';
import {
  AchievementGlyph,
  AwardIcon,
  CheckIcon,
  ChevronLeftIcon,
  StarIcon,
} from './Icons';

interface SurveyRunnerProps {
  surveyId: string;
  preview?: boolean;
}

const AUTO_ADVANCE_DELAY_MS = 200;

function isSingleTapQuestion(type: Question['type']): boolean {
  return type === 'single_choice' || type === 'yes_no' || type === 'rating' || type === 'likert';
}

export function SurveyRunner({ surveyId, preview = false }: SurveyRunnerProps) {
  const surveys = useSurveys();
  const inProgressMap = useInProgressMap();
  const user = useUser();

  const survey = useMemo(
    () => surveys.find((s) => s.id === surveyId) ?? null,
    [surveys, surveyId],
  );

  const initialDraft = !preview ? inProgressMap[surveyId] : undefined;

  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    if (!survey || survey.questions.length === 0) return 0;
    const idx = initialDraft?.currentIndex ?? 0;
    return Math.min(Math.max(0, idx), survey.questions.length - 1);
  });
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(
    () => initialDraft?.answers ?? {},
  );
  const [validationError, setValidationError] = useState('');
  const [completionResult, setCompletionResult] = useState<SubmitSurveyResult | null>(null);
  const [previewDone, setPreviewDone] = useState(false);
  const [displayedXp, setDisplayedXp] = useState(0);

  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!survey || preview) return;
    startOrResumeSurvey(survey.id);
  }, [survey, preview]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  // Fast XP count-up animation (220ms) honoring reduced motion
  useEffect(() => {
    if (!completionResult) return;
    const target = completionResult.xpEarned;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayedXp(target);
      return;
    }

    let frameId = 0;
    const start = performance.now();
    const duration = 220;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayedXp(Math.round(progress * target));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [completionResult]);

  if (!survey) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-[#17191A]">Survey not found</h1>
        <p className="mt-2 text-sm text-[#575B5E]">
          This survey may have been removed or is no longer available.
        </p>
        <button
          type="button"
          onClick={() => navigateTo(preview ? { name: 'research' } : { name: 'feed' })}
          className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
        >
          Return to surveys
        </button>
      </div>
    );
  }

  if (survey.questions.length === 0) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-[#17191A]">{survey.title}</h1>
        <p className="mt-2 text-sm text-[#575B5E]">
          This survey does not have any questions yet.
        </p>
        <button
          type="button"
          onClick={() => navigateTo(preview ? { name: 'builder', surveyId: survey.id } : { name: 'feed' })}
          className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
        >
          {preview ? 'Back to builder' : 'Back to surveys'}
        </button>
      </div>
    );
  }

  const totalQuestions = survey.questions.length;
  const question = survey.questions[currentIndex];
  const currentValue = answers[question.id];
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const progressPct = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const clearPendingAdvance = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const handleExit = () => {
    clearPendingAdvance();
    if (preview) {
      navigateTo({ name: 'builder', surveyId: survey.id });
    } else {
      saveSurveyDraftProgress(survey.id, currentIndex, answers);
      navigateTo({ name: 'feed' });
    }
  };

  const finishSurvey = (finalAnswers: Record<string, AnswerValue>) => {
    clearPendingAdvance();
    if (preview) {
      setPreviewDone(true);
      return;
    }
    const result = submitSurveyResponse(survey.id, finalAnswers);
    if (result) {
      setCompletionResult(result);
    }
  };

  const advanceForward = (updatedAnswers: Record<string, AnswerValue>) => {
    if (isLastQuestion) {
      finishSurvey(updatedAnswers);
    } else {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setValidationError('');
      if (!preview) {
        saveSurveyDraftProgress(survey.id, nextIdx, updatedAnswers);
      }
    }
  };

  const handleSingleTapSelect = (val: AnswerValue) => {
    clearPendingAdvance();
    const updated = { ...answers, [question.id]: val };
    setAnswers(updated);
    setValidationError('');
    if (!preview) {
      saveSurveyDraftProgress(survey.id, currentIndex, updated);
    }

    if (!isLastQuestion) {
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        advanceForward(updated);
      }, AUTO_ADVANCE_DELAY_MS);
    }
  };

  const handleMultiToggle = (option: string) => {
    const prev = Array.isArray(currentValue) ? currentValue : [];
    const exists = prev.includes(option);
    const next = exists ? prev.filter((item) => item !== option) : [...prev, option];
    const updated = { ...answers, [question.id]: next };
    setAnswers(updated);
    setValidationError('');
    if (!preview) {
      saveSurveyDraftProgress(survey.id, currentIndex, updated);
    }
  };

  const handleTextChange = (text: string) => {
    const updated = { ...answers, [question.id]: text };
    setAnswers(updated);
    if (validationError && text.trim().length > 0) {
      setValidationError('');
    }
    if (!preview) {
      saveSurveyDraftProgress(survey.id, currentIndex, updated);
    }
  };

  const handleNextOrFinish = () => {
    clearPendingAdvance();
    if (question.required && !isAnswerFilled(currentValue)) {
      setValidationError('Please provide an answer before continuing.');
      return;
    }
    advanceForward(answers);
  };

  const handleSkip = () => {
    if (question.required) return;
    clearPendingAdvance();
    const updated = { ...answers, [question.id]: null };
    setAnswers(updated);
    setValidationError('');
    advanceForward(updated);
  };

  const handleBack = () => {
    clearPendingAdvance();
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      setCurrentIndex(prevIdx);
      setValidationError('');
      if (!preview) {
        saveSurveyDraftProgress(survey.id, prevIdx, answers);
      }
    }
  };

  if (previewDone) {
    return (
      <div className="resbo-pop max-w-xl mx-auto bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center mx-auto">
          <CheckIcon className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#17191A]">Preview complete</h1>
          <p className="mt-1.5 text-sm text-[#575B5E]">
            Every question in <span className="font-semibold text-[#17191A]">{survey.title}</span>{' '}
            rendered properly. No test responses were saved.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'builder', surveyId: survey.id })}
            className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
          >
            Back to builder
          </button>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'research' })}
            className="min-h-[44px] px-5 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] cursor-pointer"
          >
            Research dashboard
          </button>
        </div>
      </div>
    );
  }

  if (completionResult) {
    const levelInfo = getLevelInfo(user.xp);
    return (
      <div className="resbo-pop max-w-xl mx-auto bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold">
            <AwardIcon className="w-4 h-4" />
            Survey Completed
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#17191A]">Thank you for sharing</h1>
          <p className="text-sm text-[#575B5E]">{survey.title}</p>
        </div>

        {/* XP Earned Card */}
        <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/30 p-5 text-center space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
            XP Earned
          </p>
          <p className="text-4xl font-display font-bold text-[#B45309] tabular-nums">
            +{displayedXp} XP
          </p>
          <p className="text-xs text-[#92400E] tabular-nums">
            {completionResult.answeredCount} answered × {XP_PER_QUESTION} XP + {XP_COMPLETION_BONUS}{' '}
            XP completion bonus
          </p>
        </div>

        {/* Level Progress */}
        <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-[#17191A]">
              Level {levelInfo.level} · {levelInfo.title}
            </span>
            <span className="font-semibold text-[#B45309] tabular-nums">{user.xp} XP</span>
          </div>
          <div className="h-2.5 rounded-full bg-[#E5E2DC] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D97706] transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <p className="text-xs text-[#575B5E] tabular-nums">
            {levelInfo.isMaxLevel
              ? 'Top level reached!'
              : `${levelInfo.xpToNext} XP until Level ${levelInfo.level + 1}`}
          </p>
        </div>

        {/* Newly Unlocked Achievements */}
        {completionResult.newlyUnlocked.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-[#17191A]">
              New {completionResult.newlyUnlocked.length === 1 ? 'Achievement' : 'Achievements'}{' '}
              Unlocked
            </h2>
            <div className="space-y-2">
              {completionResult.newlyUnlocked.map((ach: AchievementDef) => (
                <div
                  key={ach.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#FEF3C7]/60 border border-[#D97706]/30"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                    <AchievementGlyph iconKey={ach.iconKey} className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#17191A]">{ach.title}</p>
                    <p className="text-xs text-[#575B5E]">{ach.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Next Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'feed' })}
            className="flex-1 min-h-[48px] px-5 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] cursor-pointer transition-colors"
          >
            Back to surveys
          </button>
          {completionResult.nextSurveyId && (
            <button
              type="button"
              onClick={() => {
                setCompletionResult(null);
                setCurrentIndex(0);
                setAnswers({});
                navigateTo({
                  name: 'take',
                  surveyId: completionResult.nextSurveyId!,
                  preview: false,
                });
              }}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Answer another
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="resbo-enter max-w-2xl mx-auto space-y-5">
      {preview && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-xs sm:text-sm text-[#92400E]">
          <span className="font-semibold">
            Preview mode — responses are not recorded and do not award XP.
          </span>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'builder', surveyId: survey.id })}
            className="font-bold underline cursor-pointer"
          >
            Back to builder
          </button>
        </div>
      )}

      {/* Top Survey Header & Slim Progress Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleExit}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 -ml-3 rounded-xl text-sm font-semibold text-[#575B5E] hover:text-[#17191A] hover:bg-[#F1EFEA] cursor-pointer transition-colors"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            <span>{preview ? 'Exit preview' : 'Exit survey'}</span>
          </button>

          <span className="text-sm font-semibold text-[#575B5E] tabular-nums">
            Question {currentIndex + 1} of {totalQuestions}
          </span>
        </div>

        <div
          className="h-2 w-full rounded-full bg-[#E5E2DC] overflow-hidden"
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalQuestions}
        >
          <div
            className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Single Question Card */}
      <section
        key={question.id}
        className="resbo-enter bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#575B5E]">
            <span>{survey.title}</span>
            <span>·</span>
            <span>{question.required ? 'Required' : 'Optional'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#17191A] leading-snug">
            {question.text}
          </h1>
          <p className="text-xs text-[#575B5E]">
            {question.type === 'multiple_choice' && 'Select all options that apply.'}
            {question.type === 'single_choice' && 'Choose one option.'}
            {question.type === 'rating' && 'Tap a rating from 1 (lowest) to 5 (highest).'}
            {question.type === 'likert' && 'Choose how strongly you agree or disagree.'}
            {question.type === 'yes_no' && 'Select Yes or No.'}
            {question.type === 'short_text' && 'Write a brief response in your own words.'}
          </p>
        </div>

        {/* Question Control */}
        <div className="space-y-2.5">
          {question.type === 'single_choice' &&
            (question.options ?? []).map((opt) => {
              const selected = currentValue === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSingleTapSelect(opt)}
                  aria-pressed={selected}
                  className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#17191A]'
                      : 'border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-[#17191A]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected ? 'border-[#0F766E]' : 'border-[#888C90]'
                    }`}
                  >
                    {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />}
                  </span>
                  <span className="text-base font-medium leading-snug">{opt}</span>
                </button>
              );
            })}

          {question.type === 'multiple_choice' &&
            (question.options ?? []).map((opt) => {
              const selectedList = Array.isArray(currentValue) ? currentValue : [];
              const selected = selectedList.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleMultiToggle(opt)}
                  aria-pressed={selected}
                  className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#17191A]'
                      : 'border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-[#17191A]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                      selected
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#888C90] bg-white'
                    }`}
                  >
                    {selected && <CheckIcon className="w-3.5 h-3.5" />}
                  </span>
                  <span className="text-base font-medium leading-snug">{opt}</span>
                </button>
              );
            })}

          {question.type === 'yes_no' && (
            <div className="grid grid-cols-2 gap-3">
              {(['Yes', 'No'] as const).map((choice) => {
                const selected = currentValue === choice;
                return (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => handleSingleTapSelect(choice)}
                    aria-pressed={selected}
                    className={`min-h-[60px] px-4 rounded-xl border text-base font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-[#17191A]'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          )}

          {question.type === 'rating' && (
            <div className="space-y-2">
              <div className="grid grid-cols-5 gap-2 sm:gap-3">
                {RATING_VALUES.map((num) => {
                  const selected = Number(currentValue) === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleSingleTapSelect(num)}
                      aria-pressed={selected}
                      aria-label={`Rate ${num} out of 5`}
                      className={`min-h-[64px] rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-[#17191A]'
                      }`}
                    >
                      <StarIcon className="w-4 h-4" filled={selected || Number(currentValue) >= num} />
                      <span className="text-base font-bold tabular-nums">{num}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between text-xs text-[#575B5E] px-1">
                <span>1 · Very low</span>
                <span>5 · Very high</span>
              </div>
            </div>
          )}

          {question.type === 'likert' &&
            LIKERT_LABELS.map((label, idx) => {
              const selected = currentValue === label || Number(currentValue) === idx + 1;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleSingleTapSelect(label)}
                  aria-pressed={selected}
                  className={`w-full min-h-[50px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#17191A]'
                      : 'border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-[#17191A]'
                  }`}
                >
                  <span className="text-base font-medium">{label}</span>
                  <span
                    className={`text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                      selected ? 'bg-[#0F766E] text-white' : 'bg-[#F1EFEA] text-[#575B5E]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                </button>
              );
            })}

          {question.type === 'short_text' && (
            <div className="space-y-1.5">
              <textarea
                rows={4}
                maxLength={500}
                value={typeof currentValue === 'string' ? currentValue : ''}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Type your response here..."
                aria-label="Short text answer"
                className="w-full p-3.5 rounded-xl border border-[#E5E2DC] bg-white text-base text-[#17191A] placeholder:text-[#888C90] resize-y"
              />
              <p className="text-xs text-[#575B5E] text-right tabular-nums">
                {typeof currentValue === 'string' ? currentValue.length : 0} / 500
              </p>
            </div>
          )}
        </div>

        {validationError && (
          <p className="text-sm font-medium text-[#B91C1C]" role="alert">
            {validationError}
          </p>
        )}

        {/* Footer Controls */}
        <div className="pt-3 border-t border-[#F1EFEA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {currentIndex > 0 && (
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] cursor-pointer transition-colors"
              >
                Back
              </button>
            )}
            {!question.required && (
              <button
                type="button"
                onClick={handleSkip}
                className="min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#575B5E] hover:text-[#17191A] hover:bg-[#F1EFEA] cursor-pointer transition-colors"
              >
                Skip
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleNextOrFinish}
            className="min-h-[44px] px-6 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {isLastQuestion
              ? 'Finish survey'
              : isSingleTapQuestion(question.type)
                ? 'Continue'
                : 'Next'}
          </button>
        </div>
      </section>
    </div>
  );
}
