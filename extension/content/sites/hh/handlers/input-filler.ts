import type { TestAnswer } from '../../../../shared/types';
import { HH_SELECTORS } from '../selectors';
import { fillInput, clickElement } from '../../../core/dom-utils';

export function fillQuestionAnswers(answers: TestAnswer[]): void {
  const questionElements = document.querySelectorAll(HH_SELECTORS.testPage.question);
  console.log('[InputFiller] Processing', answers.length, 'answers for', questionElements.length, 'questions');

  answers.forEach((answer, index) => {
    const element = questionElements[index];
    if (!element) {
      console.log('[InputFiller] Question', index, '- element not found');
      return;
    }
    const questionText = element.querySelector('[data-qa="task-question"]')?.textContent?.trim().substring(0, 40);
    console.log('[InputFiller] Question', index, ':', questionText, '-> Answer:', String(answer.answer).substring(0, 50));
    fillQuestionAnswer({ element, answer: answer.answer });
  });
}

function fillQuestionAnswer(params: { element: Element; answer: string | string[] }): void {
  const { element, answer } = params;

  // IMPORTANT: Check order must match detectQuestionType in question-extractor.ts
  // Check radio/checkbox/select BEFORE text, because some questions have both
  // (e.g., checkbox question with textarea for "Свой вариант" custom answer)

  const radioOptions = element.querySelectorAll(HH_SELECTORS.testPage.radioOption);
  if (radioOptions.length > 0) {
    console.log('[InputFiller] Found radio options:', radioOptions.length);
    selectRadioOption({ options: radioOptions, answer: String(answer) });
    return;
  }

  const checkboxOptions = element.querySelectorAll(HH_SELECTORS.testPage.checkboxOption);
  if (checkboxOptions.length > 0) {
    console.log('[InputFiller] Found checkbox options:', checkboxOptions.length);
    selectCheckboxOptions({ options: checkboxOptions, answers: Array.isArray(answer) ? answer : [answer] });
    return;
  }

  // Try ARIA checkboxes (custom styled checkboxes)
  const ariaCheckboxes = element.querySelectorAll(HH_SELECTORS.testPage.ariaCheckbox);
  if (ariaCheckboxes.length > 0) {
    console.log('[InputFiller] Found ARIA checkboxes:', ariaCheckboxes.length);
    selectAriaCheckboxOptions({ checkboxes: ariaCheckboxes, answers: Array.isArray(answer) ? answer : [answer] });
    return;
  }

  const selectInput = element.querySelector(HH_SELECTORS.testPage.selectInput) as HTMLSelectElement | null;
  if (selectInput) {
    console.log('[InputFiller] Found select input');
    selectOptionInDropdown({ select: selectInput, answer: String(answer) });
    return;
  }

  // Text input is last - only used if no other input types found
  const textInput = element.querySelector(HH_SELECTORS.testPage.textInput) as HTMLTextAreaElement | null;
  if (textInput) {
    console.log('[InputFiller] Found text input (textarea)');
    fillInput({ element: textInput, value: String(answer) });
    return;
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

  console.log('[InputFiller] Trying to match answers:', answers);

  const labels: string[] = [];
  let matched = false;

  options.forEach((option) => {
    const label = option.closest('label')?.textContent?.trim().toLowerCase() ?? '';
    labels.push(label.substring(0, 50));

    // Try exact substring match first
    if (answersLower.some((a) => label.includes(a) || a.includes(label))) {
      console.log('[InputFiller] Exact match found:', label.substring(0, 50));
      clickElement(option);
      matched = true;
      return;
    }

    // Try matching significant words (at least 3 words match)
    const answerWords = answersLower.flatMap(a => a.split(/\s+/).filter(w => w.length > 3));
    const labelWords = label.split(/\s+/).filter(w => w.length > 3);
    const matchingWords = answerWords.filter(w => labelWords.some(lw => lw.includes(w) || w.includes(lw)));

    if (matchingWords.length >= 3) {
      console.log('[InputFiller] Word match found:', label.substring(0, 50), 'matching words:', matchingWords.length);
      clickElement(option);
      matched = true;
    }
  });

  if (!matched) {
    console.log('[InputFiller] NO MATCH found. Labels were:', labels);
  }
}

function selectAriaCheckboxOptions(params: { checkboxes: NodeListOf<Element>; answers: string[] }): void {
  const { checkboxes, answers } = params;
  const answersLower = answers.map((a) => a.toLowerCase());

  console.log('[InputFiller] Selecting ARIA checkboxes, answers:', answers);

  checkboxes.forEach((checkbox) => {
    // Get the label text from accessible name or parent container
    const ariaLabel = checkbox.getAttribute('aria-label')?.toLowerCase() ?? '';
    const containerText = checkbox.closest('[style*="cursor"]')?.textContent?.trim().toLowerCase() ??
                          checkbox.parentElement?.parentElement?.textContent?.trim().toLowerCase() ?? '';

    const labelText = ariaLabel || containerText;
    console.log('[InputFiller] Checking checkbox with label:', labelText.substring(0, 50));

    if (answersLower.some((a) => labelText.includes(a) || a.includes(labelText.substring(0, 30)))) {
      // Find the clickable container (parent with cursor pointer style)
      const clickTarget = findClickableParent(checkbox) || checkbox;
      console.log('[InputFiller] Clicking ARIA checkbox:', labelText.substring(0, 50));
      clickElement(clickTarget);
    }
  });
}

function findClickableParent(element: Element): Element | null {
  let current = element.parentElement;
  let levels = 0;

  while (current && levels < 4) {
    const style = window.getComputedStyle(current);
    if (style.cursor === 'pointer') {
      return current;
    }
    current = current.parentElement;
    levels++;
  }

  return null;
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
