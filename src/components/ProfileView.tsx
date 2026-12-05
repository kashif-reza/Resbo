import React, { useMemo, useState } from 'react';
import { AVATAR_COLORS, AVATAR_EMOJIS } from '../domain/avatarOptions';
import {
  ACHIEVEMENTS,
  calculateDistinctStreakDays,
  getLevelInfo,
} from '../domain/gamification';
import { AvatarConfig } from '../domain/types';
import { navigateTo, updateProfile, useUser } from '../store/resboStore';
import { Avatar } from './Avatar';
import { AchievementGlyph, BoltIcon, CheckIcon, EditIcon } from './Icons';

const HISTORY_PAGE_SIZE = 25;

export function ProfileView() {
  const user = useUser();

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(user.displayName);
  const [draftAvatar, setDraftAvatar] = useState<AvatarConfig>(user.avatar);
  const [nameError, setNameError] = useState('');
  const [historyPage, setHistoryPage] = useState(1);

  const levelInfo = useMemo(() => getLevelInfo(user.xp), [user.xp]);
  const streakDays = useMemo(
    () => calculateDistinctStreakDays(user.activeDates),
    [user.activeDates],
  );
  const unlockedSet = useMemo(
    () => new Set(user.unlockedAchievementIds),
    [user.unlockedAchievementIds],
  );

  const totalHistoryPages = Math.max(
    1,
    Math.ceil(user.completedHistory.length / HISTORY_PAGE_SIZE),
  );
  const pagedHistory = useMemo(() => {
    const start = (historyPage - 1) * HISTORY_PAGE_SIZE;
    return user.completedHistory.slice(start, start + HISTORY_PAGE_SIZE);
  }, [user.completedHistory, historyPage]);

  const startEdit = () => {
    setDraftName(user.displayName);
    setDraftAvatar(user.avatar);
    setNameError('');
    setEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) {
      setNameError('Display name cannot be empty.');
      return;
    }
    updateProfile(trimmed, draftAvatar);
    setEditing(false);
  };

  return (
    <div className="resbo-enter space-y-6">
      {/* Identity & Level Card */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-6">
        {!editing ? (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar name={user.displayName || 'User'} avatar={user.avatar} size="xl" />
              <div>
                <h1 className="text-2xl font-bold text-[#17191A]">
                  {user.displayName || 'Participant'}
                </h1>
                <p className="text-sm font-semibold text-[#B45309]">
                  Level {levelInfo.level} · {levelInfo.title}
                </p>
                <p className="text-xs text-[#575B5E] mt-0.5 tabular-nums">
                  {user.xp} total XP
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={startEdit}
              className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] inline-flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <EditIcon className="w-4 h-4" />
              <span>Edit profile</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={draftName || 'You'} avatar={draftAvatar} size="lg" />
              <div className="flex-1">
                <label htmlFor="profile-name-input" className="block text-sm font-semibold text-[#17191A] mb-1">
                  Display name
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  maxLength={32}
                  value={draftName}
                  onChange={(e) => {
                    setDraftName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white text-base text-[#17191A]"
                />
                {nameError && (
                  <p className="mt-1 text-sm text-[#B91C1C]" role="alert">
                    {nameError}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#17191A]">Avatar</span>
                <div className="inline-flex rounded-lg border border-[#E5E2DC] p-0.5 bg-[#F7F6F3]">
                  <button
                    type="button"
                    onClick={() => setDraftAvatar((p) => ({ ...p, mode: 'initials' }))}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      draftAvatar.mode === 'initials' ? 'bg-white text-[#17191A]' : 'text-[#575B5E]'
                    }`}
                  >
                    Initials
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftAvatar((p) => ({ ...p, mode: 'emoji' }))}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      draftAvatar.mode === 'emoji' ? 'bg-white text-[#17191A]' : 'text-[#575B5E]'
                    }`}
                  >
                    Emoji
                  </button>
                </div>
              </div>

              {draftAvatar.mode === 'emoji' && (
                <div className="grid grid-cols-8 gap-1.5">
                  {AVATAR_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setDraftAvatar((p) => ({ ...p, emoji }))}
                      className={`min-h-[44px] rounded-xl border text-lg flex items-center justify-center cursor-pointer ${
                        draftAvatar.emoji === emoji
                          ? 'border-[#0F766E] bg-[#0F766E]/10'
                          : 'border-[#E5E2DC] bg-white'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 max-w-sm justify-items-center">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setDraftAvatar((p) => ({ ...p, color }))}
                    className={`w-11 h-11 rounded-full border-2 cursor-pointer flex items-center justify-center ${
                      draftAvatar.color === color ? 'border-[#17191A]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Select color ${color}`}
                  >
                    {draftAvatar.color === color && (
                      <span className="w-2.5 h-2.5 rounded-full bg-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
              >
                Save changes
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white hover:bg-[#F7F6F3] text-sm font-semibold text-[#17191A] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* XP Bar */}
        <div className="space-y-2 pt-2 border-t border-[#F1EFEA]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#575B5E] tabular-nums">
            <span>Level {levelInfo.level} progress</span>
            <span>
              {levelInfo.isMaxLevel
                ? 'Top level'
                : `${levelInfo.xpIntoLevel} / ${levelInfo.xpSpan} XP (${levelInfo.xpToNext} XP to go)`}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#F1EFEA] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D97706] transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            <p className="text-xs font-semibold text-[#575B5E]">Day streak</p>
            <div className="mt-1 flex items-center gap-2">
              <BoltIcon className="w-5 h-5 text-[#0F766E]" />
              <span className="text-2xl font-display font-bold text-[#17191A] tabular-nums">
                {streakDays} {streakDays === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements Grid (all 8) */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#17191A]">Achievements</h2>
          <span className="text-xs font-semibold text-[#575B5E] tabular-nums">
            {user.unlockedAchievementIds.length} / {ACHIEVEMENTS.length} earned
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-2.5 ${
                  unlocked
                    ? 'bg-[#FEF3C7]/45 border-[#D97706]/35'
                    : 'bg-[#F7F6F3] border-[#E5E2DC]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      unlocked ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#E5E2DC] text-[#575B5E]'
                    }`}
                  >
                    <AchievementGlyph iconKey={ach.iconKey} className="w-5 h-5" />
                  </span>
                  {unlocked && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                      <CheckIcon className="w-3.5 h-3.5" />
                      Earned
                    </span>
                  )}
                </div>

                <div>
                  <h3
                    className={`text-sm font-bold ${
                      unlocked ? 'text-[#17191A]' : 'text-[#575B5E]'
                    }`}
                  >
                    {ach.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#575B5E]">
                    {unlocked ? ach.description : ach.conditionText}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Completed Survey History */}
      <section className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#17191A]">Completed surveys</h2>
          <span className="text-xs text-[#575B5E] tabular-nums">
            {user.completedHistory.length} total
          </span>
        </div>

        {pagedHistory.length === 0 ? (
          <div className="rounded-xl bg-[#F7F6F3] border border-[#E5E2DC] p-6 text-center space-y-3">
            <p className="text-sm text-[#575B5E]">
              You have not completed any surveys yet. Pick one from the feed to earn your first XP
              and badge.
            </p>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'feed' })}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
            >
              Browse surveys
            </button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#F1EFEA]">
              {pagedHistory.map((item) => (
                <div
                  key={item.responseId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-[#17191A]">{item.surveyTitle}</p>
                    <p className="text-xs text-[#575B5E]">
                      {item.category} · {item.answeredCount}/{item.totalQuestions} questions ·{' '}
                      {new Date(item.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#B45309] text-xs font-semibold tabular-nums self-start sm:self-auto">
                    +{item.xpEarned} XP
                  </span>
                </div>
              ))}
            </div>

            {totalHistoryPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={historyPage <= 1}
                  onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                  className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Previous
                </button>
                <span className="text-xs text-[#575B5E] tabular-nums">
                  Page {historyPage} of {totalHistoryPages}
                </span>
                <button
                  type="button"
                  disabled={historyPage >= totalHistoryPages}
                  onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
                  className="min-h-[44px] px-4 rounded-xl border border-[#E5E2DC] bg-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
