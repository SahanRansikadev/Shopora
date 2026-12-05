# Shopora — Presentation Landing Website

A bilingual (English / Sinhala), responsive project presentation landing page for Shopora, a multi-vendor marketplace concept.

## Tech stack

- Next.js App Router
- React + TypeScript
- Tailwind CSS v4 (CSS-first setup)
- Framer Motion animations
- Lucide React icons

## Requirements

- Node.js 20.9 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run build
npm run start
```

## Deploy to Vercel

1. Push this project to a GitHub repository.
2. Import the repository into Vercel.
3. Keep the framework preset as Next.js.
4. No database or environment variables are required for this presentation-only website.
5. Deploy.

## Customize before launch

- Replace `hello@shopora.com` in `src/components/shopora-landing.tsx` with your official contact email.
- Update the About, Mission and Vision text to match your actual business.
- Hero and section photography currently use remote Unsplash image URLs. Replace them with licensed brand/product images when available.
- The Sinhala and English content is in `src/lib/translations.ts`.

## Important scope note

This repository is the public presentation / landing website only. It does not yet include working customer accounts, seller registration, product catalogue APIs, cart checkout, payment processing, order management or admin dashboards. Those require a separate marketplace implementation and backend/database integration.
