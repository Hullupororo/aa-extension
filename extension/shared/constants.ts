export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:3000/api';

export const DELAYS = {
  BETWEEN_VACANCIES: 2000,
  AFTER_APPLY: 1500,
  RATE_LIMIT_WAIT: 60000,
  PAGE_LOAD: 1000,
} as const;

export const STORAGE_KEYS = {
  RESUME: 'resume',
  STATE: 'automationState',
} as const;
