import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { router } from './routes.js';

const app = express();
const PORT = process.env.PORT ?? 3000;

// CORS with Private Network Access support (for Chrome extensions)
app.use(cors({
  origin: true,
  credentials: true,
}));

// Handle Private Network Access preflight
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});

app.use(express.json());
app.use('/api', router);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
