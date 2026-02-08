import type { VacancyInfo } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';

export function extractVacanciesFromPage(): VacancyInfo[] {
  const cards = document.querySelectorAll(HH_SELECTORS.vacancyCard);
  return Array.from(cards).map(parseVacancyCard).filter(isValidVacancy);
}

function parseVacancyCard(card: Element): VacancyInfo {
  const titleLink = card.querySelector(HH_SELECTORS.vacancyTitle) as HTMLAnchorElement | null;
  const companyEl = card.querySelector(HH_SELECTORS.vacancyCompany);
  const descriptionEl = card.querySelector(HH_SELECTORS.vacancyDescription);

  const url = titleLink?.href ?? '';
  const id = extractVacancyId(url);

  return {
    id,
    title: titleLink?.textContent?.trim() ?? '',
    company: companyEl?.textContent?.trim() ?? '',
    description: descriptionEl?.textContent?.trim() ?? '',
    url,
  };
}

function extractVacancyId(url: string): string {
  const match = url.match(/vacancy\/(\d+)/);
  return match?.[1] ?? '';
}

function isValidVacancy(vacancy: VacancyInfo): boolean {
  return Boolean(vacancy.id && vacancy.title);
}
