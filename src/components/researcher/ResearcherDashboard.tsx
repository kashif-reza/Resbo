import React, { useMemo, useState } from 'react';
import { computeSurveyAnalytics } from '../../domain/analytics';
import { Survey, SurveyResponse, SurveyStatus } from '../../domain/types';
import {
  deleteSurvey,
  duplicateSurvey,
  navigateTo,
  setSurveyStatus,
  useResponses,
  useSurveys,
} from '../../store/resboStore';
import { ConfirmDialog } from '../ConfirmDialog';
import { ChartBarIcon, CopyIcon, EditIcon, PlusIcon, TrashIcon } from '../Icons';

const PAGE_SIZE = 25;

const STATUS_BADGE: Record<SurveyStatus, { label: string; classes: string }> = {
  live: { label: 'Available in demo', classes: 'bg-[#15803D]/10 text-[#15803D]' },
  draft: { label: 'Draft', classes: 'bg-[#FEF3C7] text-[#B45309]' },
  closed: { label: 'Closed', classes: 'bg-[#F1EFEA] text-[#575B5E]' },
};

interface SurveyRowProps {
  survey: Survey;
  completionRate: number;
  responseCount: number;
  onDeleteRequest: (survey: Survey) => void;
}

const SurveyRow = React.memo(function SurveyRow({
  survey,
  completionRate,
  responseCount,
  onDeleteRequest,
}: SurveyRowProps) {
  const badge = STATUS_BADGE[survey.status];

  const handleStatusToggle = () => {
    if (survey.status === 'live') {
      setSurveyStatus(survey.id, 'closed');
    } else {
      setSurveyStatus(survey.id, 'live');
    }
  };

  return (
    <article className="bg-white border border-[#E5E2DC] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${badge.classes}`}>
            {badge.label}
          </span>
          <span className="px-2.5 py-0.5 rounded-md bg-[#F1EFEA] text-[#575B5E] text-xs font-semibold">
            {survey.category}
          </span>
          {survey.isUserCreated && (
            <span className="text-xs font-medium text-[#0F766E]">Created by you</span>
          )}
        </div>

        <h2 className="text-lg font-bold text-[#17191A] truncate">{survey.title}</h2>
        <p className="text-xs text-[#575B5E] tabular-nums">
          {survey.questions.length} {survey.questions.length === 1 ? 'question' : 'questions'} ·{' '}
          {responseCount} of your {responseCount === 1 ? 'answer' : 'answers'} in this browser ·{' '}
          {completionRate}% completion
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'analytics', surveyId: survey.id })}
          className="min-h-[44px] px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ChartBarIcon className="w-4 h-4" />
          <span>Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo({ name: 'builder', surveyId: survey.id })}
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-xs sm:text-sm font-semibold text-[#17191A] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <EditIcon className="w-4 h-4" />
          <span>Edit</span>
        </button>

        <button
          type="button"
          onClick={() => duplicateSurvey(survey.id)}
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-xs sm:text-sm font-semibold text-[#17191A] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <CopyIcon className="w-4 h-4" />
          <span>Duplicate</span>
        </button>

        <button
          type="button"
          onClick={handleStatusToggle}
          className="min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-xs sm:text-sm font-semibold text-[#17191A] cursor-pointer"
        >
          {survey.status === 'live'
            ? 'Hide'
            : survey.status === 'closed'
              ? 'Show again'
              : 'Make available'}
        </button>

        <button
          type="button"
          onClick={() => onDeleteRequest(survey)}
          aria-label={`Delete ${survey.title}`}
          className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#FEE2E2] hover:border-[#FECACA] text-[#B91C1C] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
});

export function ResearcherDashboard() {
  const surveys = useSurveys();
  const responses = useResponses();

  const [statusFilter, setStatusFilter] = useState<'all' | SurveyStatus>('all');
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<Survey | null>(null);

  const responseGroups = useMemo(() => {
    const map = new Map<string, SurveyResponse[]>();
    for (const r of responses) {
      const list = map.get(r.surveyId);
      if (list) list.push(r);
      else map.set(r.surveyId, [r]);
    }
    return map;
  }, [responses]);

  const metrics = useMemo(() => {
    let liveCount = 0;
    let totalResp = 0;
    let rateSum = 0;
    for (const s of surveys) {
      if (s.status === 'live') liveCount += 1;
      const list = responseGroups.get(s.id) ?? [];
      totalResp += list.length;
      rateSum += computeSurveyAnalytics(s, list).completionRate;
    }
    const avgCompletion = surveys.length === 0 ? 0 : Math.round(rateSum / surveys.length);
    return {
      totalSurveys: surveys.length,
      liveCount,
      totalResponses: totalResp,
      avgCompletion,
    };
  }, [surveys, responseGroups]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return surveys;
    return surveys.filter((s) => s.status === statusFilter);
  }, [surveys, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  return (
    <div className="resbo-enter space-y-6">
      {/* Header */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#17191A] tracking-tight">
            My surveys (demo)
          </h1>
          <p className="mt-1 text-sm text-[#575B5E]">
            Create your own survey, answer it yourself, see your answers and export a CSV.
            Everything stays in this browser — there is no share link or online collection yet.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo({ name: 'builder' })}
          className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          <span>New survey</span>
        </button>
      </section>

      {/* Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#575B5E]">Total surveys</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
            {metrics.totalSurveys}
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#575B5E]">Available in demo</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#0F766E] tabular-nums">
            {metrics.liveCount}
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#575B5E]">Your answers (this browser)</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
            {metrics.totalResponses}
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#575B5E]">Avg. completion</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#17191A] tabular-nums">
            {metrics.avgCompletion}%
          </p>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['all', 'live', 'draft', 'closed'] as const).map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
              aria-pressed={active}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold capitalize border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0F766E] border-[#0F766E] text-white'
                  : 'bg-white border-[#E5E2DC] text-[#575B5E] hover:text-[#17191A]'
              }`}
            >
              {status === 'all' ? 'All surveys' : status === 'live' ? 'available' : status}
            </button>
          );
        })}
      </div>

      {/* Survey List */}
      {paged.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center space-y-3">
          <h2 className="text-lg font-bold text-[#17191A]">No surveys in this view</h2>
          <p className="text-sm text-[#575B5E]">
            Create a new survey to try it yourself, or switch status filters.
          </p>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'builder' })}
            className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
          >
            Create a survey
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {paged.map((survey) => {
            const list = responseGroups.get(survey.id) ?? [];
            const summary = computeSurveyAnalytics(survey, list);
            return (
              <SurveyRow
                key={survey.id}
                survey={survey}
                completionRate={summary.completionRate}
                responseCount={summary.totalResponses}
                onDeleteRequest={setPendingDelete}
              />
            );
          })}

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

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete survey?"
        description={
          pendingDelete
            ? `Deleting "${pendingDelete.title}" removes the survey and your recorded answers from this browser.`
            : ''
        }
        confirmLabel="Delete survey"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteSurvey(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}

export default ResearcherDashboard;
