# HH.ru Interaction Specification

Investigation results of the HeadHunter (hh.ru) job application service.

**Last Updated:** 2026-02-06

---

## Table of Contents

1. [Overview](#overview)
2. [Page Types](#page-types)
3. [Main Flow](#main-flow)
4. [API Endpoints](#api-endpoints)
5. [Apply Without Test](#apply-without-test)
6. [Apply With Employer Test](#apply-with-employer-test)
7. [Selectors Reference](#selectors-reference)
8. [Error States](#error-states)

---

## Overview

HH.ru is a Russian job search platform. Job seekers can:

- Browse recommended vacancies on the main page
- Apply to vacancies via modal popup (fast) or full page (when test required)
- Answer employer screening questions (tests) when required
- Attach cover letters to applications

### Key Discoveries

| Finding                | Details                                           |
| ---------------------- | ------------------------------------------------- |
| Two apply methods      | Modal popup (no test) vs Full page (with test)    |
| Test detection via API | `type: "test-required"` indicates employer test   |
| Cover letter behavior  | Hidden by default, toggle button reveals textarea |
| Submit button state    | Disabled until cover letter section is opened     |

---

## Page Types

### 1. Main Page (Recommendations)

**URL:** `https://hh.ru/`

**Content:**

- Tab "Для вас" shows personalized recommended vacancies
- ~6 vacancy cards displayed initially
- Each card has "Откликнуться" (Apply) button
- "Посмотреть X вакансий" button at bottom (navigates to SERP)

**Vacancy Card Structure:**

```
┌─────────────────────────────────────────────────────────┐
│ [Добавить в избранное] [Скрыть]                         │
│                                                          │
│ Senior Fullstack Developer          ← Vacancy title     │
│ от 300 000₽ за месяц, на руки       ← Salary            │
│ Опыт 1-3 года                       ← Experience        │
│ Можно удалённо                      ← Work format       │
│                                                          │
│ БТЕ                                 ← Company name      │
│ 4.3 • 60 отзывов                    ← Rating            │
│ Москва ● Дмитровская                ← Location          │
│                                                          │
│ [Откликнуться] [Связаться]          ← Action buttons    │
└─────────────────────────────────────────────────────────┘
```

### 2. Search Results Page (SERP)

**URL:** `https://hh.ru/search/vacancy?resume={resume_id}&...`

**Content:**

- Full vacancy search results
- Filters on left sidebar
- Pagination at bottom
- Enhanced cards with skills match percentage

### 3. Vacancy Detail Page

**URL:** `https://hh.ru/vacancy/{vacancy_id}`

**Content:**

- Full vacancy description
- Apply button at top
- Company information
- Similar vacancies

### 4. Apply Page (With Test)

**URL:** `https://hh.ru/applicant/vacancy_response?vacancyId={id}`

**Content:**

- Employer screening questions (if test required)
- Resume selector
- Cover letter section
- Submit button

---

## Main Flow

### High-Level Flow

```
┌─────────────────┐
│  1. Open hh.ru  │
│    main page    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 2. Get vacancy  │
│    IDs from     │
│    page cards   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 3. Check each   │
│  vacancy via    │
│  API for test   │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌───────┐ ┌───────┐
│ NO    │ │ HAS   │
│ TEST  │ │ TEST  │
└───┬───┘ └───┬───┘
    │         │
    ▼         ▼
┌───────┐ ┌───────┐
│Modal  │ │Full   │
│Apply  │ │Page   │
│Flow   │ │Apply  │
└───┬───┘ └───┬───┘
    │         │
    └────┬────┘
         │
         ▼
┌─────────────────┐
│ 4. Load more    │
│   vacancies     │
│   (repeat)      │
└─────────────────┘
```

### Vacancy Collection

1. Open `https://hh.ru/`
2. Wait for vacancy cards to load
3. Extract vacancy IDs from card links (`/vacancy/{id}`)
4. Typical initial load: ~6 vacancies

### Test Detection

Before clicking any apply button, check if vacancy has employer test:

1. Call internal API for each vacancy ID
2. Check `type` field in response:
   - `"modal"` → No test, can apply via popup
   - `"test-required"` → Has test, must use full page

### Apply Decision

| API Response Type | Apply Method             | Navigation                               |
| ----------------- | ------------------------ | ---------------------------------------- |
| `modal`           | Popup modal on same page | No navigation                            |
| `test-required`   | Full page with questions | Navigates to /applicant/vacancy_response |

---

## API Endpoints

### 1. Internal Popup API (Test Detection)

**Endpoint:**

```
GET /applicant/vacancy_response/popup?vacancyId={id}&isTest=no&withoutTest=no&lux=true
```

**Authentication:** Browser cookies (must be logged in)

**Response for NO TEST:**

```json
{
  "type": "modal",
  "responseStatus": {
    "test": {
      "hasTests": false
    },
    "letterMaxLength": 10000,
    "shortVacancy": {
      "@responseLetterRequired": false,
      "vacancyId": 123456,
      "name": "Vacancy Title",
      "company": { "name": "Company Name" },
      "compensation": { "from": 100000, "to": 150000, "currencyCode": "RUR" }
    }
  }
}
```

**Response for HAS TEST:**

```json
{
  "type": "test-required",
  "responseStatus": {
    "test": {
      "hasTests": false
    }
  }
}
```

**Important:** Use `type` field, NOT `hasTests`. The `hasTests` field is unreliable.

### 2. Public Vacancy Search API

**Endpoint:**

```
GET https://api.hh.ru/vacancies?text={query}&area={region_id}&per_page={count}
```

**Authentication:** None required (but may trigger captcha)

**Key Parameters:**

| Parameter          | Description      | Example              |
| ------------------ | ---------------- | -------------------- |
| `text`             | Search query     | `frontend developer` |
| `area`             | Region ID        | `1` (Moscow)         |
| `per_page`         | Results per page | `100` (max)          |
| `page`             | Page number      | `0`                  |
| `experience`       | Experience level | `between1And3`       |
| `salary`           | Minimum salary   | `100000`             |
| `only_with_salary` | Filter           | `true`               |

**Response includes per vacancy:**

- `has_test` (boolean) - Whether employer test attached
- `response_letter_required` (boolean) - Whether cover letter mandatory
- `apply_alternate_url` - Direct link to apply page

### 3. Single Vacancy API

**Endpoint:**

```
GET https://api.hh.ru/vacancies/{vacancy_id}
```

Returns full vacancy details including description, requirements, company info.

---

## Apply Without Test

### Flow: Modal Apply

When `type === "modal"`, clicking apply opens a popup without page navigation.

```
1. CLICK "Откликнуться" on vacancy card
         │
         ▼
2. MODAL APPEARS with:
   ├─ Vacancy title
   ├─ Resume selector button
   ├─ Cover letter section (variant A or B)
   └─ Submit button
         │
         ▼
3. FILL COVER LETTER (if needed)
   ├─ Variant A: Click "Добавить сопроводительное" to show textarea
   └─ Variant B: Textarea already visible
         │
         ▼
4. CLICK "Откликнуться" in modal
         │
         ▼
5. MODAL CLOSES, card updates to show "Отклик отправлен"
```

### Modal Variants

**Variant A (Toggle):**

```
┌─────────────────────────────────────┐
│ Отклик на вакансию                  │
├─────────────────────────────────────┤
│ Vacancy Title                       │
│                                     │
│ [Resume Name Button]                │
│                                     │
│ [Добавить сопроводительное] ← CLICK │
│         ↓ (after click)             │
│ ┌─────────────────────────────┐     │
│ │ Cover letter textarea       │     │
│ └─────────────────────────────┘     │
│                                     │
│ [Отмена]  [Откликнуться]            │
└─────────────────────────────────────┘
```

**Variant B (Visible):**

```
┌─────────────────────────────────────┐
│ Отклик на вакансию                  │
├─────────────────────────────────────┤
│ Vacancy Title                       │
│                                     │
│ [Resume Name Button]                │
│                                     │
│ ┌─────────────────────────────┐     │
│ │ Cover letter textarea       │ ← ALREADY VISIBLE
│ └─────────────────────────────┘     │
│                                     │
│ [Отмена]  [Откликнуться]            │
└─────────────────────────────────────┘
```

---

## Apply With Employer Test

### Flow: Full Page Apply

When `type === "test-required"`, clicking apply navigates to a full page.

```
1. CLICK "Откликнуться" on vacancy card
         │
         ▼
2. BROWSER NAVIGATES to:
   /applicant/vacancy_response?vacancyId={id}
         │
         ▼
3. PAGE SHOWS:
   ├─ Title: "Отклик на вакансию"
   ├─ Subtitle: "Для отклика необходимо ответить на несколько вопросов работодателя"
   ├─ Employer intro message (optional)
   ├─ Section: "Ответьте на вопросы"
   ├─ Questions with textareas (typically 4-8)
   ├─ Resume selector
   ├─ Cover letter toggle button
   └─ Submit button (DISABLED initially)
         │
         ▼
4. FILL ALL QUESTION TEXTAREAS
   └─ Button remains DISABLED
         │
         ▼
5. CLICK "Сопроводительное письмо Добавить"
   ├─ Cover letter textarea appears
   └─ Submit button becomes ENABLED
         │
         ▼
6. FILL COVER LETTER TEXTAREA
         │
         ▼
7. CLICK "Откликнуться" (now enabled)
         │
         ▼
8. APPLICATION SUBMITTED
   └─ Redirect to negotiations or success message
```

### Test Page Layout

```
┌─────────────────────────────────────────────────────────────────┐
│ Отклик на вакансию                                              │
│ Для отклика необходимо ответить на несколько вопросов...        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│ "Предлагаю считать данный тест первым этапом общения)"          │
│                                                   ↑ Employer intro
│ ─────────────────────────────────────────────────────────────── │
│ Ответьте на вопросы                                             │
│ ─────────────────────────────────────────────────────────────── │
│                                                                  │
│ Что сподвигло рассмотреть новое место работы?    ← Question 1   │
│ ┌─────────────────────────────────────────────┐                 │
│ │ [textarea 1]                                │                 │
│ └─────────────────────────────────────────────┘                 │
│                                                                  │
│ По каким критериям выбираете новое место работы? ← Question 2   │
│ ┌─────────────────────────────────────────────┐                 │
│ │ [textarea 2]                                │                 │
│ └─────────────────────────────────────────────┘                 │
│                                                                  │
│ ... (more questions) ...                                        │
│                                                                  │
│ ─────────────────────────────────────────────────────────────── │
│ Резюме для отклика                                              │
│ [Lead Fullstack Engineer (TypeScript/React/Go) ▼]  ← Resume btn │
│                                                                  │
│ [Сопроводительное письмо  Добавить] ← MUST CLICK to enable submit
│         │                                                        │
│         ▼ (after click, textarea appears)                       │
│ ┌─────────────────────────────────────────────┐                 │
│ │ [cover letter textarea]                     │                 │
│ └─────────────────────────────────────────────┘                 │
│                                                                  │
│ [Откликнуться] ← DISABLED until cover letter section opened     │
│                                                                  │
├─────────────────────────────────────────────────────────────────┤
│ Sidebar: Company logo, name, vacancy title, link to vacancy     │
└─────────────────────────────────────────────────────────────────┘
```

### Submit Button State Behavior

| State                                 | Button       | Reason                          |
| ------------------------------------- | ------------ | ------------------------------- |
| Page just loaded                      | **DISABLED** | Initial state                   |
| Questions filled, cover letter hidden | **DISABLED** | Cover letter section not opened |
| Cover letter toggle clicked           | **ENABLED**  | Opening section enables button  |
| Cover letter filled                   | **ENABLED**  | Ready to submit                 |

**Critical:** The submit button becomes enabled when the cover letter toggle is clicked, NOT when fields are filled. Server-side validation happens on submit.

### Question Types

Employer tests can contain various input types. Each question has a text displayed in a `div.g-user-content` element, followed by an input container.

| Type             | Input Element             | Answer Format           | Example Question                                |
| ---------------- | ------------------------- | ----------------------- | ----------------------------------------------- |
| Text (free-form) | `<textarea>`              | Free text               | "Что сподвигло рассмотреть новое место работы?" |
| Single Choice    | `<input type="radio">`    | Select one option       | "Сколько лет вашего опыта работы?"              |
| Multiple Choice  | `<input type="checkbox">` | Select multiple options | "Какие технологии вы использовали?"             |
| Dropdown         | `<select>`                | Select one option       | "Уровень владения английским?"                  |

### Question Structure on Page

Each question block follows this pattern:

```
┌─────────────────────────────────────────────────────────────────┐
│ div.g-user-content                                              │
│   "Question text here?"                    ← Question text      │
├─────────────────────────────────────────────────────────────────┤
│ (sibling or nearby element)                ← Input container    │
│                                                                  │
│   VARIANT A: Textarea                                           │
│   ┌─────────────────────────────────────┐                       │
│   │ <textarea>                          │                       │
│   └─────────────────────────────────────┘                       │
│                                                                  │
│   VARIANT B: Radio Buttons                                      │
│   ○ Option 1 label                        ← <input type="radio">│
│   ● Option 2 label (selected)             ← <input type="radio">│
│   ○ Option 3 label                        ← <input type="radio">│
│                                                                  │
│   VARIANT C: Checkboxes                                         │
│   ☐ Option 1 label                        ← <input type="checkbox">
│   ☑ Option 2 label (checked)              ← <input type="checkbox">
│   ☑ Option 3 label (checked)              ← <input type="checkbox">
│                                                                  │
│   VARIANT D: Dropdown                                           │
│   ┌──────────────────────────────────▼┐                        │
│   │ Selected option                    │  ← <select>           │
│   └───────────────────────────────────┘                        │
└─────────────────────────────────────────────────────────────────┘
```

### Radio Button / Checkbox Label Detection

Labels for radio buttons and checkboxes can be associated in multiple ways:

1. **`<label for="inputId">`** - Label element with `for` attribute matching input ID
2. **Parent `<label>`** - Input nested inside label element
3. **Sibling text** - Text node immediately after input
4. **Parent text** - Text content of input's parent element

```html
<!-- Method 1: label[for] -->
<input type="radio" id="opt1" name="q1" value="1" />
<label for="opt1">Option label</label>

<!-- Method 2: Parent label -->
<label>
  <input type="radio" name="q1" value="2" />
  Option label
</label>

<!-- Method 3: Sibling text -->
<div><input type="radio" name="q1" value="3" /> Option label</div>
```

### Selectors for Question Input Types

| Input Type | Selector                 | Notes                                    |
| ---------- | ------------------------ | ---------------------------------------- |
| Question   | `div.g-user-content`     | Question text container                  |
| Textarea   | `textarea`               | Free text input                          |
| Radio      | `input[type="radio"]`    | Single choice (grouped by `name` attr)   |
| Checkbox   | `input[type="checkbox"]` | Multiple choice                          |
| Select     | `select`                 | Dropdown, options in `<option>` elements |

### Finding Input Container for Question

The input container is usually:

1. Direct next sibling of `div.g-user-content`
2. A sibling within 5 elements
3. Parent's next sibling
4. Same parent element as question
5. Grandparent element

Search order should check for inputs (`radio`, `checkbox`, `textarea`, `select`) in nearby elements.

### Example Questions (T2 Front-End Lead Vacancy)

1. "Что сподвигло рассмотреть новое место работы?"
2. "По каким критериям выбираете новое место работы?"
3. "Какие у вас зарплатные ожидания?"
4. "Сколько лет у вас опыта, как лида? Сколько уделяли времени коду, сколько управлению?"
5. "Какие технологии использовали в работе?"
6. "Приложите ссылку на ваш гитхаб"

---

## Selectors Reference

### Main Page (hh.ru/)

| Element            | Selector                                      | Description              |
| ------------------ | --------------------------------------------- | ------------------------ |
| Vacancy card       | Card containing vacancy link                  | Entire clickable card    |
| Vacancy title link | `a[href*="/vacancy/"]`                        | Link to vacancy page     |
| Apply button       | Button containing "Откликнуться"              | Opens modal or navigates |
| Show more button   | Button containing "Посмотреть" and "вакансий" | Navigates to SERP        |
| Add to favorites   | Button containing "Добавить в избранное"      | Save vacancy             |
| Hide button        | Button containing "Скрыть"                    | Hide vacancy             |

### Apply Modal

| Element               | Selector                                      | Description                |
| --------------------- | --------------------------------------------- | -------------------------- |
| Modal dialog          | Dialog with title "Отклик на вакансию"        | Modal container            |
| Resume selector       | Button with resume title text                 | Choose resume              |
| Cover letter toggle   | Button containing "Добавить сопроводительное" | Shows textarea (Variant A) |
| Cover letter textarea | `textarea` inside modal                       | Enter cover letter         |
| Cancel button         | Button "Отмена"                               | Close modal                |
| Submit button         | Button "Откликнуться" inside modal            | Submit application         |

### Test Page (/applicant/vacancy_response)

| Element               | Selector                                             | Description                            |
| --------------------- | ---------------------------------------------------- | -------------------------------------- |
| Page title            | `h1` containing "Отклик на вакансию"                 | Page header                            |
| Questions section     | `h2` containing "Ответьте на вопросы"                | Section header                         |
| Question text         | `div.g-user-content`                                 | Individual question text               |
| Answer textarea       | `textarea`                                           | Free text answer input                 |
| Answer radio          | `input[type="radio"]`                                | Single choice answer input             |
| Answer checkbox       | `input[type="checkbox"]`                             | Multiple choice answer input           |
| Answer dropdown       | `select`                                             | Dropdown answer input                  |
| Radio/checkbox label  | `label[for="id"]` or parent `<label>`                | Option label text                      |
| Resume selector       | Button with resume title                             | Choose resume                          |
| Cover letter toggle   | Button containing "Сопроводительное письмо Добавить" | Shows cover letter textarea            |
| Cover letter textarea | Last `textarea` after toggle click                   | Enter cover letter                     |
| Submit button         | Button "Откликнуться"                                | Submit (disabled until toggle clicked) |
| Vacancy info card     | Sidebar with company logo                            | Shows vacancy being applied to         |

### Vacancy Page (/vacancy/{id})

| Element         | Selector                                      | Description                |
| --------------- | --------------------------------------------- | -------------------------- |
| Title           | `h1[data-qa="vacancy-title"]`                 | Vacancy name               |
| Apply button    | `[data-qa="vacancy-response-link-top"]`       | Primary apply              |
| Already applied | `[data-qa="vacancy-response-link-top-again"]` | Shows if already responded |
| Description     | `[data-qa="vacancy-description"]`             | Full description           |
| Company name    | `[data-qa="vacancy-company-name"]`            | Employer                   |

---

## Error States

### Captcha

**Detection:**

- Element with class `.smartcaptcha`
- Element with class `.g-recaptcha`
- Element with attribute `[data-sitekey]`

**Action:** Pause automation, wait for manual solve

### Authentication Expired

**Detection:**

- URL redirects to `/account/login`
- Modal with `[data-qa="login-popup"]` appears

**Action:** Pause automation, wait for re-login

### Rate Limiting

**Detection:**

- HTTP 429 response
- Modal/text containing "слишком много"
- Text containing "подождите"

**Action:** Pause for 60 seconds, then retry

### Already Applied

**Detection:**

- API returns error code `already_applied`
- Page shows "Отклик отправлен" or similar
- Button shows "Откликнуться повторно"

**Action:** Skip vacancy, continue to next

### Vacancy Closed/Hidden

**Detection:**

- API returns error code `invalid_vacancy`
- No apply button on vacancy page
- 404 error

**Action:** Skip vacancy, continue to next

### Test Required (Apply Blocked)

**Detection:**

- API returns `type: "test-required"`
- Clicking apply navigates instead of opening modal

**Action:** Use full page apply flow with question answering

---

## Tested Scenarios

### Test: Batch API Check (2026-02-02)

Checked 6 recommended vacancies via internal popup API:

| Vacancy                    | Company       | Type            | Has Test |
| -------------------------- | ------------- | --------------- | -------- |
| Senior Fullstack Developer | БТЕ           | `modal`         | No       |
| Front-End Lead (React)     | T2            | `test-required` | **Yes**  |
| Автор курса «Вайбкодинг»   | Яндекс        | `modal`         | No       |
| Python Backend-разработчик | РТ-Инжиниринг | `modal`         | No       |
| Senior Python-разработчик  | СБЕР          | `modal`         | No       |
| Старший разработчик Python | Просвещение   | `modal`         | No       |

**Result:** 1 of 6 vacancies (17%) had employer test

### Test: Full Page Apply Flow (2026-02-02)

Tested T2 Front-End Lead vacancy with employer test:

1. ✓ Clicking apply navigates to test page
2. ✓ 6 questions displayed with textareas
3. ✓ Submit button disabled initially
4. ✓ Filling questions does NOT enable button
5. ✓ Clicking cover letter toggle ENABLES button
6. ✓ Cover letter textarea appears as 7th textarea
7. ✓ All 7 textareas fillable
8. ✓ Submit button clickable after toggle

---

## Summary

### To Apply Without Test (Modal)

1. Click "Откликнуться" on card → Modal opens
2. (Optional) Click cover letter toggle if hidden
3. Fill cover letter
4. Click "Откликнуться" in modal

### To Apply With Test (Full Page)

1. Click "Откликнуться" on card → Navigates to test page
2. Fill all question inputs (may include textareas, radio buttons, checkboxes, or dropdowns)
3. **Click "Сопроводительное письмо Добавить"** → Enables submit
4. Fill cover letter textarea
5. Click "Откликнуться"

### Key Points

- Use `type` field from API to detect tests, not `hasTests`
- Submit button on test page is disabled until cover letter section opened
- Questions use `div.g-user-content` selector for question text
- Question inputs can be: `textarea`, `input[type="radio"]`, `input[type="checkbox"]`, or `select`
- Radio/checkbox labels may be in `<label>` elements, parent labels, or sibling text
- Cover letter is always the last textarea after toggle click
- ~17% of tech vacancies have employer tests (based on limited sample)
