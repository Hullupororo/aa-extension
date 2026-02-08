import type { TestQuestion, VacancyInfo } from '../types/index.js';

export function buildTestAnswersSystemPrompt(): string {
  return `Ты — помощник по заполнению тестов при отклике на вакансии.
Отвечай на вопросы на основе резюме кандидата.
Ответы должны быть на русском языке.
Для текстовых вопросов пиши кратко и по делу (1-3 предложения).
Для вопросов с выбором выбирай наиболее подходящий вариант.
Также подготовь краткое сопроводительное письмо.

Отвечай строго в JSON формате.`;
}

export function buildTestAnswersUserPrompt(params: {
  resume: string;
  vacancy: VacancyInfo;
  questions: TestQuestion[];
}): string {
  const { resume, vacancy, questions } = params;

  const questionsText = questions
    .map((q, i) => {
      let text = `${i + 1}. [${q.type}] ${q.question}`;
      if (q.options?.length) {
        text += `\n   Варианты: ${q.options.join(', ')}`;
      }
      return text;
    })
    .join('\n');

  return `Резюме:
${resume}

Вакансия: ${vacancy.title} в ${vacancy.company}
${vacancy.description}

Вопросы теста:
${questionsText}

Ответь в JSON формате:
{
  "answers": [
    { "questionId": "id", "answer": "ответ или массив ответов для checkbox" }
  ],
  "coverLetter": "краткое сопроводительное письмо"
}`;
}
