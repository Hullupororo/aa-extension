import type { VacancyInfo, ApplyResult } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';
import { waitForElement, clickElement, fillInput, delay } from '../../../core/dom-utils';
import { generateCoverLetter } from '../../../../popup/src/api/backend-client';
import { detectError } from '../handlers/error-detector';

export async function executeModalApplyFlow(params: {
  vacancy: VacancyInfo;
  resume: string;
}): Promise<ApplyResult> {
  const { vacancy, resume } = params;

  const applyButton = document.querySelector(HH_SELECTORS.applyButton);
  if (!applyButton) {
    return { success: false, skipped: true, reason: 'Apply button not found' };
  }

  clickElement(applyButton);

  const modal = await waitForElement({ selector: HH_SELECTORS.modal.container });
  if (!modal) {
    return { success: false, error: 'Modal did not open' };
  }

  const error = detectError();
  if (error === 'already-applied') {
    await closeModal();
    return { success: false, skipped: true, reason: 'Already applied' };
  }

  let letterResult;
  try {
    letterResult = await generateCoverLetter({ resume, vacancy });
  } catch {
    await closeModal();
    return { success: false, error: 'Failed to generate cover letter' };
  }

  await fillCoverLetter(letterResult.letter);

  const submitButton = modal.querySelector(HH_SELECTORS.modal.submitButton);
  if (!submitButton) {
    await closeModal();
    return { success: false, error: 'Submit button not found' };
  }

  clickElement(submitButton);
  await delay(500);

  return { success: true };
}

async function fillCoverLetter(letter: string): Promise<void> {
  const toggle = document.querySelector(HH_SELECTORS.modal.coverLetterToggle);
  if (toggle) {
    clickElement(toggle);
    await delay(300);
  }

  const textarea = await waitForElement({
    selector: HH_SELECTORS.modal.coverLetterTextarea,
  }) as HTMLTextAreaElement | null;

  if (textarea) {
    fillInput({ element: textarea, value: letter });
  }
}

async function closeModal(): Promise<void> {
  const closeButton = document.querySelector(HH_SELECTORS.modal.closeButton);
  if (closeButton) {
    clickElement(closeButton);
    await delay(300);
  }
}
