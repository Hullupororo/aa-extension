import type { ExtensionMessage, IncrementStatsMessage, StateUpdateFromContentMessage } from '../shared/messages';
import { getState, updateState, resetState, getResume, setResume, incrementStats } from './state-manager';

export function handleMessage(
  message: ExtensionMessage,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void
): boolean {
  switch (message.type) {
    case 'GET_STATE':
      sendResponse({ state: getState() });
      break;

    case 'START_AUTOMATION':
      updateState({ status: 'running', errorMessage: null });
      notifyContentScript('START_AUTOMATION');
      sendResponse({ success: true });
      break;

    case 'STOP_AUTOMATION':
      resetState();
      notifyContentScript('STOP_AUTOMATION');
      sendResponse({ success: true });
      break;

    case 'PAUSE_AUTOMATION':
      updateState({ status: 'paused' });
      notifyContentScript('PAUSE_AUTOMATION');
      sendResponse({ success: true });
      break;

    case 'RESUME_AUTOMATION':
      updateState({ status: 'running' });
      notifyContentScript('RESUME_AUTOMATION');
      sendResponse({ success: true });
      break;

    case 'SET_RESUME':
      setResume(message.payload);
      sendResponse({ success: true });
      break;

    case 'GET_RESUME':
      sendResponse({ resume: getResume() });
      break;

    case 'INCREMENT_STATS':
      incrementStats((message as IncrementStatsMessage).payload);
      sendResponse({ success: true });
      break;

    case 'STATE_UPDATE_FROM_CONTENT':
      updateState((message as StateUpdateFromContentMessage).payload);
      sendResponse({ success: true });
      break;

    default:
      sendResponse({ error: 'Unknown message type' });
  }

  return true;
}

function notifyContentScript(type: string): void {
  chrome.tabs.query({ active: true, url: ['https://hh.ru/*', 'https://*.hh.ru/*'] }, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { type }).catch(() => {});
      }
    });
  });
}
