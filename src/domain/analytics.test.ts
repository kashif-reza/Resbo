import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSurveyCsv, computeSurveyAnalytics } from './analytics';
import { Survey, SurveyResponse } from './types';

const sampleSurvey: Survey = {
  id: 's-test',
  title: 'Test Study',
  description: 'Testing analytics',
  category: 'Education',
  status: 'live',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  isUserCreated: true,
  startedCount: 4,
  responseCount: 2,
  questions: [
    {
      id: 'q1',
      text: 'Preferred study time?',
      type: 'single_choice',
      required: true,
      options: ['Morning', 'Evening'],
    },
    {
      id: 'q2',
      text: 'Focus rating',
      type: 'rating',
      required: true,
    },
    {
      id: 'q3',
      text: 'Notes',
      type: 'short_text',
      required: false,
    },
  ],
};

const sampleResponses: SurveyResponse[] = [
  {
    id: 'r1',
    surveyId: 's-test',
    respondentName: 'Amina',
    submittedAt: '2026-12-02T08:00:00Z',
    answers: { q1: 'Morning', q2: 5, q3: 'Quiet library, please' },
    answeredCount: 3,
    xpEarned: 80,
  },
  {
    id: 'r2',
    surveyId: 's-test',
    respondentName: 'Leo',
    submittedAt: '2026-12-03T09:00:00Z',
    answers: { q1: 'Evening', q2: 4, q3: null },
    answeredCount: 2,
    xpEarned: 70,
  },
];

test('computeSurveyAnalytics computes completion rate and question bars', () => {
  const summary = computeSurveyAnalytics(sampleSurvey, sampleResponses);
  assert.equal(summary.totalResponses, 2);
  assert.equal(summary.completionRate, 50);

  const q1Stats = summary.questions[0];
  assert.equal(q1Stats.answeredCount, 2);
  assert.equal(q1Stats.bars[0].label, 'Morning');
  assert.equal(q1Stats.bars[0].count, 1);
  assert.equal(q1Stats.bars[0].percentage, 50);

  const q2Stats = summary.questions[1];
  assert.equal(q2Stats.averageNumeric, 4.5);

  const q3Stats = summary.questions[2];
  assert.equal(q3Stats.skippedCount, 1);
  assert.equal(q3Stats.textAnswers.length, 1);
  assert.equal(q3Stats.textAnswers[0].text, 'Quiet library, please');
});

test('buildSurveyCsv escapes commas and aligns columns cleanly', () => {
  const csv = buildSurveyCsv(sampleSurvey, sampleResponses);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].includes('Q1: Preferred study time?'));
  assert.ok(lines[2].includes('"Quiet library, please"'));
});
