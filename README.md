# MockMate Pro — Complete Premium Frontend Prototype

MockMate Pro is an award-winning, AI-powered interview preparation platform designed specifically for college students preparing for technical, HR, behavioral, and system design interviews at premier technology firms (Google, Microsoft, Amazon, Atlassian, Uber, Adobe, Goldman Sachs).

This prototype represents the **final proposed product experience**, built to be demonstrated to college subject teachers and evaluators without requiring a production backend, Firebase, or external databases.

---

## 🌟 Key Product Highlights & Visual Architecture

### 1. AI Video Interview Room (`/video-interview`) — **Highest Priority Module**
- **Dynamic AI Interviewer Orb**: Multi-layered SVG + CSS radial particle engine representing 5 interviewer emotional states:
  - **Listening**: Soft rhythmic pulse with glowing emerald aura and expanding sound wave rings.
  - **Thinking**: Rotating gradient light halo with processing indicator.
  - **Speaking**: Harmonic audio equalizer bars and expanding voice waves.
  - **Idle**: Serene, breathing emerald core.
  - **Error**: High-visibility reconnection alert.
- **Webcam Feed & Hardware Interaction**:
  - Direct integration with browser `navigator.mediaDevices.getUserMedia`.
  - Live microphone amplitude visualizer driven by the Web Audio API (`AudioContext` & `AnalyserNode`).
  - Graceful interactive fallback avatar with animated audio ripple if camera is unavailable or permission is withheld.
  - Candidate identity badge, elapsed timer, and live recording indicator (`● REC`).
- **Real-Time Question & Response Panel**:
  - Live Speech-to-Text transcription via browser Web Speech API (with fallback simulation).
  - Countdown timer with threshold-based color warnings.
  - Question stepper, difficulty indicators, skip controls, and instant evaluation handoff.

### 2. Comprehensive AI Answer Evaluation (`/evaluation/[id]`)
- **Overall Score Ring**: Calibrated percentile scoring based on answer depth.
- **Multi-Dimensional Competency Breakdown**:
  - Relevance (92%)
  - Technical Accuracy (90%)
  - Clarity of Thought (88%)
  - Communication Pacing (86%)
  - Answer Structure (STAR framework adherence) (89%)
- **Detailed Diagnostic Feedback**:
  - Key strengths identified by the AI.
  - Specific areas to refine and edge-case reminders.
  - High-impact model answer for candidate study.

### 3. Student Dashboard (`/dashboard`)
- Personalized welcome banner with 4-day active preparation streak.
- 4 real-time KPI cards: Completed Interviews, Questions Practiced, Average Score, and Streak Days.
- Interactive daily checklist: Toggle tasks directly on the dashboard to update roadmap progress.
- Weekly performance trajectory chart powered by **Recharts**.
- Quick action shortcuts to launch video mock sessions, question generation, and roadmaps.

### 4. AI Question Synthesis Engine (`/question-generator`)
- Multi-parameter synthesis: Company, Job Role, Round, Skill, Difficulty, Question Count, and Experience Level.
- Realistic local generation with realistic variations and model answers.
- Optional Google Gemini API key field (with clear badge distinguishing simulated demo from live Gemini responses).
- Direct actions: "Save to Question Bank", "Add to Preparation Plan", or "Start Interview with Selected Questions".

### 5. Structured Preparation Roadmaps (`/preparation-plans`)
- 7, 15, 30, 45-day, or custom duration sprint roadmaps.
- Daily syllabus breakdown across Technical, Coding, Behavioral, Revision, and Mock Interview milestones.
- Task completion checkboxes, skip buttons, and progress percentages that persist across browser refreshes via localStorage.

### 6. Career Exploration & Catalog
- **Companies (`/companies`)**: Employer directory with hiring stages, culture notes, logo badges, bookmarking, and company-specific interview rounds.
- **Job Roles (`/job-roles`)**: Catalog with prerequisites, difficulty badges, salary ranges, and 1-click "Practice for this Role" action.

### 7. Resume Vault (`/resume`)
- Drag-and-drop file upload interface (PDF / DOCX).
- Skill tag extraction and document preview modal.
- Primary resume selection, document renaming, and simulated downloads.

### 8. Analytics & Diagnostic Intelligence (`/analytics`)
- Recharts visualizations: Monthly score growth bars, multi-axis competency radar chart, and skill-by-skill progress meters.
- Actionable diagnostic recommendations.

### 9. Student Profile & Settings
- **Profile (`/profile`)**: Academic details (NIT Surathkal, 8.82 CGPA), technical skills, projects, and career preferences with full localStorage persistence.
- **Settings (`/settings`)**: AI interviewer strictness tuning, voice speed adjustment, and 1-click "Reset Prototype Data".

---

## 🛠️ Technology Stack

- **Framework**: Next.js 16 (App Router)
- **Library**: React 19, TypeScript
- **Styling**: Tailwind CSS v4 (Custom clean sage / emerald light palette)
- **Icons**: Lucide React
- **Data Visualizations**: Recharts
- **Storage & State**: React Hooks + Centralized Browser LocalStorage Layer

---

## 🚀 Running the Application

### Development Mode:
```bash
npm run dev --port 3001
```
Open [http://localhost:3001](http://localhost:3001) in your browser.

### Production Build & Serve:
```bash
npm run build
npm run start --port 3001
```

---

## 👥 Demo Evaluator Access

When presenting to subject teachers or evaluators:
1. Open [http://localhost:3001/](http://localhost:3001/)
2. Click **"Open Evaluator Demo"** (or use the **"1-Click Demo Account Login"** on `/login`).
3. You will be instantly logged in as **Arjun Sharma**, preloaded with 8 mock interviews, 4-day streak, active 15-day Google SDE-1 roadmap, and completed AI evaluation reports.
