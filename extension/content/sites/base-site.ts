import type { VacancyInfo, ApplyResult } from '../../shared/types';

export interface SiteHandler {
  name: string;
  matchUrl: (url: string) => boolean;
  extractVacancies: () => VacancyInfo[];
  applyToVacancy: (vacancy: VacancyInfo, resume: string) => Promise<ApplyResult>;
  goToNextPage: () => Promise<boolean>;
}

export abstract class BaseSite implements SiteHandler {
  abstract name: string;

  abstract matchUrl(url: string): boolean;
  abstract extractVacancies(): VacancyInfo[];
  abstract applyToVacancy(vacancy: VacancyInfo, resume: string): Promise<ApplyResult>;
  abstract goToNextPage(): Promise<boolean>;

  protected createSkipResult(reason: string): ApplyResult {
    return { success: false, skipped: true, reason };
  }

  protected createSuccessResult(): ApplyResult {
    return { success: true };
  }

  protected createErrorResult(error: string): ApplyResult {
    return { success: false, error };
  }
}
