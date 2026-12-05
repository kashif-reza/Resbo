import React from 'react';
import { getInitials } from '../domain/avatarOptions';
import { AvatarConfig } from '../domain/types';

interface AvatarProps {
  name: string;
  avatar: AvatarConfig;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

export const Avatar = React.memo(function Avatar({
  name,
  avatar,
  size = 'md',
  className = '',
}: AvatarProps) {
  const content = avatar.mode === 'emoji' && avatar.emoji ? avatar.emoji : getInitials(name);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-display font-bold text-white select-none shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      style={{ backgroundColor: avatar.color || '#0F766E' }}
      aria-label={name ? `${name} avatar` : 'User avatar'}
    >
      {content}
    </span>
  );
});
