import type { VacancyInfo, ApplyResult } from '../../../shared/types';
import { BaseSite } from '../base-site';
import { extractVacanciesFromPage } from './extractors/vacancy-extractor';
import { checkVacancyType } from './hh-api';
import { executeModalApplyFlow } from './flows/modal-apply-flow';
import { executeTestApplyFlow } from './flows/test-apply-flow';
import { executeResponsePageFlow } from './flows/response-page-flow';
import { goToNextPage } from './flows/pagination-flow';
import { detectCaptcha, notifyCaptchaDetected } from './handlers/captcha-handler';

export class HHSite extends BaseSite {
  name = 'HeadHunter';

  matchUrl(url: string): boolean {
    return url.includes('hh.ru');
  }

  isOnResponsePage(): boolean {
    return window.location.pathname.includes('/applicant/vacancy_response');
  }

  extractVacancies(): VacancyInfo[] {
    // If we're on a response page, return a dummy vacancy to trigger the flow
    if (this.isOnResponsePage()) {
      const vacancyId = new URLSearchParams(window.location.search).get('vacancyId');
      console.log('[HH] On response page, vacancyId:', vacancyId);
      if (vacancyId) {
        return [{
          id: vacancyId,
          title: document.querySelector('[data-qa="vacancy-credentials"]')?.textContent ?? 'Вакансия',
          company: document.querySelector('[data-qa="cell-text"]')?.textContent ?? '',
          url: window.location.href,
        }];
      }
    }
    return extractVacanciesFromPage();
  }

  async applyToVacancy(vacancy: VacancyInfo, resume: string): Promise<ApplyResult> {
    console.log('[HH] applyToVacancy:', vacancy.title, vacancy.id);

    if (detectCaptcha()) {
      console.log('[HH] Captcha detected');
      notifyCaptchaDetected();
      return this.createErrorResult('Captcha detected');
    }

    // If we're already on the response page, use the response page flow
    if (this.isOnResponsePage()) {
      console.log('[HH] Already on response page, starting response page flow');
      return executeResponsePageFlow({ vacancy, resume });
    }

    const vacancyType = await checkVacancyType(vacancy.id);
    console.log('[HH] Vacancy type:', vacancyType);

    if (vacancyType === 'test-required') {
      console.log('[HH] Starting test apply flow');
      return executeTestApplyFlow({ vacancy, resume });
    }

    console.log('[HH] Starting modal apply flow');
    return executeModalApplyFlow({ vacancy, resume });
  }

  async goToNextPage(): Promise<boolean> {
    return goToNextPage();
  }
}
