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
    .map((q) => {
      let text = `[id: ${q.id}] [${q.type}] ${q.question}`;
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

Ответь в JSON формате (questionId должен соответствовать id вопроса):
{
  "answers": [
    { "questionId": "q1", "answer": "текстовый ответ" },
    { "questionId": "q2", "answer": "выбранный вариант" },
    { "questionId": "q3", "answer": ["вариант1", "вариант2"] }
  ],
  "coverLetter": "краткое сопроводительное письмо"
}`;
}
