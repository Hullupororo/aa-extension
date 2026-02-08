import { HH_SELECTORS } from '../selectors';

export function detectCaptcha(): boolean {
  return document.querySelector(HH_SELECTORS.errors.captcha) !== null;
}

export function notifyCaptchaDetected(): void {
  chrome.runtime.sendMessage({
    type: 'STATE_UPDATE_FROM_CONTENT',
    payload: {
      status: 'paused',
      errorMessage: 'Обнаружена CAPTCHA. Пожалуйста, решите её вручную.',
    },
  });
}
