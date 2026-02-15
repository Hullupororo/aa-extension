import { HH_SELECTORS } from '../selectors';
import { clickElement, delay } from '../../../core/dom-utils';

export async function goToNextPage(): Promise<boolean> {
  // First, try the standard pagination "next" button
  const nextButton = document.querySelector(HH_SELECTORS.pagination.nextButton);

  if (nextButton) {
    console.log('[Pagination] Found next page button');
    clickElement(nextButton);
    await delay(2000);
    return true;
  }

  // If no next button, look for "Посмотреть N вакансий" button
  const viewMoreButton = findViewMoreVacanciesButton();

  if (viewMoreButton) {
    console.log('[Pagination] Found "view more vacancies" button');
    clickElement(viewMoreButton);
    await delay(2000);
    return true;
  }

  console.log('[Pagination] No pagination buttons found');
  return false;
}

function findViewMoreVacanciesButton(): Element | null {
  // Find buttons or links that contain "вакансий" or "вакансии" text
  // The element could be a <button> or an <a> styled as a button
  const elements = document.querySelectorAll('button, a');

  for (const element of elements) {
    const text = element.textContent?.toLowerCase() ?? '';
    if (text.includes('посмотреть') && (text.includes('вакансий') || text.includes('вакансии'))) {
      console.log('[Pagination] Found view more element:', element.tagName, text.trim());
      return element;
    }
  }

  return null;
}
