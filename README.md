# Shopora AI

A minimal, white-themed AI-powered shopping website built with **FastAPI**, **Groq API**, **Firebase (Firestore, Auth, Storage)**, and **React + Vite + Tailwind CSS**.

## Project Structure

```text
shopora-ai/
  backend/
    app/
      main.py
      config.py
      routes/
      agents/
      services/
      firebase/
      models/
      schemas/
    requirements.txt
  frontend/
    src/
      components/
      pages/
      chatbot/
      dashboard/
      services/
      firebase/
    package.json
  .env.example
  .gitignore
  README.md
```

## Setup

1. Copy `.env.example` to `.env` and fill in your Groq API key and Firebase configuration.
2. Backend:
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```
3. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
