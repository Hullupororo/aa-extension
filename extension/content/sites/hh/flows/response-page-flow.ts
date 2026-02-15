import type { VacancyInfo, ApplyResult } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';
import { waitForElement, clickElement, fillInput, delay } from '../../../core/dom-utils';
import { generateCoverLetter, generateTestAnswers } from '../../../../popup/src/api/backend-client';
import { extractQuestionsFromPage } from '../extractors/question-extractor';
import { fillQuestionAnswers } from '../handlers/input-filler';
import { detectError } from '../handlers/error-detector';

const CHAT_IFRAME_ID = 'chatik-integration-websocket-iframe';

export async function executeResponsePageFlow(params: {
  vacancy: VacancyInfo;
  resume: string;
}): Promise<ApplyResult> {
  const { vacancy, resume } = params;
  console.log('[ResponsePageFlow] Starting for:', vacancy.title);

  const error = detectError();
  console.log('[ResponsePageFlow] Error check:', error ?? 'none');
  if (error === 'already-applied') {
    return { success: false, skipped: true, reason: 'Already applied' };
  }

  // Check if this page has test questions
  const questions = extractQuestionsFromPage();
  console.log('[ResponsePageFlow] Questions found:', questions.length);

  if (questions.length > 0) {
    // This is a test page
    console.log('[ResponsePageFlow] Processing as test page');
    return handleTestPage({ vacancy, resume, questions });
  }

  // This is a simple response page (no test)
  console.log('[ResponsePageFlow] Processing as simple response page');
  return handleSimpleResponsePage({ vacancy, resume });
}

async function handleTestPage(params: {
  vacancy: VacancyInfo;
  resume: string;
  questions: ReturnType<typeof extractQuestionsFromPage>;
}): Promise<ApplyResult> {
  const { vacancy, resume, questions } = params;

  console.log('[ResponsePageFlow] Generating test answers...');
  let result;
  try {
    result = await generateTestAnswers({ resume, vacancy, questions });
    console.log('[ResponsePageFlow] Answers generated:', result.answers.length);
  } catch (err) {
    console.error('[ResponsePageFlow] Generate answers failed:', err);
    return { success: false, error: 'Failed to generate test answers' };
  }

  console.log('[ResponsePageFlow] Filling question answers...');
  fillQuestionAnswers(result.answers);
  await delay(500);

  console.log('[ResponsePageFlow] Filling cover letter...');
  await fillCoverLetter(result.coverLetter);

  const submitButton = document.querySelector(HH_SELECTORS.testPage.submitButton);
  console.log('[ResponsePageFlow] Submit button:', submitButton ? 'found' : 'NOT FOUND');
  if (!submitButton) {
    return { success: false, error: 'Submit button not found' };
  }

  // Set flag to redirect after page navigation (submit will navigate away)
  await chrome.storage.local.set({ pending_redirect_to_search: true });
  console.log('[ResponsePageFlow] Set pending redirect flag');

  clickElement(submitButton);
  console.log('[ResponsePageFlow] Clicked submit');

  // After clicking submit, the page will navigate to a success/vacancy page
  // The content script on that page will detect the pending_redirect flag and redirect to search
  await delay(2000);

  // Check for robot recruiter chat (might appear before page navigates)
  if (hasChatIframe()) {
    console.log('[ResponsePageFlow] Chat iframe detected, waiting...');
    await waitForRobotChatComplete();
  }

  // If we're still on the same page (no navigation happened), redirect manually
  console.log('[ResponsePageFlow] Checking if manual redirect needed...');
  await navigateToSearchPage();

  return { success: true };
}

async function navigateToSearchPage(): Promise<void> {
  const result = await chrome.storage.local.get('hh_search_url');
  const searchUrl = result.hh_search_url || 'https://hh.ru/search/vacancy';
  console.log('[ResponsePageFlow] Redirecting to:', searchUrl);
  window.location.href = searchUrl;
}

function hasChatIframe(): boolean {
  const iframe = document.getElementById(CHAT_IFRAME_ID);
  return iframe !== null;
}

function closeChatPopup(): void {
  // Find the chat iframe container and look for close button nearby
  const chatIframe = document.getElementById(CHAT_IFRAME_ID);
  if (!chatIframe) {
    console.log('[ResponsePageFlow] Chat iframe not found for closing');
    return;
  }

  // The close button is typically in the same container as the iframe
  const container = chatIframe.parentElement;
  if (!container) {
    console.log('[ResponsePageFlow] Chat container not found');
    return;
  }

  // Find button with "close" in its accessible name or nearby the iframe
  const closeButton = container.querySelector('button img[alt="close"]')?.closest('button')
    ?? container.parentElement?.querySelector('button img[alt="close"]')?.closest('button')
    ?? Array.from(container.parentElement?.querySelectorAll('button') ?? []).find(btn => {
        const text = btn.textContent?.toLowerCase() ?? '';
        const img = btn.querySelector('img');
        const imgAlt = img?.alt?.toLowerCase() ?? '';
        return text.includes('close') || imgAlt.includes('close');
      });

  if (closeButton) {
    console.log('[ResponsePageFlow] Closing chat popup');
    (closeButton as HTMLElement).click();
  } else {
    console.log('[ResponsePageFlow] Close button not found');
  }
}

async function waitForRobotChatComplete(): Promise<void> {
  if (!hasChatIframe()) {
    console.log('[ResponsePageFlow] No chat iframe found');
    return;
  }

  console.log('[ResponsePageFlow] Chat iframe detected, waiting for robot chat...');

  // Wait for chat script to handle robot recruiter
  // The chat script will automatically answer questions
  // We wait with a timeout for the chat to complete

  await new Promise<void>((resolve) => {
    const timeout = 60000; // 60 seconds max wait
    const startTime = Date.now();

    const listener = (message: { type: string }) => {
      if (message.type === 'ROBOT_CHAT_COMPLETE') {
        console.log('[ResponsePageFlow] Robot chat complete notification received');
        chrome.runtime.onMessage.removeListener(listener);
        resolve();
      }
    };

    chrome.runtime.onMessage.addListener(listener);

    // Also check periodically if iframe is gone (chat closed)
    const checkInterval = setInterval(() => {
      if (!hasChatIframe() || Date.now() - startTime > timeout) {
        console.log('[ResponsePageFlow] Chat iframe gone or timeout');
        clearInterval(checkInterval);
        chrome.runtime.onMessage.removeListener(listener);
        resolve();
      }
    }, 1000);
  });

  // Close the chat popup after completion
  await delay(500);
  closeChatPopup();
}

async function handleSimpleResponsePage(params: {
  vacancy: VacancyInfo;
  resume: string;
}): Promise<ApplyResult> {
  const { vacancy, resume } = params;

  console.log('[ResponsePageFlow] Generating cover letter...');
  let letterResult;
  try {
    letterResult = await generateCoverLetter({ resume, vacancy });
    console.log('[ResponsePageFlow] Letter generated:', letterResult.letter.substring(0, 50) + '...');
  } catch (err) {
    console.error('[ResponsePageFlow] Letter generation failed:', err);
    return { success: false, error: 'Failed to generate cover letter' };
  }

  await fillCoverLetter(letterResult.letter);
  console.log('[ResponsePageFlow] Cover letter filled');

  // Try to find submit button (could be modal-style or test-page-style)
  const submitButton = document.querySelector(HH_SELECTORS.modal.submitButton)
    ?? document.querySelector(HH_SELECTORS.testPage.submitButton);
  console.log('[ResponsePageFlow] Submit button:', submitButton ? 'found' : 'NOT FOUND');

  if (!submitButton) {
    return { success: false, error: 'Submit button not found' };
  }

  // Set flag to redirect after page navigation (submit will navigate away)
  await chrome.storage.local.set({ pending_redirect_to_search: true });
  console.log('[ResponsePageFlow] Set pending redirect flag');

  clickElement(submitButton);
  console.log('[ResponsePageFlow] Clicked submit');

  // After clicking submit, the page will navigate to a success/vacancy page
  // The content script on that page will detect the pending_redirect flag and redirect to search
  await delay(2000);

  // Check for robot recruiter chat (might appear before page navigates)
  if (hasChatIframe()) {
    console.log('[ResponsePageFlow] Chat iframe detected, waiting...');
    await waitForRobotChatComplete();
  }

  // If we're still on the same page (no navigation happened), redirect manually
  console.log('[ResponsePageFlow] Checking if manual redirect needed...');
  await navigateToSearchPage();

  return { success: true };
}

async function fillCoverLetter(letter: string): Promise<void> {
  // Try different toggle selectors
  const toggleSelectors = [
    HH_SELECTORS.modal.coverLetterToggle,
    HH_SELECTORS.testPage.coverLetterToggle,
    '[data-qa="vacancy-response-letter-toggle"]',
  ];

  let toggle: Element | null = null;
  for (const selector of toggleSelectors) {
    toggle = document.querySelector(selector);
    if (toggle) {
      console.log('[ResponsePageFlow] Found toggle with selector:', selector);
      break;
    }
  }

  if (toggle) {
    clickElement(toggle);
    await delay(300);
  } else {
    console.log('[ResponsePageFlow] No toggle found, textarea might be visible');
  }

  // Try different textarea selectors
  const textareaSelectors = [
    HH_SELECTORS.modal.coverLetterTextarea,
    HH_SELECTORS.testPage.coverLetterTextarea,
  ];

  let textarea: HTMLTextAreaElement | null = null;
  for (const selector of textareaSelectors) {
    textarea = await waitForElement({ selector, timeout: 2000 }) as HTMLTextAreaElement | null;
    if (textarea) {
      console.log('[ResponsePageFlow] Found textarea with selector:', selector);
      break;
    }
  }

  if (textarea) {
    fillInput({ element: textarea, value: letter });
    console.log('[ResponsePageFlow] Cover letter filled');
  } else {
    console.log('[ResponsePageFlow] Textarea not found');
  }
}
