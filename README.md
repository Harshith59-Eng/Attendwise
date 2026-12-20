# AttendWise – Smart Attendance Manager

A modern, responsive student attendance management web application built for **Problem Statement #31: Attendance Margin Calculator**. Track subject-wise attendance, see how many classes you can safely miss without dropping below your target (75%, 80%, 85%, or custom), and calculate exactly how many consecutive classes you need to attend to recover.

## Features

- **Dashboard**: Real-time KPI summary cards (Total Classes, Classes Attended, Overall Attendance, Safe Margin / Classes to Recover), smart alert banner, and subject cards with visual progress bars and target threshold markers.
- **Subject Management**: Full CRUD (add, edit, delete with confirmation), search, status filters, sorting, quick `+Present` / `+Absent` logging with Undo toast, and inline validation.
- **Attendance Margin Calculator**: Switch between any tracked subject, overall total, or custom numbers. Supports 75%, 80%, 85%, and custom percentage targets (1%–100%), step-by-step mathematical formula explanations, an interactive What-If Simulator, and a side-by-side target comparison table.
- **Analytics & Insights**: Interactive Recharts visualizations — subject-wise attendance bar chart with target reference line, status distribution donut chart, attended vs. missed stacked bar chart, and a risk-sorted subject health table.
- **Smart Alerts**: Prioritized Critical, Warning, On-Edge (0 buffer), and Target Achieved cards with concrete recommendations.
- **Data Persistence**: Automatic LocalStorage saving across refreshes, JSON backup export, sample subject loader, and a Reset All Data option with confirmation dialog.
- **Responsive Design**: Dark navy theme with blue/purple accents, desktop sidebar navigation, mobile slide-over drawer, and bottom tab bar.

## Attendance Formulas

For attended classes $A$, total classes conducted $T$, and target percentage $p$ ($0 < p \le 100$):

- **Current Attendance**: $(A / T) \times 100\%$ (handled safely when $T = 0$)
- **Maximum Safe Misses** (when meeting target):
  $$m = \left\lfloor \frac{100A - pT}{p} \right\rfloor$$
- **Consecutive Classes Needed** (when below target, $p < 100$):
  $$k = \left\lceil \frac{pT - 100A}{100 - p} \right\rceil$$
- If $p = 100\%$ and at least one class has been missed ($A < T$), the calculator explains that 100% is mathematically unreachable by attending future classes.

## Tech Stack

- **React 18** + **Vite 6**
- **JavaScript (ES Modules)**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Recharts** for interactive charts
- **Lucide React** for icons
- **Browser LocalStorage** for persistent client-side storage

## Project Structure

```text
attendwise/
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── data/
    │   └── sampleSubjects.js
    ├── utils/
    │   ├── attendance.js
    │   └── storage.js
    ├── components/
    │   ├── ConfirmDialog.jsx
    │   ├── EmptyState.jsx
    │   ├── ProgressBar.jsx
    │   ├── Sidebar.jsx
    │   ├── StatusBadge.jsx
    │   ├── SubjectCard.jsx
    │   ├── SubjectModal.jsx
    │   ├── TargetSelector.jsx
    │   └── Toast.jsx
    └── pages/
        ├── Dashboard.jsx
        ├── Subjects.jsx
        ├── Calculator.jsx
        ├── Analytics.jsx
        └── Alerts.jsx
```

## Getting Started

### Prerequisites

- Node.js 18 or later
- npm (included with Node.js)

### Installation

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Environment Configuration

No environment variables, API keys, or backend services are required — AttendWise runs entirely in the browser using LocalStorage.
