import React, { useState } from 'react';
import { AVATAR_COLORS, AVATAR_EMOJIS } from '../domain/avatarOptions';
import { AvatarConfig } from '../domain/types';
import { completeOnboarding } from '../store/resboStore';
import { Avatar } from './Avatar';
import { BrandMark } from './Icons';

export function OnboardingModal() {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<AvatarConfig>({
    color: AVATAR_COLORS[0],
    mode: 'initials',
    emoji: AVATAR_EMOJIS[0],
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a display name to get started.');
      return;
    }
    completeOnboarding(trimmed, avatar);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17191A]/45 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="resbo-pop bg-white border border-[#E5E2DC] rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <BrandMark className="w-8 h-8 shrink-0" />
          <div>
            <h1 id="onboarding-title" className="text-xl font-bold text-[#17191A]">
              Welcome to Resbo
            </h1>
            <p className="text-sm text-[#575B5E]">
              Pick a display name and avatar to jump right in.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E5E2DC]">
            <Avatar name={name || 'You'} avatar={avatar} size="lg" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#17191A] truncate">
                {name.trim() || 'Your display name'}
              </p>
              <p className="text-xs text-[#575B5E]">
                Saved locally in this browser — no password needed.
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="onboarding-name" className="block text-sm font-semibold text-[#17191A] mb-1.5">
              Display name
            </label>
            <input
              id="onboarding-name"
              type="text"
              value={name}
              maxLength={32}
              autoFocus
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Amina or Alex"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E2DC] bg-white text-[#17191A] text-base placeholder:text-[#888C90]"
            />
            {error && (
              <p className="mt-1.5 text-sm text-[#B91C1C]" role="alert">
                {error}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-[#17191A]">Avatar style</span>
              <div className="inline-flex rounded-lg border border-[#E5E2DC] p-0.5 bg-[#F7F6F3]">
                <button
                  type="button"
                  onClick={() => setAvatar((prev) => ({ ...prev, mode: 'initials' }))}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    avatar.mode === 'initials'
                      ? 'bg-white text-[#17191A] shadow-xs'
                      : 'text-[#575B5E] hover:text-[#17191A]'
                  }`}
                >
                  Initials
                </button>
                <button
                  type="button"
                  onClick={() => setAvatar((prev) => ({ ...prev, mode: 'emoji' }))}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    avatar.mode === 'emoji'
                      ? 'bg-white text-[#17191A] shadow-xs'
                      : 'text-[#575B5E] hover:text-[#17191A]'
                  }`}
                >
                  Emoji
                </button>
              </div>
            </div>

            {avatar.mode === 'emoji' && (
              <div className="grid grid-cols-8 gap-1.5 mb-3">
                {AVATAR_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setAvatar((prev) => ({ ...prev, emoji }))}
                    className={`min-h-[44px] rounded-xl border text-lg flex items-center justify-center cursor-pointer transition-colors ${
                      avatar.emoji === emoji
                        ? 'border-[#0F766E] bg-[#0F766E]/10'
                        : 'border-[#E5E2DC] bg-white hover:bg-[#F7F6F3]'
                    }`}
                    aria-label={`Choose ${emoji} emoji`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 justify-items-center">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatar((prev) => ({ ...prev, color }))}
                  className={`w-11 h-11 rounded-full border-2 cursor-pointer flex items-center justify-center transition-transform ${
                    avatar.color === color ? 'border-[#17191A] scale-105' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Avatar background ${color}`}
                >
                  {avatar.color === color && (
                    <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-base cursor-pointer transition-colors"
          >
            Start Exploring Surveys
          </button>
        </form>
      </div>
    </div>
  );
}
