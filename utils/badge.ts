import type { EnvColor } from '@/types/env';

const COMMON_BADGE_CODES: Record<string, string> = {
  local: 'LOC',
  localhost: 'LOC',
  development: 'DEV',
  dev: 'DEV',
  staging: 'STG',
  stage: 'STG',
  stg: 'STG',
  production: 'PRD',
  prod: 'PRD',
  test: 'TST',
  testing: 'TST',
  qa: 'QA',
  uat: 'UAT',
  sandbox: 'SBX',
  preview: 'PRV',
};

export function getBadgeCode(label: string): string {
  const key = label.trim().toLowerCase();
  if (COMMON_BADGE_CODES[key]) return COMMON_BADGE_CODES[key];

  const lettersOnly = label.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length === 0) return '???'.slice(0, 3);
  return lettersOnly.slice(0, 3).toUpperCase();
}

export const COLOR_HEX: Record<EnvColor, string> = {
  green: '#22c55e',
  yellow: '#eab308',
  red: '#ef4444',
  blue: '#3b82f6',
  purple: '#a855f7',
  gray: '#6b7280',
};

export function getColorHex(color: EnvColor): string {
  return COLOR_HEX[color] ?? COLOR_HEX.gray;
}
