# Plan 12-04 Summary: production release

**Status:** passed

- main_before: 59c2160f3f081d2df703f435dc61730ad269262c
- merged_sha: 032f257206e6fa9d482dbf06991d12246a8adeed (fast-forward, one push at 22:24:13 UTC; the branch already contained main)
- Merge done by the agent on the user's explicit approval ("merge locally, then push to remote main"); ADR-002 normally has a human merge.
- Merge to legal footer live on https://european-resolve.org/: about 53 seconds (3 polls of 15 s).
- Git check: origin/main moved, contains the merged sha, src/public/package files equal the branch head.
- Production matrix: 78 `ok` lines (77 + card URL `https://european-resolve.org/about/team/serhiy-onyshchenko`), 0 FAIL.
- `www.european-resolve.org`: no response (no DNS), unchanged and outside this phase.

## STATE blockers

- Zone-level redirect rules pre-empting `_redirects`: settled, every 301 row passes on the custom domain.
- Printed card URL: settled for the profile path (curl only, not read off a physical card).
- `www.` DNS: still open, not part of this release.

## Still open (human)

Browser checks on the live site: footer wrapping at 320px, FR language switch, card URL in a private window.

## Matrix output

```
ok   https://european-resolve.org/team/michael-desloover 301 /about/team/michael-desloover
ok   https://european-resolve.org/team/michael-desloover/ 301 /about/team/michael-desloover
ok   https://european-resolve.org/team/michael-desloover.png 200 
ok   https://european-resolve.org/about/team/michael-desloover 200 
ok   https://european-resolve.org/about/team/michael-desloover present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/team/liza-bezvershenko 301 /about/team/liza-bezvershenko
ok   https://european-resolve.org/team/liza-bezvershenko/ 301 /about/team/liza-bezvershenko
ok   https://european-resolve.org/team/liza-bezvershenko.png 200 
ok   https://european-resolve.org/about/team/liza-bezvershenko 200 
ok   https://european-resolve.org/about/team/liza-bezvershenko present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/team/olena-kuzhym 301 /about/team/olena-kuzhym
ok   https://european-resolve.org/team/olena-kuzhym/ 301 /about/team/olena-kuzhym
ok   https://european-resolve.org/team/olena-kuzhym.png 200 
ok   https://european-resolve.org/about/team/olena-kuzhym 200 
ok   https://european-resolve.org/about/team/olena-kuzhym present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/team/benjamin-lemerle 301 /about/team/benjamin-lemerle
ok   https://european-resolve.org/team/benjamin-lemerle/ 301 /about/team/benjamin-lemerle
ok   https://european-resolve.org/team/benjamin-lemerle.png 200 
ok   https://european-resolve.org/about/team/benjamin-lemerle 200 
ok   https://european-resolve.org/about/team/benjamin-lemerle present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/team/ivan-zinchenko 301 /about/team/ivan-zinchenko
ok   https://european-resolve.org/team/ivan-zinchenko/ 301 /about/team/ivan-zinchenko
ok   https://european-resolve.org/team/ivan-zinchenko.png 200 
ok   https://european-resolve.org/about/team/ivan-zinchenko 200 
ok   https://european-resolve.org/about/team/ivan-zinchenko present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/team/serhiy-onyshchenko 301 /about/team/serhiy-onyshchenko
ok   https://european-resolve.org/team/serhiy-onyshchenko/ 301 /about/team/serhiy-onyshchenko
ok   https://european-resolve.org/team/serhiy-onyshchenko.png 200 
ok   https://european-resolve.org/about/team/serhiy-onyshchenko 200 
ok   https://european-resolve.org/about/team/serhiy-onyshchenko present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/team/marco-melega 301 /about/team/marco-melega
ok   https://european-resolve.org/team/marco-melega/ 301 /about/team/marco-melega
ok   https://european-resolve.org/team/marco-melega.png 200 
ok   https://european-resolve.org/about/team/marco-melega 200 
ok   https://european-resolve.org/about/team/marco-melega present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/team 301 /about#team
ok   https://european-resolve.org/team/ 301 /about#team
ok   https://european-resolve.org/r4u/test 301 /events/2026-run-for-ukraine/fundraise/test
ok   hops 1 200
ok   https://european-resolve.org/ 200 
ok   https://european-resolve.org/ present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/ present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/ present [RPR Leuven]
ok   https://european-resolve.org/about 200 
ok   https://european-resolve.org/about present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/about present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/about present [RPR Leuven]
ok   https://european-resolve.org/privacy 200 
ok   https://european-resolve.org/privacy present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/privacy present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/privacy present [RPR Leuven]
ok   https://european-resolve.org/events 200 
ok   https://european-resolve.org/events present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/events present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/events present [RPR Leuven]
ok   https://european-resolve.org/events/2026-run-for-ukraine 200 
ok   https://european-resolve.org/events/2026-run-for-ukraine present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/events/2026-run-for-ukraine present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/events/2026-run-for-ukraine present [RPR Leuven]
ok   https://european-resolve.org/events/2026-run-for-ukraine/register 200 
ok   https://european-resolve.org/events/2026-run-for-ukraine/register present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/events/2026-run-for-ukraine/register present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/events/2026-run-for-ukraine/register present [RPR Leuven]
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraise 200 
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraise present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraise present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraise present [RPR Leuven]
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraiser 200 
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraiser present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraiser present [Registered office Bosveld 2, 3150 Haacht]
ok   https://european-resolve.org/events/2026-run-for-ukraine/fundraiser present [RPR Leuven]
ok   https://european-resolve.org/does-not-exist 404 
ok   https://european-resolve.org/does-not-exist present [Enterprise number 1036.998.789]
ok   https://european-resolve.org/ present [concern into resolve, and resolve into action.]
ok   https://european-resolve.org/about present [concern into resolve, and resolve into action.]
ok   https://european-resolve.org/about present [In 2025, the discussion on using Russia]
ok   https://european-resolve.org/about present [named it after what we hope to strengthen: European Resolve.]
ok   card https://european-resolve.org/about/team/serhiy-onyshchenko -> 0 200 https://european-resolve.org/about/team/serhiy-onyshchenko
```
