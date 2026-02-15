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
  console.log('[ModalFlow] Starting for:', vacancy.title);

  const applyButton = findApplyButton(vacancy);
  console.log('[ModalFlow] Apply button:', applyButton ? 'found' : 'NOT FOUND');
  if (!applyButton) {
    return { success: false, skipped: true, reason: 'Apply button not found' };
  }

  clickElement(applyButton);
  console.log('[ModalFlow] Clicked apply button, waiting for modal...');

  const modal = await waitForElement({ selector: HH_SELECTORS.modal.container });
  console.log('[ModalFlow] Modal:', modal ? 'opened' : 'NOT OPENED');
  if (!modal) {
    return { success: false, error: 'Modal did not open' };
  }

  const error = detectError();
  console.log('[ModalFlow] Error check:', error ?? 'none');
  if (error === 'already-applied') {
    await closeModal();
    return { success: false, skipped: true, reason: 'Already applied' };
  }

  let letterResult;
  try {
    console.log('[ModalFlow] Generating cover letter...');
    letterResult = await generateCoverLetter({ resume, vacancy });
    console.log('[ModalFlow] Letter generated:', letterResult.letter.substring(0, 50) + '...');
  } catch (err) {
    console.error('[ModalFlow] Letter generation failed:', err);
    await closeModal();
    return { success: false, error: 'Failed to generate cover letter' };
  }

  await fillCoverLetter(letterResult.letter);
  console.log('[ModalFlow] Cover letter filled');

  const submitButton = modal.querySelector(HH_SELECTORS.modal.submitButton);
  console.log('[ModalFlow] Submit button:', submitButton ? 'found' : 'NOT FOUND');
  if (!submitButton) {
    await closeModal();
    return { success: false, error: 'Submit button not found' };
  }

  clickElement(submitButton);
  console.log('[ModalFlow] Clicked submit');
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

function findApplyButton(vacancy: VacancyInfo): Element | null {
  const cards = document.querySelectorAll(HH_SELECTORS.vacancyCard);

  for (const card of cards) {
    const link = card.querySelector('a[href*="' + vacancy.id + '"]');
    if (link) {
      const button = card.querySelector(HH_SELECTORS.applyButtonInCard);
      if (button) {
        console.log('[ModalFlow] Found button in card for vacancy:', vacancy.id);
        return button;
      }
    }
  }

  const globalButton = document.querySelector(HH_SELECTORS.applyButton);
  if (globalButton) {
    console.log('[ModalFlow] Found global apply button');
    return globalButton;
  }

  return null;
}
