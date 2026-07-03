# CareerHub — Premium Job Board

CareerHub is a premium, modern, and high-performance job board application built to streamline the hiring pipeline. It connects active job seekers with recruiters through role-tailored dashboards. Seekers can search, filter, and apply for opportunities with instant resume uploads, while recruiters can manage listings and screen candidates using an interactive Kanban board. The platform is built with a focus on polished UI, responsive design, and seamless real-time data persistence.

---

## Features

### For Recruiters
*   **Job Management Dashboard:** Create, edit, and close job postings. Tracks live candidate counts for each position.
*   **Kanban Applicant Board:** Drag-and-drop or click-to-transition applicant status through columns: *Applied → Shortlisted → Interviewing → Hired*. Includes confirmation safeguards for rejection.
*   **Resume Screening:** One-click preview of candidate resumes directly from application cards.

### For Job Seekers
*   **Job Feed & Filters:** Search by title or company, filter by work mode (onsite, remote, hybrid) and employment type (full-time, part-time, contract, internship), with URL parameters synced.
*   **Personal Application Tracker:** Follow status updates with a colored horizontal progress timeline stepper showing stages of the application.
*   **One-Click Application:** Re-use profile resumes for fast submissions or upload custom PDF resumes (validated size < 5MB).
*   **Bookmark Listings:** Save opportunities to apply later.
*   **Interactive Profile:** Manage professional details, skills (add/remove tags), social profiles, and default resume PDF.

---

## Tech Stack

| Technology | Rationale |
| :--- | :--- |
| **Next.js 14 (App Router)** | Used for robust routing, file-system structure, static rendering options, and server optimizations. |
| **TypeScript** | Enforces static type safety across data schemas and component interfaces. |
| **Tailwind CSS** | Used for rapid, custom utility styling, keeping CSS bundles minimal and responsive. |
| **shadcn/ui (Slate Theme)** | Built on Radix UI primitives for accessible, beautiful, and consistent UI components. |
| **Zustand** | Lightweight, high-performance client state management for active user sessions. |
| **Firebase Auth & Firestore** | Provides secure user authentication and document persistence for real-time dashboard sync. |
| **Firebase Storage** | Highly scalable cloud storage for candidate PDF resumes. |
| **Lucide Icons** | Beautiful, modern icon library. |

---

## Architecture & Database Schema

```
[users] (Collection)
 └── {userId} (Document)
      ├── name: string
      ├── email: string
      ├── role: 'recruiter' | 'seeker'
      ├── bio?: string
      ├── skills?: string[]
      ├── resumeUrl?: string
      ├── links?: { portfolio?, linkedin?, github? }
      └── createdAt: Timestamp

[jobs] (Collection)
 └── {jobId} (Document)
      ├── title: string
      ├── company: string
      ├── location: string
      ├── workMode: 'onsite' | 'remote' | 'hybrid'
      ├── employmentType: 'full-time' | 'part-time' | 'contract' | 'internship'
      ├── salaryMin: number
      ├── salaryMax: number
      ├── currency: string
      ├── description: string
      ├── tags: string[]
      ├── recruiterId: string (users.userId)
      ├── status: 'open' | 'closed'
      ├── deadline: Timestamp
      └── createdAt: Timestamp

[applications] (Collection)
 └── {applicationId} (Document)
      ├── jobId: string (jobs.jobId)
      ├── seekerId: string (users.userId)
      ├── recruiterId: string (users.userId)
      ├── status: 'applied' | 'shortlisted' | 'interview' | 'hired' | 'rejected'
      ├── coverNote?: string
      ├── resumeUrl: string
      ├── appliedAt: Timestamp
      └── updatedAt: Timestamp

[savedJobs] (Collection)
 └── {savedJobId} (Document)
      ├── jobId: string (jobs.jobId)
      ├── seekerId: string (users.userId)
      └── savedAt: Timestamp
```

### Role-Based Routing
Access is guarded on the client via route groups and custom hooks:
*   **Seeker Guard:** Wrapping seeker paths under `(seeker)` to ensure logged-in users have `role === 'seeker'`. Unauthorized roles are redirected.
*   **Recruiter Guard:** Wrapping recruiter paths under `(recruiter)` to ensure logged-in users have `role === 'recruiter'`.
*   **Auth Guard:** Restricts unauthenticated access to dashboards and user profile paths.

---

## Environment Variables

| Variable | Description | Required |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Client API key. | Yes |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Authentication domain. | Yes |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firestore Project Identifier. | Yes |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Cloud Storage Bucket reference. | Yes |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | FCM Messaging Sender ID. | Yes |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase Web App Identifier. | Yes |

---

## Local Setup

1.  **Clone the Repository:**
    ```bash
    git clone https://github.com/your-username/JOB-Board.git
    cd JOB-Board
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Configure Environment Variables:**
    *   Duplicate `.env.local.example` and rename to `.env.local`.
    *   Fill in your active Firebase API and App credentials.

4.  **Launch Dev Server:**
    ```bash
    npm run dev
    ```
    Open `http://localhost:3000` to interact with the application.

5.  **Build Verification:**
    Verify compilation and bundling:
    ```bash
    npm run build
    ```

---

## CI / CD Pipeline

The repository includes a GitHub Actions CI workflow triggered on pushes to the `main` branch:
1.  **Lint Check:** Runs `next lint` to verify coding standards.
2.  **Type Check:** Compiles code via `tsc --noEmit` to ensure type-soundness.
3.  **Build Verification:** Runs `next build` with dummy configuration placeholders to confirm correct module resolution.
4.  **Automatic Vercel Deployment:** Triggers production build and deploys changes to Vercel on successful checks.

---

## Screenshots

*(Placeholders: Add screenshots of Recruiter Kanban and Seeker Browse Feed below)*
*   `[Desktop Seeker Search Feed]`
*   `[Recruiter Applicants Kanban Board]`
*   `[Seeker Progress Tracker Stepper]`

---

## Known Limitations & Next Steps
*   **No Email Notifications:** Status updates (e.g. shortlisted or interview scheduled) do not trigger automatic email notifications to candidates.
*   **No Client-Side Pagination:** Job lists and applicant tracking assume small/medium volumes; large tables will require infinite scrolling or pagination.
*   **No Admin Moderation:** Jobs are immediately active without an admin review queue.
*   **Manual Interview Scheduling:** The "Interview" column updates candidate status, but doesn't coordinate dates or calendars (e.g. Google Calendar integration).
