export const AVATAR_COLORS = [
  '#0F766E',
  '#1D4ED8',
  '#B45309',
  '#BE123C',
  '#374151',
  '#047857',
  '#C2410C',
  '#0369A1',
] as const;

export const AVATAR_EMOJIS = ['🌿', '🧭', '📚', '⚡', '☕', '🚲', '🎯', '🌟'] as const;

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'R';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
