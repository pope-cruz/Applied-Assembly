# Applied Assembly (formerly Brie)

## Register

product

## Users

Student organization officers and community organizers planning recurring, small-team events; volunteers checking assignments and the schedule on phones. An organizer may belong to multiple organizations, but works in one workspace at a time.

## Product purpose

What ships is the event loop. Give a team one place to plan responsibilities, follow an event schedule, and retain trustworthy attendance history when leadership changes. Home shows open to-dos. After an event, the workspace records who attended.

That is a free internal operations tool. It is not a public event marketplace, registration platform, or member-management CRM. The original scope is in [MVP.md](MVP.md).

The landing line, “the infrastructure for technical communities,” is ahead of the product. The workspace does not record what a night produced, or the mentors, speakers, and sponsors a community would ask again. That record is the current roadmap in [POST_MVP_ROADMAP.md](docs/POST_MVP_ROADMAP.md#current-roadmap-the-community-record-2026-10-14). Do not describe it as available.

## Product shape

**Type it like a Sheet, see it like a Calendar, check it on your phone.**

Brie's real alternative is a free Google Sheet that everyone already knows. Brie must be faster than a blank Sheet from the first minute, and then win on what a Sheet cannot do cheaply: time math, a personal view on a phone, and a clean printout.

- **One page per event, ordered by time.** An event is a single page with three sections: Before (to-dos), Day of (the run of show and team briefing), and After (attendance). Tasks, schedule, and attendance are phases of one event, not separate places.
- **Sheet-fast entry.** Keyboard first, few fields, the next row pre-filled from the last. Editing a row feels like typing in a spreadsheet, not filling out a form.
- **Calendar-clear shape.** The event day can be seen as a time grid where block height is duration, with a column per person.
- **Phone-first reading.** Members open on what is theirs: now, next, and their to-dos. One column, full notes, no side-scrolling.
- **Everyone sees everything; views filter, never hide.** "Mine" narrows a list; it is not a permission.
- **The PDF is how a plan leaves the team.** Volunteers, venue staff, and speakers without accounts get a downloaded PDF, for everyone or one person.

Not borrowed: spreadsheet formulas, formatting, or custom columns; calendar invites, recurrence, or sync; live show-calling, timers, or per-department columns from production rundown software.

## Name in the app

The app at `/app` shows the Applied Assembly name and the four-block mark (its fourth block in signal orange) wherever it showed the Brie wordmark; the rest of the app keeps its quiet neutral palette, per [DESIGN.md](DESIGN.md). Where copy named the product as the actor (“Brie emails your teammate”), it says “we.” Sign-in and invitation emails and the MCP server's display title say Applied Assembly. Identifiers stay `brie`: storage keys, CSS classes, `brie.*` schema versions, and the MCP server's machine name, so saved preferences and existing assistant connections keep working.

## Brand personality

Operational, intentional, calm. Use direct language: “Assign task,” “Add segment,” “Import attendance.” Explain the consequence of a change in ordinary language.

## Surface boundary

The public landing page at `/` sells the product by showing it, under the Applied Assembly brand: “The infrastructure for technical communities,” for university tech clubs, hackathon teams, dev and AI meetups, and developer relations. Keep Helvetica Neue, the four-block mark, a photo from a real community event (see [LICENSING.md](docs/LICENSING.md#bundled-assets)) dithered in signal orange under a schematic grid as the brand frame, and the graphite-and-signal palette, with mono labels for section numbers and small print. Every section pairs a short two-tone claim (the claim in ink, the explanation in slate) with an animated drawing of a real screen: the event page, keyboard entry, the day-of calendar, the phone view, the PDF, venue requests, attendance history, and an assistant draft. Rules:

- Show only what the product does today, with fictional workspaces, people, and counts. No customer logos, testimonials, or metrics until they are real and permitted.
- The landing “Next” section still lists four Exploring cards: sponsors, projects and judging, mentors and speakers, and co-hosting. Those names are not the build order. The roadmap is one sequence — outcomes on the event, then one bench with those roles, then drafts that start from that record. Co-hosting stays parked. The page has not been rewritten to this sequence. Until it is, leave the four cards as not-built, and do not add a fifth.
- Mockups are decorative (`aria-hidden`); the surrounding text must carry the meaning on its own.
- Animations play only while on screen and loop. Under reduced motion they hold their finished state, and shaders stop.
- Every call to action goes to `/app/sign-in`; sign-up is open and free.

Application styling rules do not apply to it, and its large headings, gradients, and shaders never move into `/app`.

For the authenticated application, the primary reference is the desktop product interface presented on [aside.com](https://aside.com/). Borrow compact navigation, quiet surfaces, and disciplined component proportions. Do not borrow its brand, browser controls, AI functionality, or marketing composition.

## Design principles

1. Put the next operational action beside the information it changes.
2. Fewer fields beat more options. Every field must earn its place against a blank spreadsheet row.
3. Prefer readable lists and schedules to dashboard decoration.
4. Make ownership, dates, time zones, and save status explicit.
5. Preserve history without turning it into surveillance or a score of people.
6. Keep administration small enough for next semester’s officers to understand.

## Anti-references

Generic KPI-card dashboards, ornamental gradients, oversized greetings, decorative charts, glass panels, colorful navigation tiles, and marketing imagery inside working screens.

## Accessibility and inclusion

Planning baseline: WCAG 2.2 AA, complete keyboard access, reduced motion, labeled controls, explicit state text, and usable 320px-wide layouts. Mobile use is essential for task completion and reading the run of show. These are proposed implementation requirements, not claims of existing compliance.

## Planning status

This document records the product direction. The event loop is implemented; release acceptance is still in progress. See the [completion ledger](docs/SLICE_STATUS.md) for verification evidence. The [post-MVP roadmap](docs/POST_MVP_ROADMAP.md) records the community record as the current work, and the finished attendance, venue, and assistant sequence beneath it. Read [DESIGN.md](DESIGN.md), [architecture](docs/ARCHITECTURE.md), and [implementation slices](docs/IMPLEMENTATION.md) together.
