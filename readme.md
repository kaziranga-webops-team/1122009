# Kaziranga House

The website and member portal of **Kaziranga House**, a student house of the IIT Madras BS degree.

- **Public website**: home, communities, council, meetups, events, Kaziranga Tak, Study zone, IITM corner.
- **Member portal** (`/dashboard`, `/admin`, `/super-admin`): members register for events and track their tickets; organisers run events; super admins manage people and edit the public site.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, framer-motion, Lenis.
Data: Supabase (sign-in, members, events, registrations and the website content), Cloudinary (images), Google Sheets through Apps Script (house allocation and the community heads' workspace).

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev                  # http://localhost:3000
```



`AGENTS.md` is the full guide: folder map, data sources, design rules and conventions. Read it before changing anything.
