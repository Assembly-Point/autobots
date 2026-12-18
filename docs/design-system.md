# Design system

How the dashboard (`ui/`) should look and behave, and the building blocks that make it so. Read this before you add a
view or change one. The tokens (colours, font sizes, corners) are at the top of `ui/app.css`; the pieces below live in
`ui/lib/` and `ui/design.css`.

## Principles

### Show what matters now, hide the rest until needed
- Essential options first. Advanced settings go behind a `<details>` (closed by default) or a "More" menu (`lib/popmenu.js`).
- A control appears only where it can act: the hosted copy hides every write button, a blocked task has one main action
  and the rest in its menu.
- No hint paragraphs when the control speaks for itself.

### Prefer undo over "Are you sure?"
- If an action can be reversed, do it at once and offer **Undo** in the toast: `toast(msg, false, { label: 'Undo', icon: 'undo', run })`.
  Examples: reordering projects and "Reset to A to Z", removing a saved prompt, cancelling a queued task.
- Keep `askDialog()` for what cannot be undone or costs real work: deleting a saved sign-in, cancelling many blocked
  tasks at once, retrying many tasks (each retry spends tokens).

### Feel fast
- **Skeletons, not blank screens.** While something loads, show its shape with `skeleton(shape)` from `lib/skeleton.js`
  (shapes: `list`, `table`, `cards`, `grid`, `detail`, `form`, `text`, `log`), or `pageSkeleton(shape, { title })` for a whole page.
  It carries `role="status"` and a screen-reader label; the first-load screen (`shell/boot.js`) uses the same `.sk` blocks.
- **Optimistic updates.** Show the result of a click before the runner confirms, and put it back if it refuses:
  `taskAction(t, 'cancel' | 'retry' | 'approve', okMsg)` in `components.js` does this for task rows.
- **Immediate feedback.** A pressed button changes colour at once and never moves. A button waiting on the runner is
  disabled with `aria-busy="true"` and, where the wait is long, a label ending in "…".
- **Keep content during refreshes.** A refresh replaces content in place; it never empties it first. Dim a part that is
  reloading with `.refreshing` rather than swapping it for a spinner (see "Show more history" on the Branches tab).
- **Background work** shows in the Activity tab and the header pill, so you can keep working.

### Smart defaults, remembered choices
- Pick the likely answer for the person: the Tasks tab opens on Blocked when nothing is open, the Branches tab opens on
  the project with a running task, a new task starts in the project you are looking at.
- Remember what was chosen, without a Save button, through `lib/prefs.js`: theme, language, text size, density, motion,
  sort order, column choices, the Tasks filter, project and search text, and the Requests app filter.

### Continuous state
- The page, the open task and the project are in the address, so a link restores the view.
- Opening the dashboard with no page in the address returns to the page you were on (`startRoute`), and each page
  reopens at the scroll position you left it (`saveView` / `loadView`).
- Text being typed survives a re-render and a reload (`lib/drafts.js`).

### Direct manipulation
- Act on the object itself: drag or use ↑ ↓ to reorder projects, tick rows to act on several, right-click any row for its
  menu (`lib/context-menu.js`), click a project name anywhere to open it.

### Microinteractions with a purpose
- Animation says what happened (a toast slides in, a running task shimmers, a dialog fades in), never decorates.
- Everything respects reduced motion: the system setting, or Settings > Display > Animations > Reduce.

### Empty states say what to do next
- Use `emptyState({ icon, title, text, actions })` from `lib/empty.js`. The title says the place is empty ("No tasks yet"),
  the text says what will appear there, and the first action is the way to fill it ("New task", "Find my projects").
- When a filter caused the emptiness, the action clears the filter.

### Say what the app is doing
- Work in progress is always visible: the header pill, spinners on running rows, the Activity tab.
- AI-written text is labelled as such ("Written by AI from your changes. Edit it freely."), and each Ask AI answer
  names the provider and model that wrote it.
- Automated decisions explain themselves: a blocked task says what it needs from you and why; each project switch says
  what it lets autobots do.
- Keys and tokens never leave the computer: Export settings leaves them out.

### Personal, without a settings maze
- Settings > Theme and Settings > Display (text size, density, animations) apply at once and are remembered in this browser.

## Mobile and desktop

The same views, laid out for the input and the room available. Breakpoints: 760 px (phone layout) and 600 px (dense rows wrap).

| Area | Phone | Desktop |
| --- | --- | --- |
| Navigation | Bottom tab bar with a More sheet (`shell/tabbar.js`) | Sidebar (collapsible), breadcrumbs, Ctrl+K palette |
| Inputs | Buttons at least 38 px tall, 40 px menu items on touch screens | Keyboard shortcuts (`/` filter, `g` goal, `c` new task, `a` Ask AI, Esc), mouse |
| Layout | One column, panels as full-width sheets | Several columns, side drawer for a task, wide Ask panel |
| Actions | Bottom sheets, row menus | Context menus, toolbars, inline row actions |
| Information | Summaries first, details on tap | Dense tables (Projects), several views at once |
| Feedback | Toasts, short animations | Status pill, desktop notifications |
| Search | Filter box at the top of each list | Command palette and `/` |

## Adding a view: checklist

- [ ] Every state is designed: loading (`skeleton`), empty (`emptyState`), error (message plus "Copy for AI"), success, disabled.
- [ ] Reversible actions use Undo, not a confirm.
- [ ] Filters and choices are remembered; the view is reachable by its address.
- [ ] Hover and press change colour only. Text wraps, never crops.
- [ ] Looked at once on a phone width and a desktop width, in light and dark.
- [ ] New English strings have French and Spanish entries in `ui/lib/i18n/fr.js` and `es.js`.

## Not done yet

Gaps against the principles above, kept here so they are not forgotten:

- Customizable keyboard shortcuts (the shortcuts are fixed today).
- Voice input and image input (drop or paste a screenshot into a task). Browser speech recognition sends audio to an
  outside service, so it needs an explicit choice before it is added.
- Swipe actions on task rows and haptic feedback on phones.
- Resizable panels by dragging (the Ask panel has two fixed widths).
