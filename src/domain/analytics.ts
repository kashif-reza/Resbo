import { AnswerValue, Question, Survey, SurveyResponse } from './types';

export const LIKERT_LABELS = [
  'Strongly disagree',
  'Disagree',
  'Neutral',
  'Agree',
  'Strongly agree',
] as const;

export const RATING_VALUES = [1, 2, 3, 4, 5] as const;

export interface BreakdownBar {
  label: string;
  count: number;
  percentage: number;
}

export interface QuestionAnalytics {
  question: Question;
  answeredCount: number;
  skippedCount: number;
  bars: BreakdownBar[];
  textAnswers: Array<{ id: string; respondent: string; submittedAt: string; text: string }>;
  averageNumeric: number | null;
}

export interface SurveyAnalyticsSummary {
  totalResponses: number;
  startedCount: number;
  completionRate: number;
  questions: QuestionAnalytics[];
}

export function isAnswerFilled(value: AnswerValue | undefined): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'number') return !Number.isNaN(value);
  return String(value).trim().length > 0;
}

export function computeSurveyAnalytics(
  survey: Survey,
  responses: SurveyResponse[],
): SurveyAnalyticsSummary {
  const surveyResponses = responses.filter((r) => r.surveyId === survey.id);
  const totalResponses = surveyResponses.length;
  const startedCount = Math.max(survey.startedCount, totalResponses);
  const completionRate =
    startedCount === 0 ? 0 : Math.min(100, Math.round((totalResponses / startedCount) * 100));

  const questions: QuestionAnalytics[] = survey.questions.map((question) => {
    let answeredCount = 0;
    let skippedCount = 0;
    const counts = new Map<string, number>();
    const textAnswers: QuestionAnalytics['textAnswers'] = [];
    let numericSum = 0;
    let numericCount = 0;

    if (question.type === 'single_choice' || question.type === 'multiple_choice') {
      for (const opt of question.options ?? []) {
        counts.set(opt, 0);
      }
    } else if (question.type === 'yes_no') {
      counts.set('Yes', 0);
      counts.set('No', 0);
    } else if (question.type === 'rating') {
      for (const n of RATING_VALUES) {
        counts.set(`${n} ★`, 0);
      }
    } else if (question.type === 'likert') {
      for (const label of LIKERT_LABELS) {
        counts.set(label, 0);
      }
    }

    for (const resp of surveyResponses) {
      const val = resp.answers[question.id];
      if (!isAnswerFilled(val)) {
        skippedCount += 1;
        continue;
      }
      answeredCount += 1;

      if (question.type === 'short_text') {
        textAnswers.push({
          id: resp.id,
          respondent: resp.respondentName,
          submittedAt: resp.submittedAt,
          text: String(val).trim(),
        });
      } else if (question.type === 'multiple_choice' && Array.isArray(val)) {
        for (const item of val) {
          counts.set(item, (counts.get(item) ?? 0) + 1);
        }
      } else if (question.type === 'rating') {
        const num = Number(val);
        if (!Number.isNaN(num)) {
          numericSum += num;
          numericCount += 1;
          const key = `${num} ★`;
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      } else if (question.type === 'likert') {
        const idx = typeof val === 'number' ? val - 1 : LIKERT_LABELS.indexOf(val as typeof LIKERT_LABELS[number]);
        const label =
          idx >= 0 && idx < LIKERT_LABELS.length ? LIKERT_LABELS[idx] : String(val);
        if (idx >= 0) {
          numericSum += idx + 1;
          numericCount += 1;
        }
        counts.set(label, (counts.get(label) ?? 0) + 1);
      } else {
        const key = String(val);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }

    const denominator = answeredCount > 0 ? answeredCount : 1;
    const bars: BreakdownBar[] = Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      percentage: answeredCount === 0 ? 0 : Math.round((count / denominator) * 100),
    }));

    return {
      question,
      answeredCount,
      skippedCount,
      bars,
      textAnswers,
      averageNumeric:
        numericCount > 0 ? Math.round((numericSum / numericCount) * 10) / 10 : null,
    };
  });

  return {
    totalResponses,
    startedCount,
    completionRate,
    questions,
  };
}

export function formatAnswerForDisplay(question: Question, value: AnswerValue | undefined): string {
  if (!isAnswerFilled(value)) return 'Skipped';
  if (Array.isArray(value)) return value.join(', ');
  if (question.type === 'rating') return `${value} / 5`;
  return String(value);
}

function escapeCsvCell(raw: string): string {
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildSurveyCsv(survey: Survey, responses: SurveyResponse[]): string {
  const surveyResponses = responses
    .filter((r) => r.surveyId === survey.id)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  const headers = [
    'Response ID',
    'Submitted At',
    'Participant',
    ...survey.questions.map((q, idx) => `Q${idx + 1}: ${q.text}`),
  ];

  const lines: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const resp of surveyResponses) {
    const row = [
      resp.id,
      resp.submittedAt,
      resp.respondentName,
      ...survey.questions.map((q) => {
        const val = resp.answers[q.id];
        if (!isAnswerFilled(val)) return '';
        if (Array.isArray(val)) return val.join('; ');
        return String(val);
      }),
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }

  return lines.join('\r\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
