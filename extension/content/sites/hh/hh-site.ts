import type { VacancyInfo, ApplyResult } from '../../../shared/types';
import { BaseSite } from '../base-site';
import { extractVacanciesFromPage } from './extractors/vacancy-extractor';
import { checkVacancyType } from './hh-api';
import { executeModalApplyFlow } from './flows/modal-apply-flow';
import { executeTestApplyFlow } from './flows/test-apply-flow';
import { goToNextPage } from './flows/pagination-flow';
import { detectCaptcha, notifyCaptchaDetected } from './handlers/captcha-handler';

export class HHSite extends BaseSite {
  name = 'HeadHunter';

  matchUrl(url: string): boolean {
    return url.includes('hh.ru');
  }

  extractVacancies(): VacancyInfo[] {
    return extractVacanciesFromPage();
  }

  async applyToVacancy(vacancy: VacancyInfo, resume: string): Promise<ApplyResult> {
    if (detectCaptcha()) {
      notifyCaptchaDetected();
      return this.createErrorResult('Captcha detected');
    }

    const vacancyType = await checkVacancyType(vacancy.id);

    if (vacancyType === 'test-required') {
      return executeTestApplyFlow({ vacancy, resume });
    }

    return executeModalApplyFlow({ vacancy, resume });
  }

  async goToNextPage(): Promise<boolean> {
    return goToNextPage();
  }
}
