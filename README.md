# CodeMentor AI Call Center

CodeMentor is an AI-powered coding and career support assistant. It provides a multi-turn RAG knowledge system focusing on Python and software development with support for chatbot, browser voice calls, and real outbound phone calls powered by Vapi AI.

## Project Architecture

```mermaid
graph TD
    Learner[React Frontend UI]
    Backend[Node.js Express API Gateway]
    PythonML[FastAPI ML Service]
    Vapi[Vapi AI Phone System]
    DB[(MongoDB)]

    Learner -->|Request Call / Chat / Logs| Backend
    Backend -->|Query RAG / Reindex| PythonML
    Backend -->|Trigger Outbound Call| Vapi
    Vapi -->|Webhooks: call.started, call.ended| Backend
    Backend -->|Persist Logs, Users, Feedback| DB
```

## Technology Stack
- **Frontend**: React (Pure JavaScript), Vite, Tailwind CSS, Lucide Icons, Axios.
- **Main Backend**: Node.js, Express, Mongoose, JSONWebToken, BcryptJS.
- **ML & RAG Service**: Python, FastAPI, TF-IDF grounded document scorer, Pytest.
- **Database**: MongoDB (via Mongoose / MongoMemoryServer for E2E tests).
- **Voice AI**: Vapi AI outbound-call engine & webhooks lifecycle events.

## Installation & Setup

### 1. Python ML Service Setup
```bash
cd ml_service
pip install -r requirements.txt
python -m uvicorn app:app --port 8000
```

### 2. Node.js Backend Setup
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
JWT_SECRET=codementor_secret_key_123
ML_SERVICE_URL=http://localhost:8000
VAPI_API_KEY=your_vapi_api_key_here
VAPI_WEBHOOK_SECRET=your_vapi_webhook_secret_here
```

Install and run:
```bash
cd backend
npm install
npm start
```

### 3. Frontend Web Client Setup
```bash
cd frontend
npm install
npm run dev
```

## Running Verification Tests
- **Backend Tests**: Run `npm test` inside the `/backend` folder.
- **Python ML Tests**: Run `python -m pytest test_app.py` inside the `/ml_service` folder.
- **RAG Evaluation**: Run `python evaluate_rag.py` inside the `/ml_service` folder.
