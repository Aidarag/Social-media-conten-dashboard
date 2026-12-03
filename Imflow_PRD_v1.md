# imflow. / Product Requirements Document

**Version 0.1 · November 29, 2026 · Discovery draft**

### Product vision

A personal creator workspace that turns spontaneous ideas into intentional publications and social media performance into actionable decisions. One creator, five accounts, distinct identities. Imflow is a planner and strategist, not a publishing platform or media storage service.

### Problem statement

Ideas arrive at unpredictable moments, content planning is fragmented, and analytics across accounts are difficult to translate into decisions. A single generic strategy would ignore the different purposes of personal storytelling, dance, professional content and community communication.

### Product principles

Capture quickly; develop deliberately; plan realistically; learn from evidence. Keep the interface calm and calendar-forward. Never require daily posting, media uploads or automatic publishing. Preserve creative ownership.

### What to borrow from the reference — and why

| Reference pattern | Imflow adaptation |
| --- | --- |
| Simple metric cards and date filters | Use account-specific performance and meaningful comparisons. |
| Ideas / Research / Develop / Film | Use one flexible pipeline with optional stages; not separate mandatory workspaces. |
| Top posts and working/not working | Explain evidence and uncertainty; suggest experiments rather than copy successful posts. |
| Posting consistency | Measure against self-defined targets, not an arbitrary daily cadence. |

Source: three user-provided Yukio Beauty dashboard screenshots and the product discussion. The screenshots do not establish how its integrations work.

## 01 / Experience and navigation

| Area | Requirement |
| --- | --- |
| Overview | Five account cards with followers, views, engagement and change indicators; 7/30/90-day filters; weekly priorities; quick idea capture; upcoming calendar. |
| Content Planner | One idea database with list and pipeline views, search, account filters, status counts and a large calendar view. |
| Analytics | Account and post-level metrics, historical comparisons, top posts, posting consistency and best-day analysis. |
| Strategy | Separate page for evidence-backed insights, experiments, hashtags and optional account-specific trends. |
| Goals & Targets | Account-level goals for followers, views, engagement and publishing frequency; progress and deadlines. |
| My accounts / Settings | Clickable sidebar accounts; connection status, data freshness, calendar preferences and export controls. |

### Account identities

TikTok — Im’s Adventures: original personal storytelling. TikTok — Dance: dance content and relevant trends. Instagram — Personal: personal updates. Instagram — ISA: community and campus communication. LinkedIn: professional projects and career content. Names are working labels to confirm.

### Visual direction

Light cream canvas, lavender accents, soft pink and muted green; spacious cards, readable typography, large calendar, responsive sidebar. Show positive and negative changes with labels as well as color. Desktop-first planning with mobile-friendly quick capture.

## 02 / Core workflow: idea to publication

The central product decision is to make the planner a single connected workflow, rather than a collection of disconnected to-do lists.

| Capture | Develop | Prepare | Publish & learn |
| --- | --- | --- | --- |
| Idea title + description | Optional research, hook, message, outline | Film/edit or draft; mark ready; schedule | Manually confirm publication; link results |

### Quick Idea Capture (+)

Required: title and short description. Optional: intended account (or “Not sure”), audience, intended message, format and notes. Save immediately without a date. The expanded editor allows research links, captions, hashtags and a script or outline; no media upload.

### AI idea assistant

On request, summarize the idea, recommend one or more suitable accounts, explain the fit, suggest format and next steps. Use account identity and available historical metrics. Clearly distinguish data-backed recommendations from editorial suggestions. User can accept, edit, reject or skip; never overwrite the original idea.

### Pipeline and calendar

Proposed statuses: Idea → Research (optional) → Develop → Produce → Ready → Scheduled → Published. Permit skipping, reversing and editing stages. List and board views share the same records. Show counts for in progress, ready and published. Assigning a date creates a calendar entry; rescheduling updates the same record.

### Stories

Lightweight recurring reminders, such as “Share a personal update today.” Dismiss, snooze or mark done. No requirement to develop a story as a full content item. Apple Calendar integration is desired, subject to technical validation; an ICS export is a possible fallback.

### Acceptance criteria

An idea can be saved without an account or date; AI is optional; one record appears consistently in list, pipeline and calendar; a published item retains its history; reminders can be managed independently.

## 03 / Analytics and strategy

| Metric | Definition / guardrail |
| --- | --- |
| Followers / net growth | Latest count; end minus start for selected period when snapshots exist. |
| Views / posts | Platform-reported views and published post count for selected period; distinguish unavailable data from zero. |
| Engagement | Interactions divided by views or reach, explicitly label denominator; compare only compatible definitions. |
| Watch time / retention | Platform-reported average watch time; average watch time divided by duration where appropriate. |
| Posting consistency | Completed planned posts / planned posts for the period; no target means not applicable. |
| Best day to post | Compare historical post performance by weekday; display sample sizes and avoid strong claims from sparse data. |

### Analytics requirements

7/30/90-day filters; previous equivalent period comparisons; views trend; audience by account; top posts sortable by available metrics; individual post detail; data source and last updated timestamp. Do not sum followers as unique people or average incompatible engagement rates.

### Strategy requirements

Show what is working, what is not, why the pattern may matter, and a suggested experiment. Track hashtags associated with outcomes without claiming causation. Dance trends are opt-in; Im’s Adventures recommendations prioritize original storytelling. Trending-topic sources remain unverified and are deferred until a reliable source is selected.

### Reports

Export weekly and monthly PDF summaries with date range, account filters, key metrics, top posts, goal progress, data limitations and next actions. Never fabricate missing metrics.

## 04 / MVP, implementation and validation

| Priority | Scope |
| --- | --- |
| P0 — Core MVP | Account profiles, overview, idea capture, shared pipeline/list/calendar, story reminders, manual publishing confirmation, goals, analytics from available manual inputs, basic PDF export. |
| P1 — Intelligent planning | AI idea assistant, account recommendations, rule-based strategy, richer reporting and historical comparisons. |
| P2 — Integrations | Automated platform analytics, Apple Calendar sync, hashtag/trend feeds where permitted and reliable. |

### Proposed architecture

Responsive web app; authenticated single-owner workspace; relational storage for accounts, ideas, calendar entries, goals, post metrics and snapshots; server-side AI and integration credentials. Use least-privilege access, secure secrets, backups and export/delete controls. No automatic posting.

### Success measures — proposed, not validated

Capture an idea in under 60 seconds; complete weekly planning in under 15 minutes; track the proportion of planned posts published; review strategy weekly; monitor data freshness and AI recommendation acceptance. Establish baselines before setting performance targets.

### Open questions and risks

Confirm platform account types and API permissions, analytics availability and costs, Apple Calendar sync options, reminder delivery, AI provider and monthly budget, and exact account labels. Manual metric entry is a proposed fallback, not a confirmed preference; no media uploads remain required. The meaning of the previously discussed “Upgrade” button is unresolved; use change indicators until clarified.

### Release gate

Validate the capture-to-calendar workflow with real ideas, verify metric calculations against known inputs, test missing data and account isolation, check responsive layout and PDF export, and confirm integration feasibility before promising automation.
