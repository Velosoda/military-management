# Game component foundation (ENV-02-T07)

## Kickoff agreement

The user's priority is a command overview: inbox/alerts from the previous advance must be prominent; all ongoing activity should be visible, including procurement, military orders, projects, training, and other work. Military-wide equipment, budget, and other state totals should be available. Army, Navy, Air Force, and user-defined branches should support drill-down. Settings, help, advance-time controls, and navigation should be accessible around that information.

Home-screen placement remains undecided. This ticket establishes presentation contracts and a sample composition, not a new canonical home route or functioning gameplay systems. GDD §13 already identifies the Inbox as the primary information entry point; SDD §20 assigns navigation and real screens to their owning tickets. The sample places the previous-advance inbox first. Its navigation links move within the sample; settings/help/advance-day controls remain disabled. Actual navigation belongs to ENV-02-T08, and time advancement retains the existing Advance Day semantics until its own requirements are addressed.

## Ownership and contracts

The folder layout groups components by feature and keeps cross-feature presentation shared:

```text
components/
  ui/                     # Base UI / shadcn primitives
  game/
    inbox/                # InboxSummary
    activity/             # WorkQueue
    military/             # MilitarySummary, ReadinessIndicator
    shared/               # DataTable, StatusBadge, IntelConfidence
    __tests__/            # Cross-feature rendering contracts
```

As actual pages arrive, page-specific sections stay with their page; reusable feature pieces stay here. Add subsection folders as they earn their place. See `react_standards.md` for the organization convention.

Components live in `apps/desktop/src/components/game`. They consume presentation data and callbacks. They never query SQLite, invent game transitions, calculate readiness thresholds, or store campaign state. Application read models own aggregation, interval filtering, formatting, and activity eligibility.

| Component            | Contract                                                                                                                                                                                                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable<T>`       | TanStack Table v9 adapter with stable caller row IDs, typed columns, accessible sort controls, caption, and explicit empty message. Consumers own filtering and actions. Keep column/data references stable when their contents have not changed.                                                                    |
| `StatusBadge`        | Required visible label and an optional semantic tone. Tone is presentation, not a domain status enum.                                                                                                                                                                                                                |
| `ReadinessIndicator` | Supplied percentage and explanatory text. Unknown or invalid values render unavailable, never zero. A known zero remains zero. No color thresholds or readiness formula are inferred.                                                                                                                                |
| `IntelConfidence`    | Supplied unknown/reported/confirmed presentation classification and a supplied observation/update label. Does not promote reported information to confirmed or infer staleness from wall-clock time. These are UI contracts, not new simulation knowledge rules.                                                     |
| `InboxSummary`       | Caller-provided reports for an explicitly labeled last-advance interval. Each report preserves its priority, summary, timestamp, and ID callback. An empty interval has an explicit message.                                                                                                                         |
| `MilitarySummary`    | Labeled, preformatted totals with units/context and an as-of label. Missing values must be explicit, not defaulted to zero. No finance model or equipment aggregation is embedded.                                                                                                                                   |
| `WorkQueue`          | All caller-provided ongoing work, including blocked/paused items. Nonempty category strings are extensible; this is not a fixed list of domain order kinds. IDs must be unique across activity types (namespace them upstream). The component owns only its local category filter; timing is supplied, not inferred. |

The command preview demonstrates two consumers of DataTable, a custom Coast Guard branch, and a Maintenance activity alongside the four requested categories. Branch selection is local React state; visible formation rows and branch counts are derived. Report selection stores an ID and derives its content. No Zustand store is needed for this composition. More general hierarchy widgets, selection frameworks, pagination, and domain-specific status enums wait for actual consumers.

Readiness values, budget units, branch composition, dates, and report content in `command-overview-sample.ts` are synthetic. They do not settle economy, readiness-calculation, or future branch-creation design questions. Totals in that fixture describe only its sample formations.

## Validation and manual review

Run `corepack pnpm dev:ui` and open `http://127.0.0.1:5173/?preview=command`. The fixture is development-only; its JavaScript is excluded from production.

1. Review the inbox first and open a report. Verify the previous advance's interval, the request text, and keyboard dismissal.
2. Confirm personnel, equipment by type, budget, and formation totals are visible.
3. Confirm procurement, military orders, projects, training, and maintenance all appear. Filter an activity type, restore all activity, and sort by activity name. Blocked work stays visible.
4. Select each branch, including Coast Guard, and inspect its formations. Show all branches again. Check unknown readiness remains unavailable, and reported intelligence retains its earlier timestamp.
5. Check narrow layouts: tables may scroll horizontally within their own region; page-level horizontal overflow should not be required.

`corepack pnpm check` runs component rendering contract tests using the existing Vitest/React server renderer, alongside the existing suite. Those tests cover visible text, missing data, and accessibility markup; browser smoke verifies interactions. This does not complete the separate React Testing Library or Playwright infrastructure tickets. `corepack pnpm build:ui` verifies strict types and production compilation.
