import type { VacancyInfo } from '../types/index.js';

export function buildCoverLetterSystemPrompt(): string {
  return `Ты — помощник по написанию сопроводительных писем для откликов на вакансии.
Пиши кратко, профессионально и по делу.
Письмо должно быть на русском языке.
Не используй шаблонные фразы вроде "С уважением" или "Добрый день".
Сразу переходи к сути: почему кандидат подходит на эту позицию.
Максимум 3-4 коротких абзаца.`;
}

export function buildCoverLetterUserPrompt(params: {
  resume: string;
  vacancy: VacancyInfo;
}): string {
  const { resume, vacancy } = params;

  return `Резюме кандидата:
${resume}

Вакансия:
Название: ${vacancy.title}
Компания: ${vacancy.company}
Описание: ${vacancy.description}
${vacancy.requirements ? `Требования: ${vacancy.requirements}` : ''}

Напиши сопроводительное письмо.`;
}
