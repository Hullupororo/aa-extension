export const HH_SELECTORS = {
  vacancyCard: '[data-qa="vacancy-serp__vacancy"]',
  vacancyTitle: '[data-qa="serp-item__title"]',
  vacancyCompany: '[data-qa="vacancy-serp__vacancy-employer"]',
  vacancyDescription: '[data-qa="vacancy-serp__vacancy_snippet_requirement"]',

  applyButton: '[data-qa="vacancy-response-link-top"]',
  applyButtonInCard: '[data-qa="vacancy-serp__vacancy_response"]',

  modal: {
    container: '[data-qa="modal-overlay"]',
    coverLetterToggle: '[data-qa="add-cover-letter"]',
    coverLetterTextarea: '[data-qa="vacancy-response-popup-form-letter-input"]',
    submitButton: '[data-qa="vacancy-response-submit-popup"]',
    closeButton: '[data-qa="response-popup-close"]',
  },

  testPage: {
    // task-body is the container that holds both question text and input
    question: '[data-qa="task-body"]',
    questionText: '[data-qa="task-question"]',
    textInput: 'textarea',
    radioOption: 'input[type="radio"]',
    checkboxOption: 'input[type="checkbox"]',
    // ARIA checkboxes used on some response pages
    ariaCheckbox: '[role="checkbox"]',
    selectInput: 'select',
    coverLetterToggle: '[data-qa="vacancy-response-letter-toggle"]',
    coverLetterTextarea: '[data-qa="vacancy-response-popup-form-letter-input"]',
    submitButton: '[data-qa="vacancy-response-submit-popup"]',
  },

  pagination: {
    nextButton: '[data-qa="pager-next"]',
  },

  errors: {
    alreadyApplied: '[data-qa="vacancy-response-already-applied"]',
    captcha: '.g-recaptcha, [data-qa="captcha"]',
    authRequired: '[data-qa="login-button"]',
  },
} as const;
