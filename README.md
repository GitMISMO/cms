# MISMO Certification Management System

The page served at **https://resources.mismo.org/cms/**.

## Which repository serves this page

**This one.** `resources.mismo.org` is the organization's Pages domain, held by
`GitMISMO.github.io`; this repository is a *project site* published under it, so it owns the
`/cms/` path. GitHub's own Settings → Pages here says "Your site is live at
http://resources.mismo.org/cms/".

There is a `cms/` folder inside `GitMISMO.github.io` as well. **It serves nothing.** A project
repository wins the path over a folder of the same name in the organization site, so anything
uploaded there is shadowed: it commits cleanly, reports success, and never reaches the web.
That cost a working day in October 2026 — the page simply did not change, with no error
anywhere to explain why. If an upload appears to do nothing, check which repository it went to
before changing anything else.

## This repository is public, and that governs what is in it

GitHub Pages needs a public repository to serve a custom domain. So this repository holds the
page's code and **no certification records**: no company MISMO assesses, no fee, no invoice,
no assessment result, no email address, no assessor expense.

That is not a convention anybody has to remember. `index.html` was built by
**`export-from-artifact.py`** (retired 7 Nov 2026; its checks now run on every change, see
"How this is updated"), which worked from an **allow
list** — a key is published only if somebody has decided it should be, and anything new is
left out until they do. Every record key is kept in the file but emptied, so the page still
draws its own "nothing here" states instead of breaking.

**Deciding to publish a key is not deciding to publish whatever later lands in it.** By
October 2026 `frameResults` had grown fifteen contact addresses, `consultantSubmissions` one,
and `pricing` four invoice numbers and twelve figures — all keys that had been published
safely for months while they were still empty skeletons. So the build also empties any
allow-listed key that has come to hold records, and names each one it emptied in its output.

The build strips the source comments too. They explain why each rule exists, and they do that
by naming the company the rule came from, so they belong inside MISMO and not here. It uses
terser rather than a regular expression: a comment stripper that does not understand strings
and regex literals will quietly corrupt half a megabyte of somebody's application.

Finally it reads the finished file the way a stranger would, and **refuses to write** if it
finds a contact address, an invoice number, a figure, or a company MISMO assesses. The four
assessor firms are allowed, because the page is meant to say who may assess what — and
several of them are certified themselves, so the firm list is exempt from that test rather
than the names being special-cased.

## What is published, and what it shows

| Published | Left out |
| --- | --- |
| The ten programs: terms, grace periods, documents required, whether there is a demo | Every certification and cycle |
| The 31-state lifecycle and its legal transitions | Every fee, invoice and assessor expense |
| The four assessor firms | Every questionnaire, score and submitted file |
| MISMO's summit dates | The certification scripts |

So the page shows **the shape of the system with nothing in it**, and says so in a banner at
the top. The working board is inside MISMO.

One judgment call worth knowing: the program cards carry a count ("28 active of 50 on
record"). Those are aggregates, and MISMO already publishes its certified-company directory,
so they are derivable. If that is not wanted, drop `programs` from the allow list.

## Where the records actually live

In **`cms-data`**, which is private, reached through MISMO's relay. A page served from here
cannot read a private repository by itself — a browser has no credential for one. The relay
holds the GitHub token and is what bridges the two, which is why the private repository and
the relay arrive together rather than separately.

- `portal-data.json` — the records, spread into the page's data as top-level keys
- `data/<name>.json` — the price list, the instruments, the forms, the FRAME material

Both are read by `relay-connect.js` at sign-in. There is no build step for them: commit a file
in `cms-data` and the relay serves it on the next page load.

## Collection names must be lowercase

The relay answers **`BAD_ID`** to any collection id containing a capital letter. It does this
whatever `projects.json` permits, so a collection can be correctly allow-listed and still be
refused.

Ten of this page's seventeen collections were camelCase — `cycleState`, `orgEdits`,
`certEdits`, `formEdits`, `scriptPrep`, `frameScores`, `frameReview`, `frameAsk`,
`scenAssign`, `scenarioLog` — which meant **saving had never worked at all** for lifecycle
transitions or company edits, from the day the relay was connected until 20 October 2026.
Nothing was lost, because nothing was ever written. They are now `cycle-state`, `org-edits`
and so on, and the build refuses to write a page that reintroduces one.

## Connected: the shared sign-in and the relay

The page opens only behind the MISMO Resources sign-in (People & Access, key `cms`), loads the
real records from `cms-data` through the relay, and saves edits there. `relay-connect.js` in
this repository gives the page the three services it asks Claude for (`user`, `db`,
`downloads`), so the page's own logic runs unchanged.

**This is the whole difference between the artifact and this page.** On claude.ai the runtime
hands the artifact `window.claude` because it declares the `db`, `downloads` and `user`
capabilities, so saving works there with no wiring whatsoever. A page served from GitHub Pages
gets nothing of the sort. Every hand-made export dropped some part of the wiring, and the page
then looked perfect and silently could not save. That is what the build is for.

- **Records** are only ever *read*, after sign-in, in place of the empty public placeholders.
- **Edits**: each collection the page writes (`cycle-state`, `invoices`, `org-edits`,
  `scores`, `activity`, ...) is `data/db-<collection>.json` in `cms-data`, saved through the
  relay with the version it read; if someone saved in between, the change is re-applied on top
  of theirs. Since November 5, 2026 only what a save actually changed is written (merged into the
  newest copy each time it is tried), so a record that sat open never undoes a teammate's change;
  when both people changed the same field, the person saving is asked which to keep.
- **Access**: Edit may save; View opens read-only and the page shows its own view-only notice.
- **GitHub's hourly limit** (CN-117, Nov 29, 2026): every MISMO app shares the relay's one GitHub account and its 5,000
  calls an hour. `relay-limit.js`, loaded by every page here before anything talks to the relay, pauses all relay reads
  for 5 minutes (or until the reset time given) after a rate-limit answer (429, `RATE_LIMITED`, or "rate limit
  exceeded"), shared across tabs; a save that hits it is kept, a quiet line says it will save shortly, and it is sent
  once the pause is over (never taken back; the line names nothing in the background, CN-120). Read timings: the CMS's busy records every 2 minutes (3 when the page has
  not been touched for 5), the Activity log every 15 (every 2 while it is open), My Approvals and CMSP & AMSP every 2
  (3 idle), the Playbook's test-email check every 2 minutes for up to 20; nothing while a tab is hidden, one catch-up
  read when it shows again. `tests/rate-limit.js` forces a 429 and checks the change is kept and saved after.

**Page errors** (CN-311, Dec 6, 2026): `relay-connect.js` catches script errors and unfinished requests on the page
(`error`, `unhandledrejection`) and saves each one, at most once a day per error and 5 a page load, to collection
`page-errors` (`data/db-page-errors.json` in cms-data: message, where, view, first, last, count; addresses are taken
out, no names). Only someone who can save sends them; a failed save is let go and nothing is shown. cms-data's morning
health check lists those from the last two working days in `data/health-report.json` for the Failure Watcher.

**System Health** (CN-120, Nov 30, 2026): background problems are never pop-ups or banners for staff. `relay-connect.js`
adds a System Health view under Setup, shown only to Jonna (`jcritchley@mismo.org`, by the signed-in email), with its
count in the nav only for her. Each line is a Problem or a Warning with what is wrong, since when and what fixes it:
a records file that could not be read at the start (Problem), a collection never loaded (Problem) or whose last 3
reads failed (Warning), GitHub's hourly limit pausing reads (Warning), and MISMO Money's payments older than 3 days
(Problem; the nav foot's dot turns amber only for Jonna), and the storage watch (CN-275): each `storage-*` problem in
cms-data `data/health-report.json` (a record file over 716,800 bytes, Problem; a growing log past half of 1 MB, Warning). Staff see only messages about their own action, worded calmly
and naming no flow, job or feed, plus one quiet line at the top of the page when records they are looking at did not
load. Add any new background check here (`healthSet` / `healthClear`), never as a toast. `tests/click-through.js`
checks the view shows for Jonna only and that a failed read makes no pop-up.

The build carries these four hooks into every `index.html`, and **refuses to write the file if
any is missing**:

1. `<script src="/assets/session.js"></script>` just before `</head>`
2. the application script's opening tag as `<script type="text/x-cms-app" id="cms-app">`
   (relay-connect.js starts it once the records are in)
3. `<span id="rs-account"></span>` in the masthead, after the `mast-exit` button
4. `<script src="relay-connect.js"></script>` just before `</body>`

**New certification heads-up** (CN-152, Dec 2, 2026; moved to the approval the same day, Jonna: "signing the agreement doesn't consider them complete, the approval does"): when a company or product certification is approved (with the company's Certification Approved email; or at the first later stage the job sees),
the stage notices job in `cms-data` (`.github/scripts/stage-notices.js`, email `certified-heads-up` in
`data/stage-notices.json`, recipients `people.growth`: Amy Moses and Kelly Bradshaw) sends one heads-up from
certifications@ with a link to the LinkedIn post waiting in MISMO Media (resources.mismo.org/media/, New Certifications,
CN-153). It goes once per certification (any copy in the stage notice log stops another, so a re-save, re-open or second
Certified never repeats it), only while the certification is approved or later, never in a practice run or a run against a
pretend date, and after the company's own emails, which it never holds up. It shows on Sent Emails and the Email
Playbook (`playbook.html` knows the `growth` role). The same certification is already in
`resources.mismo.org/certified/new-certifications.json` from its approval: the Website listings job now also runs after
every approvals run (a job's own push cannot start it), and each entry has `logo`, the company's logo when the CMS has
one (`logo` on its Company Details correction, record or Website Card, a public https PNG or JPG address), else null.
Since CN-154 each entry also has `badge`, the program's certification badge from `data/service-marks.json` (the
file the company is sent with its service mark; null for Product). MISMO Media's LinkedIn graphics use `logo` and
`badge` ahead of their own copies, so keep both names (add fields only).

**AI Governance recommended levels** (CN-157, Dec 3, 2026; approved by Jonna Dec 2 in CN-144): the job "AI Governance -
recommended levels" in `cms-data` (`.github/scripts/aigov-review.js`) writes each new submission's `review` (the level
for each of the 10 control areas per use case, with `why`, `next`, `src` and `questions`) that `ai-governance.html` shows.
It reads the certification model (`DATA` and `MATRIX`) from `ai-governance.html` here at run time, so keep those two
names and their shape, or update the job in the same change. What is sent to Anthropic: that one submission's answers
(contacts' emails and phones taken out) and the documents uploaded to the CMS for it. It never writes an assessor's level
and never replaces an existing `review`. Details: `cms-data` README.

**Page safety list** (CN-227, Dec 6, 2026): every page here carries a Content-Security-Policy as its first tag after
`<meta charset>`, naming the only places it may load code from or send data to: this site, the relay, Google Fonts, and
(only the pages that preview documents) cdnjs for the Word and Excel readers; files may be fetched from MISMO's SharePoint
and Higher Logic's download store. Images may come from any https address (company logos). No `eval`. When a page starts
using a new place, add it to that page's list in the same change, or the browser refuses it. `tests/check-public.py` fails
if a page has no list, if it comes after a script, or if it lets code or data go anywhere. In browser tests use
`page.evaluate` in a loop rather than `page.waitForFunction`, which needs eval and is refused.

**Personal data**: what the CMS holds, where, and how long, is in `DATA-INVENTORY.md` in `cms-data` (CN-227).

## How this is updated

**This repository is the only source of the page (since 7 November 2026).** Change `index.html`,
`relay-connect.js` and the pages beside them here, directly. The claude.ai artifact and
`export-from-artifact.py` are retired: the page has been edited here since late October, so a build
from the artifact would throw away weeks of work. The script and `patches/` are kept for reference
only; do not run them.

Every change is checked before anyone relies on it (`.github/workflows/checks.yml`, on every push):

- `tests/check-scripts.js`: every script parses, and no function is defined twice in one scope
  (the later one silently replaces the earlier one everywhere).
- `tests/check-public.py`: what the export used to guard: no contact address, invoice number or
  dollar figure, empty record keys, the four sign-in and save hooks, lowercase collection ids; and every
  page's safety list (Content-Security-Policy, CN-227).
- `tests/click-through.js`: opens every view and record panel with empty records, at desktop and
  phone width, light and dark, and fails on any script error or a NaN on screen.
  It also scans every view, record panel and panel tab (and a made-up company's panel), in light and dark, and each
  page beside the CMS, with axe-core (WCAG 2.1 A and AA: labels, names, contrast, keyboard use), and fails on any
  problem it finds (CN-311, Dec 6, 2026). It checks that a script error on an editor's screen is saved once, with no
  email address, to `data/db-page-errors.json`.
- `tests/rate-limit.js`: a forced 429 on a save keeps the change, pauses reads, shows the quiet line,
  and saves it after the pause; and the read timings are 2 / 3 / 15 minutes.
- No test assumes today's date (CN-275): `tests/clock.js` takes `TEST_NOW` (for example
  `TEST_NOW=2026-12-31T16:00:00Z node tests/click-through.js`), starts every test page's clock there and gives the
  test the same moment for its sample dates. Run the browser tests at a month-end and at Dec 31 after changing them.

The company-name check, and the full click-through with the real records, run in `cms-data`
(private), because the company list cannot be written down here.

Add a line to `CHANGELOG.md` for every change people would notice.

Commit the page first and the records second when the records bring a key the page has not seen
before, so the page is ready for them.

## Settings this page depends on

- **Pages**: Settings → Pages → Source: **GitHub Actions** (since 22 Nov 2026). The **Checks and
  Publish** workflow (`.github/workflows/checks.yml`) publishes `main` only after every check passes;
  a change that fails a check is not published and the page stays as it was. It takes a few minutes
  longer than branch publishing did. Do not switch the source back to "Deploy from a branch", which
  would publish every commit whether it passes or not.
- **Custom domain**: inherited from the organization's `resources.mismo.org`. Nothing to set
  here, and no DNS change for this one.

## Pages beside the CMS (hand-written, not built)

- `playbook.html`: the Certification Email Playbook.
- `approvals.html`: My Approvals, the VP's one-click decisions.
- `their-work.html?row=<row>`: everything a company has put in its certification portal, live, sent or not (opened from The Company Portal on a record).
- `sent.html`: every email the certification system has sent.
- **The Sent Emails tab.** The **Sent Emails** tab beside Activity in the CMS is that page,
  embedded (`sent.html?embed=1`).
  - It is added by `relay-connect.js` (`addSentEmailsTab`), not by `index.html`, so a rebuild from
    the artifact cannot drop it.
  - Move it into the artifact at the next rebuild if you like, and delete `addSentEmailsTab`
    when you do.

## Patches on top of the artifact

`export-from-artifact.py` applies every `patches/*.py`, in name order, after the build. Each
patch stops the build if its anchors are missing, so a rebuild cannot silently drop one.

- `follow_up_card.py`: Follow Up and On Hold cards on the Action Queue, in both views.
  - Follow Up holds cycles a person moved there (with a reason and a chase-again date), the
    MACTS follow-up list, and anything waiting on the company for 30 days.
  - What people decide is kept in `data/db-follow-ups.json`.
- `no_license_panel.py`: removes the separate Mark Licenses Outstanding panel.
- `assessor_todo.py`: in the assessor view, To Do also lists "In Your Queue, Waiting on Someone
  Else" (engagements the firm has already worked). Coming to You keeps only the untouched ones.
  The Assessor Portal draws the same groups.
- `todo_queue.py`: the Action Queue opens on "Your To-Do", only what needs MISMO, grouped by
  what to do, one button each (the renewal invoice is dropped straight onto its line).
  - Everything else is folded under Waiting on Others; companies not going ahead are under
    Prospects.
  - Move to Prospects closes the company's open cycles as Application Expired and sets the
    company to prospect in `org-edits`. Start Application makes them active again once saved.
  - The numbers, the phase board and the script reference are folded at the foot of the page.
  - The nav count is the to-do count.
  - Follow Up is split: Assessor to Chase (with Nudge the Assessor, sent by the stage-notices job
    from `data/db-assessor-nudges.json`), Unpaid Invoice, Demo Not Booked, Gone Quiet.
  - All Open Work by Stage is a folded list at the foot of the to-do; the old phase cards are gone.
  - Renewals and Invoices sit under Records and Reporting in the nav, with no counts: what to act
    on from them is on the to-do.

- `zz_mark_license_files.py`: a certification's Mark License section lists the signed copies
  MACTS held for that company and program, opening the PDF in SharePoint
  (Certification Applications/Mark License Agreements, filed by company). The index is
  `data/mark-license-files.json` in cms-data, read by `relay-connect.js` as an optional file.

- `zz_keep_cycle_details.py`: a stage move keeps the cycle's earlier details (demo date,
  findings, remediation target, payment) instead of replacing the whole record. Moving back to
  choosing a demo date clears the old date. My Approvals does the same.

- `zz_macts_comments.py`: a company's panel lists the comments from MACTS's Comments sheet
  (`data/macts-comments.json` in cms-data, an optional file read by `relay-connect.js`).
- `zz_macts_documents.py`: a company's panel lists its documents from MACTS (applications,
  questionnaires, invoices, agreements, recommendation reports), filed in SharePoint under
  Certification Applications/MACTS Documents and indexed in `data/macts-documents.json`
  (optional, read by `relay-connect.js`).

- `zz_merge_saves.py` (November 5, 2026): the page's half of saving without overwriting anyone. A
  half-edited invoice saves only the fields changed in it; company details and the website card ask
  when someone else changed the same field; and the page names the records its open panel shows, so
  `relay-connect.js` can say in the panel when someone else saves one of them.

`index.html` as committed has all of them applied.

My Approvals, the Email Playbook and Help (`help.html`) open inside the CMS as views
(`page.html?embed=1`, with `embed.js`), so the nav is always there; each still works on its own.
The foot of the nav shows when the CMS last received payments from MISMO Money
(`data/mismo-money-paid.json`) and last gave it approvals (`data/mismo-money-approvals.json`).
Migration is no longer in the nav.

**The browser's Back button** (CN-033, Nov 25, 2026): `index.html` loads the shared `/assets/back.js` (owned by Forms
and shared pages; never copy it here or add a `history.pushState` of our own) right after `session.js`, and
`wireBack()` in `relay-connect.js` gives the menu button of the page showing `aria-current`, names the pages to it
(`MismoBack.pages`: a `data-view`, or `as:<section>` inside an assessor's portal) and registers what Back closes first
(the display board, then the record panel, each through its own close button). `tests/click-through.js` checks it
against the live copy of back.js (set `MISMO_BACK` to a local file to try another).

**December** (CN-052, Nov 26, 2026): the santa hat on the O of the masthead logo, and the snow, come from the shared
`/assets/holiday.js` (owned by Forms and shared pages), which `/assets/session.js` loads by itself on these pages; nothing
here loads it. The older `.santa` hat in the mastheads is hidden by it, and `index.html` keeps the room above the masthead
(`html[data-season="december"] .mast`) only while the older hat is showing (no `.mismo-hat-host`), so the shared hat moves
nothing. Preview with `?holiday=preview` while signed in.

`relay-connect.js` also arranges the left nav after the page runs (Daily Work, Companies and
Reporting, Tracking, Setup), adds My Approvals and the Email Playbook to it, and hides a count
badge when the count is zero.
