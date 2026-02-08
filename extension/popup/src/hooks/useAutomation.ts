import { useState, useEffect, useCallback } from 'react';
import type { AutomationState } from '../../../shared/types';

const initialState: AutomationState = {
  status: 'idle',
  currentVacancy: null,
  processedCount: 0,
  appliedCount: 0,
  skippedCount: 0,
  errorMessage: null,
};

interface UseAutomationResult {
  state: AutomationState;
  start: () => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
}

export function useAutomation(): UseAutomationResult {
  const [state, setState] = useState<AutomationState>(initialState);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
      if (response?.state) {
        setState(response.state);
      }
    });

    const listener = (message: { type: string; payload?: AutomationState }) => {
      if (message.type === 'STATE_UPDATE' && message.payload) {
        setState(message.payload);
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  const sendMessage = useCallback((type: string) => {
    chrome.runtime.sendMessage({ type });
  }, []);

  return {
    state,
    start: () => sendMessage('START_AUTOMATION'),
    stop: () => sendMessage('STOP_AUTOMATION'),
    pause: () => sendMessage('PAUSE_AUTOMATION'),
    resume: () => sendMessage('RESUME_AUTOMATION'),
  };
}
