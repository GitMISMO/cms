# CMS: Change Log

One line for each change people would notice, newest first. Add a line here with every change to the CMS.
Earlier changes are in the repository's commit history.

## December 2026

- **Dec 5:** Health alerts now go to the Failure Watcher, which emails Jonna only when she needs to approve something. The morning health check no longer emails certifications@ or opens a "System Health Check" issue in GitHub; it writes its findings to the records for the watcher. System Health in the CMS and the Assessor Portal is unchanged, and every email to companies, assessors and staff is unchanged (CN-180).
- **Dec 4:** AI Governance (both versions and the version 2 example): every mention of a document is a link. A file name, a shorter name such as “the alignment memo”, or a “Based on” list opens the document in a panel beside the page, so you keep your place; “p. 4” after a name opens it at that page. PDFs, images, text, Word and Excel files show in the panel; anything else downloads from it. A file only listed, or not kept in the CMS, shows dotted and says so. New recommendations name documents by file name and page so they link too.
- **Dec 4:** AI Governance version 2 can be shared with an assessor firm, the same way as version 1: its people open the version 2 page with their own Assessor Portal sign-in, see only the submissions shared with their firm, and their decisions reach the CMS within the hour. A firm cannot add files. MISMO staff can see exactly what a firm sees by adding ?as=actualize (or falcon, vianteye) to the page address.
- **Dec 4:** AI Governance version 2, Actualize’s redesign, has its own page next to version 1 so the two can be compared: each use case picks a practice description for each of the 10 control areas, its characteristics switch on follow-up questions, and the assessor reviews one area at a time (what the company said, the evidence, the recommendation, a decision). The use case takes its lowest area and the product is eligible only if every use case is at least Foundational. A staff-only run-through drafted from a current submission’s version 1 intake is on it (every drafted answer names its source); version 2 decisions are kept apart from version 1’s, and nothing is sent to the company. A public example with a fictional company is at portal/ai-governance-v2/.
- **Dec 3:** AI Governance: every new submission now gets its recommended level for each of the 10 control areas automatically, with the reason, the documents used and questions for MISMO, within about an hour of its files being in. The assessor agrees or changes each level as before; a recommendation already there (the first was written by hand) is never replaced, and the assessor's own levels are never touched. The submission and its documents are read by Anthropic's Claude; Help, Connections, says exactly what is sent (CN-157).
- **Dec 2:** Amy Moses and Kelly Bradshaw's new certification heads-up now goes with the approval, not when the Mark License is signed: the approval is what makes a company certified. Docutech's eVault, approved Nov 20, gets its heads-up on the next run in business hours.
- **Dec 2:** The new certifications feed now gives each certification's badge (the same file the company is sent with its service mark) for MISMO Media's LinkedIn graphics, and a company logo is only passed on when it is a PNG or JPG (CN-154).
- **Dec 2:** When a company or product certification is marked Certified (first or renewal), Amy Moses and Kelly Bradshaw get one heads-up email from certifications@, “New certification: company, program”, with the product, first or renewal, the date and a link to the LinkedIn post waiting in MISMO Media. Once per certification, never again on a re-save or re-open; it is separate from the company's own email and shows on Sent Emails and the Email Playbook (“New Certification”). The new-certifications feed now refreshes after every approval and carries the company's logo when the CMS has one (CN-152).
- **Dec 2:** The stage “Awaiting Review Selection” is now “Completing Their Submission”: a paid company working through its portal (questionnaire, documents and, for FRAME, the practical exercise). Its Follow Up wording says so.
- **Dec 2:** When a Mark License Agreement is signed, the company is emailed its service mark: the program's certification badge from MISMO Media, attached. The new “Your Service Mark” email waits for approval on the Email Playbook; Product has no badge yet, so its email is held for certifications@.
- **Dec 2:** AI Governance submissions can be shared with an assessor firm without giving it the CMS: its people open the same page with their own Assessor Portal sign-in, see only the submissions shared with their firm, and set levels and notes that reach the CMS within the hour. A firm cannot add files.
- **Dec 2:** AI Governance, per Jonathan: companies no longer answer governance questions (profile, quick questions and documents only). The assessor view shows a recommended level for each of the 10 control areas (Foundational, Managed, Validated or Criteria Not Met) with the reason and the documents behind it; the assessor agrees or changes each, and the use case takes the lowest. Gateless has its first recommendation and a list of questions for MISMO.
- **Dec 2:** AI Governance (example portal and submissions): the Production / General Availability Date is optional and asks for month and year (MM/YY). The quick questions are down from 10 to the 7 on the intake form (customer action, AI incident and material change are gone, with the 3 governance questions only they added).
- **Dec 1:** Record the Next Step cards say why the move is MISMO's (an invoice on hold, or the next step), with what to do when you point at it.
- **Dec 1:** Follow Up cards are short again: what is happening and what to do show when you point at the card's status line, and every Follow Up button explains itself the moment you point at it.
- **Dec 1:** Follow Up cards say what is happening and what to do, in plain words, for each stage a company can stall at; the buttons explain themselves when you point at them. A Mark License left unsigned gets **Resend the DocuSign**, which sends the signer a fresh signing email in business hours and records when it went.
- **Dec 1:** AI Governance submissions: a document the company listed but had not sent gets Add the File, and anything new they send goes in with Add Another Document. Each file is kept privately with who added it and when, and opens from the list.
- **Dec 1:** A comped fee is tracked on the record: the Money tab is marked Comped, shows $0 cost and revenue, and says who comped it, when, and the fee waived.
- **Dec 1:** Remove This Invoice now also shows for an invoice that came in from the program tracker or MACTS (it showed only for invoices raised in the CMS), and for a comped fee whose invoice was already raised. The record goes back to having no invoice and a copy is kept.
- **Dec 1:** The right-hand panel stays wide when you pick something else while it is open (a certification inside a company record, or another row) instead of snapping back to the narrow width. The width button draws it back in.
- **Dec 1:** A review MISMO holds as the assessor (Review Scheduled, for AI Governance and Consultant) now shows under With You in MISMO's Assessor Portal, with its next step, instead of under Coming to You.
- **Dec 1:** AI Governance submissions have their own page (ai-governance.html), opened from the record's Move It Along card and the engagement in the Assessor Portal: the product, the documents (received or only listed), each use case's quick questions and answers with where each answer came from, and the assessor's rating and note for each requirement, which save as they go. Read after sign-in from cms-data; nothing on it sends an email.

## November 2026

- **Nov 30:** Hold Invoicing marks a certification Do Not Invoice (who to talk to first, and why) everywhere it could be invoiced; Remove This Invoice takes off an invoice raised by mistake, keeping a copy.
- **Nov 30:** Background problems now show on System Health instead of pop-ups. The red "some records did not load" pop-up is gone: Jonna sees each problem on a new System Health view (under Setup, only for her) with since when and what fixes it, and staff see one quiet line only when the page they are on is missing records. MISMO Money's amber "older than expected" dot moved there too, and the save-will-wait line and DocuSign messages are worded calmly without naming GitHub or flows (CN-120).
- **Nov 29:** Saves wait out GitHub's hourly limit instead of failing: a change is kept, a quiet line says it will save shortly, and it saves by itself once GitHub is ready. Other people's changes now show every 2 minutes (3 when the page is idle; the Activity log every 15) instead of every minute, never in a hidden tab, and straight away when you come back to it (CN-117).
- **Nov 26:** The masthead on every CMS page (My Approvals, Help, Sent Emails, the Playbook, CMSP & AMSP, Completions, Scorecards, Portals) now matches the CMS's own: same height, logo box, divider and page name, so the MISMO logo sits in the same spot in every tool. The older December hat code is gone; the shared hat replaces it (CN-053).
- **Nov 26:** December: the shared santa hat sits on the O of the masthead logo on every CMS page (from the shared sign-in, CN-052); the masthead no longer grows taller in December to make room for the older hat, so nothing on the page moves.
- **Nov 25:** The browser's Back button works: it goes to the last page you were on in the left menu and closes an open record panel first; it never undoes a change (CN-033).
- **Nov 25:** Raise the Application Invoice cards take the invoice PDF dropped straight on the card, like a renewal's; it reads the order number and total, then asks before emailing it to the applicant.
- **Nov 25:** Action Queue: the journey line (ten stops, live counts, select a stop to list it) replaces the week strip, and a New Applications tile replaces Next Anniversary.
- **Nov 25:** Start Before Payment is back under its own name; it and Comp the Fee are separate buttons on every unpaid new application.
- **Nov 25:** Start Before Payment opens a new company's portal early while its application carries on as usual; Comp the Fee waives the fee with no invoice and moves it on.
- **Nov 25:** Browser tab icon now matches mismo.org (the shared MISMO icon, on every page).
- **Nov 24:** The certification journey has ten stops, as the process runs today: Application, Agreement, Payment, Portal and Booking, Demonstration or Review, Evidence, Results, Remediation, Mark License, Certified (Programs and Lifecycle, the Action Queue journey and each record's stepper).
- **Nov 24:** Member 360 shows each company's certification activity (stage, fee, invoice, payment, next step) from the CMS, read only and refreshed whenever a stage or payment changes.
- **Nov 22:** Chase Later shows the day each chased card comes back: a week after its reminder goes (also on the week strip).
- **Nov 22:** Changes go live only after every check passes ("Checks and Publish"); a change that fails a check is not published.
- **Nov 22:** Action Queue tiles list who is in each (up to three, then See All), every row the same two lines; Prospects show their last program and since when; a company on hold in several programs shows each program.
- **Nov 22:** The FRAME brief moved to Assessor Portal > MISMO > FRAME Practical Exercises, with the four products and who holds each; on Programs it shows only for FRAME.
- **Nov 22:** Programs and Lifecycle are one page, with a How It All Connects line; each stage's "here" count lists who is there (hover or click).
- **Nov 22:** Runs Itself lists what goes out by itself and when.
- **Nov 22:** FRAME exercise assignments, scores, reviews and questions save where the CMS reads them.
- **Nov 22:** Assessor invoices a firm took back no longer count as invoiced on Certification Completions.
- **Nov 21:** Needs You: Contacts Are Right clears a company card until four more reminders go unanswered; renewal notices count as reminders.
- **Nov 21:** With the Assessor counts evidence follow-ups and holds at the assessor's step; the Mark License stage leaves firm boards.
- **Nov 21:** Anniversary countdown tile no longer flickers on load.
- **Nov 21:** My Approvals: Past 60 Days, to keep following up or cancel a renewal.
- **Nov 21:** Company follow-ups wait in Needs You after four unanswered reminders or within 30 days of the anniversary, with the addresses used.
- **Nov 21:** Application agreements: the record shows the signed date and copy; Send an Agreement Reminder for unsigned ones.
- **Nov 21:** Consultant Scorecards page, the same view the company sees, with tools to adjust it.
- **Nov 21:** Start Before Payment moves an unpaid first certification on without waiting.
- **Nov 21:** Each certification has its Company Portal; All Portals shows the live portals with Initial and Renewal examples.
- **Nov 21:** Chase Later and Raise an Invoice tiles on the Action Queue; Raise the Application Invoice for new applications.
- **Nov 21:** Email Playbook: Approve This Email on held emails; Invoices and Reminders group first.
- **Nov 21:** Certification Completions is a view inside the CMS (Records and Reporting).
- **Nov 20:** Update Their mismo.org Listing is one press: Approve and Publish.
- **Nov 20:** CMSP & AMSP: one program at a time, guided tours for new and renewing CMSPs and AMSPs, and a Help tab.
- **Nov 19:** Website Card: Publish to mismo.org. Follow Up cards: Send a Payment Reminder and Send a Booking Reminder.
- **Nov 18:** A read-only copy of each assessor firm's invoices feeds Certification Completions.
- **Nov 16:** Renewals: In Progress list with Download for Excel.
