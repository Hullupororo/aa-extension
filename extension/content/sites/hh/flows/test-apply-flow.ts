import type { VacancyInfo, ApplyResult } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';
import { waitForElement, clickElement, fillInput, delay } from '../../../core/dom-utils';
import { generateTestAnswers } from '../../../../popup/src/api/backend-client';
import { extractQuestionsFromPage } from '../extractors/question-extractor';
import { fillQuestionAnswers } from '../handlers/input-filler';
import { detectError } from '../handlers/error-detector';

export async function executeTestApplyFlow(params: {
  vacancy: VacancyInfo;
  resume: string;
}): Promise<ApplyResult> {
  const { vacancy, resume } = params;

  const applyButton = document.querySelector(HH_SELECTORS.applyButton);
  if (!applyButton) {
    return { success: false, skipped: true, reason: 'Apply button not found' };
  }

  clickElement(applyButton);

  const testContainer = await waitForElement({
    selector: HH_SELECTORS.testPage.container,
    timeout: 10000,
  });

  if (!testContainer) {
    return { success: false, error: 'Test page did not load' };
  }

  const error = detectError();
  if (error === 'already-applied') {
    return { success: false, skipped: true, reason: 'Already applied' };
  }

  const questions = extractQuestionsFromPage();
  if (questions.length === 0) {
    return { success: false, error: 'No questions found' };
  }

  let result;
  try {
    result = await generateTestAnswers({ resume, vacancy, questions });
  } catch {
    return { success: false, error: 'Failed to generate test answers' };
  }

  fillQuestionAnswers(result.answers);
  await delay(500);

  await fillCoverLetter(result.coverLetter);

  const submitButton = document.querySelector(HH_SELECTORS.testPage.submitButton);
  if (!submitButton) {
    return { success: false, error: 'Submit button not found' };
  }

  clickElement(submitButton);
  await delay(1000);

  return { success: true };
}

async function fillCoverLetter(letter: string): Promise<void> {
  const toggle = document.querySelector(HH_SELECTORS.testPage.coverLetterToggle);
  if (toggle) {
    clickElement(toggle);
    await delay(300);
  }

  const textarea = await waitForElement({
    selector: HH_SELECTORS.testPage.coverLetterTextarea,
  }) as HTMLTextAreaElement | null;

  if (textarea) {
    fillInput({ element: textarea, value: letter });
  }
}
