# CharWeave
## Complete product, design, architecture, infrastructure and implementation specification

| Attribute | Value |
|---|---|
| Product | **CharWeave** |
| Publisher | Chartaab (چارتاب) |
| Repository proposal | `chartaab/charweave` |
| Tagline | Connect teams, organize work, deliver together. |
| Document version | 1.0 — 25 November 2026 |
| Product type | Open-source, self-hosted corporate work management |
| Delivery | Source repository, Docker Compose, versioned container images, REST API and administrative CLI |
| Status | Engineering specification; not an implemented or tested application |

> This document is a contract for engineers and coding agents. Requirements marked MUST are release gates for the corresponding phase. Code and configuration examples are implementation blueprints, not claims of functioning artifacts. The project name and repository slug are proposals; trademark, package and organization availability are not established. All product features described are proposed CharWeave features unless explicitly attributed to another product.

## Contents

1. Product vision and scope
2. Competitor research and feature inventory
3. Release scope and feature catalogue
4. Organization, workspace, project and access model
5. Accounts, teams and administrative CLI
6. Issues, workflows, tables and boards
7. Agile planning, sprints and releases
8. Collaboration, files, time tracking and knowledge
9. Automation, integrations and developer interfaces
10. Architecture and technology stack
11. Repository layout and implementation boundaries
12. Database and transaction model
13. API specification and real-time updates
14. Frontend and Chartaab design system
15. Bundled Chartaab theme
16. Docker Compose, bootstrap and deployment tutorial
17. Security architecture and threat model
18. Background processing and operational console
19. Observability, backup, recovery and upgrades
20. Implementation sequence and milestones
21. Verification and acceptance criteria
22. Release engineering and open-source governance
23. References and unresolved decisions

---

## 1. Product vision and scope

CharWeave is Chartaab's self-hosted system of record for planning, assigning, executing and reviewing work. It should be usable by a small software team, a product organization, a bank's internal engineering group or a consulting company serving multiple clients. A single installation hosts an organization and multiple isolated workspaces; each workspace may contain multiple projects, teams, views and access policies. Organizations requiring separate legal/security boundaries deploy separate installations in the first release. No SaaS account, external database, proprietary API, mandatory AI service, or license activation is required to run the core product.

### 1.1 Design goals

- Trello-like low-friction visual work organization; Jira-like software delivery and permission controls; ClickUp-like configurable work objects and reporting. Do not copy UI, branding, source code or proprietary integrations.
- An administrator with server access creates the initial administrator through a CLI; there is no default password and no open sign-up. The administrator creates users and initial passwords, groups them into teams, assigns granular roles and shares only relevant work.
- The product supports distinct tables/lists and boards, custom columns and field types, issue forms, configurable statuses, task relationships and Scrum/Kanban. A table is a saved, permission-controlled projection of work items, not a dynamically created physical SQL table.
- A complete core installation starts with `docker compose up --build -d` from a release checkout after Docker is installed. The system initializes persistent secrets, database roles, schema, storage and workers automatically. The administrator CLI is a deliberate post-start enrollment operation, not a missing dependency or database migration step.
- Privacy and security by default: explicit access, private files, revocable sessions and machine credentials, auditable administration, no telemetry unless opted in, open-source dependencies with reviewed licenses.
- English first; Persian and RTL support designed from the beginning. Use the approved Chartaab design tokens and brand assets.
- Maintainable modular monolith plus a worker process from the same codebase. Optimize measured bottlenecks, not hypothetical scale.

### 1.2 Actors and usage scenarios

| Actor | Primary use |
|---|---|
| Installation administrator | Provision accounts, recovery, workspace administration, security settings, operations |
| Workspace administrator | Manage workspace membership, teams, roles and shared templates |
| Project manager / product owner | Backlog, priorities, roadmap, sprint goals, releases, dashboards, approvals |
| Team lead / Scrum master | Sprint planning, WIP policies, workload, impediments, retrospectives |
| Engineer / contributor | Issues, subtasks, attachments, worklogs, transitions, comments, reviews |
| Client / guest | Read or contribute to explicitly shared projects or items; no unrelated directory access |
| Auditor | Authorized read-only audit/export access; no content access by default |
| Integration identity | Narrowly scoped machine access to specified projects and operations |
| Server operator | Deployment, backup, upgrades, CLI recovery; trusted with host-level data |

### 1.3 Non-goals and scope control

Not a complete clone of three commercial platforms. Their capabilities vary by plan, product version and companion products (e.g. Jira Service Management and Confluence). Dedicated ITSM, email hosting, full chat/voice/video, spreadsheet formula engines, marketplace execution of arbitrary code, a general-purpose BI warehouse, enterprise identity provisioning and autonomous AI are not initial-release dependencies. A future phase may extend selected capabilities without pretending that every commercial add-on is included. This keeps the open-source core practical for a small engineering team.

## 2. Competitor research and feature inventory

The following synthesis is based on official product documentation checked for this specification. It is a broad functional benchmark, not an exhaustive entitlement comparison, nor a claim of current plan availability. P0 = mandatory first production release; P1 = next work-management expansion; P2 = advanced or optional integration. A dash means no direct equivalent is assumed, not proof of absence.

| Capability family | ClickUp reference | Trello reference | Jira reference | CharWeave decision |
|---|---|---|---|---|
| Hierarchy | Workspace, space, folder, list | Workspace, board, list, card | Space/project, work item | P0 organization/workspace/project/collection, unified item |
| Lightweight visual planning | Board | Drag/drop cards, lists | Kanban boards | P0 board with keyboard and bulk move |
| Structured tracking | Tasks, subtasks, custom types | Cards, checklists | Issues, work types | P0 issues with types and hierarchy |
| Fields | Custom fields, estimates | Card fields | Field configuration | P0 typed fields, P1 formula/rollup |
| Workflow | Statuses and actions | List movement, rules | Statuses, transitions, validation | P0 workflow versioning and guards |
| Sprint planning | Sprints and points | Board-based planning | Scrum backlog, sprints | P0 first-class sprint lifecycle |
| Views | List, table, calendar, Gantt, workload | Board, table, timeline, calendar, dashboard | Board, backlog, timeline, reports | P0 list/table/board/backlog/calendar; P1 timeline/Gantt/workload |
| Relationships | Dependencies and links | Card links | Work item links, epics | P0 blocking, relates-to, duplicate, parent-child |
| Collaboration | Comments, docs, chat | Comments and activity | Comments and activity | P0 comments, mentions, activity; P1 docs; P2 chat |
| Time | Tracking, estimates | Extensions and workflows | Worklogs/estimates | P0 manual worklogs; P1 timer and capacity |
| Files | Attachments | Attachments | Attachments | P0 authenticated uploads, download, limits, quarantine |
| Automation | Triggers/actions | Rules, scheduled rules, buttons | Rules and workflow actions | P0 core rules and logs; P1 rich branching/webhooks |
| Reporting | Dashboards and goals | Dashboard views | Sprint, velocity and flow reports | P0 basic sprint/flow; P1 configurable dashboards, goals |
| Access | Workspace roles and sharing | Board roles and observers | Permission schemes | P0 scoped RBAC plus resource restrictions |
| Releases | Planning and milestones | Board-based planning | Versions/releases | P0 release tracking, P1 CI linkage |
| Intake | Forms | Cards, integrations | Work-item creation and forms | P1 forms and approval templates |
| Personal planning | Home, reminders | Planner, inbox | Assigned work | P0 my work, notifications, due dates; P1 personal reminders |
| Integrations | API, integrations | REST API, Power-Ups | Development tools, APIs | P0 REST and machine credentials; P1 GitHub/GitLab, webhooks, import |
| Knowledge | Docs, whiteboards | Card notes/attachments | Linked knowledge products | P1 Markdown docs/wiki; P2 whiteboard |
| AI | Optional AI tooling | Optional integrations | Optional AI tooling | P2 opt-in provider/MCP; never required for installation |

Sources: [ClickUp core capabilities](https://help.clickup.com/hc/en-us/articles/6311563319063-Core-ClickUp-features), [customization](https://help.clickup.com/hc/en-us/articles/9559764679831-Customizable-ClickUp-features), [views](https://help.clickup.com/hc/en-us/articles/6329880717719-Intro-to-views), [Trello resources](https://support.atlassian.com/trello/docs/resources/), [Trello feature tiers](https://support.atlassian.com/trello/docs/which-trello-plan-is-best-for-me/), [Trello automation](https://support.atlassian.com/trello/docs/create-and-manage-automations), [Jira planning](https://support.atlassian.com/jira-software-cloud/docs/create-and-plan-work-with-scrum-and-kanban/), [Jira workflows](https://support.atlassian.com/jira-cloud-administration/docs/work-with-issue-workflows), [Jira reports](https://support.atlassian.com/jira-software-cloud/docs/generate-a-report/). Further references in §23.

## 3. Release scope and detailed feature catalogue

### 3.1 P0 — first production release

| ID | Feature | Required behavior |
|---|---|---|
| ACC-01 | Local login | Unique normalized username, password, secure sessions, logout/revoke, password change |
| ACC-02 | CLI bootstrap | Create first installation admin interactively; safe repeat/recovery; no shared credentials |
| ACC-03 | User lifecycle | Create, activate, suspend, reactivate, reset temporary password, archive, transfer responsibilities |
| ACC-04 | Security | TOTP MFA with recovery codes; require MFA for administrators on corporate profile |
| ORG-01 | Workspaces | Create/archive, default timezone/locale, member and team administration |
| ORG-02 | Teams | Nested membership not initially supported; one person may join multiple teams; team lead |
| ORG-03 | Roles | Custom roles from permission catalogue, workspace/project/team/user grants, effective-access inspection |
| ORG-04 | Private projects/items | Explicit membership, item security restrictions, guest scope, no implicit access through views |
| PRJ-01 | Project | Name/key, description, owner, team, template, status, start/end, archive |
| PRJ-02 | Collections | Separate work lists/tables, per-project configuration, order, archive and move |
| ISS-01 | Issues | Create/edit/clone/archive/restore, stable human-readable ID, rich-text/Markdown description |
| ISS-02 | Issue types | Epic, story, task, bug, subtask, milestone; configurable type fields |
| ISS-03 | Fields | Assignees, reporter, priority, status, labels, start/due date/time, estimate, story points, completion |
| ISS-04 | Custom fields | Text, number, boolean, date, date-time, single/multi-select, user, URL; required/validation rules |
| ISS-05 | Relationships | Parent/child, blocks, relates, duplicates; dependency cycle checks and warnings |
| ISS-06 | Checklists | Named checklist, items, order, completion, optional member/date |
| ISS-07 | Workflow | Custom statuses and transitions, permission guards, mandatory fields, history, versioning |
| ISS-08 | Bulk actions | Assign, change status/priority, labels, move/archive; preview and per-item authorization |
| VW-01 | Board | Kanban columns, drag/drop, quick add, collapse, swimlanes, WIP warning, card display controls |
| VW-02 | Table/list | Custom column order/visibility, sort/filter/group, inline edit, pagination, selection |
| VW-03 | Calendar | Month/week agenda with timezone-correct start/due dates, authorized reschedule |
| VW-04 | Saved views | Personal/shared views, filters, grouping, sort, pin/favorite, view ACL |
| AG-01 | Backlog | Rank, estimate, filter, add to future sprint, move to backlog |
| AG-02 | Sprint | Draft/active/completed/cancelled, goal, dates, capacity, scope snapshots, carryover |
| AG-03 | Reports | Sprint summary, burndown/burnup, velocity, basic cumulative flow and cycle time |
| AG-04 | Releases | Version, target dates, related issues, release notes, status |
| COL-01 | Comments | Threaded replies, mentions, edit history, sanitized rich text, deletion tombstone |
| COL-02 | Attachments | Upload/download, scan/quarantine, preview allowlist, metadata, quotas, authorized links |
| COL-03 | Activity | Change log per item/project, actor/date, permission-aware timeline |
| COL-04 | Notifications | In-app unread/read, mention/assignment/due/sprint events, preferences, optional SMTP |
| COL-05 | My work | Assigned, reported, watched, overdue, upcoming, favorites; global authorized search |
| TIME-01 | Worklogs | Manual duration/date/note, own edit, manager approval optional, estimates vs actual |
| AUTO-01 | Rules | Event or scheduled trigger, simple predicates/actions, run history, retries, loop guard |
| API-01 | Public API | Versioned REST/OpenAPI, scoped machine keys, pagination, idempotency, concurrency |
| OPS-01 | Admin dashboard | Users/teams/roles, quotas, workspaces, audit, health, jobs, backups and diagnostics |
| OPS-02 | Data portability | Permission-aware CSV export and basic CSV import with dry run |
| INF-01 | Self-hosting | One-command initialization, no paid external service, persistence, repeatable upgrades |
| SEC-01 | Isolation | Deny-by-default object authorization across search, reports, files, events, jobs and API |
| DS-01 | Design | Chartaab semantic token integration, accessible keyboard navigation, responsive layout |

### 3.2 P1 — richer project management

- Timeline and Gantt with dependencies, milestones, baseline snapshots, scheduling conflict visualization; explicit working days and critical path assumptions.
- Workload view, team capacity calendars, time-off and capacity plans, time tracking timer, approval and worklog exports; no employee surveillance or hidden activity tracking.
- Configurable dashboards: project progress, workloads, throughput, sprint health, custom filters, charts and saved reports. Goals/OKRs and linked deliverables with clear metric ownership.
- Templates: reusable project structures, issue types, workflow versions, checklists, automation policies and default views; clone without copying secrets or memberships unintentionally.
- Intake forms with field validation, submission permissions, anti-abuse controls, confirmation and resulting issue. Public intake disabled by default.
- Docs/wiki: Markdown pages, revision history, explicit inheritance, links to issues and projects, full-text search. Approvals and review gates, recurring tasks, reminders, custom formula fields from a sandboxed typed AST (no eval).
- GitHub/GitLab integration, webhook deliveries, signed inbound events, PR/commit/deployment links, release-note generation; import mappings for Jira, Trello and ClickUp with explicit unsupported-feature report.
- OIDC SSO, optionally LDAP via a vetted identity provider, group mapping, S3-compatible storage driver, optional ClamAV scanner service, external SMTP, localization packs and Persian Jalali display. Provide portable exports of all workspace data.

### 3.3 P2 — advanced enterprise/optional

Portfolio planning across authorized projects, advanced dependency scheduling, cross-project sprint planning, SLA/approval policies, capacity forecasting, custom report builder, forms conditional logic, whiteboards, custom integration marketplace with isolated external apps, SCIM, external audit sink, offline-capable mobile/PWA, optional AI summarization, triage and search, MCP integration. Do not execute untrusted third-party plugin code inside API workers. Do not promise high availability on a single Compose host.

## 4. Organization, workspace, project and access model

### 4.1 Resource tree and vocabulary

```text
Installation (one corporate organization)
├── Installation administrators / users / system configuration
├── Workspace: Engineering
│   ├── Teams: Platform, Product, QA
│   ├── Project: Payment Platform (PAY)
│   │   ├── Collections: Backend, Frontend, Infrastructure
│   │   ├── Issues: PAY-1 (epic), PAY-2 (story), PAY-3 (bug)
│   │   ├── Workflow versions, custom field definitions, releases
│   │   ├── Boards: Scrum board, QA Kanban
│   │   ├── Views: Bug table, Release calendar, My team's issues
│   │   └── Sprints: Sprint 01, Sprint 02
│   └── Project: Internal tools (INT)
└── Workspace: Client delivery
    └── Project: Customer A (CUSA)
```

Each item has exactly one owning project and one owning collection (or a default collection); views are saved queries, not duplicate issue data. A board represents statuses and grouping over an authorized issue set, and its columns may map multiple statuses. In P0 sprints belong to one project and a designated board; an issue may belong to at most one active or planned sprint at a time, with historical memberships retained. Cross-project plans are later. Project key is unique within the installation and reserved after archive, so an issue key never resolves ambiguously. Moving an item across projects gives a new project-scoped key; preserve redirect aliases and audit events, revalidate fields, status, ACL, sprint and dependencies. Foreign project membership must never be auto-granted by moving an item.

### 4.2 Permission design

Use RBAC for capabilities and resource-level grants/restrictions for scope. Authenticated does not mean authorized. Define explicit actions: `workspace.read`, `workspace.manage_members`, `team.manage`, `project.read`, `project.manage`, `issue.create`, `issue.read`, `issue.edit`, `issue.transition`, `issue.assign`, `issue.archive`, `issue.delete`, `issue.manage_security`, `comment.create`, `comment.moderate`, `attachment.upload`, `attachment.download`, `sprint.manage`, `release.manage`, `view.manage`, `workflow.publish`, `automation.manage`, `report.read`, `audit.read`, `integration.credentials.manage`, `instance.manage`. Add separate export, backup, restore and recovery rights. Never allow arbitrary roles to grant permissions they do not possess; sensitive rights require elevated role and reauthentication.

| Default role | Scope | Read | Write | Administer |
|---|---|---|---|---|
| Installation admin | Installation | Operational metadata; content only via explicit grant/break-glass | Identity/settings | All installation config and recovery |
| Workspace admin | Workspace | Workspace metadata; content per project grants | Workspace config | Workspace users, teams and roles |
| Project admin | Project | Project and allowed issues | Configuration and work | Project members/roles, workflow, views |
| Product owner | Project | Allowed work | Backlog, priority, sprint/release management | Not identity/admin grants |
| Contributor | Project | Allowed work | Create/edit/assign/transition, comments/files as granted | No policy changes |
| Reporter | Project | Allowed issues, optionally own items only | Create and comment | None |
| Viewer | Project | Allowed content | None | None |
| Guest | Explicit shares | Only shared project/items | Optional comment/upload | None |
| Auditor | Installation/workspace | Authorized audit stream | None | No content mutation |
| Integration | Explicit grant | Selected resources | Selected scopes | No human-account admin by default |

Policy algorithm for every action:

1. Resolve active actor, session or API identity and requested resource by server-side lookup; ignore user-supplied workspace identity as authority.
2. Require active installation account, valid credential, active workspace membership (except explicit installation-only actions), and project visibility/membership or explicit guest grant.
3. Collect matching role grants from actor and their active teams at permitted scopes; union allowed capabilities, bounded by issuer's delegated scope and machine credential scope.
4. Enforce explicit resource restrictions and sensitive-item visibility. Deny overrides allow; default deny. A restricted item is visible only to authorized project readers explicitly included in its security group. A shared view cannot widen issue visibility. An assignee, reporter or mentioned person is not automatically granted access.
5. Evaluate action-specific checks (field-level rules, status transition, archive state, quotas, guest policy). Re-check authorization inside mutation transaction if grants can change concurrently; lock or compare permission epoch, reject stale operation.
6. Apply equivalent filtering to lists, counts, search suggestions, reports, exports, files, notification payloads, realtime subscriptions and background processing. Do not reveal private existence via differing errors; use 404 for inaccessible object IDs where appropriate.

Installation admin can recover data because the operator ultimately controls the host. The UI must not silently grant blanket content access; emergency access requires reason, MFA, time-limited elevation and audit. Instance admin cannot be made cryptographically unable to inspect host data on a single self-hosted deployment. The last active installation admin cannot be suspended, deleted or stripped of the role. Define and test permissions as code plus database-backed role definitions; the UI permission editor is a client of the same policy API, not the policy authority.

### 4.3 Effective access test example

Alice belongs to Engineering and Platform with `issue.edit` on PAY. Bob is a client guest on CUSA. A shared table links PAY-12 and CUSA-5: Bob sees only CUSA-5 if granted; a search for PAY-12 yields no result; no PAY attachment URL, comment excerpt, count, realtime event or notification escapes. If Alice is removed from Platform and has no other PAY grant, her active browser subscription stops exposing PAY data and subsequent mutations fail. Existing downloaded copies cannot be recalled; document this limitation.

## 5. Accounts, teams and administrative CLI

### 5.1 Initial provisioning

After `docker compose up --build -d` and readiness, from the host:

```bash
docker compose exec api charweave admin create --username admin --email admin@example.org
# Interactive hidden password and confirmation; choose a unique password.
# Output: account ID, role, enrollment status; never echo password.
```

Implement `charweave` as a dedicated Node executable packaged into the API image. It uses the same domain services, password policy and audit writer as the API, via a local trusted CLI entrypoint; do not expose bootstrap as an anonymous HTTP route. The CLI creates the first installation admin transactionally under an advisory lock. If an admin exists, `admin create` refuses by default; `admin recover` uses an explicit host-operator confirmation and produces an audit record. CLI commands do not require access to migration-superuser credentials. Restrict Docker socket and host permissions: shell access is a privileged recovery boundary.

```text
charweave admin create --username <name> --email <email>
charweave admin list
charweave admin recover --username <name> --reason <reason>
charweave user create --username <name> --email <email> [--workspace <slug>]
charweave user suspend <id> --reason <reason>
charweave user reset-password <id>             # hidden prompt, revoke sessions
charweave user revoke-sessions <id>
charweave doctor [--json]
charweave jobs list [--state failed]
charweave jobs retry <id> --reason <reason>
charweave version
```

For automation accept a protected `--password-stdin` mode only on explicitly authorized commands; never pass a password as an argument, env variable or log. Interactive CLI is default. Exit codes: 0 success, 2 invalid invocation, 3 conflict/not found, 4 policy violation, 5 infrastructure failure. Output secrets only through explicitly designated one-time interactive display or protected delivery. CLI and API audit must record source, operator identity where available and reason without claiming verified host-user identity when none is available.

### 5.2 Admin web tutorial

1. Sign in using initial credentials; enroll MFA, save recovery codes offline, set organization name and timezone. If MFA required, block privileged operations until enrollment finishes.
2. Create a workspace (e.g. Engineering); choose default privacy = private; create teams Platform, Product, QA.
3. Create local users: username, display name, email, temporary password entered or cryptographically generated, expiry and must-change flag. Never show password after creation. Provide initial credentials through a secure out-of-band channel; do not email plaintext passwords.
4. Assign users to workspace and teams. Create custom roles from the permission catalogue and bind them to team or user at workspace/project scope. Inspect effective permissions before saving. Limit grants to delegable rights.
5. Create project PAY from a Scrum template, choose issue types, fields, statuses and transitions, then add collections Backend and QA. Create a table view for bugs and a Kanban board for development; grant viewers/contributors per project and view.
6. Configure notification preferences, file quotas, retention, optional SMTP and webhook destinations. Enable only required integrations.
7. Verify using a test contributor and guest account that restricted content cannot be seen or modified. Review audit log and test backup before production use.

### 5.3 Account state machine

`INVITED/PROVISIONED -> ACTIVE -> SUSPENDED -> ACTIVE -> ARCHIVED`. P0 no open registration. Temporary credential has expiration and forces password replacement before regular session use. Suspension revokes sessions and keys issued to that identity, stops new notifications and assignments, retains historical attribution. Reassign outstanding work explicitly. Recovery is through CLI or authenticated authorized admin, not security questions. Password changes invalidate other sessions and rotate session ID; recovery invalidates all sessions and MFA as appropriate with explicit audit. Usernames normalized with a documented allowlist (e.g. ASCII username for P0, Unicode display names); store original and canonical value with uniqueness. Avoid confusing lookalike identifiers. Email can be optional for local-only accounts, but verified delivery is required for reset/invite flows involving email.

## 6. Issues, workflows, tables and boards

### 6.1 Canonical work item fields

`id` UUID; `workspace_id`, `project_id`, `collection_id`; `number`, `key`; `type_id`; `title`; sanitized structured `description`; `reporter_id`, assignees and watchers; `status_id`, `workflow_version_id`; `priority` (urgent/high/normal/low/none); labels; `parent_id`; `start_date`, `due_date` OR `due_at` with timezone rules; `estimate_minutes`, `story_points` numeric nonnegative; rank; `resolution`; `completed_at`; `created_at`, `updated_at`; `version` optimistic concurrency; `archived_at`; item security mode; optional release. Use UTC instants for timed deadlines and a separate SQL DATE for date-only deadlines; preserve intended local date and IANA timezone. Due date-only means end of local business/calendar day per project rule, not midnight UTC. Distinguish no estimate from zero.

Title, description and comments have bounded size; rich-text is a validated AST with safe rendering; Markdown import/export supported. No raw unsanitized HTML. Issue types and custom fields can specify required fields, defaults, enum options, edit permissions and constraints. Custom fields stored as typed definitions and values, not user-supplied SQL. Initial types are text, numeric, boolean, date, date-time, enum, multi-enum, user and URL. Enum values use stable IDs; archive referenced options instead of deleting. Numeric ranges and precision enforced by API and database where possible. Formula field later uses a bounded interpreter and access-aware dependencies; no JavaScript eval or SQL expression injection.

### 6.2 Workflow state machine

Example software workflow: `Backlog -> Ready -> In Progress -> Review -> QA -> Done`, with `Blocked` represented as a flag or separate status depending on project policy; reopened transitions allowed with permission. Status categories are `TODO`, `IN_PROGRESS`, `DONE`; each custom status maps to exactly one category. A workflow is an immutable published version containing statuses, permitted directed transitions, guards, optional validators and action descriptors. Draft edits do not affect live issues. Publish preview enumerates affected items and requires mapping removed states; perform atomic or resumable version migration with locks and audit, never strand items. P0 guards: role/capability, required fields, checklist complete, blocking dependency resolved, explicit transition reason. No arbitrary user-defined code. Server computes allowed transitions; drag/drop is a transition request, not a direct status update.

### 6.3 Dependency graph and hierarchy

Parent-child tree with depth cap (initially 5); cannot create cycles or parent across unauthorized projects. `blocks(A,B)` means B cannot finish under a configured blocking policy until A is resolved. Enforce directed acyclic graph for blocking edges, including concurrent insertions: lock a project/dependency namespace or run serializable transactions with retry and reachability checks. Cross-project links require read rights to both and should not reveal target metadata when later revoked. For P0 restrict blocking edges to a workspace. Related and duplicate edges have separate semantics; normalize symmetric pairs. Reopening predecessor does not automatically reopen successors unless a configured automation does so.

### 6.4 Tables, filters and boards

User-defined table = `view` record containing bounded structured query, column IDs, widths, visibility, order, sorting, grouping and sharing policy. Shared list/table view permissions control discovery and editing of the view configuration, not data authorization. Query AST supports whitelisted fields/operators (`eq`, `in`, `range`, `contains`, `is_empty`, `and`, `or`, `not` with bounded depth). Use parameterized SQL; reject unknown fields; apply authorization before search, grouping and aggregation. Personal view preferences stored separately. Board columns have stable IDs, status mapping, optional WIP threshold and display order. If destination column maps multiple statuses, ask user which transition or use explicit configured default. WIP initially advisory, optional hard limit with transactional count lock. Swimlanes by assignee/priority/epic; drag reorder keyboard equivalent.

Use opaque rank keys/fractional indexing with stable ID tie-break; compute new rank on server between adjacent items, never accept arbitrary client rank. Serialize reorder for a project/status bucket or use version check and retries; rebalance under lock when key space grows. Change status and rank in one transaction. For view-specific sort, disable manual ranking if it conflicts. Bulk actions preview selection and return per-item results; set cap (e.g. 100 synchronous, larger async) and apply policy to each item, not merely the first. Use asynchronous jobs for large imports/exports; partial failures are explicit.

### 6.5 Issue flows

- Quick create from board/list: preselect project, collection, type and allowed default status; title required; submit idempotency key to avoid duplicates; navigate to issue detail. Full form renders field schema and validation.
- Edit issue: client sends version/If-Match; backend checks policy and version, writes changes + event + outbox transactionally; return current projection; conflict UI shows changed fields and allows deliberate reapply.
- Drag issue: validate target column/status, allowed transition and rank neighbors; optimistic UI rollback on 409/403/422; show relevant errors, not internal metadata.
- Archive and restore: preserve history, attachments and issue key; hide by default; hard delete requires separate policy, retention and background cleanup; legal hold or backup retention may prevent immediate erasure.

## 7. Agile planning, sprints and releases

### 7.1 Scrum and Kanban

Project selects Scrum, Kanban or simple template without separate storage model. Scrum includes ordered backlog, future sprints, active sprint board and completed history. Kanban uses continuous flow, WIP and cycle time; no mandatory sprint. Agile board query is constrained to its project, with filters only narrowing the authorized set. Users can rank backlog, split epics into stories/tasks, estimate, set sprint goal, add/remove scope and track blocked work.

Sprint states: `DRAFT -> ACTIVE -> COMPLETED` or `CANCELLED`. P0 one active sprint per project, enforced by partial unique index and transaction. Draft dates and planned capacity can be edited. Start requires goal, timezone-aware planned dates, project membership and no active sprint. Snapshot committed membership and estimates at actual start. All post-start changes recorded as scope delta (including estimate changes); no silent rewriting historical commitment. Completion requires review of incomplete items, destination (backlog or next draft sprint), completion timestamp and outcome; transactionally snapshot completed work, move incomplete work and close sprint. Cancel retains history, moves items back with reason. Distinguish archived issue from completed work. Only permitted sprint managers may start/close; concurrent operations return conflict.

### 7.2 Metrics and definitions

Let `S0` be original committed issue set, `e0(i)` estimate at start. Let `S(t)` be sprint membership at time t, `e_t(i)` estimate then, `done_t(i)` status category at t. Define `scope(t)=sum(e_t(i) for i in S(t))`, `remaining(t)=sum(e_t(i) for i in S(t) if not done_t(i))`, and `completed(t)=scope(t)-remaining(t)`. Show unestimated count separately; do not silently treat missing estimates as zero. Burndown plots remaining and optional ideal line; burnup plots completed and scope. Velocity = completed estimate at close (with committed vs added-scope breakdown); do not compare different teams as performance scores. Cycle time = elapsed from first defined in-progress transition to final done within reporting policy; lead time = creation to done; record reopened items and document report semantics. Cumulative flow uses status-category counts reconstructed from historical events. Throughput = count of completed issues in interval. All metrics derive from retained events/snapshots rather than present-day status. Apply viewer's issue visibility to reports; label restricted views as partial and avoid leaking hidden aggregate counts. Store metric algorithm version.

### 7.3 Releases and roadmap

Release has stable ID, project-scoped version name, optional target date, actual release time, status (`PLANNED`, `IN_PROGRESS`, `RELEASED`, `ARCHIVED`), description and included items. Completion may warn if unresolved items remain, with configurable permission to override; release notes generated from authorized issue titles/descriptions and manually editable. P1 Git integration links PR/build/deploy records; issue status is not proof of successful deployment. Roadmap groups epics/milestones/releases and dependencies; P0 basic release list/calendar, P1 timeline/Gantt. Preserve history when moving issues between releases.

## 8. Collaboration, files, time tracking and knowledge

### 8.1 Comments, mentions, activity and notifications

Comments belong to issues; optional reply-to ID (bounded thread depth), sanitized rich text, author, created/edited timestamps, version and deletion tombstone. Author can edit own comment per policy; moderators can remove with reason. Mentions resolved by ID, only to users allowed to read the issue. Watchers receive selected events if still authorized at dispatch time. In-app notification records store resource ID and minimal event type; generate sensitive preview only at render after reauthorization; no private title in generic email subject unless recipient and policy allow. Notification center supports read/unread, grouping, mark-all and preferences. Optional SMTP/PostCairn integration; core operation works without SMTP. Digest and reminder jobs use timezone and quiet-hours preferences, deduplicate by event/recipient/channel. Per-item activity is user-visible domain history; security audit is separate, restricted and append-only to app role.

### 8.2 Attachments and secure file handling

P0 private local filesystem adapter backed by persistent named volume, shared between API and worker; P1 S3-compatible adapter. No public bucket, no permanent URL, no requirement to run MinIO or any external server for baseline. Store opaque UUID object key (not user filename), sanitized display name, detected MIME, size, SHA-256, uploader, owning issue, scan state, timestamps. Stream to temporary quarantine path, enforce declared and actual bytes, reserve per-workspace and per-user quota transactionally, validate allowed extensions and signatures, then commit metadata and atomically move to final location on same filesystem. Reconcile orphaned/temp files and quota reservations after crash. State `PENDING -> SCANNING -> CLEAN/REJECTED/ERROR`. Scan policy: corporate profile requires scanner healthy and CLEAN before download; baseline if no scanner configured must label uploads unscanned, block risky formats, serve as attachment only, and disclose that antivirus protection is not present. Do not pretend a MIME check detects malware. ClamAV optional service with fresh signatures, resource limits and fail-closed behavior when required; prohibit nested archives/executable formats by default and enforce decompression bounds where inspected. Never parse untrusted office/PDF files inside privileged worker; preview sandbox and separate origin in later phase. SVG/HTML active content blocked or forced download as inert bytes. Use `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, safe filename and authenticated stream. Range requests authorized each time. S3 presigned downloads short-lived, authorized at issuance, with known revocation lag; proxy highly sensitive downloads. On issue deletion mark files for retention-aware GC; do not delete referenced objects. Attachment metadata, backups, notifications, search and logs all obey parent ACL.

Proposed default limits (operator configurable): 25 MiB per file, 100 attachments per issue, 10 GiB per workspace; enforce proxy and API limits consistently, report 413 or quota error. Use multipart streaming and rate limits; no whole-file buffering. Monitor disk free and reject uploads before volume exhaustion. Security reference: [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

### 8.3 Worklogs and capacity

Manual worklog records issue, author, date, integer minutes, optional note, created/updated timestamps and approval state. Author edits own logs within policy; manager can approve or correct with audit. Do not expose personal notes or cross-project totals to unauthorized guests. Estimate and story points are separate units. P1 timer has server-recorded start/stop, one active timer per user via unique constraint, crash recovery and manual correction; no screenshots, keystroke logging or employee surveillance. Workload uses authorized estimates and declared working capacity, not inferred productivity. Support working calendars and holidays later, with explicit timezones.

### 8.4 Documents, forms and goals (P1)

Markdown documents in project/workspace with ACL inheritance, immutable revisions, optimistic version conflict handling, linked issues, search and export. Concurrent real-time document editing (CRDT) not required initially. Form builder maps validated fields to an issue template; public intake opt-in, rate-limited, captcha/anti-abuse if needed, no internal data disclosure. Approval flow uses named approvers and audit; explicit delegation and rejection reason. Goals use measurable target and actual values with linked authorized work; do not equate task completion with business outcome automatically.

## 9. Automation, integrations and developer interfaces

### 9.1 Rule engine

Rules are versioned configurations scoped to a project/workspace, authored by users with delegated automation rights. A rule has name, enabled flag, owner, execution identity, event/schedule, conditions and ordered actions. P0 triggers: issue created, status changed, assignee changed, due approaching/overdue, sprint started/completed, manual action, scheduled daily rule. Conditions: issue type, priority, label, status, current assignee, allowed custom field predicates. Actions: transition, assign, set field, add label, create checklist/subtask, send in-app notification. P1 supports branching, recurring items and signed outbound webhooks. Each action uses the regular policy and domain services; an automation cannot bypass workflow guards or gain access its execution identity lacks. An identity losing access causes disabled/failed runs, not silent privilege escalation.

Example configuration (proposed schema):

```json
{
  "name": "Send new bugs to QA",
  "trigger": {"type": "issue.created"},
  "conditions": [{"field": "type", "operator": "eq", "value": "bug"}],
  "actions": [{"type": "label.add", "labelId": "<qa-label-uuid>"}],
  "enabled": true
}
```

Do not allow arbitrary scripts, dynamic SQL, network access or unbounded expressions. Validate referenced IDs and capability at publication, and again at runtime. Prevent loops with event causation chain, maximum depth (e.g. 5), per-rule/per-event deduplication and per-workspace rate quotas. Store each run's rule version, event ID, step results, attempt count and failure code; retry only retryable failures. Manual replay requires authorization, current rule or original version selection, and action idempotency; no blind repeated side effects. Scheduled rules have timezone, next-fire time and missed-run policy. Test/dry run returns intended actions against authorized sample item; no mutations.

### 9.2 Public API, integration keys and webhooks

Administrators/project integrators may create machine credentials for service identities. User access tokens and machine keys are distinct. Display generated secret once; store prefix/key ID, keyed digest, identity, permitted scopes, project grants, expiry, created/last-used timestamps and revocation. Generate at least 256 bits of random entropy; verify digest constant-time; use separate deployment pepper, rotate with key migration/reissue policy. Default expiry 90 days configurable; no wildcard global key by default; reject keys when issuing identity disabled. Never put token in query string. All requests enforce scope AND resource authorization; keys may not elevate role permissions. Rate-limit per identity and per IP, audit write operations, allow key rotation overlap and revoke immediately. CI integrations use dedicated identities rather than a developer's permanent password.

P1 webhook subscriptions are explicitly scoped; HMAC-SHA256 signatures over timestamp + raw bytes, unique event ID, replay tolerance, bounded retry/backoff, dead letter and manual retry. Validate destinations using allowlist or strong SSRF defense: block private/link-local/metadata IPs, resolve and revalidate DNS, restrict redirects, egress network controls, TLS validation. Payload includes minimum authorized fields, no credentials; re-check scope at send. Inbound GitHub/GitLab events validate provider signature and event ID, bind repository to explicit project mapping, record commit/PR references and optionally transition issues by configured rules. Do not execute event content as instructions. Optional PostCairn SMTP/HTTP adapter sends notifications; external delivery failure never rolls back committed issue edits.

### 9.3 Import/export and AI (P1/P2)

CSV P0: upload file into quarantined import, mapping preview, validate field types, project grants and row limits, reject formula injection on exports (prefix spreadsheet-dangerous cells or provide safe export). Each row has stable external ID to support idempotent reruns; no mass grants based on import file. P1 Jira/Trello/ClickUp import via user-owned export files and optionally scoped APIs; document mapping for users, keys, statuses, columns, labels, attachments, comments, issue links, sprint dates and history; report unrecognized fields and unsupported data; preserve source provenance, do not promise exact fidelity. Export JSON manifest plus files/checksums, versioned and portable, respecting access. Full instance backup differs from user export.

P2 agent skill `skills/charweave/SKILL.md` documents safe use of REST/CLI, pagination, idempotency, scopes, and confirmation before bulk deletion, grant or external posting. Optional MCP process exposes `search_issues`, `get_issue`, `create_issue`, `update_issue`, `transition_issue`, `list_sprints` using the same authenticated API and ACL; no direct DB access. AI summaries or classification disabled by default, select local or configured provider with explicit consent and data retention disclosure, scoped retrieval, no sending private issues to third-party models implicitly. Model output untrusted; validate all tool parameters; respect prompt injection from comments and files. AI cannot grant itself access or autonomously execute high-risk actions. No mandatory AI key in Docker Compose.

## 10. Architecture and technology stack

### 10.1 Decision record

| Layer | Technology | Reason and constraint |
|---|---|---|
| Frontend | React + TypeScript + Vite SPA | Authenticated app has no SEO/SSR requirement; lean static delivery; Next.js only if later public SSR use case justifies it |
| Routing/data | TanStack Router, TanStack Query, Zod | Typed route/query contracts, server state, runtime validation |
| UI | Tailwind CSS, accessible headless primitives, Chartaab component package | Semantic tokens and accessible behavior; not stock unmodified styling |
| Board/table | dnd-kit (keyboard sensors), TanStack Table + virtualizer | Interaction model and large-list rendering; verify supported versions/licenses |
| Editor | Markdown + safe renderer initially; optional Tiptap or Lexical structured editor | Accessible text editing; sanitize serialization; verify library and extension licenses |
| Charts | Apache ECharts or Recharts, choose one | Accessible report tables as alternative to charts |
| Backend | Node.js supported LTS + NestJS + Fastify | Typed modular architecture, efficient streaming, OpenAPI; Fastify multipart rather than Express-only Multer |
| Data | PostgreSQL 17 supported release line + Drizzle ORM/migrations + SQL | Transactional source of truth, JSONB where justified, FTS, constraints and indexes |
| Jobs | PostgreSQL durable job/outbox tables, separate NestJS worker | No mandatory Redis/RabbitMQ for initial deployment; one persistence/recovery model |
| Cache/scale | Optional Redis-compatible cache/pubsub in later profile | Introduce only with measured need; never source of authorization truth |
| Files | Private filesystem driver + optional S3-compatible driver | No external object store required; same interface for corporate scale |
| Proxy | Caddy, static frontend served by Caddy | Single origin, HTTPS, compression, request limits, routing to API |
| Authentication | Opaque server-side sessions, Argon2id, TOTP | Revocation, browser cookie isolation; OIDC later; JWT not necessary for same-origin SPA |
| External API | REST JSON, OpenAPI 3.1 contract (validate actual generator compatibility), machine credentials | Automation, generated clients and CLI integration |
| Live updates | SSE with replay/resync; polling fallback | Simpler one-way updates; commands remain HTTP |
| Operations | Docker Compose v2, structured JSON logs, Prometheus-compatible metrics | Reproducible single-host core, optional external monitoring |
| Tests | Vitest/Jest, Testcontainers PostgreSQL, Playwright, k6 | Real DB tests and browser/installation coverage |
| Monorepo | pnpm workspaces; lockfile, TypeScript project references | Shared types without coupling API internals to browser |

Pin exact compatible versions and image digests in release manifests. Version choices in this spec are design targets, not a verified lockfile. Use supported runtime versions at implementation time and review transitive dependencies. Avoid Kubernetes, Kafka, Elasticsearch, GraphQL and separate services for individual CRUD domains in P0. PostgreSQL FTS with `simple` configuration for multilingual fallback, normalization and optional `pg_trgm` for title similarity; validate Persian and English search quality. Add dedicated search only if benchmarking justifies it.

### 10.2 Logical topology

```mermaid
flowchart LR
    U[Browser / Admin] -->|HTTPS same origin| W[Caddy + React SPA]
    E[API clients] -->|HTTPS scoped machine credential| W
    W -->|Internal HTTP| A[NestJS API]
    A --> D[(PostgreSQL)]
    A --> F[(Private attachment volume)]
    J[NestJS worker] --> D
    J --> F
    J -. optional .-> I[SMTP / integrations / scanner]
    C[Host admin CLI] --> A
    B[Bootstrap / migration jobs] --> D
```

Only gateway publishes ports. API and worker use private network, DB not published; optional egress allowlist for integrations. Browser only contacts same-origin `/api/v1` and `/api/v1/events`. User files never served directly by Caddy's static directory. Caddy serves immutable hashed assets and no-cache `index.html`. Proxy readiness separate from app readiness; on migration failure, API never becomes ready. Same code and domain contracts for CLI, API and worker, separate runtime processes.

### 10.3 Backend module boundaries

Identity/Auth, Membership/Teams, Authorization, Projects/Collections, Issues/Fields, Workflow, Views/Boards, Agile/Sprints, Releases, Collaboration/Comments, Files, Worklogs, Search, Notifications, Automation, Integrations, Audit, Jobs/Outbox, Reporting, Settings, Operations. Each module owns its tables and exposes a small service interface. Controllers are transport adapters; services execute policy, validation and transaction; repositories encapsulate persistence. Avoid circular module imports through interfaces or domain events. Background actions invoke application services as a scoped principal, never write status fields directly. UI shares contract types, not ORM entities. Route guards authenticate, resource services authorize. Separate operational health from sensitive diagnostics.

## 11. Repository layout and implementation boundaries

```text
charweave/
  compose.yaml                     # complete core deployment
  compose.production.yaml          # TLS/public port overrides
  compose.scanner.yaml             # optional corporate scanner profile
  .env.example                     # non-secret defaults only
  .dockerignore
  .gitignore
  LICENSE
  README.md
  SECURITY.md
  CONTRIBUTING.md
  CODE_OF_CONDUCT.md
  pnpm-workspace.yaml
  pnpm-lock.yaml
  package.json
  apps/
    web/src/{routes,features,components,locales}/
    api/src/{modules,guards,main.ts}/
    worker/src/{handlers,main.ts}/
    cli/src/{commands,main.ts}/
  packages/
    domain/src/                    # shared services and invariants
    db/{schema,migrations,src}/
    contracts/src/                 # DTO schemas and generated client
    authz/src/                     # permission catalogue and evaluator
    ui/src/{components,tokens,generated}/
    storage/src/                   # disk and optional S3 adapters
    jobs/src/                      # durable jobs and outbox
    config/src/
    testing/src/
  infra/
    docker/{bootstrap,db,app,web}.Dockerfile
    bootstrap/{init.sh,db-init.sh,provision.ts}
    caddy/{Caddyfile,Caddyfile.production}
    scripts/{backup,restore,doctor}/
  docs/{architecture,api,admin,install,security,design,operations}/
  tests/{integration,e2e,security,install,load}/
  skills/charweave/SKILL.md         # P2
  .github/workflows/{ci,security,release}.yml
```

Package scripts to implement: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build`, `pnpm db:migrate` (migration runner only), `pnpm design:validate`, `pnpm api:generate`, `pnpm cli`. Build with frozen lockfile, multi-stage images, production dependencies, non-root app user (UID/GID 10001), exact base versions. No host-mounted node_modules for production. Never commit generated secrets, env files, database dumps or private token snapshots without explicit redistribution approval. Build artifacts must not contain `.git`, developer home directories or secret environment.

## 12. Database and transaction model

### 12.1 Logical schema

All domain IDs UUID; timestamps `timestamptz`; identifiers and external keys unique at correct scope. Foreign keys constrain workspace/project consistency, not only IDs. Add indexes for all high-frequency filters and joins. SQL migrations reviewed, tested with old data, checksummed and versioned. Below is table contract, not a complete executable DDL.

| Table(s) | Key relationships and constraints |
|---|---|
| `instance_settings`, `users`, `credentials`, `mfa_factors`, `recovery_codes`, `sessions` | Local identity, normalized unique username, password hash, MFA secret encrypted, session token hash, expiry/revoke |
| `workspaces`, `workspace_members` | Active membership, unique `(workspace_id,user_id)` |
| `teams`, `team_members` | Team workspace, member must belong to workspace, unique membership |
| `permissions`, `roles`, `role_permissions`, `role_grants` | Capability catalogue; scoped grants to user/team/service identity; delegation constraints |
| `projects`, `project_members`, `project_keys`, `project_counters` | Unique key, workspace FK, private by default, monotonic issue sequence |
| `collections`, `issue_types`, `field_definitions`, `field_options`, `type_fields` | Project scope, stable field IDs, required/type/validation metadata |
| `workflows`, `workflow_versions`, `statuses`, `transitions`, `transition_guards` | Immutable published versions, valid source/destination, status category |
| `issues`, `issue_key_aliases`, `issue_assignees`, `issue_watchers`, `labels`, `issue_labels` | Canonical item, project+number unique, optimistic version, rank, archive, one owning collection |
| `issue_field_values` | Typed scalar columns or constrained JSONB for multi-values; `(issue_id,field_id)` unique; type validation |
| `issue_links`, `issue_security_groups`, `issue_security_members` | Dependency edge uniqueness, restricted visibility and explicit principal grants |
| `checklists`, `checklist_items`, `comments`, `comment_revisions` | Issue scope, reply thread and history |
| `attachments`, `storage_quotas`, `upload_reservations` | File metadata/state, UUID object key, quota counters |
| `views`, `view_grants`, `view_preferences`, `board_columns`, `board_status_map` | Saved query, shared config ACL, rank/display |
| `sprints`, `sprint_memberships`, `sprint_snapshots`, `sprint_scope_events` | Sprint lifecycle, one active sprint/project, one current membership/item, immutable snapshots |
| `releases`, `release_issues`, `worklogs` | Release membership and time entries, optional approvals |
| `domain_events`, `audit_events`, `outbox`, `jobs`, `job_attempts` | Durable history, immutable audit, delivery state, attempts and causal IDs |
| `notification_preferences`, `notifications`, `notification_deliveries` | User-scoped settings, dedup by event/channel |
| `automation_rules`, `rule_versions`, `automation_runs`, `automation_steps` | Immutable rule versions, event ID uniqueness and step idempotency |
| `service_identities`, `service_credentials`, `idempotency_records`, `webhook_subscriptions`, `webhook_deliveries` | Credential digests, explicit scopes, request hashes, retry state |
| `import_jobs`, `export_jobs`, `external_id_mappings` | Job ownership, result expiration, mapping dedup |
| `documents`, `document_revisions`, `goals`, `forms`, `form_submissions` | P1 entities, same workspace ACL model |

Example constraints (illustrative columns, migration adds all referenced tables and FKs):

```sql
CREATE UNIQUE INDEX sprint_one_active_per_project
ON sprints (project_id) WHERE state = 'ACTIVE';

CREATE UNIQUE INDEX issue_one_current_sprint
ON sprint_memberships (issue_id) WHERE ended_at IS NULL;

CREATE UNIQUE INDEX issue_project_number ON issues (project_id, number);
CREATE INDEX issues_project_status_rank ON issues (project_id, status_id, rank, id)
  WHERE archived_at IS NULL;
CREATE INDEX issues_project_due ON issues (project_id, due_at)
  WHERE archived_at IS NULL AND due_at IS NOT NULL;
CREATE INDEX issues_search ON issues USING gin (search_vector);
CREATE UNIQUE INDEX automation_event_once ON automation_runs (rule_version_id, event_id);
```

Project/collection IDs must be consistent: use composite FK `(project_id, collection_id)` referencing `(project_id,id)` on collections, likewise workspace/project. Never accept user-provided primary IDs or project counter values without validation. Allocate issue number atomically using `UPDATE project_counters SET next_number=next_number+1 ... RETURNING next_number-1` within creation transaction; never `MAX(number)+1`. Reserve old keys even on move/archive. Database role for runtime has no superuser, create role, create schema or DDL rights. Separate migration owner and app role. Use PostgreSQL RLS selectively as defense in depth for workspace scope after verifying policy semantics: transaction-local context set by server, non-owner/non-BYPASSRLS runtime role, no context leakage through pooling; explicit application resource checks remain mandatory. Test joins, report aggregate and worker paths. See [PostgreSQL 17 RLS](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

### 12.2 Atomic mutations and events

Issue mutation transaction: authenticate outside; inside transaction resolve/lock target and relevant grant epoch, validate current version + permission + workflow, update issue and related rows, append domain event with minimal necessary old/new fields, append restricted audit when needed, insert outbox records, commit. Respond with new version. Side effects handled after commit, never make network calls in transaction. Transactional outbox ensures committed edits survive worker failure. Domain events are not full event sourcing; tables remain authoritative, events support history/report reconstruction. Avoid storing plaintext secrets or file contents in events. For mutation idempotency store `(identity, method, route scope, idempotency key)` + request hash + result reference/status with TTL; same key/different payload = 409. Concurrent duplicate requests serialized; replay reauthorizes result visibility, not permanent bypass.

Use row locks with consistent acquisition order and bounded retry for deadlock/serialization. Keyset pagination stable order `(sort_value,id)` with opaque validated cursor tied to query/filter and scope; changing filter invalidates cursor. For highly mutable lists document possible movement between pages; exact exports use bounded consistent snapshot or materialized authorized ID set with revalidation. Index selective filters; never unbounded `SELECT *` on organization-wide queries.

## 13. API specification and real-time updates

### 13.1 API conventions

`/api/v1` same-origin browser; public machine access via Authorization bearer key over HTTPS. Cookie-auth unsafe methods require CSRF token + origin checks; machine credential requests must not fall back to cookie auth on failure. DTO strict schema, reject unknown fields for writes, cap input lengths and arrays. JSON request/response; consistent error envelope, cursor pagination, request ID, RFC3339 times. `If-Match: "<version>"` for concurrent mutation, `Idempotency-Key` for create/bulk/import. Standard codes: 400 malformed, 401 auth, 403 prohibited known scope, 404 missing or hidden, 409 business conflict/idempotency mismatch, 412 stale version, 413 size, 422 validation/transition failure, 429 rate, 503 unavailable. Error messages never leak private names/stack traces.

```json
{"data":{"id":"<uuid>","key":"PAY-42","title":"Handle payment timeout","version":3},"meta":{"requestId":"<id>"}}
```

```json
{"error":{"code":"WORKFLOW_TRANSITION_DENIED","message":"This transition is unavailable.","details":{}},"requestId":"<id>"}
```

### 13.2 Endpoint inventory (contract to implement)

All paths below relative to `/api/v1`. `{id}` means UUID or documented scoped identifier; list routes are cursor-paginated. Resource access always checked server-side.

| Domain | Methods and paths |
|---|---|
| Session | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/password/change`, `GET /auth/sessions`, `DELETE /auth/sessions/{id}`, `POST /auth/mfa/enroll`, `POST /auth/mfa/verify`, `POST /auth/mfa/recovery` |
| Administration | `GET/POST /admin/users`, `GET/PATCH /admin/users/{id}`, `POST /admin/users/{id}/suspend`, `/reactivate`, `/reset-password`, `/revoke-sessions`; `GET/PATCH /admin/settings` |
| Workspaces | `GET/POST /workspaces`, `GET/PATCH /workspaces/{id}`, `GET/POST /workspaces/{id}/members`, `DELETE /workspaces/{id}/members/{userId}` |
| Teams | `GET/POST /workspaces/{id}/teams`, `GET/PATCH /teams/{id}`, `POST /teams/{id}/members`, `DELETE /teams/{id}/members/{userId}` |
| Roles | `GET /permissions`, `GET/POST /workspaces/{id}/roles`, `PATCH /roles/{id}`, `POST /role-grants`, `DELETE /role-grants/{id}`, `GET /access/effective` |
| Projects | `GET/POST /workspaces/{id}/projects`, `GET/PATCH /projects/{id}`, `POST /projects/{id}/archive`, `/restore`, `GET/POST /projects/{id}/members` |
| Collections/fields | `GET/POST /projects/{id}/collections`, `PATCH /collections/{id}`, `GET/POST /projects/{id}/fields`, `PATCH /fields/{id}`, `GET/POST /projects/{id}/issue-types` |
| Issues | `GET/POST /projects/{id}/issues`, `GET/PATCH /issues/{id}`, `POST /issues/{id}/transition`, `/move`, `/clone`, `/archive`, `/restore`, `GET /issues/{id}/history`, `POST /issues/bulk`, `GET /issues/by-key/{key}` |
| Links/checklists | `GET/POST /issues/{id}/links`, `DELETE /issue-links/{id}`, `GET/POST /issues/{id}/checklists`, `POST /checklists/{id}/items`, `PATCH /checklist-items/{id}` |
| Workflow | `GET/POST /projects/{id}/workflows`, `POST /workflows/{id}/drafts`, `PATCH /workflow-versions/{id}`, `POST /workflow-versions/{id}/preview`, `/publish`, `GET /issues/{id}/transitions` |
| Views/boards | `GET/POST /projects/{id}/views`, `GET/PATCH /views/{id}`, `POST /views/{id}/query`, `POST /views/{id}/grants`, `POST /boards/{id}/move-card`, `GET/PATCH /boards/{id}/columns` |
| Agile | `GET /projects/{id}/backlog`, `GET/POST /projects/{id}/sprints`, `GET/PATCH /sprints/{id}`, `POST /sprints/{id}/items`, `/start`, `/complete`, `/cancel`, `GET /sprints/{id}/report` |
| Releases | `GET/POST /projects/{id}/releases`, `GET/PATCH /releases/{id}`, `POST /releases/{id}/items`, `/publish`, `GET /releases/{id}/notes` |
| Collaboration | `GET/POST /issues/{id}/comments`, `PATCH/DELETE /comments/{id}`, `POST /issues/{id}/watch`, `/unwatch`; `GET/POST /issues/{id}/worklogs`, `PATCH/DELETE /worklogs/{id}` |
| Files | `POST /issues/{id}/attachments` (multipart), `GET /attachments/{id}`, `GET /attachments/{id}/download`, `DELETE /attachments/{id}` |
| Search/home | `GET /search`, `GET /me/work`, `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all`, `GET/PATCH /me/preferences` |
| Automation | `GET/POST /projects/{id}/automations`, `PATCH /automations/{id}`, `POST /automations/{id}/test`, `/publish`, `GET /automations/{id}/runs` |
| Reports | `GET /projects/{id}/reports/{type}`, `GET /sprints/{id}/reports/{type}` |
| machine credentials | `GET/POST /service-identities`, `GET/POST /service-identities/{id}/keys`, `DELETE /service-credentials/{id}`, `POST /service-credentials/{id}/rotate` |
| Operations | `GET /admin/audit`, `/admin/health`, `/admin/jobs`, `/admin/jobs/{id}`, `POST /admin/jobs/{id}/retry`, `/cancel`; `POST /projects/{id}/imports`, `/exports`, `GET /operations/{id}` |
| Health | `GET /health/live`, `GET /health/ready` (minimal safe status), `GET /events` (SSE authenticated), private metrics endpoint |
| P1 | `/documents`, `/forms`, `/goals`, `/webhooks`, `/integrations`, `/dashboards` using same scoping rules |

Generate OpenAPI and clients in CI, contract-test request/response schemas and breaking changes; verify examples run against seeded test data. API should not expose internal ORM rows. Browser route guards are convenience, never authorization. Secure admin diagnostic endpoints separately.

### 13.3 Integration requests

Service identities use scoped machine credentials over HTTPS. Request examples should be run only against an authorized installation. Supply credentials through a secret manager or a protected client configuration, and keep them out of source files, command arguments and logs.

### 13.4 Live updates

SSE stream uses same-origin cookie session and per-user authorization. Event envelope `id`, `type`, `resourceId`, `version`, `occurredAt`; minimal data, client re-fetches authorized records. Do not broadcast full private records to all project subscribers. On connection and grant changes, re-check session/project scopes; if membership revoked, close stream or invalidate scoped subscription before further event payloads. Heartbeats, disconnect cleanup, backpressure, max streams/user, `Last-Event-ID` replay within bounded retention; too-old cursor sends `resync` rather than unbounded replay. PostgreSQL LISTEN/NOTIFY optional wake-up only; durable events/outbox support recovery; never rely on transient notification delivery for correctness. Browser polling fallback. SSE proxy buffering disabled where needed; test Caddy timeouts. For multiple API replicas add shared invalidation/session state and test revocations; single-host Compose is initial baseline.

## 14. Frontend and Chartaab design system

### 14.1 Navigation and screen map

| Screen | Required components and interactions |
|---|---|
| Login / forced password change / MFA | Username/password, recovery, errors, focus handling; no public signup |
| Home / My work | Assigned issues, overdue/upcoming, watched, active sprint, notifications, favorites |
| Workspace | Workspace switcher, projects, teams, recent items, quick create, search |
| Project header | Key/name, privacy indicator, tabs for board/table/backlog/calendar/releases/reports/settings |
| Board | Virtualized columns/cards, drag handle, keyboard move, WIP, filters, quick add, details drawer |
| Table/list | Column visibility/order/resize, inline editor, multi-select, sorting/filter, grouping, pagination |
| Issue detail | Key/title, status, priority, assignees, due/estimate, description, subitems, links, files, checklist, comments, activity and worklogs |
| Backlog/sprints | Ranked backlog, future and active sprints, goals, scope changes, start/complete dialogs |
| Calendar | Month/week, local timezone, due/start distinction, accessible alternative list |
| Releases/reports | Status/date, related items, notes, chart/table, partial-data warning |
| Admin | Overview, users, teams, roles, grants/effective access, workspaces, security, storage, jobs, audit, health |
| Configuration | Workflow editor, types/fields, templates, views, automations, notification settings |
| Global command palette | Authorized navigation/search/create; no hidden resource suggestions |

Layout: collapsible left navigation and workspace switcher, top toolbar with search/quick-create/inbox/profile, primary workspace content, optional right-side issue inspector. Keep dense work views legible and keyboard efficient; responsive sidebar/drawer on mobile. Support compact/comfortable density. Preserve URL state for views, filters and selected issue where safe (no secrets). Prefer reusable tokens/variants and component state instead of page-specific CSS overrides. Do not imitate proprietary commercial interface pixel-for-pixel.

### 14.2 Component system

Build `@charweave/ui`: Button, IconButton, Input, PasswordInput, Select, Combobox, Checkbox, Radio, DatePicker, DateTimePicker, Tabs, Dialog, Drawer, Tooltip, Menu, Toast, Badge, Avatar, StatusPill, PriorityFlag, Table, BoardCard, BoardColumn, EmptyState, Skeleton, ErrorBoundary, FileUploader, RichTextEditor, PermissionMatrix, AuditTable, ChartFrame. Use semantic tokens for canvas/surface/border/text/accent/status/focus/shadow/spacing/radii/typography/motion. Status and priority use icon/text as well as color. Define hover, focus-visible, active, disabled, loading, error, read-only and high-contrast states. Avoid generating color from user-provided raw CSS; choose approved palette slots. Allow tenant branding through safe asset and semantic theme configuration, not arbitrary injected scripts/styles. Frontend never trusts token API values as executable JS.

WCAG 2.2 AA target: contrast, visible focus, accessible names, reduced motion, keyboard board movement and alternative menus, dialog focus trap/restore, live announcements of moves, non-color-only states, chart data tables. Dates rendered with `Intl` locale/timezone; logical CSS properties `margin-inline`, `padding-inline`, direction-aware arrows and dnd; RTL test with Persian strings and mixed Latin issue keys. Date storage stays Gregorian/UTC; optional Jalali display/input converts precisely and validates date-only semantics. User chooses locale/timezone; no assumption English strings or left-to-right text.

### 14.3 Frontend engineering

TanStack Query query keys include workspace/project/filter; invalidate on mutation/events, clear on logout and workspace permission change. Never persist sensitive query cache in localStorage by default. Route-specific lazy bundles; virtualize large tables/boards; fetch bounded data, no entire workspace download. Optimistic updates for drag/drop/inline edit with rollback and conflict message; destructive bulk action preview and explicit confirmation. Use server-returned allowed actions to hide/disable controls but always enforce server-side. Avoid rendering untrusted HTML; sanitize Markdown links and use safe protocols. No `dangerouslySetInnerHTML` without vetted sanitizer and controlled context. Production CSP without unsafe-eval; verify build. Frontend tests cover keyboard, focus, permission states, errors, slow networks, upload failure and stale update recovery.

## 15. Bundled Chartaab theme

### 15.1 Theme assets

CharWeave ships the approved Chartaab stylesheet and licensed fonts in `packages/ui/tokens`. The version and stylesheet checksum are recorded in the adjacent manifest. Docker and frontend builds use these local assets. The browser loads the bundled light or dark palette according to the user's system preference.

### 15.2 Design verification

Maintainers review changes to the bundled stylesheet, semantic aliases, and approved assets together. `pnpm design:validate` checks the stylesheet checksum and available aliases. Browser checks exercise representative content, interactive controls, keyboard focus and viewport behavior for both themes. Track font licenses alongside the font files.

### 15.3 Semantic token contract

CharWeave maps the bundled design values to the following semantic aliases.

```text
--cw-canvas / --cw-surface / --cw-surface-raised / --cw-surface-hover
--cw-text / --cw-text-muted / --cw-text-inverse
--cw-border / --cw-focus-ring / --cw-accent / --cw-accent-foreground
--cw-status-todo / --cw-status-progress / --cw-status-done
--cw-success / --cw-warning / --cw-danger / --cw-info
--cw-priority-urgent / --cw-priority-high / --cw-priority-normal / --cw-priority-low
--cw-font-body / --cw-font-heading / --cw-font-mono
--cw-text-xs / --cw-text-sm / --cw-text-base / --cw-text-lg
--cw-space-1 ... --cw-space-n / --cw-radius-sm / --cw-radius-md
--cw-shadow-popover / --cw-motion-fast / --cw-motion-normal
```

The application imports the approved bundled stylesheet and maps its variables to local semantics; Tailwind consumes these variables, components never use literal official color guesses. Dark/light/high contrast variants only after design approval or documented neutral theme; prefer OS preference and explicit user override. `design:validate` fails CI on missing required semantics, unresolved aliases, mismatched versions, unsafe CSS, unlicensed assets, or accessibility failures. Provide Storybook or equivalent component catalogue, screenshots of key screens, theme comparison and keyboard interaction states. Self-hosted builds and runtime use the bundled theme.

## 16. Docker Compose, bootstrap and deployment tutorial

### 16.1 Installation contract

The required first-run experience from a source checkout is:

```bash
# From a released CharWeave source archive or verified repository checkout:
cd charweave
docker compose up --build -d
# Once API reports healthy, explicitly enroll the first administrator:
docker compose exec api charweave admin create --username admin --email admin@example.org
```

Open `http://localhost:8080` on the server (or use an SSH tunnel). The service is local-only by default; TLS production exposure is a separate operator choice. Docker Engine and Compose v2, available image/package registries or an offline mirror, writable persistent storage and a free local port are prerequisites. No manual `npm install`, `pnpm build`, SQL script, migration command, cache or object-storage setup, `.env` copy, or external design-system token should be required. `docker compose up --build -d` starts services in detached mode; it is not proof that an async startup succeeded. Inspect `docker compose ps`, logs and readiness. Support documented `docker compose up --build -d --wait` as an optional stricter readiness check (verify Compose version and one-shot semantics in CI). Admin creation is explicitly requested by the product owner and intentionally not automated into a default password. Before enrollment, login is unavailable and the UI displays a non-sensitive setup-required page with CLI instructions; never expose a remote setup race.

### 16.2 Core services and volumes

| Service | Responsibility | Published port |
|---|---|---|
| `bootstrap` | One-shot, initialize volume ownership and persistent random secrets; validate existing state | None |
| `db` | PostgreSQL data, roles and initial provisioning marker | None |
| `migrate` | One-shot, acquire advisory lock, apply checked-in migrations, seed non-sensitive default roles/templates | None |
| `api` | REST, auth, SSE, private downloads, CLI, readiness | Internal 3000 only |
| `worker` | Outbox, scheduled jobs, notifications, scans, automation, imports/exports | None |
| `gateway` | Caddy + built React static frontend, reverse proxy | Loopback 8080 by default |

Named volumes: `db_data`, `db_root_secret`, `db_migration_secret`, `app_db_secret`, `app_secrets`, `file_data`, `gateway_data`, `gateway_config`. Secrets generated once, survive rebuild, never passed as Docker build args. On initial bootstrap produce independent random values for DB superuser, migration role, app role, session signing/pepper where needed, machine credential pepper and encryption key(s); do not store these in shared unrestricted volume. DB image can read role credentials for first-time provisioning; API/worker cannot read DB superuser/migration secrets. Migration job uses separate role and can read app role name but not password if unnecessary. Bind mounts for secrets optional production alternative; document permission requirements. Named-volume secrets are protected by host permissions but are not a hardware vault or automatically encrypted. Operator must secure and back them up separately. No Docker socket mounted in any container.

### 16.3 Compose blueprint

The following is the required target configuration. Dockerfiles, entrypoints and `charweave` binary are contracts to implement, not existing files. All build contexts are the repository root. Default config contains no unresolved required interpolation values. Base images and dependencies pinned during release. Health commands and file paths must be implemented exactly or updated together in tested release. Use one-shot ordinary services with `service_completed_successfully` rather than assuming all Compose releases support newer job syntax. [Docker startup order documentation](https://docs.docker.com/compose/how-tos/startup-order/).

```yaml
name: charweave
services:
  bootstrap:
    build:
      context: .
      dockerfile: infra/docker/bootstrap.Dockerfile
    user: "0:0"
    network_mode: none
    restart: "no"
    volumes:
      - db_root_secret:/secrets/root
      - db_migration_secret:/secrets/migrate
      - app_db_secret:/secrets/app-db
      - db_data:/state/db:ro
      - app_secrets:/secrets/app
      - file_data:/data/files
    # init.sh creates missing secrets only on verified fresh installation;
    # pre-existing inconsistent state fails closed.
    entrypoint: ["/usr/local/bin/charweave-bootstrap"]

  db:
    build:
      context: .
      dockerfile: infra/docker/db.Dockerfile
    restart: unless-stopped
    depends_on:
      bootstrap:
        condition: service_completed_successfully
    environment:
      POSTGRES_DB: charweave
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD_FILE: /run/cw-root/db-password
    volumes:
      - db_data:/var/lib/postgresql/data
      - db_root_secret:/run/cw-root:ro
      - db_migration_secret:/run/cw-migrate:ro
      - app_db_secret:/run/cw-app-db:ro
    networks: [data]
    healthcheck:
      test: ["CMD", "/usr/local/bin/charweave-db-health"]
      interval: 5s
      timeout: 5s
      retries: 40
      start_period: 15s
    shm_size: 256m

  migrate:
    build:
      context: .
      dockerfile: infra/docker/app.Dockerfile
    user: "10001:10001"
    restart: "no"
    command: ["charweave", "db", "migrate"]
    depends_on:
      db:
        condition: service_healthy
    environment:
      DB_HOST: db
      DB_PORT: "5432"
      DB_NAME: charweave
      DB_USER: cw_migrator
      DB_PASSWORD_FILE: /run/cw-migrate/db-password
    volumes:
      - db_migration_secret:/run/cw-migrate:ro
    networks: [data]

  api:
    build:
      context: .
      dockerfile: infra/docker/app.Dockerfile
    user: "10001:10001"
    command: ["node", "dist/apps/api/main.js"]
    restart: unless-stopped
    init: true
    depends_on:
      migrate:
        condition: service_completed_successfully
      db:
        condition: service_healthy
    environment:
      NODE_ENV: production
      PORT: "3000"
      DB_HOST: db
      DB_PORT: "5432"
      DB_NAME: charweave
      DB_USER: cw_app
      DB_PASSWORD_FILE: /run/cw-app-db/db-password
      APP_SECRETS_DIR: /run/cw-app
      STORAGE_ROOT: /data/files
      PUBLIC_ORIGIN: ${PUBLIC_ORIGIN:-http://localhost:8080}
      DEPLOYMENT_PROFILE: ${DEPLOYMENT_PROFILE:-local}
      TRUSTED_PROXY_MODE: gateway-only
    volumes:
      - app_db_secret:/run/cw-app-db:ro
      - app_secrets:/run/cw-app:ro
      - file_data:/data/files
    networks: [edge, data]
    security_opt: ["no-new-privileges:true"]
    cap_drop: [ALL]
    read_only: true
    tmpfs: [/tmp]
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/api/v1/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 10s
      timeout: 5s
      retries: 12
      start_period: 20s

  worker:
    build:
      context: .
      dockerfile: infra/docker/app.Dockerfile
    user: "10001:10001"
    command: ["node", "dist/apps/worker/main.js"]
    restart: unless-stopped
    init: true
    depends_on:
      migrate:
        condition: service_completed_successfully
      db:
        condition: service_healthy
    environment:
      NODE_ENV: production
      DB_HOST: db
      DB_PORT: "5432"
      DB_NAME: charweave
      DB_USER: cw_app
      DB_PASSWORD_FILE: /run/cw-app-db/db-password
      APP_SECRETS_DIR: /run/cw-app
      STORAGE_ROOT: /data/files
    volumes:
      - app_db_secret:/run/cw-app-db:ro
      - app_secrets:/run/cw-app:ro
      - file_data:/data/files
    networks: [data]
    security_opt: ["no-new-privileges:true"]
    cap_drop: [ALL]
    read_only: true
    tmpfs: [/tmp]
    healthcheck:
      test: ["CMD", "node", "dist/apps/worker/healthcheck.js"]
      interval: 15s
      timeout: 5s
      retries: 5

  gateway:
    build:
      context: .
      dockerfile: infra/docker/web.Dockerfile
    restart: unless-stopped
    depends_on:
      api:
        condition: service_healthy
    ports:
      - "127.0.0.1:${HTTP_PORT:-8080}:8080"
    volumes:
      - gateway_data:/data
      - gateway_config:/config
    networks: [edge]
    security_opt: ["no-new-privileges:true"]
    healthcheck:
      test: ["CMD", "/usr/local/bin/gateway-health"]
      interval: 15s
      timeout: 5s
      retries: 5

networks:
  edge: {}
  data:
    internal: true
volumes:
  db_data: {}
  db_root_secret: {}
  db_migration_secret: {}
  app_db_secret: {}
  app_secrets: {}
  file_data: {}
  gateway_data: {}
  gateway_config: {}
```

Implementation note: API also attached to edge for reverse proxy; configure trusted forwarded headers using authenticated network topology/IP validation, not arbitrary client headers. Worker on internal-only data network has no external egress by default. Optional SMTP/webhook profile adds a restricted egress network/proxy for worker, with explicit destination policy. DB and runtime secrets in the blueprint share read-only volume mounts only as needed for provisioning. The app database credential is separate from cryptographic secrets, so PostgreSQL initialization need not see API/MFA keys. For additional hardening, separate API/worker DB roles and secret directories when useful; scanner runs isolated. Bootstrap and DB image must use verified PostgreSQL runtime UID/GID (do not assume 999 on every base image). Set file ownership/permissions so official DB entrypoint and `cw_migrator` can read only their intended credentials; API runtime UID 10001 cannot read root/migration volume because it is not mounted. Bootstrap validates volume permissions before exit and must never recursively chown existing large files every startup. A root bootstrap job has bounded scope and no network; no long-running privileged service.

### 16.4 Bootstrap and migration implementation

1. Bootstrap uses `umask 077` and cryptographically secure random generation (`openssl rand -hex 32` or OS CSPRNG); atomic file creation and versioned manifest. Generate all initial secrets in staging directories, then commit markers. If interrupted before any DB initialization, resume safely without rotating existing generated secrets; if existing DB state and secret manifest disagree, fail closed. Use the read-only `db_data` mount to check PostgreSQL initialization state and implement an explicit provisioning-state handshake so loss of secret volumes never silently generates replacement credentials against existing data. For fresh installation generate runtime encryption key ID and key, machine credential pepper and DB role passwords. Existing deployments preserve values. Validate corruption and permission ownership; do not print secret values. `bootstrap` exits 0 only when all prerequisites complete. A release must test crash between every bootstrap stage.
2. DB image derives from pinned official PostgreSQL major version and has `docker-entrypoint-initdb.d/` scripts. Initial DB initialization creates `cw_migrator` as schema owner (no cluster superuser) and `cw_app` as runtime role with `CONNECT`, `USAGE`, necessary table/sequence privileges only. Revoke public CREATE where applicable. Use parameterized/quoted SQL and protected secret file reads; do not interpolate unescaped shell content into SQL or log passwords. Grant defaults for migration-owned objects, explicitly revoke mutable audit permissions. Store provisioning schema/marker accessible to health probe, test real authenticated SQL rather than merely `pg_isready`. PostgreSQL init scripts execute only on fresh data directory; partial init must be detected by missing marker and fail readiness, not treated as a healthy install. Never automatically erase a partial database; document operator recovery from backup or explicit disposable fresh reset.
3. `migrate` checks schema compatibility and obtains advisory lock for whole migration run. Apply reviewed migrations in order, transaction where supported; non-transactional steps resumable and recorded. Seed idempotent default permissions, issue type/template definitions and instance metadata; do not seed administrator or real passwords. On migration error exit nonzero, API/worker gated by Compose dependency. Startup readiness verifies expected schema version every time; existing old API during upgrade must not write incompatible schema. Use documented maintenance window or backward-compatible expand/contract migrations. Compose dependencies are startup ordering, not continuous health propagation: API and worker must handle DB interruption with reconnect, bounded retry and readiness false; supervisor/health monitor restarts or alerts as designed.
4. API creates no migrations on runtime startup. Initialize config from file secrets, validate origin/profile and schema. Health: process alive vs readiness (DB, schema and storage writable; worker heartbeat reported separately). API can be ready while no admin exists; setup mode restricted. Worker starts polling durable jobs only after migrations. Gateway waits for API health. App and worker use `SIGTERM` drain, lease release, no job duplication assumption.
5. Repeated `docker compose up --build -d` must preserve accounts, issue data, files, secrets and migration history. Docker Compose may reuse completed containers; verify bootstrap/migrate recreation behavior across selected Compose versions, explicitly design image/config change to rerun necessary migration jobs on upgrades and detect mismatched schema rather than proceeding. Document upgrade command with maintenance and explicit recreation if needed, while first install remains one command. `docker compose down` preserves volumes; `down -v` destroys data and is never normal maintenance.

### 16.5 Dockerfiles and gateway contracts

- `bootstrap.Dockerfile`: minimal pinned image containing CSPRNG, file tools and script; run once, verify runtime IDs and markers, no application package install. `db.Dockerfile`: pinned PostgreSQL image plus provisioning and healthcheck scripts; no DB baked into image.
- `app.Dockerfile`: multi-stage Node LTS image, `corepack` or pinned pnpm installation, frozen lockfile, monorepo build; produce API/worker/CLI dist with production dependencies and wrapper `charweave` on PATH; nonroot UID 10001. Validate native Argon2 library build/runtime on amd64/arm64. Exclude dev dependencies, secrets and staging tokens. Install only required OS libraries. Provide `healthcheck.js` using worker heartbeat keyed by container identity, not merely process existence. No mandatory internet during runtime.
- `web.Dockerfile`: Node build of React/Vite with approved bundled theme, static assets copied to Caddy image. Caddy configuration and health script included. Gateway can run nonroot on 8080; production TLS binding privilege reviewed. Use immutable static assets, no cache for index, no service worker caching of private API by default.

Local Caddyfile blueprint:

```caddyfile
:8080 {
    encode zstd gzip
    header {
        X-Content-Type-Options nosniff
        Referrer-Policy strict-origin-when-cross-origin
        X-Frame-Options DENY
    }
    @api path /api/*
    handle @api {
        reverse_proxy api:3000
    }
    handle {
        root * /srv/web
        try_files {path} /index.html
        file_server
    }
}
```

Preserve `/api/v1` prefix (do not strip unless API configured). Implement strict CSP (tested against frontend), request body size and safe cache headers; apply no-store to authentication and private resources. SSE flush behavior tested. Gateway health checks both local serving and API readiness without exposing internal diagnostics. Local HTTP cookie profile allowed only on loopback/SSH tunnel, no public exposure. Production requires HTTPS and `Secure` cookies, HSTS after verification, strict allowed origin. Set `PUBLIC_ORIGIN` to actual URL; ensure changing HTTP_PORT also sets origin. Trust only gateway and do not trust client-supplied forwarding headers.

### 16.6 Production deployment tutorial

Prerequisites: Linux host with supported Docker Engine and Compose v2, DNS A/AAAA to server, domain name, firewall allowing only SSH (restricted), 80/443 if terminating TLS at gateway. No mail-specific MX/SPF/DKIM records are needed for a task manager; SMTP notification delivery is optional and follows configured mail provider. Reverse proxy alternative supported with private upstream and correct TLS/origin settings. Corporate deployments should enforce MFA, trusted origin, backup encryption, scanner policy and secret storage hardening.

```bash
# Verify release/tag/source authenticity, then from release checkout:
cp .env.example .env     # optional local config; never contains default passwords
# Edit PUBLIC_ORIGIN=https://work.example.org and DEPLOYMENT_PROFILE=corporate
# Configure DNS and production Caddy site name; use supplied production override.
docker compose -f compose.yaml -f compose.production.yaml up --build -d
docker compose -f compose.yaml -f compose.production.yaml ps
docker compose -f compose.yaml -f compose.production.yaml exec api \
  charweave admin create --username admin --email admin@example.org
```

Production override replaces loopback port mapping with 80/443 and TLS Caddyfile, keeps DB/worker private, enables strict profile settings and requires scanner according to §8.2 (either include scanner service in corporate override or explicit scanner override in command). Ship corporate override that includes its scanner dependency so users do not need to discover extra compose files; test scanner database update policy and resource limits. Use Compose `!override` only with documented supported minimum version, otherwise design base port mapping through variables/profiles so ports are not accidentally appended. Caddy automatic HTTPS requires valid DNS and reachable validation endpoints or configured DNS challenge; cannot guarantee certificate issuance from Compose alone. See [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https). For existing corporate ingress, do not expose HTTP publicly; validate upstream trust and forwarded headers. Support port/domain conflicts with actionable doctor output. Public-facing deployment without TLS must refuse startup except explicitly documented development loopback mode.

### 16.7 Resource sizing and scaling (initial engineering estimates, benchmark before advertising)

| Profile | CPU / RAM | Storage | Use |
|---|---|---|---|
| Development/small team | 2 vCPU / 4 GiB | 20 GiB SSD plus file quota | Local or low-volume installation, no scanner |
| Small corporate | 4 vCPU / 8 GiB | 50+ GiB SSD plus attachments/backups | Initial production target, modest worker concurrency |
| Larger single host | 8 vCPU / 16+ GiB | Sized by retained files/history | Load test actual concurrency; scanner memory and indexing budget |

These are planning assumptions, not measured capacities. Scanner signatures and scanning increase RAM/storage; measure. Configure PostgreSQL pool per process (e.g. 10 API + 5 worker initially), queue concurrency and upload quotas to avoid exhaustion. Vertical scale first; optimize query plans/indexes and job retention. Separate DB/storage later via supported configuration, then multiple API/worker replicas with shared storage/session/invalidation and load balancing, tested migration and distributed locking. Compose on one server is not HA; host disk/VM failure causes outage. No Kubernetes required for first product.

## 17. Security architecture and threat model

### 17.1 Trust boundaries and security requirements

| Threat | Control |
|---|---|
| Unauthenticated external attacker | TLS, no signup, rate limits, generic login errors, patched dependencies, WAF optional |
| Credential theft | Argon2id, MFA, hashed opaque sessions and machine credentials, forced credential rotation, session revocation |
| Malicious workspace member | Deny-by-default object authorization, field/transition checks, per-scope queries, audit |
| Cross-project leakage | Composite scope FK, authz before list/count/search/report/files/events/jobs, permission tests |
| Malicious file/comment | Stream limits, quarantine, MIME signature allowlist, scanner policy, sanitization, no unsafe preview |
| CSRF/XSS | Same-origin, CSRF token and origin checks, HttpOnly cookies, CSP, safe rich text and links |
| API abuse | Narrow scopes, expiry, idempotency, per-identity/IP limits, request validation |
| Automation abuse | Bounded typed DSL, reauthorization, loop/quota guards, no arbitrary code |
| Integration SSRF | Default disabled outbound network, destination validation/allowlist, signed events, timeouts |
| Supply chain | Lockfile, pinned digests, SBOM, scanning, signed releases, least privilege CI |
| Host compromise | Disk/backup encryption, hardening, separate secrets, restore plan; root is trusted boundary |
| Data corruption/ransomware | Off-host immutable encrypted backup, tested restore, retention, audit export |

### 17.2 Authentication and sessions

Passwords hashed using Argon2id with unique salts and benchmarked parameters, at least OWASP recommended baseline at implementation (reference [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)); tune memory/time/parallelism for server and concurrency; rate-limit before hashing to resist memory DoS. Minimum 12 characters proposed, allow long passphrases and password managers, reject known common/compromised values via local list, no forced arbitrary complexity or periodic rotation unless policy/compromise. Limit maximum bytes safely, do not silently truncate. Use constant-time comparison where appropriate. Temporary passwords expire and force change. No plaintext logs or reversible password encryption.

Opaque session ID at least 256 bits entropy, store digest server-side with user, expiry, last activity, MFA status and revocation; cookie `HttpOnly`, `Secure` in production, `SameSite=Lax` or stricter, Path=/, host-only `__Host-` prefix in TLS profile (local loopback cookie uses separate name without prefix). Rotate at login/privilege change, revoke on password recovery/suspension. Proposed idle timeout 30 min admin, 8h ordinary user, absolute 24h/7d configurable; require reauthentication for sensitive operations. Session cleanup worker. CSRF synchronize token for unsafe methods plus exact Origin validation; CORS default deny (same-origin only). Do not store access secrets in localStorage. No JWT required for browser session; if later OIDC, use authorization code + PKCE, issuer/audience/nonce/state validation, explicit group mapping, disable auto-admin mapping. TOTP MFA enrollment after password proof; encrypt seed; one-time recovery codes hashed, displayed once; admin recovery audited. Throttle MFA attempts and prevent replay within accepted time step.

### 17.3 Encryption and secrets

TLS 1.2+ (prefer 1.3), certificate automation or corporate certificates. Internal private network not encryption; optionally PostgreSQL TLS/mTLS for separate host deployments. At-rest protection requires operator-encrypted disks/volumes and encrypted off-host backups; PostgreSQL and local files are not automatically encrypted simply by Docker. Application-level envelope encryption for TOTP seeds, outbound connector credentials, SMTP secrets and sensitive configuration: AES-256-GCM or vetted AEAD, unique nonce, associated data binding record/field/key ID, versioned data key, master key stored outside DB in protected secret storage. Rotate keys with resumable re-encryption, maintain older keys until backups expire, never silently regenerate lost key. Passwords and machine token secrets hashed/digested, not recoverable; do not confuse hashing with encryption. Do not claim end-to-end encryption: server must read task data to search, report and automate; host administrators can access content. If stronger confidential project isolation required, separate deployment or different architectural design.

Secrets: generated persistent keys per purpose; file permissions least privilege, no build args, browser env or public logs. Docker secrets or operator secret manager alternative; secure `.env` if used for nonsecret config, never commit. Rotation runbook with maintenance/reissue as needed; do not rotate all secrets on restart. Audit records exclude passwords, auth headers, MFA seeds, API tokens, raw sensitive payloads and unnecessary personal data. Use structured redaction; test exceptions/stack traces and HTTP logging. Separate service identity for notification/webhooks; no root DB connections by runtime.

### 17.4 Authorization and auditing

Implement central policy evaluator and query scoping helpers, not a broad `isAdmin` bypass. Every route, nested object and worker action has explicit permission. Check privileges during grant changes and ensure no circular escalation (creator cannot edit own grants beyond authority). Sensitive actions (role grant/revoke, user suspension/reset, MFA reset, machine credential, backup/restore, hard delete, emergency access) record actor, scope, action, target ID, outcome, time, request/correlation ID, reason and safe change summary. Append-only table for app role; migration owner/operator still trusted. Optional off-host audit sink/hash chain for tamper evidence, never claim immutability against host root. Audit search/export is separately authorized; protect retention and privacy. Rate-limit high-risk operations. Use [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) and ASVS as verification baseline. Test default-deny and every object-level endpoint with forbidden roles.

### 17.5 Application and infrastructure hardening

Validate payloads with strict schemas, parameterized queries, no unsafe deserialization, body/depth limits, bounded pagination, output encoding. CSP `default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`; refine script/style/font/image/connect directives based on tested build; no `unsafe-eval`. Sanitizer allowlists and safe URL protocols; protect link previews from SSRF or omit. Do not render user HTML or external images without policy. Cross-origin download and content disposition controls. Harden containers nonroot, dropped capabilities, no privileged mode/socket, read-only root filesystem and bounded tmpfs where feasible; separate networks, firewall, resource limits, healthchecks and log rotation. Configure PostgreSQL access restricted to private network, authentication, patch versions, backups. Dependency vulnerability scan with manual severity triage; patch critical exposed vulnerabilities promptly, publish security advisories. Default no telemetry, external analytics, cloud AI or outbound calls except explicit integrations. Provide privacy/retention controls, user export/deletion process and documented backup retention limitations. Corporate SSO and SCIM later; core local account security not paywalled. License and data-protection obligations depend on deployment jurisdiction; no certification/compliance claim.

## 18. Background processing and operational console

### 18.1 Durable jobs and outbox

Use PostgreSQL-backed jobs for initial release rather than deploying separate Redis/RabbitMQ. Job types: outbox dispatch, notification generation/delivery, due reminders, automation run, file scan, orphan cleanup, import/export, report snapshot refresh, session expiry, retention jobs. Each job has UUID, workspace scope, type, safe payload/reference, idempotency key, state, scheduled time, attempt, lease owner/token/expiry, error class, max attempts and timestamps. State `QUEUED -> RUNNING -> SUCCEEDED` or `RETRY_WAIT -> QUEUED`, `FAILED/DEAD`, `CANCELLED`. Outbox record created atomically with domain event; dispatcher transaction inserts unique job and marks outbox dispatched. Avoid using network delivery status to roll back successful item mutation.

Worker claim pattern (illustrative):

```sql
WITH candidate AS (
  SELECT id FROM jobs
  WHERE state IN ('QUEUED','RETRY_WAIT') AND run_at <= now()
  ORDER BY priority DESC, run_at, id
  FOR UPDATE SKIP LOCKED LIMIT 1
)
UPDATE jobs j SET state='RUNNING', attempt=attempt+1,
  lease_owner=$1, lease_token=$2, lease_until=now()+interval '60 seconds'
FROM candidate c WHERE j.id=c.id RETURNING j.*;
```

Commit claim immediately; run outside transaction; heartbeat renews lease and completion/failure conditional on current lease token. Expired leases reclaimed by reaper with bounded retry; distinguish lost ownership from completion. At-least-once delivery, not exactly-once external side effects. Idempotent actions use unique step/event IDs and transactionally recorded effects; where external provider lacks idempotency, surface uncertain result and avoid unsafe blind retry. Retry exponential backoff with jitter and max attempts, classify transient vs permanent; enforce per-job timeout, worker shutdown drain. Fairness across workspaces and job types; do not allow big imports to starve reminders. Monitor queue depth, age and failures. Archive completed job payloads per retention; never purge pending work silently. [BullMQ idempotency pattern](https://docs.bullmq.io/patterns/idempotent-jobs) is relevant even though P0 uses PostgreSQL rather than BullMQ.

### 18.2 Admin operations screen

Provide job console (similar operational principles to PostCairn, but task-related queues): filter by type/workspace/state/time, inspect attempt history, safe error code/message, trace ID, next retry, lease and dependency. Authorize workspace ops vs installation ops. Manual retry only failed/retryable jobs with reason and preview; do not re-run successful external effect without explicit reconciliation. Cancel queued jobs; running jobs cooperative cancellation, no guarantee of undo; show outcome. Pause a job category only with installation privilege and warnings; never suspend security cleanup indefinitely. Provide outbox lag, DB/storage/scanner/SMTP health, schema version, worker heartbeat and disk usage. Do not expose secrets or raw attachment contents in jobs. CLI `doctor` gives safe human/JSON output, checks DB/schema, storage permission/space, worker heartbeat, origin/TLS configuration, optional integration status, bootstrap version; return nonzero on critical issues. Health endpoint public only coarse liveness/readiness, detailed diagnostics admin-only.

## 19. Observability, backup, recovery and upgrades

### 19.1 Signals and alerting

Structured JSON logs with request ID, action, latency, status and safe actor ID; no request bodies/auth headers by default. Redact PII and secrets. Correlation across event/outbox/job. Metrics: request rate/error/latency, DB pool saturation and slow queries, job depth/oldest age/retry/dead count, worker heartbeat, upload size/quota/disk space, SSE connections, auth failures, audit pipeline lag and backup age. Do not label metrics with high-cardinality issue/user IDs. Prometheus scraping private; optional OpenTelemetry export disabled by default; operator config only. Health endpoints minimal, dashboard shows actionable warnings. Compose logging rotation configured; disk usage alerts. Runbooks for startup migration failure, DB unavailable, file volume full, slow search, queue jam, session/MFA recovery, permission incident and TLS failure.

### 19.2 Backup and restore

Backup contains PostgreSQL consistent dump (or tested physical backup + WAL strategy for larger deployments), attachment volume snapshot, necessary secret material/keys, approved version/config manifest, SHA-256 checksums, schema version and timestamp. Consistency across DB and file volume: acquire maintenance mode to stop writes/uploads/jobs, drain in-flight operations, create DB dump and file snapshot, release; never assume copying live PGDATA is consistent. Alternative snapshot protocol requires explicit fencing and reconciliation. Encrypt backup before off-host storage; keys managed separately, restrict access, retention/immutability, test restore. Use `pg_dump` with appropriate privileged backup role and include globals/provisioning metadata needed to recreate app/migration roles (do not casually dump plaintext secrets). Implement scripts with safe temp directory and no passwords on command line. For initial release define `infra/scripts/backup` and `restore` commands with nonzero on missing objects/checksums, progress, confirmation and audit.

Restore to fresh isolated environment, verify checksums/version and secrets, provision matching DB roles, restore database and attachments, validate integrity/quota references and run version-compatible migrations, verify login/MFA, sample issue/files and ACL, then cut over. Never overwrite a live database without maintenance/backup/confirmation. Restore secret material before decrypting configuration; if key lost, encrypted values may be unrecoverable. Target RPO <=24h and RTO <=4h for daily backup of small installation (planning goals only; validate with dataset and host). Offer more frequent backups/WAL for stricter target. Backup retention and deletion/legal hold documented. User exports are not full disaster recovery.

### 19.3 Upgrades and rollback

Pin release tag/digest; review changelog and compatibility matrix; backup and test restore; maintenance mode/drain worker; stop incompatible writers; update source/images; run Compose with migrate job forced/recreated if necessary; verify schema/readiness and smoke tests; resume. Never automatically downgrade schema or run destructive migration with old binary. Prefer backward-compatible expand/contract changes; for irreversible schema migration rollback restores matching pre-upgrade DB/files/secrets and may lose changes since backup. Keep release artifacts and documented restore path. `docker compose down` safe for data by default; destructive `-v` only explicit lab reset with warning. Document major PostgreSQL upgrade as separate tested procedure (`pg_upgrade` or dump/restore), not swapping image tag over existing major data. Provide offline release bundle or mirrored image instructions for air-gapped corporate hosts, with package/image checksums and a bundled offline theme.

## 20. Implementation sequence and milestones

Milestones are dependency-ordered, not delivery-date promises. P0 scope substantial; implement vertically and release only verified slices.

| Milestone | Engineering work | Exit criteria |
|---|---|---|
| M0 — decisions/spikes | Name/license review, authz model, approved design assets, Docker UID/bootstrap proof, Postgres schema, drag/drop accessibility, upload pipeline | Two clean test hosts boot core skeleton; permission and secret contracts agreed; approved theme path |
| M1 — foundation | Monorepo, contracts, CI, Compose, migrations, CLI admin, session/MFA, users/workspaces/teams/roles, audit | One command starts empty stack; CLI admin and login; access matrix tests and restart persistence |
| M2 — work items | Projects/collections, types/fields, issue CRUD, workflow guards, history, comments, attachments, board/table | Contributor and restricted guest flows; drag conflicts and file policy tests; no cross-scope leak |
| M3 — agile | Backlog, sprints, release tracking, calendar, dependencies, checklists, worklogs, notifications, basic reports | Sprint scope/history reproducible, completion/carryover and metrics tests |
| M4 — automation/API | Durable jobs/outbox, rule engine, machine credentials, OpenAPI, CSV import/export, admin job console | Failure/retry/idempotency tested; scoped integration works; operational logs |
| M5 — release hardening | Security audit, accessibility, RTL, corporate TLS/scanner, backup/restore, upgrades, load tests, documentation | All P0 acceptance gates pass on supported host matrix; publish signed release and images |
| M6 — P1 expansion | Gantt, workload, dashboards, docs, forms, timers, SSO, S3, webhooks, provider imports | Each feature has own ACL, migrations, tests, docs; no weakening P0 boot contract |
| M7 — P2 optional | Portfolio, advanced rules, SCIM, whiteboard, MCP/AI | Separate threat model and opt-in integration; no mandatory proprietary service |

Recommended implementation order inside each slice: schema and migrations -> domain invariants and authorization tests -> service/API contract -> UI and integration -> observability/failure tests -> documentation. Avoid parallel teams inventing incompatible permissions/issue entities. Add feature flags for incomplete later modules; don't display inert buttons or unsupported settings as working. Use ADRs for workflow versioning, role semantics, storage, session, queue, design tokens and deployment. Estimate effort after M0 based on team size and verified complexity; feature parity with mature platforms is multi-release scope, not a small CRUD sprint.

## 21. Verification and acceptance criteria

### 21.1 Installation and infrastructure release gates

| Test | Expected result |
|---|---|
| Fresh Linux amd64 host, Docker/Compose only, checkout release, exact `docker compose up --build -d` | Bootstrap/db/migrate finish correctly, API/worker/gateway healthy; no manual dependency/migration step |
| Fresh Linux arm64 host | Same outcome; native dependencies and base images verified |
| Offline design assets | Bundled authorized theme or neutral fallback builds and runs; no private credential required |
| No SMTP, S3, Redis, external DB | Core features including upload and in-app notifications work |
| No default user | Anonymous cannot create admin remotely; CLI creates initial admin with hidden password |
| Re-run/rebuild/restart/host reboot | Secrets, accounts, issues, files and schema persist; no duplicate seed/admin |
| Concurrent initial admin attempts | One succeeds, other safe conflict; last-admin protection |
| Missing/corrupt existing secret or partial DB provisioning | Fail closed, clear diagnostics; no automatic reset or data loss |
| Migration failure | API/worker blocked or readiness false, explicit error; recover via documented path |
| DB/worker restart under load | Bounded retries, durable state; no silent lost committed edit |
| Corporate HTTPS/scanner | Only approved ports exposed; correct cert/origin/cookie flags; scanner failure blocks required download |
| Backup + restore on new host | Matching versions, login, issue data, attachments, permissions and encrypted config recovered |
| Upgrade from previous release | Data/schema correct, migration recorded, smoke tests pass; rollback procedure verified |

### 21.2 Functional acceptance scenarios

- Admin creates users and temporary credentials, forces change, creates teams/roles, project, collections and view; member can access only granted project. Suspend and reactivate account, verify sessions revoked and historical work preserved.
- Issue create/clone/edit/archive/restore with stable keys; required custom field validation and type restrictions; concurrent edits conflict; issue cross-project move checks fields/ACL and redirect alias. Bulk action returns per-item failures with no hidden access.
- Board and table show same data; drag valid transition persists after refresh; invalid transition denied; reorder concurrent clients and rebalance; keyboard drag equivalent. Saved view shares configuration but not private records.
- Scrum backlog ranking, draft/active/completed/cancelled, one active sprint concurrency, scope and estimate changes retained, carryover to next sprint/backlog, report values reproducible against seeded event history. Due dates correct across DST and date-only semantics.
- Dependency and parent cycle attempts rejected even under concurrent insertion. Checklist, mentions, comments, history, worklogs and releases honor ACL. Notifications don't reveal private titles after revocation.
- Stream valid attachment, reject oversized/forged type/path traversal, quarantine scanner behavior, quota concurrency and orphan cleanup; inaccessible download returns 404, no direct file URL. Verify restored file hash.
- machine credential scopes, revocation, expiry, idempotent issue creation and conflict; session auth and CSRF. Automations evaluate bounded rule, cannot bypass transition, deduplicate retries and stop loop. Worker retry console audit and uncertain external effect state.
- Import dry-run mapping, row errors, duplicates and safe CSV export; user export no unauthorized rows. Global search, reports/counts, SSE and activity all respect restrictions.

### 21.3 Security/adversarial matrix

Automate direct-object reference tests for every read/write/list and nested endpoint with anonymous, suspended, viewer, guest, contributor, admin and machine credential. Generate random cross-workspace/project identifiers. Test role escalation via self-edit, team join, forged workspace ID, mass assignment, view filter, moved issue, machine credential, automation, worker replay. Test password rate limiting, MFA replay, session fixation/revocation, CSRF, XSS in title/comments/Markdown/filename, SQL injection in query/sort/custom fields, malicious upload, zip bomb policy, SSRF in webhook/URL previews, token exposure in logs/bundle/containers, path traversal, quota and concurrent transitions. Revocation race: stale SSE subscription and in-flight export/notification; verify recheck before release. RLS test if enabled using actual runtime role/pool; prove no owner bypass. Check audit append restrictions, restore integrity, secret rotation and failure recovery. Use OWASP ASVS target selected with security review, not claim certification. Threat-model review and independent security assessment before high-risk corporate use.

### 21.4 Performance and accessibility targets (provisional engineering budgets)

Benchmark seeded dataset: 50 users/10 concurrent active initially, 20 projects, 50k issues, 200k comments, representative file sizes; test 100 concurrent separately. On proposed 4 vCPU/8 GiB host, target p95 API read <300 ms for bounded indexed lists and write <500 ms excluding upload/external jobs; search p95 <700 ms; board initial render <2 s on representative LAN and desktop; no unbounded data loading. Capture hardware, DB size/cache, concurrency and error rates; do not advertise unmeasured targets as throughput. Track worker lag under sustained load and graceful backpressure. Set upload and job quotas; perform soak test and memory profiling. Test keyboard-only login/create/board move/dialog, screen reader labels, WCAG contrast, responsive mobile width, RTL/Persian, reduced motion. Accessibility regression tests automated plus manual screen-reader review.

## 22. Release engineering and open-source governance

### 22.1 CI/CD

Pull request: frozen install, lint/typecheck/format, unit tests, PostgreSQL integration via ephemeral containers, API schema drift, migrations from empty and previous snapshot, permission matrix, security scans (dependencies, secrets, container, static analysis), design validation using approved bundled snapshot, frontend accessibility and Playwright. Keep secrets out of untrusted pull request builds and avoid checking out untrusted code in `pull_request_target` workflows. Release: build reproducible multi-stage images for linux/amd64 and linux/arm64; test native architecture where possible (QEMU not substitute for runtime validation), generate SBOM and provenance, sign images/artifacts, publish checksums and immutable version tags/digests. Test exact Compose source-build install on clean VM and optional prebuilt-image override. No floating `latest` as production default. Publish compatibility matrix: Docker Engine/Compose minimum, OS/CPU, PostgreSQL major, Node/pnpm versions, browser support, supported upgrade path, optional scanner/SMTP/OIDC/S3 versions. Release source archive includes lockfile, Dockerfiles, bootstrap, approved design assets, docs and licenses. Build downloads packages/images from registries unless offline bundle supplied; document network prerequisites.

### 22.2 Governance and licensing

Propose AGPL-3.0-or-later for network-accessible application if Chartaab wants hosted modifications shared under copyleft; Apache-2.0 if adoption/permissive corporate embedding is higher priority. Choose with founders/legal review before publishing; no legal conclusion about compatibility from this document. Review each dependency, font, icon, design token/asset and integration license; maintain notices and SBOM. Do not publish private Chartaab design assets without authorization. Core feature set must remain usable without payment or proprietary SaaS; optional support/hosting/commercial services can be separate. Publish `SECURITY.md` with private vulnerability reporting, supported release policy, disclosure process and response expectations; `CONTRIBUTING.md`, code of conduct, maintainer ownership, architecture ADRs, issue templates and roadmap. Protect release branches, require reviews for authz/migration/bootstrap, sign releases, avoid collecting user data by default. Document naming and trademark policy; project name availability not cleared.

### 22.3 README introduction (suggested)

> CharWeave is an open-source, self-hosted work-management platform by Chartaab. Organize teams, issues, boards, tables, sprints, releases, files and workflows in a single system you control. Deploy on your own server with Docker Compose, create your administrator through the CLI, and manage permissions and data without a mandatory cloud account.

README must give exact tested installation and CLI commands, local vs production URL, screenshots of actual implementation, feature availability by release, architecture diagram, upgrade/backup guide, troubleshooting, API docs and contribution/license links. Do not claim unbuilt functionality. Use product website/docs separate from running private app if needed.

## 23. References and unresolved decisions

### 23.1 Official research and engineering references

The feature benchmark used official documentation rather than a plan-by-plan marketing comparison. Features and product naming can change. Recheck before asserting exact parity.

- ClickUp: [Core features](https://help.clickup.com/hc/en-us/articles/6311563319063-Core-ClickUp-features), [customizable features](https://help.clickup.com/hc/en-us/articles/9559764679831-Customizable-ClickUp-features), [views](https://help.clickup.com/hc/en-us/articles/6329880717719-Intro-to-views), [custom fields/subtasks/attachments](https://help.clickup.com/hc/en-us/articles/34958820098839-Custom-Fields-subtasks-relationships-and-attachments), [Gantt](https://help.clickup.com/hc/en-us/articles/6310249474967-Create-and-share-a-Gantt-view), [page views and forms](https://help.clickup.com/hc/en-us/articles/6310347914263-Use-Page-views), [sprints](https://help.clickup.com/hc/en-us/articles/35714017592471-Sprints-feature-availability-and-limits).
- Trello: [Product resources](https://support.atlassian.com/trello/docs/resources/), [plan capability differences](https://support.atlassian.com/trello/docs/which-trello-plan-is-best-for-me/), [board settings](https://support.atlassian.com/trello/docs/the-board-menu/), [automation](https://support.atlassian.com/trello/docs/create-and-manage-automations), [Power-Ups](https://support.atlassian.com/trello/docs/what-are-power-ups/), [REST API](https://support.atlassian.com/trello/docs/getting-started-with-trello-rest-api/).
- Jira: [Product resources](https://support.atlassian.com/jira-software-cloud/resources/), [Scrum/Kanban planning](https://support.atlassian.com/jira-software-cloud/docs/create-and-plan-work-with-scrum-and-kanban/), [backlog](https://support.atlassian.com/jira-software-cloud/docs/use-your-scrum-backlog/), [sprints](https://support.atlassian.com/jira-software-cloud/docs/what-is-a-sprint/), [workflows](https://support.atlassian.com/jira-cloud-administration/docs/work-with-issue-workflows), [permissions](https://support.atlassian.com/jira-software-cloud/docs/next-gen-permissions/), [reports](https://support.atlassian.com/jira-software-cloud/docs/generate-a-report/), [release progress](https://support.atlassian.com/jira-software-cloud/docs/check-the-progress-of-a-version/).
- Docker: [Compose](https://docs.docker.com/compose/), [startup/shutdown order](https://docs.docker.com/compose/how-tos/startup-order/), [service reference](https://docs.docker.com/reference/compose-file/services/).
- PostgreSQL: [17 documentation](https://www.postgresql.org/docs/17/), [row security](https://www.postgresql.org/docs/17/ddl-rowsecurity.html), [SELECT locking](https://www.postgresql.org/docs/17/sql-select.html), [backup and restore](https://www.postgresql.org/docs/17/backup.html).
- Security: [OWASP authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [file uploads](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), [ASVS](https://owasp.org/www-project-application-security-verification-standard/).
- Other engineering: [NestJS](https://docs.nestjs.com/), [Fastify](https://fastify.dev/docs/latest/), [React](https://react.dev/), [Vite](https://vite.dev/), [Caddy TLS](https://caddyserver.com/docs/automatic-https), [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [idempotent job design](https://docs.bullmq.io/patterns/idempotent-jobs).

### 23.2 Decisions to validate before coding

| Decision | Proposed default | Validation required |
|---|---|---|
| Product identity | CharWeave by Chartaab | Trademark/repository/package name and brand review |
| License | AGPL or Apache-2.0 | Founder/legal decision, dependencies and design asset licenses |
| Organization isolation | One organization per installation, multiple workspaces | Confirm customer separation expectations; separate installs for hard boundary |
| Design token source | Approved bundled Chartaab theme | Confirm asset redistribution permission and accessibility |
| Database/queue | PostgreSQL + durable jobs/outbox | Benchmark expected throughput, verify lock/retry semantics |
| Storage | Private local volume, optional S3 | Determine expected quota/backup/scanner requirements |
| Security profile | Local-only initial deployment; corporate HTTPS/MFA/scanner | Test production override, threat model and recovery |
| Permission semantics | Scoped RBAC plus deny/restricted resources | Validate customer/guest examples and role delegation rules |
| Agile scope | One active sprint per project; single canonical work item | Confirm team-level sprint needs; cross-project later |
| Dependencies/versions | Supported Node/Postgres, pinned releases | Build native amd64/arm64, select compatible library releases |
| Release requirements | P0 features and acceptance gates | Prioritize delivery milestones; no promise of full commercial feature parity |

**Final implementation principle:** the core application must remain useful, secure, self-contained and maintainable before advanced feature parity. The exact Compose deployment and CLI are release acceptance criteria, not already verified software. Actual design tokens, dependency pins, builds, benchmarks and security audit must be completed during implementation. Do not weaken security or expose a private key merely to make the initial install seem easier.
