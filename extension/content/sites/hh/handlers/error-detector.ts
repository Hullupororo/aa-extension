import { HH_SELECTORS } from '../selectors';

export type ErrorType = 'already-applied' | 'captcha' | 'auth-required' | null;

export function detectError(): ErrorType {
  if (document.querySelector(HH_SELECTORS.errors.alreadyApplied)) {
    return 'already-applied';
  }

  if (document.querySelector(HH_SELECTORS.errors.captcha)) {
    return 'captcha';
  }

  if (document.querySelector(HH_SELECTORS.errors.authRequired)) {
    return 'auth-required';
  }

  return null;
}

export function getErrorMessage(errorType: ErrorType): string {
  const messages: Record<string, string> = {
    'already-applied': 'Вы уже откликнулись на эту вакансию',
    captcha: 'Обнаружена CAPTCHA',
    'auth-required': 'Требуется авторизация',
  };

  return messages[errorType ?? ''] ?? '';
}
