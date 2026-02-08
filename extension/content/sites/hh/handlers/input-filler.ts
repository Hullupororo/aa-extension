import type { TestAnswer } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';
import { fillInput, clickElement } from '../../../core/dom-utils';

export function fillQuestionAnswers(answers: TestAnswer[]): void {
  const questionElements = document.querySelectorAll(HH_SELECTORS.testPage.question);

  answers.forEach((answer, index) => {
    const element = questionElements[index];
    if (!element) return;
    fillQuestionAnswer({ element, answer: answer.answer });
  });
}

function fillQuestionAnswer(params: { element: Element; answer: string | string[] }): void {
  const { element, answer } = params;

  const textInput = element.querySelector(HH_SELECTORS.testPage.textInput) as HTMLTextAreaElement | null;
  if (textInput) {
    fillInput({ element: textInput, value: String(answer) });
    return;
  }

  const radioOptions = element.querySelectorAll(HH_SELECTORS.testPage.radioOption);
  if (radioOptions.length > 0) {
    selectRadioOption({ options: radioOptions, answer: String(answer) });
    return;
  }

  const checkboxOptions = element.querySelectorAll(HH_SELECTORS.testPage.checkboxOption);
  if (checkboxOptions.length > 0) {
    selectCheckboxOptions({ options: checkboxOptions, answers: Array.isArray(answer) ? answer : [answer] });
    return;
  }

  const selectInput = element.querySelector(HH_SELECTORS.testPage.selectInput) as HTMLSelectElement | null;
  if (selectInput) {
    selectOptionInDropdown({ select: selectInput, answer: String(answer) });
  }
}

function selectRadioOption(params: { options: NodeListOf<Element>; answer: string }): void {
  const { options, answer } = params;
  const answerLower = answer.toLowerCase();

  for (const option of options) {
    const label = option.closest('label')?.textContent?.trim().toLowerCase() ?? '';
    if (label.includes(answerLower) || answerLower.includes(label)) {
      clickElement(option);
      return;
    }
  }
}

function selectCheckboxOptions(params: { options: NodeListOf<Element>; answers: string[] }): void {
  const { options, answers } = params;
  const answersLower = answers.map((a) => a.toLowerCase());

  options.forEach((option) => {
    const label = option.closest('label')?.textContent?.trim().toLowerCase() ?? '';
    if (answersLower.some((a) => label.includes(a) || a.includes(label))) {
      clickElement(option);
    }
  });
}

function selectOptionInDropdown(params: { select: HTMLSelectElement; answer: string }): void {
  const { select, answer } = params;
  const answerLower = answer.toLowerCase();

  const matchingOption = Array.from(select.options).find((opt) => {
    const text = opt.textContent?.trim().toLowerCase() ?? '';
    return text.includes(answerLower) || answerLower.includes(text);
  });

  if (matchingOption) {
    select.value = matchingOption.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
