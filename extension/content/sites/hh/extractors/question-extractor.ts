import type { TestQuestion } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';

export function extractQuestionsFromPage(): TestQuestion[] {
  const questionElements = document.querySelectorAll(HH_SELECTORS.testPage.question);
  return Array.from(questionElements).map(parseQuestion);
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
  if (element.querySelector(HH_SELECTORS.testPage.textInput)) return 'text';
  if (element.querySelector(HH_SELECTORS.testPage.radioOption)) return 'radio';
  if (element.querySelector(HH_SELECTORS.testPage.checkboxOption)) return 'checkbox';
  if (element.querySelector(HH_SELECTORS.testPage.selectInput)) return 'select';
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
