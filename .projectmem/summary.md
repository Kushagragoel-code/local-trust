# projectmem - local-trust

_Last updated: 2026-12-11_

## Project purpose
A mobile-first, bilingual (**Hindi & English**) hyperlocal home-services marketplace MVP connecting households with **Aadhaar-verified** local electricians and plumbers within a 3–5 km launch cluster.

## Recent issues
- No issues logged yet.

## Decisions
- Redesigned UI to warm editorial glassmorphism (#E8E2D8 outer backdrop, #F2EEE7 canvas, #FAF7F2 glass/ivory surfaces, #30312B charcoal accents, Manrope font, recessed corner-notch cards) without altering text, routes, forms, auth, or API logic. [src/app/globals.css:1]
- Replaced home page (/) hero with NexDo interactive neighbourhood-pro dispatch hero (src/components/ui/goride.tsx) styled in warm editorial glassmorphism (#E8E2D8/#F2EEE7/#FAF7F2/#30312B/#284734, Manrope) with Electrician/Plumber/Inspection trades, INR pricing, Cash/UPI flow, and EN/HI support. [src/app/page.tsx]
- Unified warm light/dark CSS token ramp (--lt-* and --gr-*) in globals.css, added zero-FOUC theme toggle in AppShell/layout, renamed visible brand to NexDo everywhere, removed AI slop (pulsing dots, noise overlay, radial blobs, uppercase badges, glyphs/stars/ellipses), and redesigned...
- Upgraded ListedServicesGrid card hover to GPU-composited clip-path + translate3d morph with single shared image, 184px top window, and tactile lift/press transform; fixed singular/plural pro count inside PhoneLens.

## Notes
- No notes logged yet.

## Key files
- `src/components/ui/goride.tsx`
- `src/app/globals.css`
- `components.json`
- `src/lib/utils.ts`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `globals.css`

## Open questions
- None logged yet.
