import { useMemo, useState } from 'react';
import {
  buildSurveyCsv,
  computeSurveyAnalytics,
  downloadCsvFile,
  formatAnswerForDisplay,
} from '../../domain/analytics';
import { QuestionType } from '../../domain/types';
import { navigateTo, useResponses, useSurveys } from '../../store/resboStore';
import { ChevronLeftIcon, DownloadIcon, EditIcon } from '../Icons';

interface SurveyAnalyticsProps {
  surveyId: string;
}

const RESPONSES_PAGE_SIZE = 25;

const TYPE_DISPLAY: Record<QuestionType, string> = {
  single_choice: 'Single choice',
  multiple_choice: 'Multiple choice',
  rating: '5-point rating',
  likert: 'Likert scale',
  yes_no: 'Yes / No',
  short_text: 'Short text',
};

export function SurveyAnalytics({ surveyId }: SurveyAnalyticsProps) {
  const surveys = useSurveys();
  const responses = useResponses();

  const [tab, setTab] = useState<'breakdown' | 'responses'>('breakdown');
  const [page, setPage] = useState(1);

  const survey = useMemo(
    () => surveys.find((s) => s.id === surveyId) ?? null,
    [surveys, surveyId],
  );

  const surveyResponses = useMemo(
    () =>
      responses
        .filter((r) => r.surveyId === surveyId)
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()),
    [responses, surveyId],
  );

  const summary = useMemo(
    () => (survey ? computeSurveyAnalytics(survey, surveyResponses) : null),
    [survey, surveyResponses],
  );

  const totalPages = Math.max(1, Math.ceil(surveyResponses.length / RESPONSES_PAGE_SIZE));
  const pagedResponses = useMemo(() => {
    const start = (page - 1) * RESPONSES_PAGE_SIZE;
    return surveyResponses.slice(start, start + RESPONSES_PAGE_SIZE);
  }, [surveyResponses, page]);

  if (!survey || !summary) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-[#17191A]">Survey not found</h1>
        <button
          type="button"
          onClick={() => navigateTo({ name: 'research' })}
          className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold cursor-pointer"
        >
          Back to research
        </button>
      </div>
    );
  }

  const handleExportCsv = () => {
    const csv = buildSurveyCsv(survey, surveyResponses);
    const slug =
      survey.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'survey';
    downloadCsvFile(`${slug}-responses.csv`, csv);
  };

  return (
    <div className="resbo-enter space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'research' })}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 -ml-3 rounded-xl text-sm font-semibold text-[#575B5E] hover:text-[#17191A] hover:bg-[#F1EFEA] cursor-pointer"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          <span>Back to research</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'builder', surveyId: survey.id })}
            className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <EditIcon className="w-4 h-4" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <DownloadIcon className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="px-4 py-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-xs sm:text-sm text-[#92400E]">
        <span className="font-semibold">Demo analytics:</span> these numbers come only from
        answers saved in this browser. No other participants are connected.
      </div>

      {/* Title & Summary Metrics */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-5">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#F1EFEA] text-[#575B5E] text-xs font-semibold mb-2">
            {survey.category}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#17191A]">{survey.title}</h1>
          <p className="mt-1 text-sm text-[#575B5E]">{survey.description}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4">
            <p className="text-xs font-semibold text-[#575B5E]">Your answers (this browser)</p>
            <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
              {summary.totalResponses}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4">
            <p className="text-xs font-semibold text-[#575B5E]">Started (this browser)</p>
            <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
              {summary.startedCount}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4">
            <p className="text-xs font-semibold text-[#575B5E]">Completion rate</p>
            <p className="mt-1 text-2xl font-display font-bold text-[#0F766E] tabular-nums">
              {summary.completionRate}%
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-4">
            <p className="text-xs font-semibold text-[#575B5E]">Questions</p>
            <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
              {survey.questions.length}
            </p>
          </div>
        </div>
      </section>

      {/* View Switch */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('breakdown')}
          aria-pressed={tab === 'breakdown'}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border cursor-pointer transition-colors ${
            tab === 'breakdown'
              ? 'bg-[#0F766E] border-[#0F766E] text-white'
              : 'bg-white border-[#E5E2DC] text-[#575B5E] hover:text-[#17191A]'
          }`}
        >
          Question breakdown
        </button>
        <button
          type="button"
          onClick={() => setTab('responses')}
          aria-pressed={tab === 'responses'}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border cursor-pointer transition-colors ${
            tab === 'responses'
              ? 'bg-[#0F766E] border-[#0F766E] text-white'
              : 'bg-white border-[#E5E2DC] text-[#575B5E] hover:text-[#17191A]'
          }`}
        >
          Individual responses ({surveyResponses.length})
        </button>
      </div>

      {tab === 'breakdown' ? (
        <div className="space-y-4">
          {summary.questions.map((qa, idx) => (
            <section
              key={qa.question.id}
              className="bg-white border border-[#E5E2DC] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#575B5E]">
                    Q{idx + 1} · {TYPE_DISPLAY[qa.question.type]} ·{' '}
                    <span className="tabular-nums">
                      {qa.answeredCount} answered
                      {qa.skippedCount > 0 ? `, ${qa.skippedCount} skipped` : ''}
                    </span>
                  </p>
                  <h2 className="mt-1 text-base sm:text-lg font-bold text-[#17191A]">
                    {qa.question.text}
                  </h2>
                </div>

                {qa.averageNumeric !== null && (
                  <span className="px-3 py-1 rounded-lg bg-[#0F766E]/10 text-[#0F766E] text-xs font-bold tabular-nums shrink-0">
                    Avg {qa.averageNumeric} / 5
                  </span>
                )}
              </div>

              {qa.question.type === 'short_text' ? (
                qa.textAnswers.length === 0 ? (
                  <p className="text-sm text-[#575B5E]">No written answers yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {qa.textAnswers.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-3.5 text-sm text-[#17191A]"
                      >
                        <p className="leading-relaxed">"{item.text}"</p>
                        <p className="mt-1 text-xs text-[#575B5E]">
                          {item.respondent} · {new Date(item.submittedAt).toLocaleDateString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <div className="space-y-2.5">
                  {qa.bars.map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-[#17191A]">{bar.label}</span>
                        <span className="text-xs font-semibold text-[#575B5E] tabular-nums">
                          {bar.count} ({bar.percentage}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#F1EFEA] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                          style={{ width: `${bar.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      ) : surveyResponses.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center">
          <h2 className="text-lg font-bold text-[#17191A]">No answers from you yet</h2>
          <p className="mt-1 text-sm text-[#575B5E]">
            Make this survey available, then answer it from the Surveys tab. Your answers will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pagedResponses.map((resp) => (
            <article
              key={resp.id}
              className="bg-white border border-[#E5E2DC] rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F1EFEA]">
                <div>
                  <p className="text-sm font-bold text-[#17191A]">{resp.respondentName}</p>
                  <p className="text-xs text-[#575B5E]">
                    {new Date(resp.submittedAt).toLocaleString()}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#575B5E] tabular-nums">
                  {resp.answeredCount}/{survey.questions.length} answered
                </span>
              </div>

              <dl className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {survey.questions.map((q, qIdx) => (
                  <div key={q.id} className="rounded-xl bg-[#F7F6F3] p-3">
                    <dt className="text-xs font-semibold text-[#575B5E]">
                      Q{qIdx + 1}: {q.text}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#17191A]">
                      {formatAnswerForDisplay(q, resp.answers[q.id])}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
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
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SurveyAnalytics;
