# CharWeave web UI: inventory and UX problems

Taken from the repo at 648c81a (2026-11-28). Paths are under `apps/web/src/` unless noted. Tokens: `packages/ui/tokens/chartaab.css`.

## Constraints the redesign must respect

- `tests/design.spec.ts` checks every screen at 1280 px light and 320 px dark:
  - no page overflow, and no sideways scroll inside `.table-wrap` at 320 px (43-54);
  - the canvas exactly `rgb(255,255,255)` light and `rgb(18,19,22)` dark (50);
  - `--cw-font-body` contains "Vazirmatn" (52);
  - axe at WCAG 2.2 AA.
- `tests/validate-theme.mjs:27-32`:
  - every `--cw-*` alias must stay defined in styles.css;
  - chartaab.css must match the SHA-256 in `packages/ui/tokens/manifest.json` (`brand: chartaab`);
  - no `@import` or `url()` in the token file.
- `CW_DESIGN_SCREENSHOTS=<dir>` on the e2e run saves about 30 screens (not Teams or MCP connections).
- Tests find elements by visible labels: renamed copy needs test updates.
- The CSS uses logical properties and `<bdi>`; keep them.
- One root route; state lives in query params (`workspace`, `project`, `section=admin`, `mcp=access`, `view=list`, `issue`, `q`, `status`, `priority`, `sort=oldest`), navigation.ts:5-41.
- `docs/images/board.png` predates the "Teams" sidebar item.

## 1. Screens and states

### Start-up and authentication

- **App loading:** the brand, "Loading CharWeave…" (role=status). workspace.tsx:790-796.
- **App error:** the brand, an error note, "Try again". Its messages:
  - "CharWeave is unreachable. Check your connection and try again." (api.ts:35)
  - "The request could not be completed." (api.ts:46)
  - "Something went wrong." (api.ts:53)

  workspace.tsx:797-811.
- **First-run setup** (login.tsx:44-64):
  - a Terminal icon, "Create the first administrator", "Run this command from the CharWeave checkout and choose a password at the hidden prompt.";
  - a code block with the admin create command;
  - "Check setup", which reads "Checking…" while it runs and re-checks every 5 s (workspace.tsx:751).
- **Sign in** (login.tsx:66-143, 156):
  - a Lock icon and "Sign in to CharWeave", with "Use the account provided by your administrator." or the MCP variant;
  - fields "Username" (placeholder "e.g. alex") and "Password" with an eye toggle;
  - "Sign in", which reads "Working…" while it runs;
  - the footer "CharWeave by Chartaab".
- **MFA challenge:** inline. After MFA_REQUIRED, an "Authenticator or recovery code" field appears under Password along with a red error. login.tsx:100-107, 126-135.
- **Forced password change:** "Change your password", "Temporary password", "New password" (hint "Use at least 12 characters."), "Change password", "Sign out". login.tsx:67-152.
- **Auth brand panel:** a mock board picture, "Plan and track your team’s work.", "A self-hosted workspace for projects and issues." Hidden at ≤720 px. login.tsx:158-201.
- **Recovery codes:** a dialog, "Save your recovery codes", the codes, "Continue". Esc and X dismiss it. workspace.tsx:812-821, mfa.tsx:83-108.

### App shell

- **Sidebar** (workspace.tsx:179-319): the brand links home.
  - At ≤720 px it becomes a drawer with a scrim and Esc; the main area turns inert.
  - **Workspace switcher:** a native select with the label "Workspace" (209-237).
  - **Projects:** a "+" button (workspace admins only), and rows of a one-letter tile plus the name. States: "Loading projects…", "No projects yet". The active row is tinted and has aria-current.
  - **Footer:** "Administration", "Workspace members", "Teams", "New workspace", each shown by role.
- **Top bar** (321-356):
  - a hamburger at ≤720 px;
  - a breadcrumb of a LayoutGrid icon, the workspace, "›" and the project or "Administration" (plain text, not links);
  - "Search issues…", focused by Ctrl/Cmd+K, shown on project pages only.
- **Account menu** (`<details>`, 357-421): the name and "@username", then "Change password", "Sign out", "Set up / Turn off two-factor authentication", "MCP connections".
- **Landing:**
  - "Loading workspace…";
  - "No workspace access": admins get "Create workspace", members get "Your administrator can grant access to a workspace.";
  - "No projects yet": admins get "Create project", members get a note. 491-539.

### Project

- **Header** (workspace.tsx:429-464): a folder tile, the key in mono, "Private project", the name as H1, the description, "Access" (project admin), "New issue" (everyone but viewers).
- **Tabs:** "Board" and "List", built as aria-pressed buttons rather than a tablist (465-482).
- **Toolbar** (issues.tsx:601-676): "All statuses", "All priorities", "Clear filters", "Newest first"/"Oldest first", "Add column".
- **Board** (issues.tsx:752-853):
  - each column has a category icon, its name as H2, a rename pencil, a count pill ("{n} loaded issues") and "+";
  - states: "Loading board columns…", "Loading issues…", "No issues" for an empty column, "Load more issues";
  - a status filter shows one 440 px column;
  - moves are announced to screen readers.
- **Card** (118-160): the type icon and key, a drag grip, the title (the only clickable part), the priority, and the due date with a calendar icon.
- **List** (691-750): the table "Issues" with columns Issue, Status, Priority, Due date ("—" when there's none).
  - Empty: "No issues yet". After filtering: "No matching issues".
  - Rows stack at ≤510 px.
- **New issue** (223-268): Title, Description, Type and Priority, Due date (native), Status; "Cancel" and "Create issue". On success it opens the drawer.
- **Issue drawer** (336-490): the key as title, the type, the title, "Edit issue", then Status (a pill dropdown), Priority, Due date ("None"), Reporter, and Description ("No description yet.").
- **Edit issue:** the same fields without Status; "Save changes". On a 412 it refetches.
- **Column add/rename** (270-334): "Column name" (placeholder "Planning") and "Status category" (To do / In progress / **Complete**), add only.
- **New workspace** (workspace.tsx:542-578): name and slug. **New project** (579-626): name, key (2–10 characters), description.

### People and access

- **Workspace members / Project access** (administration.tsx:26-115): one component.
  - "Username" and "Project role" (Admin/Contributor/Viewer); "Add member" or "Save access"; no Cancel.
  - Member rows: avatar, name, @username, role, and a remove button.
  - One error note covers everything. No empty state.
- **Teams** (teams.tsx:14-152):
  - one select acts as both the team picker and "New team";
  - "Team name", then "Create team" or "Save name";
  - "Team members": "Username", "Team role" (Member/Lead), "Save member";
  - one error note covers everything; no empty or loading state for the list.

### Account security

- **Change password:** Current, New, "Change password". It closes silently (workspace.tsx:697-726).
- **2FA step 1:** confirm the password, then "Get setup key".
- **2FA step 2:** the key as raw mono text (no QR, no copy), a 6-digit code, "Get a new setup key", "Verify and enable". Then the recovery codes. mfa.tsx:20-80.
- **Turn off 2FA:** password and code; "Turn off" uses the orange primary (workspace.tsx:648-684).

### MCP connections

`?mcp=access`, mcp-connections.tsx:22-205.

- A "Project" select and "Connection name".
- "Allowed actions": nine checkboxes. Ones your role can't use read " · Unavailable for your role".
- "Expires in": 1, 7 or 30 days. "Create connection"; no Cancel.
- After creating: "Server URL" and "Connection token" in read-only fields, with no copy button.
- "Active connections": the label, "{project} · Expires {date}", the actions, and "Revoke".

### Administration

`?section=admin`.

- **Header:** a shield tile, "Administration", "New account", and tabs "Accounts" / "Audit log" (administration.tsx:177-212).
- **Accounts** (214-263): "Find an account", then columns Name, Username, Role, Status (pill), Password ("Temporary"/"Set").
- **Audit log** (264-295): Event, Actor, Source (a raw code), Time, Reason. No empty state, paging or filters.
- **New account** (306-351): Display name, Username, Email, Temporary password, "Allow sign-in immediately".
- **Account drawer** (account-details.tsx:91-306):
  - the state pill, the name, "@username · email";
  - the actions shown depend on the account's state: Edit, Activate, Deactivate, Reactivate, Archive, Reset password, Reset two-factor, Revoke sessions;
  - "Access assignments";
  - action forms ask for a required "Reason".

### Global

- **Loading:** muted text everywhere; no skeletons or spinners.
- **Errors:** `ErrorNote` (ui.tsx:24-32).
- **Empty states:** the `Empty` component appears in 4 places only.
- **Session revoked:** a silent return to sign-in.
- **Not found:** there is no 404.

## 2. Components

| Component | Where | CSS (styles.css) |
|---|---|---|
| Brand | ui.tsx:13-22 | `.brand` 188-197, `.brand-mark` 198-206 |
| ErrorNote | ui.tsx:24-32 | `.error-note` 174-186 |
| Field, PasswordField | ui.tsx:34-95 | 1131-1172 (toggle at fixed `top:27px`) |
| Dialog (modal/drawer) | ui.tsx:97-139 | 1071-1121, mobile 1416-1439 |
| AsyncForm | ui.tsx:141-185 | `.form-stack`, `.form-actions` (sticky ≤510) |
| Avatar | ui.tsx:198-204 | `.avatar` 207-219 |
| Empty | ui.tsx:206-222 | 817-847 |
| DataTable | ui.tsx:224-268 | `.table-wrap`, `.issue-table` 1018-1057, stacked 1366-1412 |
| Buttons | everywhere | `.button.primary/.secondary`, `.text-button`, `.icon-button` 131-173. **No danger variant, no sizes** |
| Nav rows, workspace switcher, sidebar, top bar, account menu | workspace.tsx | 433-684 |
| Page header, tabs, toolbar | workspace.tsx, issues.tsx | 686-803 |
| StatusPill, PriorityLabel, IssueCard, board column | issues.tsx:92-160, 761-850 | 849-1017 |
| Status dropdown (`<details>`) | issues.tsx:424-455 | 1210-1237 |
| Member list, account state pill, checkbox row, secret blocks | administration, account-details, mfa | 1252-1284, 1465-1522 |

**Missing:** toast, tooltip, confirm dialog, real menu/popover, people picker, styled checkbox/radio/switch, skeleton, spinner, copy button, favicon.

**Shared class names to rename in the redesign:** `issue-table`, `members`, `account-checkbox`, `project-header`, `utility-link`.

## 3. Icons (lucide) to replace one for one

- **Brand:** Layers (ui.tsx:17), a stock glyph on a 34 px orange tile beside "CharWeave" in Alexandria 19/650, −0.075em.
- **Status:** Circle / CircleDot / CheckCircle2.
- **Priority:** CircleAlert (urgent), ArrowUp, Equal, ArrowDown.
- **Type:** SquareCheck (task), Bug, ListTodo (story).
- **Shell:** Building2 (workspace), LayoutGrid (breadcrumb), Search, Menu, X, ChevronDown/Right, Plus.
- **Navigation:** Shield (admin, and 2FA too), Users (members, teams, Access), KeyRound, LogOut, Plug (MCP).
- **Project:** Folder (project), LockKeyhole (private, and sign-in too), Kanban/List (tabs).
- **Board:** GripVertical, CalendarDays, ListFilter, Flag, Pencil, CircleEllipsis (empty column), UserRoundMinus.
- **Screens and empty states:** Terminal (setup), PanelTop, ArrowRight (sign-in art), SearchX.
- **Icons with two meanings, to split:** CircleAlert, Shield, Users, ListTodo, LockKeyhole, CheckCircle2.
- **Sizes:** 13 sizes in use, from 13 to 27 px. The `--icon-*` tokens go unused.
- **Missing:** a favicon. `theme-color` is fixed to #ffffff.

## 4. Tokens in use

- **Used most:** `--cw-text-muted` 40, `--cw-border` 31, `--cw-surface` 14, `--cw-radius-sm` 17, `--cw-text-sm` 17.
- **Defined but unused:** `--cw-text-inverse`, `--cw-motion-*` (the app has no transitions at all), `--cw-space-1…6`. The app uses raw `--space-*` instead, about 160 times.
- **Raw chartaab variables used directly:** `--color-link` (7), `--color-status-*-bg`, `--palette-orange-light`, `--palette-night-*` (16: the login panel and the scrims), `--radius-large/pill`, `--shadow-dialog`.
- **Useful but unused:** `--layout-target` (44), `--layer-*`, `--leading-*`, `--font-weight-*`, `--shadow-card`, breakpoints, `--motion-*`, `--color-status-*-mark`.
- **Hard-coded values in styles.css:**
  - **Font weights** 550, 630, 650 and 680.
  - **Letter-spacing** from −0.045 to −0.075em.
  - **11 px text:** avatar initials, the workspace label, project initials.
  - **Control heights** 30, 31, 33, 36, 38, 39, 41 and 44.
  - **Radii** 3 to 14.
  - **Gaps** 2, 3, 5 and 6.
  - **Breakpoints** 920 and 510 aren't tokens; 720 is typed out.
  - **z-index** values instead of `--layer-*`.
- **Theme:** dark follows the system only; there is no in-app switch.

## 5. UX problems, most important first

1. **Search flicker:** every keystroke replaces the board or list with "Loading issues…" (workspace.tsx:351-353, issues.tsx:526-541). Debounce about 250 ms, keep the old results, and show a spinner in the field.
2. **The same flicker in admin account search** (administration.tsx:159-164).
3. **Removing a member is instant,** with no confirmation or undo (administration.tsx:99-108). Confirm, naming what they lose, or offer an undo toast.
4. **Removing a team member is instant** (teams.tsx:134-144).
5. **Revoking an MCP connection is instant and breaks the client** (mcp-connections.tsx:189-197). Confirm first.
6. **No danger button:** Archive, Deactivate, Reset 2FA and "Turn off" look like safe actions (account-details.tsx:250-262, workspace.tsx:651). Add a danger variant and a separate danger zone.
7. **No toasts:** issue edit, password change, 2FA off, new account, column changes, member adds and team saves all save silently. Use a toast region (`--layer-toast` already exists).
8. **Member and team forms don't reset after success** (administration.tsx:56-68, teams.tsx:101-113).
9. **Dragging is mouse-only,** HTML5 drag with no keyboard or touch (issues.tsx:131-136). Add a "Move to…" menu and pointer drag with keyboard support.
10. **The drag grip disappears** when a filter is on or a move is in flight, and the layout shifts. Keep it, disabled, with a hint.
11. **Unsaved forms close without warning** (ui.tsx:120-134).
12. **Dialogs focus the X button first** (ui.tsx:110-114). Focus the first field instead.
13. **The account menu and status dropdown are `<details>`:** no outside-click close, no Esc, no arrow keys.
14. **"Sign out" sits mid-menu** (workspace.tsx:365-418). Move it last, after a separator.
15. **The MFA step looks like a failure:** a red alert and a field that appears out of nowhere (login.tsx:100-135). Make it a neutral second step.
16. **Recovery codes** can't be copied, downloaded or printed, and the dialog closes with Esc. Add copy and download, and a "saved" checkbox before Continue.
17. **The 2FA key is raw text:** no QR code or copy button (mfa.tsx:57-61).
18. **The MCP token** has no copy button and clears when the project changes (mcp-connections.tsx:153-158, 72-75).
19. **Errors show far from their cause** (issues.tsx:678, teams.tsx:49, administration.tsx:87).
20. **No field-level validation** and no `aria-invalid` (ui.tsx:170-172).
21. **The audit log shows raw codes:** board.column_create and board.column_rename have no names, and Source is a raw code (administration.tsx:117-149).
22. **Role names are raw values.** Admin has four names: Admin, Installation admin, Installation administrator, Administrator.
23. **Project access has four names:** Access, Project access, Members, Save access. Teams is also called "Workspace teams".
24. **"Complete" vs "Done"** (issues.tsx:327).
25. **The Teams dialog is confusing:** one select both picks and creates, with no team list, no counts and no empty states.
26. **Adding people means typing exact usernames.** Use a people picker.
27. **A role can only be changed by re-adding the person.** Put a role select on each row.
28. **The audit log** has no empty state, filters or paging, and loads everything at once.
29. **`td:last-child{white-space:nowrap}`** stretches the audit Reason column (styles.css:1046-1048).
30. **Tables scroll sideways between 510 and about 900 px.**
31. **Dates are formatted inconsistently:** the MCP expiry uses `toLocaleDateString()`.
32. **No overdue or due-soon signal** anywhere.
33. **Audit times** are absolute, with no timezone.
34. **The issue drawer** has no created or updated dates and no activity history.
35. **Loading states are bare text** that makes the layout jump; Teams has none at all. Use skeletons.
36. **Every pending button reads "Working…".**
37. **Empty states are inconsistent:** "No matching accounts." shows even when nothing was searched.
38. **A dead project link** shows only an error note. Add "Project not found" with a way back.
39. **An expired session** drops to sign-in silently. Explain why.
40. **Targets are below 44 px:** 30, 31, 33, 36 and 38.
41. **Only the card title is clickable.**
42. **Issue type is an icon only,** with no text.
43. **Column counts include loaded issues only,** and there is one "Load more" for the whole board.
44. **Many columns wrap into rows** instead of scrolling sideways (styles.css:849-854).
45. **Sort floats mid-toolbar** because of space-between (styles.css:771-777).
46. **Every disabled button shows the wait cursor.**
47. **Inconsistent sizes, radii, gaps and weights.**
48. **11 px text.**
49. **Every avatar has the same tint.**
50. **Smaller items:**
    - The breadcrumb isn't clickable.
    - "Private project" appears everywhere and says nothing.
    - Viewers get no "view only" note.
    - Ctrl/Cmd+K has no hint.
    - There is no favicon, and `theme-color` is fixed.
    - Status pills vanish on hovered table rows.
    - "Archived" has no pill style.
    - The New issue Status field sits apart at the bottom.
    - Nothing (issue, column, project, workspace or team) can be deleted.
