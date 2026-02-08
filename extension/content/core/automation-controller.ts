import type { AutomationState, VacancyInfo, ApplyResult } from '../../shared/types';
import { DELAYS } from '../../shared/constants';
import { delay } from './dom-utils';
import { getResume, setMessageHandler, initMessageListener } from './message-bridge';

type SiteHandler = {
  extractVacancies: () => VacancyInfo[];
  applyToVacancy: (vacancy: VacancyInfo, resume: string) => Promise<ApplyResult>;
  goToNextPage: () => Promise<boolean>;
};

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
  if (isRunning || !siteHandler) return;
  isRunning = true;
  isPaused = false;

  updateState({ status: 'running' });

  const resume = await getResume();
  if (!resume) {
    updateState({ status: 'error', errorMessage: 'Резюме не загружено' });
    isRunning = false;
    return;
  }

  await runAutomationLoop(resume.text);
}

function stopAutomation(): void {
  isRunning = false;
  isPaused = false;
}

async function runAutomationLoop(resumeText: string): Promise<void> {
  while (isRunning) {
    if (isPaused) {
      await delay(500);
      continue;
    }

    const vacancies = siteHandler!.extractVacancies();

    for (const vacancy of vacancies) {
      if (!isRunning) break;
      while (isPaused && isRunning) await delay(500);
      if (!isRunning) break;

      updateState({ currentVacancy: vacancy });
      const result = await siteHandler!.applyToVacancy(vacancy, resumeText);
      incrementStats(result);
      await delay(DELAYS.BETWEEN_VACANCIES);
    }

    if (!isRunning) break;

    const hasNextPage = await siteHandler!.goToNextPage();
    if (!hasNextPage) break;

    await delay(DELAYS.PAGE_LOAD);
  }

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
