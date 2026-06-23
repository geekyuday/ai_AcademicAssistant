# CodeMentor AI - Coding & Career Support Platform

CodeMentor AI is an intelligent, developer-centric tutoring and support platform. It integrates a smart web-based coding chatbot with a scheduled AI phone coaching center, backed by a custom Retrieval-Augmented Generation (RAG) ML pipeline.

---

## 🏗️ Project Architecture

```mermaid
graph TD
    Learner[React Frontend UI]
    Backend[Node.js Express API Gateway]
    PythonML[FastAPI ML Service]
    Vapi[Vapi AI Phone System]
    DB[(MongoDB)]

    Learner -->|Request Call / Chat / Admin Logs| Backend
    Backend -->|Query RAG / Reindex QA| PythonML
    Backend -->|Trigger Outbound Call| Vapi
    Vapi -->|Webhook Updates: ended / busy / no-answer| Backend
    Backend -->|Persist Logs, Users, Knowledge| DB
```

---

## 🚀 Key Features

1. **AI Chatbot**: A step-by-step programming assistant optimized for Python and full-stack development, supporting copyable code snippets and grounded RAG knowledge references.
2. **Scheduled Outbound AI Calls**: Scheduling for live phone coaching calls using Vapi AI, allowing users to enter any E.164 phone number, select a topic, and receive an immediate coaching session.
3. **Admin Dashboard**:
   * **Call Log Directory**: Lists all call records (caller name, phone, duration, status) dynamically synchronized and persisted from the Vapi API.
   * **Detailed Review Modals**: Provides access to call transcript payloads and AI-generated call summaries.
   * **Direct Vapi Logs Link**: A quick redirection widget to inspect live console logs directly on the Vapi Platform.
   * **Knowledge Management**: Ingestion forms to add, edit, and instantly re-index custom developer Q&A articles.

---

## 🧠 Architectural & Execution Logic

### 1. Frontend Client
* **Technology**: React SPA (Vite), Lucide Icons, Axios.
* **Logic**: 
  * Communicates with the Node.js Express server to handle admin logins, submit outbound call requests, and interact with chat threads.
  * Dynamically queries the backend to load and refresh call log directories and analytics when logged in as an administrator.
  * Supports light and dark style modes.

### 2. Backend Gateway
* **Technology**: Node.js, Express, MongoDB (Mongoose), JWT, BcryptJS.
* **Logic**:
  * **Vapi REST Sync**: When an admin opens the dashboard, the backend queries Vapi's API (`GET https://api.vapi.ai/call`), maps statuses (ended, busy, no-answer, failed) case-insensitively, and synchronizes/saves missing or updated call entries to the local MongoDB database.
  * **Outbound Calls**: Receives phone number inputs from the frontend, validates them against the E.164 standard, and posts requests to Vapi (`POST https://api.vapi.ai/call`) to trigger immediate outbound calls.
  * **Webhook handler**: Receives real-time updates from Vapi, logging final outcomes, transcripts, and summaries.

### 3. ML Service (RAG Pipeline)
* **Technology**: Python 3, FastAPI, TF-IDF Vectorizer.
* **Logic**:
  * Implements a local semantic search engine over a JSON-based knowledge base of programming concepts.
  * When a user chats with the AI, the ML service selects the best matching reference documents to ground the answer and prevent hallucinations.

---

## 🛠️ How to Run the App

To run the full stack, start these three servers in separate terminal windows:

### 1. Python ML Service (Port 8000)
```bash
cd ml_service
pip install -r requirements.txt
python -m uvicorn app:app --port 8000 --reload
```

### 2. Node.js Backend Gateway (Port 5000)
1. Verify the `backend/.env` file is set up with valid credentials:
   ```env
   PORT=5000
   JWT_SECRET=codementor_secret_key_123
   ML_SERVICE_URL=http://localhost:8000
   VAPI_API_KEY=your_vapi_private_api_key
   VAPI_ASSISTANT_ID=your_vapi_assistant_id
   VAPI_PHONE_NUMBER_ID=your_vapi_phone_number_id
   ```
2. Start the server:
   ```bash
   cd backend
   npm install
   node run_dev_server.js
   ```

### 3. Frontend Client (Port 5173 / 5174)
```bash
cd frontend
npm install
npm run dev
```

---

## 🛑 How to Stop the App

To stop the running services:

### Option A: Standard Keyboard Interrupt
* Click on each active terminal window and press **`Ctrl + C`**.

### Option B: Terminal Command (Windows PowerShell)
If you need to forcefully kill the background processes from the command line, run:
```powershell
# Terminate Node.js Backend Server
Stop-Process -Name node -Force

# Terminate ML Service (FastAPI / Uvicorn)
Stop-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess -Force
```

---

## 🔑 Default Administrator Credentials
Use these credentials to log in to the admin portal:
* **Email**: `admin@codementor.ai`
* **Password**: `secure_password_123`