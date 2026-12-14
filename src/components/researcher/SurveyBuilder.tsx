import { useMemo, useState } from 'react';
import {
  Question,
  QuestionType,
  SURVEY_CATEGORIES,
  SurveyCategory,
  SurveyStatus,
} from '../../domain/types';
import {
  navigateTo,
  saveResearcherSurvey,
  useSurveys,
} from '../../store/resboStore';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  CloseIcon,
  CopyIcon,
  EyeIcon,
  PlusIcon,
  TrashIcon,
} from '../Icons';

interface SurveyBuilderProps {
  surveyId?: string;
}

const QUESTION_TYPE_LABELS: Array<{ value: QuestionType; label: string }> = [
  { value: 'single_choice', label: 'Single choice' },
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'rating', label: '5-point rating' },
  { value: 'likert', label: '5-point Likert scale' },
  { value: 'yes_no', label: 'Yes / No' },
  { value: 'short_text', label: 'Short text' },
];

function createEmptyQuestion(index: number): Question {
  return {
    id: `q-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    text: '',
    type: 'single_choice',
    required: true,
    options: ['Option 1', 'Option 2'],
  };
}

export function SurveyBuilder({ surveyId }: SurveyBuilderProps) {
  const surveys = useSurveys();
  const existing = useMemo(
    () => (surveyId ? surveys.find((s) => s.id === surveyId) ?? null : null),
    [surveys, surveyId],
  );

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState<SurveyCategory>(existing?.category ?? 'Education');
  const [questions, setQuestions] = useState<Question[]>(() =>
    existing
      ? existing.questions.map((q) => ({
          ...q,
          options: q.options ? [...q.options] : undefined,
        }))
      : [createEmptyQuestion(1)],
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const validateSurvey = (): string[] => {
    const nextErrors: string[] = [];
    if (!title.trim()) {
      nextErrors.push('Please give your survey a title.');
    }
    if (questions.length === 0) {
      nextErrors.push('Add at least one question before saving.');
    }
    questions.forEach((q, idx) => {
      if (!q.text.trim()) {
        nextErrors.push(`Question ${idx + 1} needs question text.`);
      }
      if (q.type === 'single_choice' || q.type === 'multiple_choice') {
        const filledOptions = (q.options ?? []).filter((o) => o.trim().length > 0);
        if (filledOptions.length < 2) {
          nextErrors.push(`Question ${idx + 1} needs at least 2 answer options.`);
        }
      }
    });
    return nextErrors;
  };

  const buildSanitizedQuestions = (): Question[] =>
    questions.map((q) => ({
      ...q,
      text: q.text.trim(),
      options:
        q.type === 'single_choice' || q.type === 'multiple_choice'
          ? (q.options ?? []).map((o) => o.trim()).filter(Boolean)
          : undefined,
    }));

  const handleSave = (targetStatus: SurveyStatus, openPreview = false) => {
    const validationErrors = validateSurvey();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setErrors([]);

    const { survey } = saveResearcherSurvey({
      id: existing?.id,
      title,
      description,
      category,
      status: targetStatus,
      questions: buildSanitizedQuestions(),
    });

    if (openPreview) {
      navigateTo({ name: 'take', surveyId: survey.id, preview: true });
    } else {
      navigateTo({ name: 'research' });
    }
  };

  const addQuestion = () => {
    setQuestions((prev) => [...prev, createEmptyQuestion(prev.length + 1)]);
  };

  const updateQuestion = (index: number, patch: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        const merged = { ...q, ...patch };
        if (
          (patch.type === 'single_choice' || patch.type === 'multiple_choice') &&
          (!merged.options || merged.options.length < 2)
        ) {
          merged.options = ['Option 1', 'Option 2'];
        }
        return merged;
      }),
    );
  };

  const duplicateQuestion = (index: number) => {
    setQuestions((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const copy: Question = {
        ...target,
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        options: target.options ? [...target.options] : undefined,
      };
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const moveQuestion = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= questions.length || fromIndex === toIndex) return;
    setQuestions((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const addOption = (qIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const opts = q.options ?? [];
        return { ...q, options: [...opts, `Option ${opts.length + 1}`] };
      }),
    );
  };

  const updateOption = (qIndex: number, optIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const opts = [...(q.options ?? [])];
        opts[optIndex] = value;
        return { ...q, options: opts };
      }),
    );
  };

  const removeOption = (qIndex: number, optIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const opts = q.options ?? [];
        if (opts.length <= 2) return q;
        return { ...q, options: opts.filter((_, oIdx) => oIdx !== optIndex) };
      }),
    );
  };

  return (
    <div className="resbo-enter max-w-3xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'research' })}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 -ml-3 rounded-xl text-sm font-semibold text-[#575B5E] hover:text-[#17191A] hover:bg-[#F1EFEA] cursor-pointer"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          <span>Back to research</span>
        </button>

        <button
          type="button"
          onClick={() => handleSave(existing?.status ?? 'draft', true)}
          className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] inline-flex items-center gap-2 cursor-pointer"
        >
          <EyeIcon className="w-4 h-4" />
          <span>Preview</span>
        </button>
      </div>

      {/* Inline Validation Banner */}
      {errors.length > 0 && (
        <div
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-4 space-y-1"
          role="alert"
        >
          <p className="text-sm font-bold text-[#991B1B]">
            Please fix {errors.length === 1 ? 'this item' : 'these items'} before continuing:
          </p>
          <ul className="list-disc pl-5 text-sm text-[#B91C1C] space-y-0.5">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Survey Details Card */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-5 sm:p-6 space-y-4">
        <h1 className="text-xl sm:text-2xl font-bold text-[#17191A]">
          {existing ? 'Edit survey' : 'Create a new survey'}
        </h1>
        <p className="text-sm text-[#575B5E] leading-relaxed">
          Demo: your survey is saved only in this browser. There is no share link yet, so
          other people cannot answer it online — you can preview and answer it yourself.
        </p>

        <div>
          <label htmlFor="builder-title" className="block text-sm font-semibold text-[#17191A] mb-1">
            Survey title
          </label>
          <input
            id="builder-title"
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Campus Library Quiet Zones"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white text-base text-[#17191A]"
          />
        </div>

        <div>
          <label
            htmlFor="builder-description"
            className="block text-sm font-semibold text-[#17191A] mb-1"
          >
            Short description
          </label>
          <textarea
            id="builder-description"
            rows={2}
            maxLength={240}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain what this survey explores in 1–2 sentences."
            className="w-full p-3.5 rounded-xl border border-[#E5E2DC] bg-white text-sm text-[#17191A]"
          />
        </div>

        <div>
          <label
            htmlFor="builder-category"
            className="block text-sm font-semibold text-[#17191A] mb-1"
          >
            Category
          </label>
          <select
            id="builder-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as SurveyCategory)}
            className="w-full sm:w-64 min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white text-sm font-medium text-[#17191A] cursor-pointer"
          >
            {SURVEY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Questions Editor */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#17191A]">
            Questions ({questions.length})
          </h2>
          <button
            type="button"
            onClick={addQuestion}
            className="min-h-[44px] px-4 rounded-xl border border-[#0F766E] text-[#0F766E] bg-white hover:bg-[#0F766E]/5 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Add question</span>
          </button>
        </div>

        {questions.map((q, idx) => (
          <article
            key={q.id}
            draggable
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIndex !== null) {
                moveQuestion(dragIndex, idx);
                setDragIndex(null);
              }
            }}
            onDragEnd={() => setDragIndex(null)}
            className={`bg-white border rounded-2xl p-5 space-y-4 transition-colors ${
              dragIndex === idx ? 'border-[#0F766E]' : 'border-[#E5E2DC]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#575B5E] tabular-nums">
                Question {idx + 1}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveQuestion(idx, idx - 1)}
                  aria-label={`Move question ${idx + 1} up`}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                >
                  <ArrowUpIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === questions.length - 1}
                  onClick={() => moveQuestion(idx, idx + 1)}
                  aria-label={`Move question ${idx + 1} down`}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                >
                  <ArrowDownIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateQuestion(idx)}
                  aria-label={`Duplicate question ${idx + 1}`}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] inline-flex items-center justify-center cursor-pointer"
                >
                  <CopyIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={questions.length <= 1}
                  onClick={() => removeQuestion(idx)}
                  aria-label={`Delete question ${idx + 1}`}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E5E2DC] bg-white hover:bg-[#FEE2E2] text-[#B91C1C] disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor={`q-text-${q.id}`} className="sr-only">
                Question {idx + 1} prompt
              </label>
              <input
                id={`q-text-${q.id}`}
                type="text"
                value={q.text}
                onChange={(e) => updateQuestion(idx, { text: e.target.value })}
                placeholder="Ask your question clearly..."
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white text-base text-[#17191A]"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="sm:w-64">
                <label htmlFor={`q-type-${q.id}`} className="block text-xs font-semibold text-[#575B5E] mb-1">
                  Question type
                </label>
                <select
                  id={`q-type-${q.id}`}
                  value={q.type}
                  onChange={(e) =>
                    updateQuestion(idx, { type: e.target.value as QuestionType })
                  }
                  className="w-full min-h-[44px] pl-3 pr-8 rounded-xl border border-[#E5E2DC] bg-white text-sm font-medium text-[#17191A] cursor-pointer"
                >
                  {QUESTION_TYPE_LABELS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2.5 min-h-[44px] text-sm font-medium text-[#17191A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={q.required}
                  onChange={(e) => updateQuestion(idx, { required: e.target.checked })}
                  className="w-4 h-4 accent-[#0F766E]"
                />
                <span>Required question</span>
              </label>
            </div>

            {(q.type === 'single_choice' || q.type === 'multiple_choice') && (
              <div className="pt-2 border-t border-[#F1EFEA] space-y-2">
                <p className="text-xs font-semibold text-[#575B5E]">Answer options</p>
                {(q.options ?? []).map((opt, optIdx) => (
                  <div key={optIdx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => updateOption(idx, optIdx, e.target.value)}
                      placeholder={`Option ${optIdx + 1}`}
                      aria-label={`Question ${idx + 1} option ${optIdx + 1}`}
                      className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#E5E2DC] bg-white text-sm text-[#17191A]"
                    />
                    <button
                      type="button"
                      disabled={(q.options?.length ?? 0) <= 2}
                      onClick={() => removeOption(idx, optIdx)}
                      aria-label={`Remove option ${optIdx + 1}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-[#575B5E] disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addOption(idx)}
                  className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-[#0F766E] hover:bg-[#0F766E]/5 inline-flex items-center gap-1 cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  <span>Add option</span>
                </button>
              </div>
            )}
          </article>
        ))}
      </section>

      {/* Bottom Save Bar */}
      <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSave('draft', false)}
          className="min-h-[44px] px-5 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] cursor-pointer"
        >
          Save draft
        </button>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => handleSave(existing?.status ?? 'draft', true)}
            className="min-h-[44px] px-5 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <EyeIcon className="w-4 h-4" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave('live', false)}
            className="min-h-[44px] px-6 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Make available in demo
          </button>
        </div>
      </div>
    </div>
  );
}

export default SurveyBuilder;
