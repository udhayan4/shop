import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Groq from 'groq-sdk';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

const allowedOrigins = (
  process.env.BACKEND_CORS_ORIGINS ||
  'http://localhost:5173,http://127.0.0.1:5173,https://shopora-ai-202612.web.app,https://shopora-ai-202612.firebaseapp.com'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'Shopora AI (Node.js)', env: process.env.NODE_ENV || 'production' });
});

app.post('/chat', async (req, res) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ detail: 'GROQ_API_KEY is not configured in environment.' });
  }

  const { message, conversation_id } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ detail: 'message is required.' });
  }

  try {
    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      messages: [
        {
          role: 'system',
          content:
            'You are Shopora AI, a helpful e-commerce shopping assistant. Help customers find products, check prices, understand return/refund policies, and track orders concisely.',
        },
        { role: 'user', content: message },
      ],
    });

    const reply = completion.choices?.[0]?.message?.content || 'How can I help you today?';
    res.json({
      reply,
      conversation_id: conversation_id || `conv-${Date.now()}`,
      products: [],
      cart_actions: [],
      suggested_questions: [
        'Wireless headphones under ₹2,000',
        'Return & refund policy',
        'Where is my order?',
        'Recommend popular products',
      ],
    });
  } catch (err) {
    res.status(500).json({ detail: err.message || 'Failed to contact Groq API' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Shopora AI Node.js backend listening on port ${PORT}`);
});
