import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

interface ChatAnswerParams {
  resume: string;
  question: string;
  context?: string;
}

export async function generateChatAnswer(params: ChatAnswerParams): Promise<string> {
  const { resume, question, context } = params;

  const systemPrompt = `Ты помогаешь кандидату отвечать на вопросы робота-рекрутера в чате на сайте hh.ru.

Правила:
1. Отвечай кратко и по существу (1-3 предложения)
2. Отвечай позитивно и профессионально
3. Если вопрос про опыт - подтверди наличие опыта, ссылаясь на резюме
4. Если вопрос про зарплату - скажи что готов обсудить условия
5. Если вопрос про готовность приступить к работе - скажи что готов в ближайшее время
6. Не используй эмодзи
7. Отвечай на русском языке
8. Отвечай от первого лица как кандидат`;

  const userPrompt = `Резюме кандидата:
${resume}

${context ? `Контекст разговора:\n${context}\n\n` : ''}Вопрос робота-рекрутера:
${question}

Напиши краткий ответ кандидата:`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 200,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type');
  }

  return content.text.trim();
}
