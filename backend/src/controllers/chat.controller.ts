import type { Request, Response } from 'express';
import { generateChatAnswer } from '../prompts/chat-answer.js';

interface ChatAnswerRequest {
  resume: string;
  question: string;
  context?: string;
}

export async function handleGenerateChatAnswer(req: Request, res: Response): Promise<void> {
  try {
    const { resume, question, context } = req.body as ChatAnswerRequest;

    if (!resume || !question) {
      res.status(400).json({ error: 'Resume and question are required' });
      return;
    }

    const answer = await generateChatAnswer({ resume, question, context });
    res.json({ answer });
  } catch (error) {
    console.error('Error generating chat answer:', error);
    res.status(500).json({ error: 'Failed to generate chat answer' });
  }
}
