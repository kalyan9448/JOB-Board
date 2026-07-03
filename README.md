# CareerHub — Job Board Platform

> A modern, full-stack job board connecting talented job seekers with top recruiters. Built with Next.js 14, Supabase, and Tailwind CSS.

🌐 **Live Site:** [job-board-eight-nu.vercel.app](https://job-board-eight-nu.vercel.app)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Schema](#database-schema)
- [Authentication](#authentication)
- [Deployment](#deployment)
- [CI/CD Pipeline](#cicd-pipeline)

---

## Overview

**CareerHub** is a dual-role job board platform designed for two types of users:

- **Job Seekers** — Browse open positions, apply with a resume, save jobs for later, and manage a professional profile.
- **Recruiters** — Post job listings, review incoming applications, and manage their company's talent pipeline.

The platform uses **Supabase** for authentication, a PostgreSQL database, and file storage (for resume uploads). The frontend is a **Next.js 14** App Router application styled with **Tailwind CSS** and **shadcn/ui** components.

---

## Features

### 👤 For Job Seekers
| Feature | Description |
|---|---|
| Browse Jobs | Search and filter open job listings by title, location, job type, and salary |
| Save Jobs | Bookmark jobs to a personal saved list for later review |
| Apply to Jobs | Submit a one-click application (resume pulled from profile) |
| Track Applications | View the status of all submitted applications in real time |
| Profile Management | Manage bio, skills, portfolio links (LinkedIn, GitHub, Website), and upload a PDF resume |

### 🏢 For Recruiters
| Feature | Description |
|---|---|
| Post Jobs | Create and publish new job listings with title, description, salary, location, and type |
| Manage Listings | Edit or delete existing job posts from the recruiter dashboard |
| Review Applications | See all applicants for each job posting with their resume and profile links |

### 🔒 Authentication
- Email/Password sign-up and login via **Supabase Auth**
- Role-based access control: users are assigned either a `seeker` or `recruiter` role at sign-up
- Protected routes — users are redirected if they access the wrong role's pages

### 🎨 UI/UX
- Animated interactive particle background with mouse-repellent dot effects
- Dark/Light mode toggle powered by `next-themes`
- Responsive design for desktop and mobile
- Toast notifications for all user actions

---

## Tech Stack

| Category | Technology |
|---|---|
| **Framework** | [Next.js 14](https://nextjs.org/) (App Router) |
| **Language** | TypeScript |
| **Styling** | [Tailwind CSS v3](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) |
| **Backend / Database** | [Supabase](https://supabase.com/) (PostgreSQL) |
| **Authentication** | Supabase Auth (Email/Password) |
| **File Storage** | Supabase Storage (PDF Resume uploads) |
| **State Management** | [Zustand](https://zustand-demo.pmnd.rs/) |
| **Form Handling** | React Hook Form + Zod |
| **Notifications** | [Sonner](https://sonner.emilkowal.ski/) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Deployment** | [Vercel](https://vercel.com/) |
| **CI/CD** | GitHub Actions |

---

## Project Structure

```
JOB-Board/
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI pipeline
├── app/
│   ├── (auth)/
│   │   ├── login/              # Login page
│   │   └── signup/             # Sign-up page (with role selection)
│   ├── (seeker)/
│   │   ├── jobs/               # Browse & filter jobs
│   │   │   └── [id]/           # Individual job detail & apply page
│   │   ├── applications/       # Track submitted applications
│   │   └── profile/            # Seeker profile editor
│   ├── (recruiter)/
│   │   ├── dashboard/          # Recruiter dashboard
│   │   └── jobs/               # Manage job postings
│   │       └── [id]/           # Edit individual job posting
│   ├── layout.tsx              # Root layout (providers, fonts)
│   └── page.tsx                # Public landing page
├── components/
│   └── ui/                     # shadcn/ui + custom components
│       ├── card.tsx
│       ├── button.tsx
│       ├── input.tsx
│       ├── textarea.tsx
│       └── particle-background.tsx  # Animated canvas background
├── hooks/
│   └── useAuth.ts              # Auth hook (reads from Zustand store)
├── lib/
│   ├── supabase.ts             # Supabase client initialization
│   └── utils.ts                # Utility functions (cn, etc.)
├── types/
│   └── index.ts                # Shared TypeScript type definitions
├── .env.local                  # Local environment variables (gitignored)
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v20 or later
- [npm](https://www.npmjs.com/) v9 or later
- A [Supabase](https://supabase.com/) account and project

### 1. Clone the repository
```bash
git clone https://github.com/kalyan9448/JOB-Board.git
cd JOB-Board
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables
Copy the example file and fill in your Supabase credentials:
```bash
cp .env.local.example .env.local
```
Then edit `.env.local` with your values (see Environment Variables below).

### 4. Set up the database
Go to your Supabase dashboard → **SQL Editor** and run the migration SQL to create the required tables, triggers, and RLS policies. Also create the `resumes` storage bucket:
```sql
-- Create resumes storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', true);
```

### 5. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

Create a `.env.local` file in the project root with the following variables:

```env
# Supabase Config
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Never commit `.env.local` to version control.** It is already listed in `.gitignore`.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your project's Supabase API URL (found in Project Settings → API) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your project's public anonymous key (found in Project Settings → API) |

---

## Database Schema

The application uses the following tables in the Supabase `public` schema:

### `users`
Stores public profile data for all users (synced from `auth.users` via trigger).

| Column | Type | Description |
|---|---|---|
| `id` | `uuid` (PK) | Matches `auth.users.id` |
| `email` | `text` | User's email address |
| `name` | `text` | Display name |
| `role` | `text` | `'seeker'` or `'recruiter'` |
| `bio` | `text` | Professional bio (seekers) |
| `skills` | `text[]` | Array of skills (seekers) |
| `resume_url` | `text` | URL to uploaded PDF resume |
| `portfolio_url` | `text` | Portfolio website URL |
| `linkedin_url` | `text` | LinkedIn profile URL |
| `github_url` | `text` | GitHub profile URL |
| `created_at` | `timestamptz` | Account creation timestamp |

### `jobs`
All job listings posted by recruiters.

| Column | Type | Description |
|---|---|---|
| `id` | `uuid` (PK) | Job listing ID |
| `recruiter_id` | `uuid` (FK → users) | The recruiter who posted it |
| `title` | `text` | Job title |
| `company` | `text` | Company name |
| `description` | `text` | Full job description |
| `location` | `text` | Job location |
| `type` | `text` | `'Full-time'`, `'Part-time'`, `'Contract'`, `'Remote'` |
| `salary_min` | `integer` | Minimum salary (annual) |
| `salary_max` | `integer` | Maximum salary (annual) |
| `created_at` | `timestamptz` | Posting timestamp |

### `applications`
Tracks job applications submitted by seekers.

| Column | Type | Description |
|---|---|---|
| `id` | `uuid` (PK) | Application ID |
| `job_id` | `uuid` (FK → jobs) | The job applied to |
| `seeker_id` | `uuid` (FK → users) | The applicant |
| `status` | `text` | `'pending'`, `'reviewed'`, `'accepted'`, `'rejected'` |
| `created_at` | `timestamptz` | Application timestamp |

### `saved_jobs`
Bookmarked jobs for job seekers.

| Column | Type | Description |
|---|---|---|
| `id` | `uuid` (PK) | Record ID |
| `user_id` | `uuid` (FK → users) | The seeker |
| `job_id` | `uuid` (FK → jobs) | The saved job |
| `created_at` | `timestamptz` | Saved timestamp |

---

## Authentication

Authentication is handled entirely by **Supabase Auth**.

- On sign-up, users select their role (`seeker` or `recruiter`).
- A PostgreSQL trigger (`handle_new_user`) automatically creates a row in the `public.users` table with the chosen role when a new `auth.users` entry is created.
- The `AuthProvider` component listens to `onAuthStateChange` events to keep the client-side session in sync.
- **Row Level Security (RLS)** policies are enabled on all tables to ensure users can only read/write data they are authorized for.

---

## Deployment

The application is deployed on **Vercel** with automatic Continuous Deployment from the `main` branch on GitHub.

### Manual Deployment (Vercel CLI)
```bash
npx vercel --prod
```

### Environment Variables on Vercel
Add the following in **Vercel Dashboard → Project → Settings → Environment Variables**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## CI/CD Pipeline

A **GitHub Actions** CI pipeline (`.github/workflows/ci.yml`) runs on every push and pull request to `main`. It performs:

1. ✅ **Dependency Installation** — `npm ci`
2. ✅ **Type Check** — `npx tsc --noEmit`
3. ✅ **Linting** — `npm run lint`
4. ✅ **Production Build** — `npm run build`

**Continuous Deployment** is handled natively by Vercel — every successful push to `main` triggers an automatic production deployment.

---

## License

This project is private and proprietary to **BristleTech**.

---

*Built with love by the BristleTech team.*
