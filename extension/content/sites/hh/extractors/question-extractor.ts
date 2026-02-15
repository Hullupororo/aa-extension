import type { TestQuestion } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';

export function extractQuestionsFromPage(): TestQuestion[] {
  // Try standard data-qa question format first
  let questionElements = document.querySelectorAll(HH_SELECTORS.testPage.question);

  if (questionElements.length > 0) {
    console.log('[QuestionExtractor] Found standard question format');
    return Array.from(questionElements).map(parseQuestion);
  }

  // Try alternative format: ARIA checkboxes/textboxes in response page
  const ariaQuestions = extractAriaQuestions();
  if (ariaQuestions.length > 0) {
    console.log('[QuestionExtractor] Found ARIA question format');
    return ariaQuestions;
  }

  return [];
}

function extractAriaQuestions(): TestQuestion[] {
  const questions: TestQuestion[] = [];

  // Find all ARIA checkboxes and textboxes, group them by parent container
  const ariaCheckboxes = document.querySelectorAll(HH_SELECTORS.testPage.ariaCheckbox);
  const textboxes = document.querySelectorAll('input[type="text"], textarea');

  // Find question containers by looking at ARIA checkbox groups
  const processedContainers = new Set<Element>();

  ariaCheckboxes.forEach((checkbox) => {
    // Find the question container (usually 2-3 levels up)
    const container = findQuestionContainer(checkbox);
    if (!container || processedContainers.has(container)) return;
    processedContainers.add(container);

    const questionText = extractQuestionText(container);
    const options = extractAriaOptions(container);

    if (questionText && options.length > 0) {
      questions.push({
        id: `q-${questions.length}`,
        type: 'checkbox',
        question: questionText,
        options,
        required: false,
      });
    }
  });

  // Find standalone textboxes (not in checkbox containers)
  textboxes.forEach((textbox) => {
    const container = findQuestionContainer(textbox);
    if (!container || processedContainers.has(container)) return;

    // Check if this container has checkboxes - if so, skip (already processed)
    if (container.querySelector(HH_SELECTORS.testPage.ariaCheckbox)) return;

    processedContainers.add(container);
    const questionText = extractQuestionText(container);

    if (questionText) {
      questions.push({
        id: `q-${questions.length}`,
        type: 'text',
        question: questionText,
        options: [],
        required: false,
      });
    }
  });

  return questions;
}

function findQuestionContainer(element: Element): Element | null {
  // Walk up the DOM to find a container that has both question text and input
  let current = element.parentElement;
  let levels = 0;

  while (current && levels < 6) {
    // Check if this element looks like a question container
    const text = current.textContent?.trim() ?? '';
    const hasQuestion = text.length > 20 && text.includes('?');
    const hasInputs = current.querySelector(HH_SELECTORS.testPage.ariaCheckbox) ||
                      current.querySelector('textarea') ||
                      current.querySelector('input[type="text"]');

    if (hasQuestion && hasInputs) {
      return current;
    }

    current = current.parentElement;
    levels++;
  }

  return null;
}

function extractQuestionText(container: Element): string {
  // The question text is usually the first text content before inputs
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let text = '';
  let node;

  while ((node = walker.nextNode())) {
    const nodeText = node.textContent?.trim() ?? '';
    // Stop when we hit checkbox/option text
    if (nodeText.length > 10 && !nodeText.includes('Свой вариант')) {
      // Check if this looks like a question (ends with ? or has question words)
      if (nodeText.includes('?') || nodeText.length > 30) {
        text = nodeText;
        break;
      }
    }
  }

  return text;
}

function extractAriaOptions(container: Element): string[] {
  const checkboxes = container.querySelectorAll(HH_SELECTORS.testPage.ariaCheckbox);
  const options: string[] = [];

  checkboxes.forEach((checkbox) => {
    // Get the accessible name or nearby text
    const label = checkbox.getAttribute('aria-label') ||
                  checkbox.closest('[cursor]')?.textContent?.trim() ||
                  checkbox.parentElement?.textContent?.trim() ||
                  '';

    if (label && !options.includes(label)) {
      options.push(label);
    }
  });

  return options;
}

function parseQuestion(element: Element, index: number): TestQuestion {
  const textEl = element.querySelector(HH_SELECTORS.testPage.questionText);
  const questionText = textEl?.textContent?.trim() ?? '';
  const type = detectQuestionType(element);
  const options = extractOptions({ element, type });

  return {
    id: `q-${index}`,
    type,
    question: questionText,
    options,
    required: element.querySelector('[required]') !== null,
  };
}

function detectQuestionType(element: Element): TestQuestion['type'] {
  // Check radio/checkbox/select BEFORE text, because radio questions also have textarea for "custom answer"
  if (element.querySelector(HH_SELECTORS.testPage.radioOption)) return 'radio';
  if (element.querySelector(HH_SELECTORS.testPage.checkboxOption)) return 'checkbox';
  if (element.querySelector(HH_SELECTORS.testPage.selectInput)) return 'select';
  if (element.querySelector(HH_SELECTORS.testPage.textInput)) return 'text';
  return 'text';
}

function extractOptions(params: {
  element: Element;
  type: TestQuestion['type'];
}): string[] {
  const { element, type } = params;

  if (type === 'radio' || type === 'checkbox') {
    const labels = element.querySelectorAll('label');
    return Array.from(labels).map((label) => label.textContent?.trim() ?? '');
  }

  if (type === 'select') {
    const options = element.querySelectorAll('option');
    return Array.from(options)
      .map((opt) => opt.textContent?.trim() ?? '')
      .filter(Boolean);
  }

  return [];
}
