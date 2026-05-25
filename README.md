# TalentDesk Frontend

Frontend application for **TalentDesk**, a role-based hiring platform where job seekers, recruiters, and admins collaborate through hiring workflows.

This document is designed for developers, reviewers, and QA testers who need to understand the frontend quickly, run it locally, and validate major product flows.

## Table of Contents
1. [Product Overview](#product-overview)
2. [Who Uses the App](#who-uses-the-app)
3. [Core Frontend Capabilities](#core-frontend-capabilities)
4. [Tech Stack and Architecture](#tech-stack-and-architecture)
5. [Project Structure](#project-structure)
6. [Route Access Matrix](#route-access-matrix)
7. [Local Setup](#local-setup)
8. [Environment Configuration](#environment-configuration)
9. [Development Scripts](#development-scripts)
10. [Functional Walkthrough (E2E)](#functional-walkthrough-e2e)
11. [Troubleshooting Guide](#troubleshooting-guide)
12. [Security and Best Practices](#security-and-best-practices)
13. [Future Improvements](#future-improvements)

## Product Overview
TalentDesk is a role-aware job portal frontend that supports:
- Authentication and session handling
- Job discovery and application flow
- Recruiter-side job and applicant management
- Profile and resume handling
- Real-time messaging and notifications

The UI is structured around route-level workspaces and context-based session state, so each user role sees only the tools relevant to them.

## Who Uses the App

### Job Seeker
Primary actions available to candidates:
- Register, login, logout
- Create and edit profile
- Upload resume
- Browse and filter jobs
- Open detailed job pages
- Apply with resume and optional cover letter
- Track application progress/status
- Chat with recruiters
- Archive, block, unblock, or delete conversations

### Recruiter
Primary actions available to hiring teams:
- Register, login, logout
- Manage company profile
- Create, edit, draft, close, and delete job postings
- Provide required contact and address information while posting jobs
- Review applicant pipeline and candidate context
- Open candidate details (bio, skills, cover letter, resume)
- Update application status
- Message candidates

### Admin
Primary actions available to platform administrators:
- Access admin-only route space
- Open dashboard/oversight pages
- Perform administrative monitoring and control actions

## Core Frontend Capabilities

### 1) Authentication and Access Control
- Public routes are available without login
- Protected routes require an authenticated session
- Role-aware guards protect recruiter and admin route groups
- Layout/navigation adapts by role

### 2) Recruiter Job Posting Validation
When creating a job, recruiter flow enforces key required fields, including:
- Title
- Description
- Company
- Contact email
- Contact phone
- Full address
- Immediate joiner preference
- Experience and other core metadata

This keeps job records actionable and helps candidates make informed decisions before applying.

### 3) Candidate Application Flow
- Candidate opens job detail page
- Candidate submits application
- Resume can be uploaded inline
- Cover letter is optional
- Recruiter can review complete applicant context in one place

### 4) Real-Time Messaging
- Socket.IO-powered chat experience
- Online/offline presence awareness
- Conversation state controls (archive/unarchive)
- Safety controls (block/unblock)
- Permanent delete support for conversations

### 5) Profile and Resume Management
- Editable profile sections for candidate identity and experience
- Summary/read mode and edit mode patterns
- Resume upload/update support
- Save and delete actions for profile data

## Tech Stack and Architecture

### Stack
- React 18
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Socket.IO Client

### Architectural Layers
- `src/context/AuthContext.tsx`
  - Session lifecycle
  - User/profile state
  - Auth-related actions
- `src/lib/api.ts`
  - Shared request utility for backend communication
  - Centralized API base usage and request formatting
- `src/lib/mappers.ts`
  - Mapping backend payloads into frontend-friendly models
- `src/pages/*`
  - Route-based feature pages
- `src/components/Layout.tsx`
  - App shell and role-driven navigation

## Project Structure
```txt
project/
  src/
    components/
    context/
    lib/
    pages/
    App.tsx
  .env.example
  package.json
```

## Route Access Matrix

### Public Routes
- `/login`
- `/signup`

### Protected Routes (All Authenticated Users)
- `/dashboard`
- `/jobs`
- `/jobs/:id`
- `/applications`
- `/messages`
- `/notifications`
- `/profile`

### Recruiter Routes
- `/my-jobs`
- `/post-job`
- `/applicants`
- `/company`
- `/analytics`

### Admin Routes
- `/admin/*`

## Local Setup

### 1) Install dependencies
```bash
npm install
```

### 2) Create local environment file
```bash
cp .env.example .env
```

### 3) Configure environment variables
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4) Start development server
```bash
npm run dev
```

Frontend runs at:
- `http://localhost:5173`

## Environment Configuration

### Required Variable
- `VITE_API_BASE_URL`
  - Points frontend requests to backend API base path
  - Example: `http://localhost:5000/api`

### Notes
- Keep different values for local, staging, and production
- Do not hardcode API URLs in components
- Prefer reading all endpoint roots from env-based config

## Development Scripts

```bash
npm run dev        # start local dev server
npm run build      # production build
npm run preview    # preview built app
npm run lint       # lint checks
npm run typecheck  # TypeScript validation
```

## Functional Walkthrough (E2E)
Use this flow for HR demos, reviewer validation, or QA smoke testing.

1. Recruiter signs up and logs in.
2. Recruiter saves company profile.
3. Recruiter posts a job with all mandatory contact fields and immediate-joiner option.
4. Job seeker signs up and logs in.
5. Job seeker updates profile and uploads resume.
6. Job seeker applies to the recruiter’s job.
7. Recruiter opens Applicants and verifies candidate profile, cover letter, and resume access.
8. Recruiter updates application status.
9. Recruiter and job seeker test messaging, plus block/archive/unarchive/delete conversation behavior.

## Troubleshooting Guide

### API requests failing
- Confirm backend service is running
- Verify `VITE_API_BASE_URL` in `.env`
- Check browser network tab for status codes and endpoint paths

### Real-time chat not updating
- Confirm backend socket server is running
- Check socket namespace/path alignment between frontend and backend
- Verify auth/session token is valid during socket connection

### Resume upload issues
- Verify authenticated state at upload time
- Confirm backend upload directory and permissions
- Check file size/type constraints in frontend and backend

### Route access issues
- Verify logged-in user role payload
- Confirm route guards are role-aware and session is initialized before redirect logic

## Security and Best Practices
- Never commit `.env` files
- Never expose backend secrets in frontend code
- Use least-privilege route access by role
- Validate required recruiter posting fields before submission
- Prefer environment-specific API configs for non-local deployments

## Future Improvements
- Add route-level loading and error boundary patterns for better resilience
- Add integration tests for role-based route guards and apply flow
- Add centralized form validation schema for consistency across pages
- Add user-facing audit trail/history for key actions (apply, status updates, messaging events)

---
If you are onboarding a new contributor, ask them to run the E2E walkthrough above after setup. It is the fastest way to validate that auth, jobs, applications, profile, and messaging are all wired correctly.
