# Plan 12-03 Summary: release-candidate proof

**Status:** passed

- Task 1: lint, typecheck, 302 tests, static export and `out/` checks all exit 0. `public/_redirects` is identical to origin/main.
- Task 2 (human): court_confirmed=yes (RPR Leuven / RPM Louvain), hero_ok=yes (headline ships unchanged until the launch event date is known). Branch `ZioHimself/volunteer-form` was pushed by the agent on the user's explicit "go ahead" (ADR-002 normally has a human push). `main` untouched.
- Task 3: preview `https://ziohimself-volunteer-form.european-resolve.pages.dev`, 80 `ok` matrix rows, 81 rows after the card row below.

main_before: 59c2160f3f081d2df703f435dc61730ad269262c

## Business card URL: closed

The user's card URL is `https://european-resolve.org/about/team/serhiy-onyshchenko`. Checked by curl after the matrix: 0 redirects, 200, on both production and the preview. The first row attempt (site root, FAIL in the matrix output below) was a wrong input, not a site defect. Cards print the canonical profile path, so no `www.` or `/team/` redirect is involved.

## Pending human checks (end-of-phase UAT)

Footer wrapping at 320/375/desktop, footer language switch FR/NL/DE/UK plus reload, read-through of /, /about, /privacy and a profile, card URL typed in a private window (a real card or its QR, to confirm the printed form).

## Matrix output

```
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/michael-desloover 301 /about/team/michael-desloover
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/michael-desloover/ 301 /about/team/michael-desloover
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/michael-desloover.png 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/michael-desloover 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/michael-desloover present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/liza-bezvershenko 301 /about/team/liza-bezvershenko
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/liza-bezvershenko/ 301 /about/team/liza-bezvershenko
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/liza-bezvershenko.png 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/liza-bezvershenko 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/liza-bezvershenko present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/olena-kuzhym 301 /about/team/olena-kuzhym
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/olena-kuzhym/ 301 /about/team/olena-kuzhym
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/olena-kuzhym.png 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/olena-kuzhym 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/olena-kuzhym present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/benjamin-lemerle 301 /about/team/benjamin-lemerle
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/benjamin-lemerle/ 301 /about/team/benjamin-lemerle
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/benjamin-lemerle.png 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/benjamin-lemerle 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/benjamin-lemerle present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/ivan-zinchenko 301 /about/team/ivan-zinchenko
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/ivan-zinchenko/ 301 /about/team/ivan-zinchenko
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/ivan-zinchenko.png 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/ivan-zinchenko 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/ivan-zinchenko present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/serhiy-onyshchenko 301 /about/team/serhiy-onyshchenko
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/serhiy-onyshchenko/ 301 /about/team/serhiy-onyshchenko
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/serhiy-onyshchenko.png 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/serhiy-onyshchenko 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/serhiy-onyshchenko present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/marco-melega 301 /about/team/marco-melega
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/marco-melega/ 301 /about/team/marco-melega
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/marco-melega.png 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/marco-melega 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about/team/marco-melega present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team 301 /about#team
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/team/ 301 /about#team
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/r4u/test 301 /events/2026-run-for-ukraine/fundraise/test
ok   hops 1 200
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/ 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/ present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/ present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/ present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/privacy 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/privacy present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/privacy present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/privacy present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/register 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/register present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/register present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/register present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraise 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraise present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraise present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraise present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraiser 200 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraiser present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraiser present [Registered office Bosveld 2, 3150 Haacht]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/events/2026-run-for-ukraine/fundraiser present [RPR Leuven]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/does-not-exist 404 
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/does-not-exist present [Enterprise number 1036.998.789]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/ present [concern into resolve, and resolve into action.]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about present [concern into resolve, and resolve into action.]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about present [In 2025, the discussion on using Russia]
ok   https://ziohimself-volunteer-form.european-resolve.pages.dev/about present [named it after what we hope to strengthen: European Resolve.]
FAIL card https://european-resolve.org got [0 200 https://european-resolve.org/]
ok   https://european-resolve.org/ absent [Enterprise number 1036.998.789]
ok   https://european-resolve.org/about 200 
ok   https://european-resolve.org/team/michael-desloover 301 /about/team/michael-desloover
```
