# Work content guide (European Resolve)

This guide is for editors of the "Our work" feed on european-resolve.org. You do not need to be a developer. You edit one spreadsheet (`work.xlsx`) and, optionally, one Word document per activity. The backend reads them and the website shows what you publish.

## Before you edit: row 1 and tab names

These rules come first because breaking them takes the whole feed down.

1. **No full stop in any row-1 cell of any tab.** This includes the Guide tab. One full stop in one header cell makes the storage service fail every tab, and then every route answers "unavailable". Put no link in row 1 either.
2. **Tab names are exact and case-sensitive:** `Activities`, `Campaigns`, `Campaign stats`, `Guide`. Do not rename or delete a tab.
3. Do not rename or delete the columns listed in the column reference below. Capital letters and extra spaces in a header are fine, the backend ignores them.
4. No column name may contain a full stop, including the extra columns you add for yourself.
5. The first two columns of a tab must not be named `id` or `index`.
6. Extra columns are allowed. They are never published.

## Where things live

- One workbook, `work/work.xlsx`, with four tabs: `Activities`, `Campaigns`, `Campaign stats` and `Guide`.
- Body documents live in the folder `work/activities`, one Word file per activity, named `<slug>.docx` (for example `charging-stations-handover.docx`).
- The backend never reads the `Guide` tab. It is only there so you can find this guide.

What the public can see of an activity is exactly this list, and nothing else:

- Slug, Title, Date, Category, Impact, Summary, Campaign
- the body document

Every other column is internal only (see "Internal only columns" below).

## Publishing an activity

1. Add a row to the `Activities` tab.
2. Choose a slug (see "Slugs").
3. Fill Date, Title and Category. Add Impact, Summary and Campaign if you have them.
4. Optional: put a Word document named `<slug>.docx` in the `work/activities` folder.
5. Fill `OPSEC checked` with the initials of the person who checked the row against the OPSEC rules below. You may check your own row.
6. Tick `Published`.

A row with `Published` ticked but `OPSEC checked` empty is not published. It is logged with its row number so a maintainer can find it. Changes appear on the API within about 6 minutes (5 minutes of storage cache plus 60 seconds of browser cache).

## Publishing a campaign

1. Add a row to the `Campaigns` tab.
2. Choose a slug, a Name and a Status (`active` or `completed`). Add Beneficiary and As of if you have them.
3. Fill `OPSEC checked` with the checker's initials.
4. Tick `Published`.
5. Add the figures to the `Campaign stats` tab (see "Campaign stats").

An activity can only point to a campaign that is published and has `OPSEC checked` filled. If it points to any other campaign, the activity is left out and logged.

## Column reference

Header matching ignores capital letters and extra spaces. "Required" means the row is left out if the cell is empty or invalid.

### Activities tab

| Column | Required | What to type | If empty |
|---|---|---|---|
| Slug | Yes | Lower-case letters, digits and single hyphens, for example `kyiv-street-action`. See "Slugs". | Row skipped and logged |
| Date | Yes | A real date cell. The day the activity happened or the handover took place. A time part is ignored. The date shows exactly as typed, with no time-zone shift. | Row skipped and logged. A date typed as plain text is also skipped |
| Title | Yes | A short plain title. | Row skipped and logged |
| Category | Yes | One of: `Street action`, `Fundraising`, `Opinion`, `Event`. Capital letters and extra spaces do not matter. The site shows the value spelled exactly as in this list. Any other value leaves the row out. | Row skipped and logged |
| Impact | No | One sentence about the outcome. See "Writing the impact line and the summary". | The activity shows without an impact line |
| Summary | No | Plain text, 2 to 3 short lines, no Markdown. | The activity shows without a summary |
| Campaign | No | The Slug of a published campaign with `OPSEC checked` filled. | The activity belongs to no campaign |
| Published | Yes | Tick the checkbox (TRUE). The text `yes` or `true` also counts. | Draft: the row is never published, never checked and never logged |
| OPSEC checked | Yes | The checker's initials as text. A ticked checkbox does not count. | Row not published and logged with its row number |

The category list is to be confirmed by the maintainer. Do not rely on the four values above until this note is gone.

### Campaigns tab

| Column | Required | What to type | If empty |
|---|---|---|---|
| Slug | Yes | Lower-case letters, digits and single hyphens. | Row skipped and logged |
| Name | Yes | The campaign name as the public should read it. | Row skipped and logged |
| Status | Yes | `active` or `completed`. Capital letters and extra spaces do not matter. Any other value leaves the row out. | Row skipped and logged |
| Beneficiary | No | Who receives the help, in plain words. | The campaign shows no beneficiary |
| As of | No | A date cell: the day the figures in `Campaign stats` were last updated. | The campaign shows no "as of" date |
| Published | Yes | Tick the checkbox (TRUE). The text `yes` or `true` also counts. | Draft: never published, never checked, never logged |
| OPSEC checked | Yes | The checker's initials as text. | Row not published and logged with its row number |

### Campaign stats tab

One row per figure. A campaign can have any number of figures. A row that names an unknown or unpublished campaign is skipped and logged.

| Column | Required | What to type | If empty |
|---|---|---|---|
| Campaign | Yes | The Slug of a published campaign. | Row skipped and logged |
| Value | Yes | A plain number cell, for example `15000`. Text such as `15 000` or `EUR 15k` is skipped. | Row skipped and logged |
| Label | Yes | What the figure means, for example `raised for charging stations`. | Row skipped and logged |
| Unit | No | A unit or currency, for example `EUR`. | The figure shows without a unit |
| Order | No | A number. Figures are shown by Order, then by sheet order. | Shown after the figures that have an Order, in sheet order |

### Internal only columns (never published)

You may keep these columns in the `Activities` tab for your own tracking:

- Place
- Partners
- Tags
- Source link
- Media links
- Our role

The backend never reads them and the site never shows them. The same is true of any other extra column you add. The workbook still stores whatever you type, so see "People and privacy".

This version has no photo or image columns. Photos are planned for a later version.

## Slugs

- Lower-case letters, digits and single hyphens only, for example `kyiv-street-action`.
- Not `404`.
- Unique among published rows. If two rows have the same slug, the first row wins.
- Never change the slug of a published row. The slug is part of the public link, so changing it breaks existing links. The body document name must equal the slug.

## Body documents

- Word headings, lists, links and tables work.
- Images are removed in this version. Their alt text stays in the page as plain text, so write alt text you are happy to see as a sentence.
- **Never use hidden text** (Word's "Hidden" font effect). Hidden text can leak into the published page and the backend cannot detect it. Put internal notes in Word comments instead.
- A missing document is fine. The activity then shows without a body.

## Writing the impact line and the summary

### Impact line

- One sentence about the outcome, not the activity.
- Concrete numbers with their unit.
- Plain words. Never use an em dash.
- Never imply that European Resolve held donors' money. Donations go to the beneficiary's own collection.
- In English, "defenders" is neutral. In Ukrainian always name both forms: `захисниць і захисників` and `військовослужбовиць і військовослужбовців`. Use the informal register (`ти`), never the formal one.

Good examples:

- Five charging stations are now with a unit of the Armed Forces of Ukraine.
- Eleven runners collected 3,200 EUR for charging stations in Brussels.
- Four volunteers sorted 600 kg of donated clothing for relocated families.

Bad examples:

- We did an amazing street action. (No outcome, no number.)
- European Resolve collected 3,200 EUR for the defenders. (Implies we held the money.)

### Summary

- Optional. Plain text, 2 to 3 short lines.
- No Markdown: asterisks, hashes and links show exactly as typed.
- No em dash.
- The site shows at most three lines of it. The OPSEC rules below apply to it like to every other cell.
- An empty Summary just shows no summary.

Good example:

> Runners met on Place du Luxembourg and ran 5 km together. The money went to the beneficiary's own collection for charging stations.

Bad example:

> **Great day!!** See https://example.org for more. (Markdown and a link show as typed, and there is no information.)

## OPSEC rules

These rules apply to every row of the Activities and Campaigns tabs, whatever the category.

- Use generic unit names, for example "a unit of the Armed Forces of Ukraine".
- Give at most the oblast or the direction. Never a settlement, coordinates, call signs, vehicle plates or service members' names.
- Publish only after the activity has happened or the handover took place, and use that day as Date.
- A unit may be named when the beneficiary has already published that name. This is at the reviewer's judgement.
- Every activity and every campaign needs the checker's initials in `OPSEC checked` before it publishes. The author may check their own post.
- The backend only checks that the cell is not empty. The check itself is a human responsibility.

## People and privacy

- Never put a private person's name or contact details in Title, Impact, Summary, Campaign or a body document without their consent.
- The internal-only columns are never published, but the workbook still stores personal data. Keep names of private individuals out of it unless you need them (GDPR data minimisation).

## Campaign stats

- Figures are shown exactly as typed. They are never added up from activities.
- A currency conversion goes into the Label with its rate and date, for example `raised for charging stations (converted at 1 EUR = 43 UAH, 1 December 2026)`.
- The As of date belongs on the campaign row, not on the stat rows.

## Taking something down

1. Untick `Published` on the row.
2. It disappears from the API within about 6 minutes.
3. Pages that were already built into the website need a rebuild to disappear. The rebuild runbook comes in a later phase.

## When something looks wrong

- **Everything is unavailable at once.** Check row 1 of every tab for a full stop, and check the tab names. This is the usual cause.
- **One row is missing.** A maintainer can find a log line that names the row number and the reason. Usual causes: `OPSEC checked` is empty, Category is outside the list, the Campaign is not published or not OPSEC-checked, the slug is not valid, or the date was typed as text.
- **A body is missing.** Check that the file name in `work/activities` equals the slug, with the ending `.docx`.
- **A figure is missing.** Check that Value is a plain number cell and that the Campaign slug is published.

## Guide tab text

Paste these cells into the `Guide` tab of `work.xlsx`. Row 1 holds only the single word and nothing else.

| Cell | Text |
|---|---|
| A1 | Guide |
| A2 | Rules for editing this workbook. Full guide at the link below. |
| A3 | https://github.com/europeanresolve/european-resolve/blob/main/backend/docs/work-content-guide.md |
| A5 | Rule 1: no full stop in any row-1 cell of any tab. Tab names are exact. |
| A6 | Impact line: one sentence about the outcome, with numbers, no em dash. Summary: plain text, 2 to 3 short lines. |
| A7 | OPSEC: generic unit names, oblast or direction at most, publish after the activity or handover, initials in OPSEC checked on every row. |
