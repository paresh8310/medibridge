# MediBridge AI

A patient-controlled medical records app. A patient keeps reports, prescriptions and scans in one place, and gives a doctor time-limited access with a QR code or a 6-digit code.

## Features

- Upload a PDF or a photo. Text is read in the browser with OCR.
- Records list with search, filters, CSV export and a preview.
- Sections board: prescriptions, diagnosis, labs, Ayushman, discharge, other.
- Emergency card with a public page that needs no login.
- QR share with 10-minute, 1-hour or 1-day access, optional one-use, stop share, and a live time-left line.
- Doctor page with no sign-in: code, doctor name and registration, then the shared records.
- Access log with created, opened, refused and stopped entries.
- Family page: invite a caregiver, accept, view records and remove access.
- AI summary of one record or the full history, with a safe "not ready" state.
- English, Hindi and Kannada interface.

## Stack

- React 19, TypeScript, Vite, Tailwind CSS 4
- Supabase: Auth, Postgres with row-level security, Storage, Edge Functions
- Tesseract.js for OCR, pdf.js for PDF text, qrcode.react for QR images

## Run locally

```bash
npm install
```

Create a `.env` file at the repo root with your own Supabase project values:

```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

`VITE_PUBLIC_APP_URL` is optional. Set it when a phone must open the QR links, for example `http://192.168.1.9:5199`.

```bash
npm run dev
```

The app runs at http://localhost:5173. Use `npm run dev -- --port 5199` to use another port.

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm run build       # typecheck and production build
```

There is no automated test suite. The checks above are the project checks. Database SQL lives in `supabase/migrations`, and the summary function lives in `supabase/functions/summarize`.

## Notes

- The `.env` file is not in this repo. Add your own keys.
- The summary function needs `OPENROUTER_API_KEY` set as a Supabase Edge Function secret. Without it, the app shows "The summary is not ready. Try again." and a retry button.
