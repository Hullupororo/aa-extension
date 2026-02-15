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
  console.log('[TestFlow] Starting for:', vacancy.title);

  const applyButton = findApplyButton(vacancy);
  console.log('[TestFlow] Apply button:', applyButton ? 'found' : 'NOT FOUND');
  if (!applyButton) {
    return { success: false, skipped: true, reason: 'Apply button not found' };
  }

  clickElement(applyButton);
  console.log('[TestFlow] Clicked apply button, waiting for test container...');
  console.log('[TestFlow] Looking for selector:', HH_SELECTORS.testPage.container);

  const testContainer = await waitForElement({
    selector: HH_SELECTORS.testPage.container,
    timeout: 10000,
  });

  console.log('[TestFlow] Test container:', testContainer ? 'found' : 'NOT FOUND');
  if (!testContainer) {
    // Log what we actually see on the page
    const allDataQa = Array.from(document.querySelectorAll('[data-qa]'))
      .map(el => el.getAttribute('data-qa'))
      .filter(qa => qa?.includes('response') || qa?.includes('question') || qa?.includes('vacancy'));
    console.log('[TestFlow] Available data-qa attributes:', allDataQa);
    return { success: false, error: 'Test page did not load' };
  }

  const error = detectError();
  console.log('[TestFlow] Error check:', error ?? 'none');
  if (error === 'already-applied') {
    return { success: false, skipped: true, reason: 'Already applied' };
  }

  const questions = extractQuestionsFromPage();
  console.log('[TestFlow] Questions found:', questions.length);
  if (questions.length === 0) {
    // Log what we see
    const questionElements = document.querySelectorAll('[data-qa*="question"]');
    console.log('[TestFlow] Question elements found:', questionElements.length);
    return { success: false, error: 'No questions found' };
  }

  console.log('[TestFlow] Generating test answers...');
  let result;
  try {
    result = await generateTestAnswers({ resume, vacancy, questions });
    console.log('[TestFlow] Answers generated:', result.answers.length);
  } catch (err) {
    console.error('[TestFlow] Generate answers failed:', err);
    return { success: false, error: 'Failed to generate test answers' };
  }

  console.log('[TestFlow] Filling question answers...');
  fillQuestionAnswers(result.answers);
  await delay(500);

  console.log('[TestFlow] Filling cover letter...');
  await fillCoverLetter(result.coverLetter);

  const submitButton = document.querySelector(HH_SELECTORS.testPage.submitButton);
  console.log('[TestFlow] Submit button:', submitButton ? 'found' : 'NOT FOUND');
  if (!submitButton) {
    return { success: false, error: 'Submit button not found' };
  }

  // Set flag to redirect after page navigation (submit will navigate away)
  await chrome.storage.local.set({ pending_redirect_to_search: true });
  console.log('[TestFlow] Set pending redirect flag');

  clickElement(submitButton);
  console.log('[TestFlow] Clicked submit');

  // After clicking submit, the page may navigate to a success/vacancy page
  // The content script on that page will detect the pending_redirect flag and redirect to search
  await delay(2000);

  // If we're still on the same page (no navigation happened), redirect manually
  console.log('[TestFlow] Checking if manual redirect needed...');
  await navigateToSearchPage();

  return { success: true };
}

async function navigateToSearchPage(): Promise<void> {
  const result = await chrome.storage.local.get('hh_search_url');
  const searchUrl = result.hh_search_url || 'https://hh.ru/search/vacancy';
  console.log('[TestFlow] Redirecting to:', searchUrl);
  window.location.href = searchUrl;
}

async function fillCoverLetter(letter: string): Promise<void> {
  console.log('[TestFlow] Looking for cover letter toggle:', HH_SELECTORS.testPage.coverLetterToggle);
  const toggle = document.querySelector(HH_SELECTORS.testPage.coverLetterToggle);
  console.log('[TestFlow] Cover letter toggle:', toggle ? 'found' : 'NOT FOUND');

  if (toggle) {
    clickElement(toggle);
    await delay(300);
  }

  console.log('[TestFlow] Looking for cover letter textarea:', HH_SELECTORS.testPage.coverLetterTextarea);
  const textarea = await waitForElement({
    selector: HH_SELECTORS.testPage.coverLetterTextarea,
  }) as HTMLTextAreaElement | null;

  console.log('[TestFlow] Cover letter textarea:', textarea ? 'found' : 'NOT FOUND');
  if (textarea) {
    fillInput({ element: textarea, value: letter });
    console.log('[TestFlow] Cover letter filled');
  }
}

function findApplyButton(vacancy: VacancyInfo): Element | null {
  const cards = document.querySelectorAll(HH_SELECTORS.vacancyCard);

  for (const card of cards) {
    const link = card.querySelector('a[href*="' + vacancy.id + '"]');
    if (link) {
      const button = card.querySelector(HH_SELECTORS.applyButtonInCard);
      if (button) {
        return button;
      }
    }
  }

  return document.querySelector(HH_SELECTORS.applyButton);
}
