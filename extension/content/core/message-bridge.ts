import type { AutomationState, ParsedResume } from '../../shared/types';

type MessageHandler = (message: { type: string; payload?: unknown }) => void;

let messageHandler: MessageHandler | null = null;

export function setMessageHandler(handler: MessageHandler): void {
  messageHandler = handler;
}

export function initMessageListener(): void {
  chrome.runtime.onMessage.addListener((message) => {
    if (messageHandler) {
      messageHandler(message);
    }
  });
}

export async function getState(): Promise<AutomationState> {
  const response = await chrome.runtime.sendMessage({ type: 'GET_STATE' });
  return response.state;
}

export async function getResume(): Promise<ParsedResume | null> {
  const response = await chrome.runtime.sendMessage({ type: 'GET_RESUME' });
  return response.resume;
}

export function notifyStateUpdate(updates: Partial<AutomationState>): void {
  chrome.runtime.sendMessage({
    type: 'STATE_UPDATE_FROM_CONTENT',
    payload: updates,
  });
}
