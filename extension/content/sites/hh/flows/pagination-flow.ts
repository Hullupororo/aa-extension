import { HH_SELECTORS } from '../selectors';
import { clickElement, delay } from '../../../core/dom-utils';

export async function goToNextPage(): Promise<boolean> {
  const nextButton = document.querySelector(HH_SELECTORS.pagination.nextButton);

  if (!nextButton) {
    return false;
  }

  clickElement(nextButton);
  await delay(2000);

  return true;
}
