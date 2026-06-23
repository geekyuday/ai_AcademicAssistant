# CodeMentor AI - System Architecture Design

This document details the architectural layout, components, and communication flows of the CodeMentor AI tutoring platform.

---

## 🗺️ Overall System Architecture

The application is structured as a **decoupled three-tier microservices architecture** that connects a web-based client with local data stores and a voice-ai integration platform (Vapi).

```mermaid
graph TD
    subgraph Client Tier
        FE[React SPA Client - Vite]
    end

    subgraph API & Controller Tier
        BE[Node.js Express Server]
    end

    subgraph ML & Knowledge Tier
        ML[FastAPI ML Service]
    end

    subgraph External Voice AI
        VAPI[Vapi AI Phone System]
    end

    subgraph Database Tier
        DB[(MongoDB Database)]
    end

    FE -->|HTTP / JSON API| BE
    BE -->|REST / RAG Query| ML
    BE -->|Trigger Outbound call / webhook | VAPI
    BE -->|Mongoose ODM| DB
```

---

## 🎨 1. Frontend Client Architecture

The frontend is a lightweight Single Page Application (SPA) structured around a component-based layout and simple declarative state management.

### Component Structure & Layout

```mermaid
graph TD
    App[App.jsx - Main Container]
    App --> Header[Header / Navigation]
    App --> Landing[Landing Screen - Info Cards]
    App --> Chatbot[Chat Interface - Sidebar & Message List]
    App --> RequestCall[Call Request Form - E.164 Input]
    App --> Dashboard[Admin Dashboard - Tables & Detail Modals]
    App --> Login[Admin Login Form]
```

### Key Frontend Architecture Choices:
* **State Management**: Uses React standard `useState` hooks to manage auth sessions, conversational threads, and scheduling forms.
* **Styling**: Utilizes CSS variables and custom utility tokens declared in `style.css` to enable switchable dark and light theme states.
* **API Client**: Uses `Axios` instances with default headers containing authorization bearer tokens where required.

---

## 🔌 2. Backend Gateway Architecture

The Node.js Express backend serves as the core orchestration gateway. It handles user authentication, session security, database operations, and integrates with Vapi.

### Internal Layers

```mermaid
graph LR
    Router[Express Router] --> Auth[Auth Middleware]
    Auth --> Controllers[Endpoints / Controllers]
    Controllers --> Sync[Vapi REST Sync Loop]
    Controllers --> Outbound[Outbound Call Trigger]
    Sync --> Models[Mongoose Schema Models]
    Outbound --> Models
    Models --> DB[(MongoDB)]
```

### Key Backend Components:
* **Authentication**: Token-based security using JSON Web Tokens (JWT) and BcryptJS password hashing. Access is gated via `authenticateToken` and `requireRole` middlewares.
* **Database Layer (`models.js`)**: Defines MongoDB collections using Mongoose:
  * `User`: Credentials, profile metadata, roles.
  * `CallRequest`: Outbound call registrations, scheduling parameters, consent tokens.
  * `Call`: Call session records, transcripts, AI summaries.
  * `CallEvent`: Direct webhook events received from Vapi.
* **Vapi Logs Sync Engine**: To prevent log fragmentation, the `GET /api/calls` endpoint executes a real-time sync loop. It polls the Vapi API, maps statuses (e.g. ended, busy, no-answer, failed) case-insensitively, and creates or updates database records automatically.

---

## 🧠 3. ML & RAG Service Architecture

The ML service is a dedicated Python FastAPI service that implements a Retrieval-Augmented Generation (RAG) system for grounding developer chatbot interactions.

### RAG Pipeline Data Flow

```mermaid
sequenceDiagram
    participant FE as Frontend Chat
    participant BE as Express Backend
    participant ML as FastAPI Service
    participant KB as knowledge.json

    FE->>BE: Send User Prompt
    BE->>ML: POST /ml/chat (prompt, level)
    ML->>KB: Load Grounding Q&As
    ML->>ML: Vectorize via TF-IDF & Compute Cosine Similarity
    ML->>ML: Retrieve Top Matched Documents (Context)
    ML->>ML: Format Prompt (Context + User Query)
    ML->>ML: Call Google Gemini Studio API
    ML-->>BE: Return Grounded Response + Sources
    BE-->>FE: Render Answer to User
```

### Key ML Components:
* **Storage**: Ingested knowledge articles are saved locally inside `knowledge.json` for rapid loading.
* **Scorer**: Uses scikit-learn's `TfidfVectorizer` and cosine similarity to find the most relevant reference files.
* **Generative Model**: Combines context with the user query, passing it to Gemini (`gemini-2.5-flash` or similar) to generate an accurate, copyable code response.
