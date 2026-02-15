import type { ExtensionMessage, IncrementStatsMessage, StateUpdateFromContentMessage, GenerateLetterMessage, GenerateTestAnswersMessage, GenerateChatAnswerMessage } from '../shared/messages';
import { getState, updateState, resetState, getResume, setResume, incrementStats } from './state-manager';
import { BACKEND_URL } from '../shared/constants';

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

    case 'ROBOT_CHAT_COMPLETE':
      // Forward to main content script
      notifyContentScript('ROBOT_CHAT_COMPLETE');
      sendResponse({ success: true });
      break;

    case 'GENERATE_LETTER':
      handleGenerateLetter(message as GenerateLetterMessage, sendResponse);
      return true;

    case 'GENERATE_TEST_ANSWERS':
      handleGenerateTestAnswers(message as GenerateTestAnswersMessage, sendResponse);
      return true;

    case 'GENERATE_CHAT_ANSWER':
      handleGenerateChatAnswer(message as GenerateChatAnswerMessage, sendResponse);
      return true;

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

async function handleGenerateLetter(
  message: GenerateLetterMessage,
  sendResponse: (response: unknown) => void
): Promise<void> {
  try {
    const resume = getResume();
    if (!resume) {
      sendResponse({ error: 'No resume loaded' });
      return;
    }

    const response = await fetch(`${BACKEND_URL}/letter/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume: resume.text, vacancy: message.payload.vacancy }),
    });

    if (!response.ok) {
      sendResponse({ error: 'Failed to generate cover letter' });
      return;
    }

    const data = await response.json();
    sendResponse(data);
  } catch (error) {
    console.error('[Background] Generate letter error:', error);
    sendResponse({ error: 'Network error' });
  }
}

async function handleGenerateTestAnswers(
  message: GenerateTestAnswersMessage,
  sendResponse: (response: unknown) => void
): Promise<void> {
  try {
    const resume = getResume();
    if (!resume) {
      sendResponse({ error: 'No resume loaded' });
      return;
    }

    const response = await fetch(`${BACKEND_URL}/test/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resume: resume.text,
        vacancy: message.payload.vacancy,
        questions: message.payload.questions,
      }),
    });

    if (!response.ok) {
      sendResponse({ error: 'Failed to generate test answers' });
      return;
    }

    const data = await response.json();
    sendResponse(data);
  } catch (error) {
    console.error('[Background] Generate test answers error:', error);
    sendResponse({ error: 'Network error' });
  }
}

async function handleGenerateChatAnswer(
  message: GenerateChatAnswerMessage,
  sendResponse: (response: unknown) => void
): Promise<void> {
  try {
    const resume = getResume();
    if (!resume) {
      sendResponse({ error: 'No resume loaded' });
      return;
    }

    const response = await fetch(`${BACKEND_URL}/chat/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resume: resume.text,
        question: message.payload.question,
        context: message.payload.context,
      }),
    });

    if (!response.ok) {
      sendResponse({ error: 'Failed to generate chat answer' });
      return;
    }

    const data = await response.json();
    sendResponse(data);
  } catch (error) {
    console.error('[Background] Generate chat answer error:', error);
    sendResponse({ error: 'Network error' });
  }
}
