/**
 * Content script for handling robot recruiter chat in chatik.hh.ru iframe
 * Continuously monitors for robot recruiter and handles it when automation is running
 */

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const CHAT_SELECTORS = {
  quickReplyButton: 'button[class*="magritte-button_style-accent"]',
  messageInput: 'textarea[data-qa="chatik-new-message-text"]',
  sendButton: '[data-qa="chatik-do-send-message"]',
} as const;

const ROBOT_LEFT_TEXTS = ['робот-рекрутер покинул чат', 'покинул чат'];

const SYSTEM_BUTTON_TEXTS = [
  'техническая поддержка',
  'свернуть',
  'закрыть',
  'menu',
  'настройки',
  'перейти',
];

interface AnswerButton {
  element: HTMLButtonElement;
  text: string;
}

let isHandling = false;

async function isAutomationRunning(): Promise<boolean> {
  try {
    const response = await new Promise<{ state?: { status?: string } }>((resolve) => {
      chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
        if (chrome.runtime.lastError) {
          resolve({});
          return;
        }
        resolve(response || {});
      });
    });
    return response.state?.status === 'running';
  } catch {
    return false;
  }
}

function isRobotRecruiterActive(): boolean {
  const bodyText = document.body.textContent?.toLowerCase() ?? '';
  return bodyText.includes('робот-рекрутер') && !hasRobotLeftChat();
}

function hasRobotLeftChat(): boolean {
  const bodyText = document.body.textContent?.toLowerCase() ?? '';
  return ROBOT_LEFT_TEXTS.some(text => bodyText.includes(text));
}

function findQuickReplyButtons(): AnswerButton[] {
  const buttons = document.querySelectorAll<HTMLButtonElement>(CHAT_SELECTORS.quickReplyButton);
  const answerButtons: AnswerButton[] = [];

  for (const button of buttons) {
    const text = button.textContent?.trim() ?? '';
    const textLower = text.toLowerCase();

    if (text.length === 0) continue;
    if (SYSTEM_BUTTON_TEXTS.some(sysText => textLower.includes(sysText))) continue;
    if (button.disabled) continue;
    if (text.length < 2) continue;

    answerButtons.push({ element: button, text });
  }

  return answerButtons;
}

function getLastRobotQuestion(): string | null {
  const allText = document.body.textContent ?? '';
  const matches = allText.match(/[^.!?\n]*\?/g);
  if (matches && matches.length > 0) {
    return matches[matches.length - 1].trim();
  }
  return null;
}

function findMessageInput(): HTMLTextAreaElement | null {
  return document.querySelector<HTMLTextAreaElement>(CHAT_SELECTORS.messageInput);
}

function findSendButton(): HTMLElement | null {
  return document.querySelector<HTMLElement>(CHAT_SELECTORS.sendButton);
}

async function selectAnswerWithAI(params: { question: string; options: string[] }): Promise<string | 'CUSTOM' | null> {
  const { question, options } = params;

  console.log('[RobotRecruiter] Asking AI to select answer for:', question);
  console.log('[RobotRecruiter] Options:', options);

  try {
    const response = await new Promise<{ answer: string }>((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          type: 'GENERATE_CHAT_ANSWER',
          payload: {
            question: `Вопрос робота-рекрутера: "${question}"\n\nВарианты ответа:\n${options.map((o, i) => `${i + 1}. ${o}`).join('\n')}\n0. Ни один вариант не подходит (нужен свой ответ)\n\nВыбери номер лучшего варианта ответа (только цифру). Если ни один вариант не отвечает на вопрос корректно - выбери 0.`,
            context: 'Выбор варианта ответа в чате с роботом-рекрутером. Ответь только номером варианта.',
          },
        },
        (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          if (response?.error) {
            reject(new Error(response.error));
            return;
          }
          resolve(response);
        }
      );
    });

    console.log('[RobotRecruiter] AI response:', response.answer);

    const match = response.answer.match(/\d+/);
    if (match) {
      const index = parseInt(match[0], 10);
      if (index === 0) return 'CUSTOM';
      const optionIndex = index - 1;
      if (optionIndex >= 0 && optionIndex < options.length) {
        return options[optionIndex];
      }
    }
    return null;
  } catch (err) {
    console.error('[RobotRecruiter] Failed to get AI answer:', err);
    return null;
  }
}

async function generateAndSendTypedAnswer(question: string): Promise<boolean> {
  console.log('[RobotRecruiter] Generating typed answer for:', question);

  try {
    const response = await new Promise<{ answer: string }>((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          type: 'GENERATE_CHAT_ANSWER',
          payload: {
            question,
            context: 'Чат с роботом-рекрутером на hh.ru. Дай краткий позитивный ответ.',
          },
        },
        (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          if (response?.error) {
            reject(new Error(response.error));
            return;
          }
          resolve(response);
        }
      );
    });

    console.log('[RobotRecruiter] Generated typed answer:', response.answer);

    const input = findMessageInput();
    const sendButton = findSendButton();

    if (!input || !sendButton) {
      console.log('[RobotRecruiter] Input or send button not found');
      return false;
    }

    input.focus();
    input.value = response.answer;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await delay(300);

    sendButton.click();
    console.log('[RobotRecruiter] Sent typed answer');
    return true;
  } catch (err) {
    console.error('[RobotRecruiter] Failed to generate/send typed answer:', err);
    return false;
  }
}

async function handleRobotRecruiterSession(): Promise<void> {
  console.log('[RobotRecruiter] Starting to handle robot recruiter session...');

  let attempts = 0;
  const maxAttempts = 60;

  while (attempts < maxAttempts) {
    // Check if automation is still running
    const automationRunning = await isAutomationRunning();
    if (!automationRunning) {
      console.log('[RobotRecruiter] Automation stopped, exiting session');
      break;
    }

    if (hasRobotLeftChat()) {
      console.log('[RobotRecruiter] Robot has left the chat, finishing session');
      break;
    }

    if (!isRobotRecruiterActive()) {
      console.log('[RobotRecruiter] Robot recruiter no longer active');
      break;
    }

    const buttons = findQuickReplyButtons();
    const question = getLastRobotQuestion();

    console.log('[RobotRecruiter] Question:', question);
    console.log('[RobotRecruiter] Buttons:', buttons.map(b => b.text));

    if (question) {
      let needsCustomAnswer = buttons.length === 0;

      if (buttons.length > 0) {
        const selectedAnswer = await selectAnswerWithAI({
          question,
          options: buttons.map(b => b.text),
        });

        if (selectedAnswer === 'CUSTOM') {
          console.log('[RobotRecruiter] AI says buttons are irrelevant, need custom answer');
          needsCustomAnswer = true;
        } else if (selectedAnswer) {
          const buttonToClick = buttons.find(b => b.text === selectedAnswer);
          if (buttonToClick) {
            console.log('[RobotRecruiter] AI selected answer:', selectedAnswer);
            buttonToClick.element.click();
            await delay(2000);
            attempts = 0;
            continue;
          }
        }
      }

      if (needsCustomAnswer) {
        const input = findMessageInput();
        if (input && input.value === '') {
          console.log('[RobotRecruiter] Generating custom typed answer');
          const sent = await generateAndSendTypedAnswer(question);
          if (sent) {
            await delay(2000);
            attempts = 0;
            continue;
          }
        }
      }
    }

    attempts++;
    await delay(1000);
  }

  console.log('[RobotRecruiter] Finished handling robot recruiter session');

  chrome.runtime.sendMessage({
    type: 'ROBOT_CHAT_COMPLETE',
    payload: { success: true },
  });
}

// Continuous monitoring loop
async function monitorForRobotRecruiter(): Promise<void> {
  console.log('[RobotRecruiter] Starting continuous monitor in chatik iframe');

  while (true) {
    await delay(2000);

    // Skip if already handling
    if (isHandling) continue;

    // Check if automation is running
    const automationRunning = await isAutomationRunning();
    if (!automationRunning) continue;

    // Check if robot recruiter is active
    if (!isRobotRecruiterActive()) continue;

    // Robot recruiter detected and automation is running - handle it!
    console.log('[RobotRecruiter] Robot recruiter detected! Starting handler...');
    isHandling = true;

    try {
      await handleRobotRecruiterSession();
    } catch (err) {
      console.error('[RobotRecruiter] Error handling session:', err);
    }

    isHandling = false;
  }
}

// Only run if we're in the chatik iframe
if (window.location.hostname === 'chatik.hh.ru') {
  console.log('[RobotRecruiter] Loaded in chatik iframe, starting monitor');
  monitorForRobotRecruiter();
}

export { handleRobotRecruiterSession, findQuickReplyButtons };
