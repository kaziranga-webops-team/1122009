# Kaziranga House

The website and member portal of **Kaziranga House**, a student house of the IIT Madras BS degree.

- **Public website**: home, communities, council, meetups, events, Kaziranga Tak, Study zone, IITM corner.
- **Member portal** (`/dashboard`, `/admin`, `/super-admin`): members register for events and track their tickets; organisers run events; super admins manage people and edit the public site.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, framer-motion, Lenis.
Data: Firebase (sign-in, members, events, registrations), Supabase (public website content), Cloudinary (images), Google Sheets through Apps Script (house allocation and the community heads' workspace).

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev                  # http://localhost:3000
```

No credentials yet? Set `NEXT_PUBLIC_USE_MOCK_FIREBASE=true` in `.env.local`: the portal signs you in as a demo user with test data kept in your browser.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build (the strictest compile check) |
| `npm run typecheck` | TypeScript check |
| `npm run firebase:deploy-rules` | Deploy Firestore rules and indexes |
| `npm run geo:build` | Rebuild the India map shapes in `public/geo/` |
| `npm run check:permissions` | Check the role permission table |

## More

`AGENTS.md` is the full guide: folder map, data sources, design rules and conventions. Read it before changing anything.
