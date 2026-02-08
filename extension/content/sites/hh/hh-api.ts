import type { VacancyType } from '../../../shared/types';

interface VacancyResponse {
  arguments?: Array<{ requires_test?: boolean }>;
}

export async function checkVacancyType(vacancyId: string): Promise<VacancyType> {
  try {
    const response = await fetch(`https://api.hh.ru/vacancies/${vacancyId}`);
    if (!response.ok) return 'unknown';

    const data = (await response.json()) as VacancyResponse;
    const hasTest = data.arguments?.some((arg) => arg.requires_test);

    return hasTest ? 'test-required' : 'modal';
  } catch {
    return 'unknown';
  }
}
