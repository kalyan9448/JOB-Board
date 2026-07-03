/**
 * Firestore Collection Structure:
 * 
 * 1. users: (Collection)
 *    - Document ID: Firebase Auth UID (string)
 *    - Fields:
 *      - email: string
 *      - name: string
 *      - role: 'recruiter' | 'seeker'
 *      - avatarUrl?: string
 *      - createdAt: Date/Timestamp
 *      - skills?: string[] (seeker only)
 *      - resumeUrl?: string (seeker only)
 *      - bio?: string (seeker only)
 *      - links?: { portfolio?: string; linkedin?: string; github?: string; } (seeker only)
 * 
 * 2. jobs: (Collection)
 *    - Document ID: Auto-generated string
 *    - Fields:
 *      - recruiterId: string (references users.id)
 *      - title: string
 *      - description: string
 *      - company: string
 *      - location: string
 *      - employmentType: 'full-time' | 'part-time' | 'contract' | 'internship'
 *      - workMode: 'remote' | 'hybrid' | 'onsite'
 *      - salaryMin: number
 *      - salaryMax: number
 *      - currency: string
 *      - tags: string[]
 *      - status: 'open' | 'closed'
 *      - deadline: Date/Timestamp
 *      - createdAt: Date/Timestamp
 *      - updatedAt: Date/Timestamp
 *    - Compound Indexes needed:
 *      - query: jobs by status + workMode + createdAt desc (Index: status ASC, workMode ASC, createdAt DESC)
 *      - query: jobs by status + employmentType + createdAt desc (Index: status ASC, employmentType ASC, createdAt DESC)
 *      - query: jobs by recruiterId + createdAt desc (Index: recruiterId ASC, createdAt DESC)
 * 
 * 3. applications: (Collection)
 *    - Document ID: Auto-generated string
 *    - Fields:
 *      - jobId: string (references jobs.id)
 *      - seekerId: string (references users.id)
 *      - recruiterId: string (references users.id)
 *      - status: 'applied' | 'shortlisted' | 'interview' | 'rejected' | 'hired'
 *      - coverNote?: string
 *      - resumeUrl: string
 *      - appliedAt: Date/Timestamp
 *      - updatedAt: Date/Timestamp
 *    - Compound Indexes needed:
 *      - query: applications by jobId + status + appliedAt desc (Index: jobId ASC, status ASC, appliedAt DESC)
 *      - query: applications by seekerId + appliedAt desc (Index: seekerId ASC, appliedAt DESC)
 *      - query: applications by recruiterId + status + appliedAt desc (Index: recruiterId ASC, status ASC, appliedAt DESC)
 * 
 * 4. savedJobs: (Collection)
 *    - Document ID: Auto-generated string
 *    - Fields:
 *      - seekerId: string (references users.id)
 *      - jobId: string (references jobs.id)
 *      - savedAt: Date/Timestamp
 *    - Compound Indexes needed:
 *      - query: savedJobs by seekerId + savedAt desc (Index: seekerId ASC, savedAt DESC)
 *      - query: savedJobs by seekerId + jobId (unique check / lookup) (Index: seekerId ASC, jobId ASC)
 */

export interface UserLinks {
  portfolio?: string;
  linkedin?: string;
  github?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'recruiter' | 'seeker';
  avatarUrl?: string;
  createdAt: any; // Firestore Timestamp or Date
  // Seeker-only fields
  skills?: string[];
  resumeUrl?: string;
  bio?: string;
  links?: UserLinks;
}

export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';
export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type JobStatus = 'open' | 'closed';

export interface Job {
  id: string;
  recruiterId: string;
  title: string;
  description: string;
  company: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  tags: string[];
  status: JobStatus;
  deadline: any; // Firestore Timestamp or Date
  createdAt: any; // Firestore Timestamp or Date
  updatedAt: any; // Firestore Timestamp or Date
}

export type ApplicationStatus = 'applied' | 'shortlisted' | 'interview' | 'rejected' | 'hired';

export interface Application {
  id: string;
  jobId: string;
  seekerId: string;
  recruiterId: string;
  status: ApplicationStatus;
  coverNote?: string;
  resumeUrl: string;
  appliedAt: any; // Firestore Timestamp or Date
  updatedAt: any; // Firestore Timestamp or Date
}

export interface SavedJob {
  id: string;
  seekerId: string;
  jobId: string;
  savedAt: any; // Firestore Timestamp or Date
}
