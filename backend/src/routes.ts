import { Router } from 'express';
import multer from 'multer';
import { handleResumeUpload } from './controllers/resume.controller.js';
import { handleGenerateLetter } from './controllers/letter.controller.js';
import { handleGenerateTestAnswers } from './controllers/test.controller.js';
import { handleGenerateChatAnswer } from './controllers/chat.controller.js';

const upload = multer({ storage: multer.memoryStorage() });

export const router = Router();

router.post('/resume/parse', upload.single('file'), handleResumeUpload);
router.post('/letter/generate', handleGenerateLetter);
router.post('/test/generate', handleGenerateTestAnswers);
router.post('/chat/answer', handleGenerateChatAnswer);
