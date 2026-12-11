// Shared badge metadata matching BadgeId ('B-01'..'B-15') and Cloud Functions onBadgeEarned.

import type { BadgeId } from '../types';

export interface BadgeMeta {
  id: BadgeId;
  name: string;
  description: string;
  emoji: string;
}

export const BADGE_CATALOG: Record<BadgeId, BadgeMeta> = {
  'B-01': { id: 'B-01', name: 'First Quest', description: 'Complete your very first task', emoji: '🌟' },
  'B-02': { id: 'B-02', name: 'High Five', description: 'Complete 5 tasks', emoji: '✋' },
  'B-03': { id: 'B-03', name: 'Task Master', description: 'Complete 10 tasks', emoji: '🏆' },
  'B-04': { id: 'B-04', name: 'Quarter Century', description: 'Complete 25 tasks', emoji: '🎖️' },
  'B-05': { id: 'B-05', name: 'Half Century Hero', description: 'Complete 50 tasks', emoji: '🦸' },
  'B-06': { id: 'B-06', name: 'Centurion', description: 'Complete 100 tasks', emoji: '👑' },
  'B-07': { id: 'B-07', name: 'On Fire', description: 'Maintain a 3-week streak', emoji: '🔥' },
  'B-08': { id: 'B-08', name: 'Streak Champion', description: 'Maintain a 6-week streak', emoji: '⚡' },
  'B-09': { id: 'B-09', name: 'Unstoppable', description: 'Maintain a 12-week streak', emoji: '🚀' },
  'B-10': { id: 'B-10', name: 'Legend', description: 'Maintain a 24-week streak', emoji: '🌠' },
  'B-11': { id: 'B-11', name: 'Star Collector', description: 'Earn 50 stars total', emoji: '⭐' },
  'B-12': { id: 'B-12', name: 'Star Hoarder', description: 'Earn 100 stars total', emoji: '💎' },
  'B-13': { id: 'B-13', name: 'Constellation', description: 'Earn 500 stars total', emoji: '🌌' },
  'B-14': { id: 'B-14', name: 'Weekly Champion', description: 'Complete 7 tasks in a single week', emoji: '🏅' },
  'B-15': { id: 'B-15', name: 'All-Rounder', description: 'Complete tasks in every category', emoji: '🌈' },
};

export function getAvatarEmoji(avatarId?: string): string {
  const map: Record<string, string> = {
    'avatar-01': '😊',
    'avatar-02': '😎',
    'avatar-03': '🦁',
    'avatar-04': '🐱',
    'avatar-05': '🐶',
    'avatar-06': '🦊',
    'avatar-07': '🐼',
    'avatar-08': '🦄',
    'avatar-09': '🐸',
    'avatar-10': '🐙',
    'avatar-11': '🦋',
    'avatar-12': '🐝',
    'avatar-13': '🚀',
    'avatar-14': '⭐',
    'avatar-15': '🌈',
    'avatar-16': '🎨',
    'avatar-17': '⚽',
    'avatar-18': '🎸',
    'avatar-19': '📚',
    'avatar-20': '🎮',
    'default-parent': '👤',
  };
  return (avatarId && map[avatarId]) || '😊';
}

export interface ChildRank {
  level: number;
  title: string;
  nextLevelStars: number;
  progressPercent: number;
}

const RANK_TITLES = [
  'Star Sprout',
  'Star Scout',
  'Quest Seeker',
  'Star Explorer',
  'Sky Knight',
  'Galaxy Hero',
  'Cosmic Legend',
];

export function getChildRank(totalStarsEarned: number): ChildRank {
  const stars = Math.max(0, totalStarsEarned);
  const starsPerLevel = 25;
  const level = Math.floor(stars / starsPerLevel) + 1;
  const titleIndex = Math.min(level - 1, RANK_TITLES.length - 1);
  const progressInLevel = stars % starsPerLevel;
  return {
    level,
    title: RANK_TITLES[titleIndex],
    nextLevelStars: starsPerLevel - progressInLevel,
    progressPercent: Math.round((progressInLevel / starsPerLevel) * 100),
  };
}

