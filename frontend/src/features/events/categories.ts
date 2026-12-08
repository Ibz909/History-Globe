import {
  BookOpen,
  Coins,
  Compass,
  Cog,
  Crown,
  FlaskConical,
  Landmark,
  Megaphone,
  Palette,
  Rocket,
  Swords,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryId } from '../../types/event';

export interface Category {
  id: CategoryId;
  label: string;
  /** Lucide icon name (also used to draw map marker images). */
  iconName: string;
  Icon: LucideIcon;
  /** CSS custom property from tokens.css */
  colorVar: `--color-cat-${CategoryId}`;
}

const def = (id: CategoryId, label: string, iconName: string, Icon: LucideIcon): Category => ({
  id,
  label,
  iconName,
  Icon,
  colorVar: `--color-cat-${id}`,
});

/** SPEC §6 categories. Colour is never used alone: every category has an icon and a label. */
export const CATEGORIES: readonly Category[] = [
  def('wars', 'Wars & conflicts', 'Swords', Swords),
  def('politics', 'Politics & government', 'Landmark', Landmark),
  def('empires', 'Empires & civilisations', 'Crown', Crown),
  def('science', 'Science & discoveries', 'FlaskConical', FlaskConical),
  def('inventions', 'Inventions & technology', 'Cog', Cog),
  def('exploration', 'Exploration & migration', 'Compass', Compass),
  def('art', 'Art & culture', 'Palette', Palette),
  def('religion', 'Religion & philosophy', 'BookOpen', BookOpen),
  def('disasters', 'Natural disasters', 'Waves', Waves),
  def('economy', 'Economy & trade', 'Coins', Coins),
  def('social', 'Social movements', 'Megaphone', Megaphone),
  def('space', 'Space exploration', 'Rocket', Rocket),
];

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: CategoryId): Category {
  const category = BY_ID.get(id);
  if (!category) throw new Error(`Unknown category ${id}`);
  return category;
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && BY_ID.has(value as CategoryId);
}
