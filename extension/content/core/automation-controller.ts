import type { AutomationState, VacancyInfo, ApplyResult } from '../../shared/types';
import { DELAYS } from '../../shared/constants';
import { delay } from './dom-utils';
import { getResume, setMessageHandler, initMessageListener, getState } from './message-bridge';

// Note: Robot recruiter chat is handled by content script in chatik.hh.ru iframe automatically

type SiteHandler = {
  extractVacancies: () => VacancyInfo[];
  applyToVacancy: (vacancy: VacancyInfo, resume: string) => Promise<ApplyResult>;
  goToNextPage: () => Promise<boolean>;
};

interface BaseSiteHandler {
  applyToVacancy: (vacancy: VacancyInfo, resume: string) => Promise<ApplyResult>;
  extractVacancies: () => VacancyInfo[];
}

let isRunning = false;
let isPaused = false;
let siteHandler: SiteHandler | null = null;

export function initAutomation(handler: SiteHandler): void {
  siteHandler = handler;
  initMessageListener();

  setMessageHandler((message) => {
    switch (message.type) {
      case 'START_AUTOMATION':
        startAutomation();
        break;
      case 'STOP_AUTOMATION':
        stopAutomation();
        break;
      case 'PAUSE_AUTOMATION':
        isPaused = true;
        break;
      case 'RESUME_AUTOMATION':
        isPaused = false;
        break;
    }
  });
}

async function startAutomation(): Promise<void> {
  console.log('[Automation] startAutomation called, isRunning:', isRunning);
  if (isRunning || !siteHandler) return;
  isRunning = true;
  isPaused = false;

  updateState({ status: 'running' });

  const resume = await getResume();
  console.log('[Automation] Resume:', resume ? 'loaded' : 'NOT FOUND');
  if (!resume) {
    updateState({ status: 'error', errorMessage: 'Резюме не загружено' });
    isRunning = false;
    return;
  }

  console.log('[Automation] Starting loop with resume length:', resume.text.length);
  await runAutomationLoop(resume.text);
}

function stopAutomation(): void {
  isRunning = false;
  isPaused = false;
}

async function runAutomationLoop(resumeText: string): Promise<void> {
  console.log('[Automation] Loop started');
  while (isRunning) {
    // Wait if paused
    if (isPaused) {
      await delay(500);
      continue;
    }

    const vacancies = siteHandler!.extractVacancies();
    console.log('[Automation] Found vacancies:', vacancies.length);

    for (const vacancy of vacancies) {
      if (!isRunning) break;

      // Wait if paused
      while (isPaused && isRunning) {
        await delay(500);
      }
      if (!isRunning) break;

      console.log('[Automation] Processing vacancy:', vacancy.title);
      updateState({ currentVacancy: vacancy });
      const result = await siteHandler!.applyToVacancy(vacancy, resumeText);
      console.log('[Automation] Apply result:', result);
      incrementStats(result);
      await delay(DELAYS.BETWEEN_VACANCIES);
    }

    if (!isRunning) break;

    const hasNextPage = await siteHandler!.goToNextPage();
    console.log('[Automation] Has next page:', hasNextPage);
    if (!hasNextPage) break;

    await delay(DELAYS.PAGE_LOAD);
  }

  console.log('[Automation] Loop ended');
  updateState({ status: 'idle', currentVacancy: null });
  isRunning = false;
}

function updateState(updates: Partial<AutomationState>): void {
  chrome.runtime.sendMessage({ type: 'STATE_UPDATE_FROM_CONTENT', payload: updates });
}

function incrementStats(result: ApplyResult): void {
  chrome.runtime.sendMessage({
    type: 'INCREMENT_STATS',
    payload: {
      applied: result.success,
      skipped: result.skipped,
    },
  });
}

export async function checkAndContinueAutomation(): Promise<void> {
  console.log('[Automation] checkAndContinueAutomation called');

  const state = await getState();
  console.log('[Automation] State on page load:', state?.status);

  if (state?.status === 'running' && siteHandler) {
    console.log('[Automation] Automation was running, continuing...');
    // Small delay to let the page fully load
    await delay(1000);
    startAutomation();
  }
}

export async function continueAutomationOnResponsePage(siteHandler: BaseSiteHandler): Promise<void> {
  console.log('[Automation] continueAutomationOnResponsePage called');

  // Check if automation is running by getting state from background
  const state = await getState();
  console.log('[Automation] Current state:', state?.status);

  // Get resume first - if no resume, nothing to do
  const resume = await getResume();
  if (!resume) {
    console.log('[Automation] No resume found');
    return;
  }

  // Process response page if automation is running OR if we have a resume (allows testing on single pages)
  const isAutomationRunning = state?.status === 'running';
  console.log('[Automation] Will process page, automation running:', isAutomationRunning);

  // Extract vacancy info from current page
  const vacancies = siteHandler.extractVacancies();
  console.log('[Automation] Vacancies on response page:', vacancies.length);

  if (vacancies.length === 0) {
    console.log('[Automation] No vacancy info found on response page');
    return;
  }

  const vacancy = vacancies[0];
  console.log('[Automation] Processing vacancy on response page:', vacancy.title);

  // Execute the apply flow
  const result = await siteHandler.applyToVacancy(vacancy, resume.text);
  console.log('[Automation] Response page apply result:', result);

  if (isAutomationRunning) {
    incrementStats(result);
  }
}
