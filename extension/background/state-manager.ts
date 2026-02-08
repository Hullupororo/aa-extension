import type { AutomationState, ParsedResume } from '../shared/types';

const initialState: AutomationState = {
  status: 'idle',
  currentVacancy: null,
  processedCount: 0,
  appliedCount: 0,
  skippedCount: 0,
  errorMessage: null,
};

let state: AutomationState = { ...initialState };
let resume: ParsedResume | null = null;

export function getState(): AutomationState {
  return { ...state };
}

export function updateState(updates: Partial<AutomationState>): AutomationState {
  state = { ...state, ...updates };
  broadcastStateUpdate();
  return state;
}

export function resetState(): void {
  state = { ...initialState };
  broadcastStateUpdate();
}

export function getResume(): ParsedResume | null {
  return resume;
}

export function setResume(parsedResume: ParsedResume): void {
  resume = parsedResume;
}

export function incrementStats(params: { applied?: boolean; skipped?: boolean }): void {
  state.processedCount += 1;

  if (params.applied) {
    state.appliedCount += 1;
  } else if (params.skipped) {
    state.skippedCount += 1;
  }

  broadcastStateUpdate();
}

function broadcastStateUpdate(): void {
  chrome.runtime.sendMessage({ type: 'STATE_UPDATE', payload: state }).catch(() => {});
  chrome.tabs.query({ url: ['https://hh.ru/*', 'https://*.hh.ru/*'] }, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'STATE_UPDATE', payload: state }).catch(() => {});
      }
    });
  });
}
