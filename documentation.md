# FlowMind AI Project Documentation

## Overview
FlowMind AI is a web application for turning natural-language prompts into visual architecture or process diagrams. Users can describe a system, workflow, or business process, generate a diagram on a canvas, refine it interactively, and save or reload it later.

The project is split into a React-based frontend and a FastAPI-based backend. The backend acts as the AI orchestration layer, while the frontend provides the interactive diagram editor.

## Core Purpose
The app helps users:
- generate diagrams from text prompts
- upload files or images as additional context
- edit and rearrange nodes and edges visually
- apply different layouts to improve readability
- explain or iterate on an existing diagram
- save diagrams to a database

## Main Tech Stack
- Frontend: React, TypeScript, Vite, Tailwind CSS, React Flow, Framer Motion
- Backend: Python, FastAPI, Uvicorn
- AI integration: OpenAI-compatible APIs or Groq via HTTP requests
- Data storage: PostgreSQL with JSONB for diagrams and settings
- Additional capabilities: speech input, file/image upload, export-style UI interactions

## High-Level Architecture
The application follows a simple client-server architecture:

1. The frontend renders the canvas and UI.
2. The user enters a prompt or uploads supporting files.
3. The frontend sends the request to the backend API.
4. The backend calls the configured AI provider, parses the response, and converts it into structured diagram data.
5. The backend applies layout and edge-cleanup logic.
6. The frontend renders the diagram in the canvas and allows manual editing.
7. Diagrams can be saved and later loaded from the database.

## End-to-End Working Process
### 1. User interaction
The main experience starts from the canvas page in [frontend/src/pages/CanvasPage.tsx](frontend/src/pages/CanvasPage.tsx). The user can:
- generate a new diagram
- modify an existing one
- apply a layout
- explain the current structure
- save or load diagrams

### 2. Prompt generation
The AI generator modal in [frontend/src/components/AIGeneratorModal.tsx](frontend/src/components/AIGeneratorModal.tsx) collects the prompt, optional files, and previous history. It sends the combined input to the backend.

### 3. Backend request handling
The API entry point in [backend/main.py](backend/main.py) mounts the app routes under /api. The main route logic lives in [backend/app/routes.py](backend/app/routes.py).

The key request flows are:
- /api/execute: generates a new diagram from a prompt
- /api/apply-layout: repositions an existing diagram
- /api/explain: generates a natural-language explanation
- /api/iterate: updates or extends an existing diagram
- /api/diagrams/save and /api/diagrams: persist and retrieve diagrams

### 4. AI processing and diagram normalization
The backend AI layer in [backend/app/ai_service.py](backend/app/ai_service.py) handles:
- prompt cleanup and model instruction building
- request formatting for the AI provider
- parsing and repairing AI-generated JSON
- normalizing node types and edges
- filtering weak or duplicate nodes
- building a more readable hierarchy for the final diagram

### 5. Layout and rendering
The layout logic in [backend/app/layout_engine.py](backend/app/layout_engine.py) and the frontend canvas work together to place nodes in a readable structure. The frontend uses React Flow for interactive rendering, node editing, and edge display.

### 6. Persistence
If PostgreSQL is available, diagrams and settings are stored through [backend/app/db.py](backend/app/db.py). If the database is unavailable, the app gracefully falls back to a non-persistent mode.

## Important Backend Modules
- [backend/app/routes.py](backend/app/routes.py): API endpoints for generation, explanation, iteration, layout, and persistence
- [backend/app/ai_service.py](backend/app/ai_service.py): AI request handling, JSON repair, and diagram normalization
- [backend/app/ai_config_service.py](backend/app/ai_config_service.py): AI provider configuration and API key handling
- [backend/app/db.py](backend/app/db.py): database initialization and diagram persistence
- [backend/app/layout_engine.py](backend/app/layout_engine.py): layout decision and placement logic

## Important Frontend Modules
- [frontend/src/pages/CanvasPage.tsx](frontend/src/pages/CanvasPage.tsx): main interactive editor and application workflow
- [frontend/src/services/aiService.ts](frontend/src/services/aiService.ts): frontend API calls to the backend
- [frontend/src/components/AIGeneratorModal.tsx](frontend/src/components/AIGeneratorModal.tsx): prompt input and file upload experience
- [frontend/src/main.tsx](frontend/src/main.tsx): application bootstrap

## Running the Project
### Backend
From the backend folder:
- install dependencies: `pip install -r requirements.txt`
- start the server: `python -m uvicorn main:app --reload --host 0.0.0.0 --port 5000`

### Frontend
From the frontend folder:
- install dependencies: `npm install`
- start the dev server: `npm run dev`

## Notes
- The project is designed to work with multiple AI providers, but it relies on valid provider configuration.
- Diagram generation is heavily dependent on the quality of the prompt and the AI response.
- PostgreSQL is optional for core functionality, but it enables saving and loading diagrams reliably.

## Summary
In short, FlowMind AI is a prompt-driven diagram generation platform: the frontend collects user intent, the backend orchestrates AI generation and layout, and the result is rendered as an editable flowchart-style diagram.
