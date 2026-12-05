import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistinctStreakDays,
  calculateSurveyXp,
  estimateMinutes,
  evaluateAchievements,
  getLevelInfo,
} from './gamification';
import { Survey, SurveyResponse } from './types';

test('calculateSurveyXp awards 10 XP per answered question plus 50 XP bonus', () => {
  assert.equal(calculateSurveyXp(8), 130);
  assert.equal(calculateSurveyXp(6), 110);
  assert.equal(calculateSurveyXp(0), 50);
});

test('estimateMinutes rounds up questions * 20 seconds', () => {
  assert.equal(estimateMinutes(3), 1);
  assert.equal(estimateMinutes(6), 2);
  assert.equal(estimateMinutes(7), 3);
  assert.equal(estimateMinutes(8), 3);
});

test('getLevelInfo matches exact 6 levels and titles', () => {
  assert.equal(getLevelInfo(0).level, 1);
  assert.equal(getLevelInfo(0).title, 'Curious');
  assert.equal(getLevelInfo(149).level, 1);

  assert.equal(getLevelInfo(150).level, 2);
  assert.equal(getLevelInfo(150).title, 'Explorer');

  assert.equal(getLevelInfo(400).level, 3);
  assert.equal(getLevelInfo(400).title, 'Contributor');

  assert.equal(getLevelInfo(800).level, 4);
  assert.equal(getLevelInfo(800).title, 'Insight Hunter');

  assert.equal(getLevelInfo(1400).level, 5);
  assert.equal(getLevelInfo(1400).title, 'Research Star');

  const maxLvl = getLevelInfo(2200);
  assert.equal(maxLvl.level, 6);
  assert.equal(maxLvl.title, 'Mastermind');
  assert.equal(maxLvl.isMaxLevel, true);
  assert.equal(maxLvl.progressPct, 100);
});

test('evaluateAchievements unlocks all 8 exact achievements under expected conditions', () => {
  const userSurvey: Survey = {
    id: 'user-s1',
    title: 'Own Survey',
    description: 'Test',
    category: 'Other',
    status: 'live',
    questions: [{ id: 'q1', text: 'Question 1', type: 'yes_no', required: true }],
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    isUserCreated: true,
    startedCount: 10,
    responseCount: 10,
  };

  const ownResponses: SurveyResponse[] = Array.from({ length: 10 }, (_, idx) => ({
    id: `r-${idx}`,
    surveyId: 'user-s1',
    respondentName: `P${idx}`,
    submittedAt: '2026-12-05T10:00:00Z',
    answers: { q1: 'Yes' },
    answeredCount: 1,
    xpEarned: 60,
  }));

  const streakDays = calculateDistinctStreakDays([
    '2026-12-01',
    '2026-12-01',
    '2026-12-03',
    '2026-12-05',
  ]);
  assert.equal(streakDays, 3);

  const res = evaluateAchievements({
    user: {
      completedSurveysCount: 10,
      totalQuestionsAnswered: 250,
      activeDates: ['2026-12-01', '2026-12-03', '2026-12-05'],
      unlockedAchievementIds: [],
    },
    surveys: [userSurvey],
    responses: ownResponses,
  });

  assert.equal(res.allUnlockedIds.length, 8);
  assert.equal(res.newlyUnlocked.length, 8);
});
