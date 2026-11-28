# GildedFrame AI

A fresh, independent premium AI image-prompt marketplace. The visual direction follows the supplied blue-and-gold reference: cinematic navy surfaces, gold accents, editorial typography, and a visual-first gallery.

## Current status
- Initial Next.js storefront scaffold committed.
- Gallery filters, search, prompt detail modal, and responsive layout included.
- Checkout is intentionally not enabled until the new payment account/configuration is connected.
- Supabase project creation is blocked by the current organization free-project limit; no existing project was paused or modified.

## Run locally
`npm install && npm run dev`

## Required environment variables (to be configured after Supabase is provisioned)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `PAYSTACK_SECRET_KEY` (server only)
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`
