# GradeVault

**Track your grades, know where you stand.**

[![Live Site](https://img.shields.io/badge/Live_Site-grade--vault--sigma.vercel.app-10b981?style=for-the-badge)](https://grade-vault-sigma.vercel.app)
[![Hosted on Vercel](https://img.shields.io/badge/Hosted_on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com)
[![Powered by Supabase](https://img.shields.io/badge/Powered_by-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](https://opensource.org/licenses/MIT)

## What is GradeVault?

GradeVault is a free grade tracker for college students. Add assessments, see your score vs class average, deviation, % lost/gained, per-course grade standing, semester stats, CGPA, a what-if grade simulator and a target CGPA planner. Works on any device. Built specifically with IIIT Hyderabad students in mind but usable by anyone.

## Features

* Add assessments with marks, max marks, weightage, and optional class average
* Deviation from class average per assessment
* % lost and % gained per course
* Per-course grade standing
* Semester-wise performance summary
* Grade simulator: pick hypothetical grades for ungraded courses and see the resulting CGPA
* Target CGPA planner ("What do I need?"): pick a target CGPA and the semester you want to reach it by, and see the average grade you need in the remaining ungraded courses up to then (what-if grades are counted)
* Grade points on a 10-point scale: A = 10, A- = 9, B = 8, B- = 7, C = 6, C- = 5, D = 4, F = 0
* Template-first setup: new accounts start on a welcome screen that loads your semesters from a template in about a minute
* One-click IIIT Hyderabad templates with branch codes (CSE, CSD, ECE, ECD, CND, CLD, CHD, CGD), plus M.Tech CSE, MS by Research and PhD — loads all semesters and courses with correct credits automatically
* Custom JSON template import for any other college or branch
* Settings page: change your username (this also changes the name you log in with), change your password, pick a light, dark or system theme, export your semesters and courses as a shareable template, and delete your account
* Works on phone, laptop, tablet
* Row Level Security: each user can only read and change their own data

## How to Use

1. Go to the live site and sign up — just a username and password, no email needed. **Write your password down: there is no email on the account, so a forgotten password cannot be recovered.**
2. On the welcome screen (or later from Settings → Import), pick your IIIT Hyderabad programme and branch, or import your own JSON file (anyone else).
3. All semesters and courses load automatically with correct credit values.
4. Navigate to a course and add your assessments — name, category, marks obtained, max marks, weightage, and optionally the class average.
5. Set your grade for each course once it is announced.
6. View per-course stats, semester summary, and overall CGPA on the dashboard.

## Custom Template Import

Anyone from any college can use GradeVault. You can import your own course structure using a simple JSON format:

```json
{
  "template_name": "My College — Branch Name",
  "semesters": [
    {
      "name": "Semester 1",
      "courses": [
        { "course_name": "Course Name", "course_code": "CODE101", "credits": 4 }
      ]
    }
  ]
}
```

The IIIT Hyderabad templates for all branches are in the `public/JSON` folder of the repository and can be used as a reference.

## Tech Stack

| Technology | Role |
| :--- | :--- |
| React 18 + React Router 7 | UI and client-side routing |
| Vite | Dev server and production build |
| Tailwind CSS 3 (compiled) | Styling and dark theme |
| Chart.js | Data visualisation (only the line and radar pieces are bundled) |
| Supabase | PostgreSQL database, authentication, row-level security |
| Vitest | Unit tests for the grade maths |
| Vercel | Static hosting and deployment |

## Local Development

```bash
npm install
cp .env.example .env   # optional: point at your own Supabase project
npm run dev            # http://localhost:5173
npm test               # unit tests
npm run build          # production build in dist/
```

`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configure the Supabase project. If they are not set, the app falls back to the GradeVault project values in `src/api.js`.

## How It's Deployed

Vercel builds the app with `npm run build` and serves the `dist/` folder on every push. `vercel.json` sets the SPA rewrite (so page reloads don't 404), the security headers and the Content-Security-Policy. The IIIT templates live in `public/JSON` and are served as static files. Supabase provides the database and auth; there is no server to manage.

## Data Model

* **profiles** — stores each user's username, linked to their Supabase auth account
* **semesters** — belong to a user, have a name
* **courses** — belong to a semester, store name, code, credits, and grade
* **assessments** — belong to a course, store marks, max marks, weightage, category, and class average

## Security & Privacy

* Passwords are hashed by Supabase Auth using bcrypt — nobody including the developer can read them.
* Row Level Security (RLS) is enabled on every table — users can only ever read and write their own data, enforced at the database level not just the app.
* No email address is collected — signup requires only a username and password. Because of this, **there is no password reset**: if you forget your password, the account cannot be recovered.
* The Supabase anon key in the code is safe to be public because RLS enforces all access server-side regardless of who has the key.
* RLS limits what other users can see. It does not hide data from whoever administers the Supabase project, who can see the stored data (usernames, courses, grades and marks) through the database dashboard. Don't store anything you wouldn't want the site's maintainer to see.
* Deleting your account from Settings permanently removes your account and all your data.

## Contributing

PRs are welcome! Feel free to contribute bug fixes, new branch templates for other colleges, mobile improvements, or new features. Open an issue for suggestions or feedback.

## Made by

Amey Patel — IIIT Hyderabad
