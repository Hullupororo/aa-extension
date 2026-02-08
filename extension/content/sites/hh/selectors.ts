export const HH_SELECTORS = {
  vacancyCard: '[data-qa="vacancy-serp__vacancy"]',
  vacancyTitle: '[data-qa="serp-item__title"]',
  vacancyCompany: '[data-qa="vacancy-serp__vacancy-employer"]',
  vacancyDescription: '[data-qa="vacancy-serp__vacancy_snippet_requirement"]',

  applyButton: '[data-qa="vacancy-response-link-top"]',
  applyButtonInCard: '[data-qa="vacancy-serp__vacancy_response-link"]',

  modal: {
    container: '[data-qa="modal"]',
    coverLetterToggle: '[data-qa="vacancy-response-letter-toggle"]',
    coverLetterTextarea: '[data-qa="vacancy-response-letter-text"]',
    submitButton: '[data-qa="vacancy-response-submit-popup"]',
    closeButton: '[data-qa="modal-close"]',
  },

  testPage: {
    container: '[data-qa="vacancy-response-questions"]',
    question: '[data-qa="vacancy-response-question"]',
    questionText: '[data-qa="vacancy-response-question-text"]',
    textInput: '[data-qa="vacancy-response-question-text-input"]',
    radioOption: '[data-qa="vacancy-response-question-radio"]',
    checkboxOption: '[data-qa="vacancy-response-question-checkbox"]',
    selectInput: '[data-qa="vacancy-response-question-select"]',
    coverLetterToggle: '[data-qa="vacancy-response-letter-toggle"]',
    coverLetterTextarea: '[data-qa="vacancy-response-letter-text"]',
    submitButton: '[data-qa="vacancy-response-submit"]',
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
