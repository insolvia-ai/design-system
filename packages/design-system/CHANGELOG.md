# Changelog — `@insolvia-ai/design-system`

Every version that reached the registry, newest first. This file ships **inside
the package**, so it can be read at `node_modules/@insolvia-ai/design-system/CHANGELOG.md`
without leaving the consuming project.

**Read the release type before the entry.** These are `0.x` packages, and npm's
caret rules for `0.x` are narrower than they look: `^0.12.0` resolves
`>=0.12.0 <0.13.0`. So a **patch** arrives on your next install, and a **minor**
does not arrive at all until the range is widened where the dependency is
declared. Every minor below says so.

Each entry links the pull request that shipped it. The entry is what changed;
the PR is why, what was rejected, and how it was verified.

> Versions absent here were never published. Both packages publish only from
> `main`, and a version bumped mid-branch is overwritten by the next bump before
> the merge — which is why there is no 0.8.0–0.8.2, no 0.9.x, and no
> 0.10.0–0.10.1.

## 0.30.0 — minor

**Widen your range to take this:** `^0.26.x` will not resolve it.

**Take `@insolvia-ai/tokens` 0.9.0 with it** on React Native: the native leaves
read its new `lineStrong` role and `typeScale`. **React Native consumers must
install `react-native-svg`** (`npx expo install react-native-svg`) — control
icons are SVG now, and like `react-native` it resolves from your app rather
than being declared here. Web consumers need nothing new. The look is 0.26.0's
throughout; what changes is behaviour.

- **Motion runs on the tokens.** Every web transition uses `duration-fast`
  (120ms) or `duration-base` (200ms) with `ease-standard`; a `duration-*` /
  `ease-*` className still overrides it. Popover, Dropdown (and sub-menus),
  Select, Combobox, Tooltip, Toast, Dialog, AlertDialog and Drawer animate in,
  and honour reduced motion.
- **Press feedback.** Button, IconButton, Chip and Toggle scale to 0.97 while
  pressed. **Tooltip waits 400ms on hover** and opens its neighbours instantly
  within a short window.
- **`loading` on `Button` and `IconButton`**: a spinner over the kept label;
  the control stays focusable and announces busy, and ignores presses.
  `Spinner` takes `tone="current"` (web) and `color` (native).
- **Control icons are SVG**, not Unicode glyphs: close, chevrons, check, sort.
- **Every control smaller than 44px gets a 44px touch target** on a touch
  screen, without changing its drawn size.
- **Checkbox, radio and switch edges use the new `lineStrong` role**, ≥3:1 on
  every surface in both schemes.
- **Text fields are 16px on a touch screen**, so iOS Safari no longer zooms in
  on focus (compact density included); `PinInput` too, and it no longer draws
  a browser focus ring round the whole row.
- **`PinInput` takes a code iOS autofills from Messages or Mail**, and a code
  pasted on iOS or with separators fills every box.
- **A `Select` option can carry an `icon`**, drawn before its label.
- **`DatePicker` and `DateInput` show only the dates you can pick.**
- **Drawers**: every `Drawer.Panel` has a × in its corner, an optional centred
  `title`, a bottom drawer has a handle and drags down to close, and `rounded`
  rounds the corners that face the page. Modal scrims darken in dark mode.
- **`Dialog.Close` and `AlertDialog.Close` are a ghost `Button`**, `sm`, so they
  align with the action beside them.
- **`Dropdown.Sub` drills down in place on a narrow or touch screen** under a
  Back row, and still flies out beside the menu on a wide window. A tap on a
  web `Dropdown.SubTrigger` opens it.
- **Fix: an open native `Dropdown` no longer paints under what follows it**
  when rendered through react-native-web. The menu sat inline with a z-index
  that only ordered it against the trigger's siblings — react-native-web makes
  every `View` a stacking context — so a card further down the page covered
  it. It now portals to `document.body` and is placed from the measured
  trigger, as `Select`'s list is. A `style` that end-aligns the menu
  (`{ left: 'auto', right: 0 }`) keeps that alignment. On a real device
  nothing changes.
- **The two leaves now look the same in every story.** A side-by-side review
  of every story in both schemes found these, and this release fixes them:
  - Native controls draw the theme's focus ring on **keyboard** focus only,
    as web's `focus-visible:` does, and never the browser's default outline.
    A clicked button no longer rings; a text field still does.
  - Native filled buttons and every native overlay (Dropdown and its
    sub-menus, Popover, SearchPicker, Select, Tooltip, Toast, Dialog,
    AlertDialog, Drawer, date pickers) carry the same shadows as web.
  - Native Button, Chip, Toggle, ToggleGroup, Badge, Spinner, ButtonGroup and
    SplitButton hug their content without overriding a row's
    `alignItems: 'center'` under react-native-web, so they centre in a
    centred row. On a device, pass `alignSelf: 'center'` for the same.
  - Native Button keeps a non-wrapping label on one line. ButtonGroup's
    secondary fill shows its border and dividers in dark. Ghost IconButton and
    ButtonGroup items are muted at rest, and a pressed ghost IconButton turns
    ink. SplitButton primary draws one shadow for the whole pill. Badge's
    status dot is 6px.
  - Native fields (Field, Combobox, NumberInput, PasswordInput, DateInput,
    Textarea) inset their text 12dp under compact, as web does, and Textarea
    rows are the same height on both leaves. PasswordInput's native toggle is
    the same SVG eye as web. NumberInput dims a stepper at min/max on web and
    keeps its dividers in dark; PasswordInput and NumberInput disabled match
    Input's disabled look.
  - An invalid Input, Textarea, Select, Field.Control, DateInput,
    PasswordInput, NumberInput or InputGroup keeps its red border on hover and
    focus (web).
  - DataGrid's native columns share the full width, `align: 'end'` lines up
    rendered cells and puts the sort icon first on both leaves, and both
    DataGrid and TransferList draw selection boxes like `Checkbox`.
    TransferList's move buttons, headers and vertical layout agree.
  - Slider's buffered band is visible in dark. Calendar's native out-of-range
    days are muted, as on web. Switch's thumb has its shadow.
  - Table's native header hairline runs straight under the header, footer
    cells are medium weight, and compact columns truncate. List static rows
    are rounded on web. TreeView native labels line up with web. Timeline has
    a 4px marker gap on both leaves. Native Collapsible dims when disabled.
  - Avatar.Group draws a hairline edge on each avatar, and the +N chip matches
    their size; a failed web image is hidden.
  - Web Tooltip aligns to its trigger's start and shifts back inside the
    viewport at the right edge. The collapsed Sidebar keeps its toggle inside
    the rail. Stepper descriptions wrap on native, connectors stay visible,
    and upcoming steps use `lineStrong`. Web Pagination dims disabled items.
    Native Link hugs its text. Footer's divider shows in dark. Native
    BottomNav is full height with an inset. Native Dialog and Drawer put first
    focus on the first control, not the scrim.
  - `VisuallyHidden focusable` reveals itself when a focusable child, such as
    a skip link, takes focus.
- **Fixes**: Space toggles a native `Checkbox` under react-native-web and an
  empty `Checkbox.Indicator` draws its check; a native `Button` that turns
  `disabled` while focused drops its focus ring; icons under react-native-web
  no longer log React warnings; the package typechecks under
  `noUnusedLocals` / `noUnusedParameters`.

[#42](https://github.com/insolvia-ai/design-system/pull/42)

## 0.27.0 — minor

**Widen your range to take this:** `^0.26.x` will not resolve it. **React
Native consumers: take `@insolvia-ai/tokens` 0.8.0 with it**, because the
native Checkbox, Radio and Switch read the new `controlLine` role.

- **Text fields take the reference's colours**: Input, Textarea,
  InputGroup, PasswordInput, NumberInput, PinInput, DateInput and the Select
  and Combobox triggers paint the new `field` and `fieldLine` from tokens
  0.8.0. The edge is quieter and about 2.4:1 against the page, under WCAG
  1.4.11's 3:1, by choice; the tokens changelog says why. On web the border
  now eases over 150ms on hover and focus.
- **Unchecked Checkbox, Radio and off Switch keep their 3:1 edge** through
  the new `controlLine` role, so they do not get fainter with the fields.

See [#41](https://github.com/insolvia-ai/design-system/pull/41).

## 0.26.0 — minor

**Widen your range to take this:** `^0.25.x` will not resolve it. Additive:
nothing existing changes unless you pass a new prop.

- **`Comment`** — an activity thread. `Comment.Thread` is the card,
  `Comment.Item` one comment (author, time, an `edited` mark, the body
  indented under the name), `Comment.Reply` the reply row at the foot of a
  thread, `Comment.Composer` the same row as a card of its own, and
  `Comment.Activity` a one-line event outside the card. The reply field is
  controlled or uncontrolled, `onSubmit` fires from Send (disabled while
  empty) and from ⌘/Ctrl+Enter on web, and an attach button renders only
  when you pass `onAttach`.
- **`SearchPicker`** — a menu with a search field: type to filter, groups
  that hide when empty, an `icon` or colour `swatch` per row, single or
  multiple selection with a check on chosen rows, an optional shortcut key
  cap, and a `SearchPicker.Create` row that hands you the typed query. The
  field and list follow the combobox pattern, with the keyboard on both
  leaves.
- **`SplitButton`** — a pill of a main action and a chevron that opens a
  `Dropdown` you fill. Secondary by default, `intent="primary"` for the
  other.
- **`Dropdown.Item` `checked`** — a defined `checked` makes the row a choice
  (`menuitemradio` with `aria-checked`) with a trailing check when true.
- **Fix: unchecked Checkbox, Radio and an off Switch are visible again.**
  Their outline or track was `line`, about 1.2:1 against the page and panels
  in both schemes, so only checked controls showed. It is now `fieldLine`,
  with the outline at 1px instead of a hairline: 3.2–3.4:1 on `bg`, `card`
  and `raised`, light and dark, above WCAG 1.4.11's 3:1. A new Checkbox story,
  `UncheckedOnSurfaces`, measures it on both leaves.
- **Native `Dropdown` keyboard, under react-native-web**: opening focuses
  the first row, Up/Down/Home/End move between rows, a focused row is
  highlighted, and closing returns focus to the trigger, as on web. The
  panel also hugs its rows instead of wrapping them at its trigger's width.
  Nothing changes on a device.
- **`Select` `variant="chip"`** — a 28px borderless pill trigger for view
  filters in a header, hugging its label. It opens the same list, which is
  at least wide enough to read.

See [#40](https://github.com/insolvia-ai/design-system/pull/40).

## 0.25.0 — minor

**Widen your range to take this:** `^0.24.x` will not resolve it.

**Breaking, visually:** compact Tabs, pressed Toggles, narrow Table columns,
Alert and every menu look different. Pin `~0.24.0` to keep the 0.24.0 look.
**React Native consumers: take `@insolvia-ai/tokens` 0.7.0 with it**, because
Alert reads the new `info` and `caution` roles.

- **`List.Group`** is new. It draws a 36px header bar on the new `header` role, with a 13px
  label and a muted `count`, 6px above its own rows. Those rows are a nested
  list that the header names for a screen reader. **`List.Meta`** is new too:
  a single-line muted text for an id, a date or a detail. Put it in
  `List.Trailing` to right-align it. Both leaves.
- **List subheaders and Table and DataGrid header rows paint `header`** instead
  of `raised`. In light, `raised` is white and the band vanished against a
  card; `header` is a grey step that keeps muted labels at 4.58:1. Dark is
  unchanged.
- **A native `List.Item` with `href` is now a `link`**, matching the web
  leaf's `<a>`. It used to be a `button`.
- **Table cells stay on one line under compact density** and end in an
  ellipsis, so a row stays 36px however narrow its column. The web table is
  `table-fixed` under compact, so a column takes the width its header cell is
  given (`w-*`); native already sized columns by `width`.
- **Compact Tabs are 28px pills**, with 10px padding at 12px/500. Idle tabs are
  filled faintly with `raised` in `muted` text; the active tab is filled with
  `control` in `ink`. Each sits inside a transparent hairline so the box does
  not move between states.
- **A pressed Toggle is quiet**: a `control` fill, `ink` text and a `line`
  hairline, no longer a `primary` fill. This applies to ToggleGroup items too.
  It is a state, not a call to action, and `aria-pressed` still carries it.
- **Menus** (Dropdown, and the Select and Combobox lists) have a 7px panel
  padding inside a `lg` corner. Rows are 32px, with the highlight a pill
  inset 6px from the panel's sides on `popover-hover`.
- **`Dropdown.Item` and `Dropdown.SubTrigger` take an `icon`**: a 16px glyph,
  `muted` at rest and `ink` when highlighted, hidden from assistive tech.
  A SubTrigger shows a chevron. Its submenu opens after a 100ms hover,
  overlapping the parent by 2px with its first row level with the trigger,
  and flips left when the right has no room.
- **The native Dropdown submenu flies out** beside its panel when the window
  is at least 640 wide and there is room beside the panel, as on web. On a
  narrow window it unfolds inline, as before.
- **Alert is a tinted callout.** Its intent is an accent (info → `info`,
  success → `success`, warning → `caution`, danger → `danger`). The box is
  filled with that accent at 2% and edged with a 20% hairline, at radius `md`,
  with no stripe and no shadow. A 16px filled glyph icon (i, ✓, !) sits at the
  top left, hidden from assistive tech. Text is 15px/24 in `ink`, and a
  `Title` now runs inline as the first words of the same block, in weight 500.
  Roles, live regions, `Close` and dismiss are unchanged.
- **Button:** every intent carries a transparent hairline. Secondary fills
  with the new `secondary` / `secondary-hover` roles: quieter at rest, no longer
  `surface-alt` hovering to `line`. Ghost is `muted` at rest and `ink` on hover
  or press. A new **`icon`** prop puts a 14px glyph before the label, hidden
  from assistive tech, with tighter leading padding (8px, 4px on a ghost).
  Dark primary hover still darkens where a lightening hover would be usual,
  because white text on a lighter indigo fails 4.5:1.
- **Text fields** (Input, Textarea, PasswordInput, NumberInput, DateInput,
  InputGroup, PinInput, `Field.Control`, and the Select and Combobox triggers) fill with `field` inside a `field-line`
  border, which clears 3:1 against the field and the page in both schemes.
  Hover and focus strengthen the border to `field-line-hover` (the 1px focus
  ring is unchanged), and typed text is `ink-strong`. Compact fields pad 12px.
- **`Input type="search"`** outside a group is a 28px pill with a magnifier,
  `--shadow-button` and 13px/500 text.
- **The native scrim is a separate layer at 40% opacity.** Dialog,
  AlertDialog, Drawer and Backdrop used to append a hex alpha to
  `overlayScrim`, which only worked for a 6-digit hex. An `overlayScrim` given
  as `rgb()` or a named colour now works.

[#37](https://github.com/insolvia-ai/design-system/pull/37)

## 0.24.0 — minor

**Widen your range to take this:** `^0.23.x` will not resolve it.

**Breaking, visually: the default theme changed.** Without overrides, every
component now renders dark-first with an indigo brand, rounded corners, Inter,
0.5px hairlines and compact sizes. Pin `~0.23.1` to keep the old look.
**React Native consumers: take `@insolvia-ai/tokens` 0.6.0 with it**, because
the native leaves read its new roles, `colorAliases` and `borderWidths`.

- **Floating surfaces have their own roles.** Dropdown (and its sub-menus), the
  Select and Combobox lists, Popover (hover popover included) and Tooltip paint
  `popover` / `popover-line`, and a highlighted row paints `popover-hover`.
  Menus get `--shadow-popover`; sub-menus get `--shadow-popover-nested`.
- **The tooltip no longer inverts.** It is a small floating surface with a
  hairline border: `tooltip` / `tooltip-text`, which follow `popover` / `ink`.
- **Primary as text uses `primary-ink`**: Link, the primary Text tone, the
  active BottomNav label and the active Stepper number. `primary` stays the
  fill.
- **Sidebar paints `canvas`.**
- **Every component takes the new look**, not only the floating surfaces:
  - Buttons of every intent are pills; primary and danger carry
    `--shadow-button`.
  - Dialog, AlertDialog and Drawer panels paint `raised` with a 20px (`xl`)
    corner, `--shadow-dialog` and no border. The scrim is `overlay-scrim` at
    40%, with no blur.
  - Toast uses the popover surface, line and shadow.
  - Chips rest on `control` in `muted` text.
  - Tabs are 24px pills under compact.
  - Pagination marks the current page with `surface-alt`, not a primary fill.
  - Every pressable has a hover and a pressed state on both leaves; native
    tracks hover through `onHoverIn`/`onHoverOut`.
  - List, Table, DataGrid and TransferList group or header rows paint `raised`.
- **Border width is themeable, and 0.5px by default.** Every border and divider
  reads `--border-width-hairline` (utility `border-hairline`) on web and
  `borderWidths.hairline` on native. Set `1px` / `1` for solid strokes.
- **Compact density by default.** Dropdown, Select and Combobox rows are 32px,
  with 13px text and an inset rounded highlight inside a `lg`-rounded surface.
  Button is 28/32/36px (`sm`/`md`/`lg`) with 12–13px labels. Chip `sm` is
  24px, inputs and triggers are 32px, and IconButton and Toggle are 28/24px.
  List, Table, DataGrid and TransferList rows are 36px; nav, Sidebar and
  TreeView items are 28px; Accordion and Collapsible triggers are 36px.
  Calendar days are 32px, Progress, Meter and Slider tracks are 4px, and
  Checkbox and Radio are 16px, with a hit area that stays 24px. Opt out with `data-density="comfortable"` on web or `ThemeProvider
  theme={{ density: 'comfortable' }}` on native (new type `ThemeDensity`).
- **The focus ring is 1px** in `accent` (the indigo), 2px off the control.
- **`Dropdown.Item` takes `shortcut`**: a right-aligned 11px hint, hidden from
  assistive tech.
- **Native menu rows highlight on hover**, not only on press.
- `cn` knows `border-hairline` is a width and `rounded-pill` is a radius, so
  `border-danger` keeps the border and `rounded-none` replaces the pill.

[#36](https://github.com/insolvia-ai/design-system/pull/36)

## 0.23.1 — patch

Nothing to take. The only change is fixture data in the Avatar tests, which
the tarball does not include; every shipped file is byte-identical to 0.23.0.

[#33](https://github.com/insolvia-ai/design-system/pull/33)

## 0.23.0 — minor

**Widen your range to take this:** `^0.22.x` will not resolve it.

Two new seams and one long run of React Native fixes. No web leaf changed its
API, and nothing here moves a default: an app that passes no new prop renders
exactly what it did on 0.22.0.

Most of the fixes below are **react-native-web only** — the browser a React
Native consumer's users actually meet these leaves in. On a real device they
were never wrong: React Native paints no default focus ring and delivers no
Tab or `keydown`, so there was no ring to replace and no keyboard to lose.

- **`ThemeProvider` takes a `scheme` now, so an in-app light/dark switch
  reaches these components.** Which scheme is painted was the one theming
  decision a React Native consumer could not make. The native leaves resolve
  their colours from `useColorScheme()`, which reports the OS and nothing
  else, and react-native-web 0.21 ships no `Appearance.setColorScheme` to move
  it — so an app offering its own switch could re-paint its own surfaces and
  not one Button, Field, Table or Toast from here.

  ```tsx
  <ThemeProvider theme={brand} scheme={scheme}>
    <App />
  </ThemeProvider>;
  ```

  `'light' | 'dark'`, exported as `ThemeScheme`. Leave it off — the default —
  and the leaves take the OS setting exactly as before. The forced scheme
  selects the overrides as well as the tokens, so a `dark` patch lands on a
  forced dark scheme under a light OS. Nesting follows the overrides' rule:
  the nearest provider wins outright, so an inner one naming no scheme hands
  its subtree back to the OS. `useThemeOverrides()` returns `ThemeInScope`,
  also exported; the `theme` prop's type is unchanged, so `scheme` has exactly
  one spelling and `theme={{ scheme: 'dark' }}` does not typecheck.

  **On web the prop is a no-op, deliberately.** The scheme seam there is
  `[data-theme='dark']` on the document element, and it belongs to the
  consumer's own head script, which has to run before first paint or the page
  flashes the wrong scheme. Radii and fonts take no scheme on either platform.

- **`Dropdown` has sub-menus.** Three new parts: `Dropdown.Sub` wraps a
  `Dropdown.SubTrigger` (a row that opens a nested menu instead of running a
  command) and a `Dropdown.SubContent` (the nested menu, holding the same
  `Item`, `Label`, `Divider` — and `Sub` — the top level does). Choosing a row
  at any depth closes the whole menu, exactly as it did with one level.

  ```tsx
  <Dropdown.Sub>
    <Dropdown.SubTrigger>Move to</Dropdown.SubTrigger>
    <Dropdown.SubContent>
      <Dropdown.Item onSelect={() => move('orbit')}>Orbit</Dropdown.Item>
    </Dropdown.SubContent>
  </Dropdown.Sub>
  ```

  On web the sub-menu flies out beside its row, opening on hover or on
  ArrowRight/Enter/Space; ArrowLeft and Escape close one level and return
  focus to the row. On React Native it unfolds in place beneath its row,
  press-driven — a phone has no room beside the menu for a flyout. Both
  platforms expose the row as a `menuitem` with `aria-haspopup="menu"` and
  `aria-expanded`, and the nested surface as a `menu` labelled by it. `Sub`
  takes `open` / `defaultOpen` / `onOpenChange` like `Root`.

- **`Popover.Root` takes `openOnHover`.** The popover opens when the pointer
  rests on the trigger and when focus lands on it, and closes once both have
  left the trigger and the popover together — moving into the popover keeps it
  open, with a short grace period for the gap. A press still opens it, so a
  touch screen is served, but with `openOnHover` a press never closes it.
  Escape, the outside press on web, and `Popover.Close` dismiss it as before.

- **A `Select` or `DateInput` inside a `Drawer`, `Dialog` or `AlertDialog` now
  opens above it.** The portaled list sat at `z-index: 30` under
  react-native-web's Modal (`9999`), so the modal painted over it: the trigger
  looked cut off and offered no options.

- **`Combobox` had no working keyboard at all.** ArrowDown/ArrowUp to open,
  the arrows to walk the filtered list, Enter to commit the highlight and
  Escape to discard what was typed were all dead, which leaves a keyboard-only
  user with no way to choose an option. The binding sat on the `TextInput`,
  and react-native-web's `TextInput` overwrites a caller's `onKeyDown` with
  its own, which then calls `stopPropagation` — so the key reached no ancestor
  either. It is bound to the leaf's root in the capture phase now. Typing is
  untouched, and Tab still lets focus leave without committing the highlight.

- **`DateInput`'s picker could not be dismissed by anything but the button
  that opened it.** Neither an outside press nor Escape closed it, so the
  picker sat over the form. There was no outside-press listener in the native
  leaf at all, and the Escape binding sat on the `TextInput` that
  react-native-web overwrites; Escape is bound to the root in the capture
  phase now, and the outside listener is told about the portaled surface so a
  press on the wheels is not read as a press outside. The web leaf has closed
  on both since 0.12.0; the two leaves now agree.

- **`DateInput`'s wheel picker silently rewrote the field when it was closed
  right after being opened.** Open the picker on a field holding `2019-02-14`,
  close it again within about a tenth of a second, and the field became
  `1926-02-14` — every column jumped to its first row, with nothing to say it
  had happened. `Wheel`'s native leaf commits the row a scroll settles on, on
  a debounce, because `onMomentumScrollEnd` never fires under
  react-native-web; react-native-web's own `ScrollViewBase` schedules a
  scroll-end timeout it never clears on unmount, so it called `onScroll` once
  more into a wheel that was already gone, re-arming the debounce after the
  cleanup that clears it. The leaf now refuses to track, arm or commit from
  any scroll event arriving after it unmounts. `DatePicker` and any other
  caller of `Wheel` get the same fix.

- **Every remaining control in the date family draws the design system's own
  focus ring**, plus the Show/Hide toggle inside `PasswordInput` and every
  control in `DataGrid` — sortable column headers, the select-all and per-row
  checkboxes, and the pagination buttons. `DateInput`'s calendar button,
  `Calendar`'s month pagers and day cells, and each `Wheel` column each
  previously fell through to the browser's outline while the web leaf drew
  this package's ring on the very same control. `PasswordInput` and
  `NumberInput` also painted two rings at once — the wrapper's own and
  Chrome's inside it. `PasswordInput`'s toggle gains 4px of vertical inset so
  its ring sits inside the field's border; the control's height is unchanged.

- **`Calendar`'s arrow keys move the focus they claim to move.** The arrows
  advanced the roving tabindex while keyboard focus stayed on the cell the
  user arrived at, so a screen reader announced that first date for every
  press after it. Where the range ends the two leaves differ, unavoidably:
  react-native-web renders an out-of-range day as a real `<button disabled>`,
  which cannot hold focus, so focus stops at the last day in range.

- **An open `Select` no longer adds a tab stop per option.** react-native-web
  makes every option focusable by default, so tabbing off the trigger closed
  the list and dropped focus on the page rather than moving to the next
  control. The list is walked with the arrow keys on both leaves, as
  documented.

- **Typecheck fix, no runtime change:** `suppressPlatformFocusRing` is typed
  `TextStyle` rather than `ViewStyle`. Both its use sites are a `TextInput`'s
  `style`, and react-native-web's typings widen `userSelect` to `string`,
  which made the two types conflict rather than merely differ — a hard
  `TS2769` in published source for anyone typechecking a React Native app that
  renders on web.

- **Repo tooling:** `npm run bump -- <package> <patch|minor>` sets a package's
  version and renumbers this PR's changelog entry, and the changelog gate now
  refuses an entry still carrying an unfilled placeholder. Neither reaches the
  tarball.

[#32](https://github.com/insolvia-ai/design-system/pull/32)

## 0.22.0 — minor

**Widen your range to take this:** `^0.21.x` will not resolve it.

React Native only. No web leaf changed, and no default moved: an app with no
`ThemeProvider`, or one whose `fonts` names only `heading` or `mono`, renders
exactly as it did on 0.21.0.

- **`ThemeProvider`'s `fonts` takes `body` now — and it reaches every control.**
  0.20.0 refused it on the grounds that the native leaves had never set a body
  family, so accepting one would restyle every surface. That reasoning held
  for a *default* and not for a *seam*: with no override the leaves still set
  no family, so the platform's own sans renders exactly as before, and with
  one they follow it. What the refusal cost was the mixed page — a React
  Native consumer that brands its body face could set it on its own text and
  on nothing this package rendered, so every Button, Badge, Field label,
  Input, Select, Tabs, Table cell, Toast and Tooltip sat in the platform sans
  beside copy in the brand face.

  ```tsx
  <ThemeProvider theme={{ fonts: { body: 'Inter_400Regular' } }}>
  ```

- **What `body` reaches**: every text a native leaf renders that is not a
  heading or mono — 49 leaves, the twenty-one 0.21.0 added included. Before
  this release only 10 of the ~52 text-bearing native leaves set any family
  at all, and only on their headings. Now the label, description and error
  of `Field`; the labels of `Button`, `ButtonGroup.Item`, `Chip`, `Toggle`,
  `Badge`, `Ribbon`, `Tabs`, `Breadcrumbs`, `BottomNav.Item` and `Link`; the
  text inside `Input`, `Textarea`, `Combobox`, `DateInput`, `NumberInput`,
  `PasswordInput` (and its Show/Hide toggle) and `PinInput`'s hidden input —
  and the control `Field.Control` wires; `Select`'s trigger and options;
  `Table`'s caption, header and body cells, and `DataGrid`'s caption, header
  and body cells, empty message, range and Previous/Next; `List.Text`'s
  primary and secondary lines and `List.Subheader`; `TreeView.Item`'s label;
  `TransferList`'s column headings and row labels; `Pagination`'s page
  numbers; `Stepper.Step`'s label, description and step number;
  `Timeline.Opposite`; `ImageList.ItemBar`'s title and subtitle;
  `EmptyState.Description`; `Card.Body` and an image caption; `Accordion`
  and `Collapsible` triggers; the non-heading texts of `Dialog`,
  `AlertDialog`, `Drawer`, `Popover`, `Alert` and `Toast`; `Dropdown`,
  `NavBar.Link`, `Footer.Link` and `Footer.Note`, `Sidebar`'s section titles
  and items, `Tooltip`, `Calendar`'s month, weekdays and days,
  `DatePicker`'s summary, `Wheel`'s rows, `InputGroup.Text`, `Avatar`'s
  fallback initials and overflow count, and `VisuallyHidden`. `Text`'s
  `family="body"` resolves to it too.

- **What it does not reach, on purpose**: a glyph drawn in a fixed box — the
  dismiss × on `Alert` and `Toast`, `Select`'s chevron, `Checkbox`'s tick and
  the ticks `DataGrid` and `TransferList` draw, `Calendar`'s pager arrows,
  `Pagination`'s «‹›» and its ellipsis, `TransferList`'s move arrows,
  `NumberInput`'s − and + steppers, `Stepper`'s ✓ and !, `TreeView`'s chevron
  and string icons, `List.Leading`'s string icon, `Rating`'s stars,
  `Sidebar`'s toggle and string icons, and the glyph inside `IconButton`.
  Those keep the platform face, so a tick or an arrow never depends on the
  brand face having that character. Headings keep `fonts.heading`; mono keeps
  `fonts.mono` — which is also what `PinInput`'s boxes draw in.

- **Same rule as the other two roles: ONE registered family name, never a CSS
  stack**, used verbatim. The family has to be registered in your own app
  bundle first — this package ships no font file.

- **`NumberInput` and `PinInput` (native) type their `style` as a `ViewStyle`.**
  Both inherited `TextInputProps['style']` — a `TextStyle` — and handed it to
  the `View`/`Pressable` around the field. That typechecks in this package's
  own programs and fails in a consumer whose program augments `TextStyle`
  (react-native-web's typings do), as a hard error in source this package
  published. No runtime change; a caller passing text-only style keys to the
  outer box now gets told so.

[#31](https://github.com/insolvia-ai/design-system/pull/31)

## 0.21.0 — minor

**Widen your range to take this:** `^0.20.x` will not resolve it.

Twenty-one new components, taking the catalogue from 45 to 66. Each ships as
the usual `props` / `.web` / `.native` trio with tests on both leaves and a
workbench story pairing them. No existing component changed its API.

**Loading and empty states.**

- `Skeleton` — a placeholder in `text`, `circle` and `rect` shapes, multi-line
  paragraphs, and a pulse that stops under reduce-motion on both platforms.
- `EmptyState` — `Root` / `Icon` / `Title` / `Description` / `Actions` for an
  empty screen, table or list, in `sm` and `md`.
- `Backdrop` — Dialog's scrim on its own, for "the app is busy" or "tap anywhere
  to dismiss"; controlled `open`, optional `onDismiss`, `invisible` still blocks
  interaction.

**Lists and data.**

- `List` — `Root` / `Item` / `Leading` / `Trailing` / `Text` / `Subheader` /
  `Divider`: rows that are pressable, links or static, with `dense` and `inset`
  layouts and a selected state.
- `DataGrid` — a column definition and a row array in, a sortable, selectable,
  paginated table out. No virtualising, resizing or editing; the native leaf is
  a horizontally scrolling row list.
- `TreeView` — `Root` / `Item`: branches expand and collapse, one item selects,
  the full APG keyboard grammar on web; on native "select" and "expand" are two
  touch targets.
- `TransferList` — two lists and four move buttons for choosing a subset;
  checkboxes, not drag; `horizontal` / `vertical`.
- `Pagination` — page navigation for a table or list, with sibling and boundary
  counts, optional first/last buttons, and two sizes.
- `Timeline` — `Root` / `Item` / `Marker` / `Connector` / `Content` /
  `Opposite`: a vertical event list with `right` / `left` / `alternate`
  positions and intent-coloured markers; the trailing connector hides itself.
- `ImageList` — `Root` / `Item` / `ItemBar`: a grid of square image tiles with
  an optional overlay caption bar and a `quilted` variant for spanning tiles
  (native cannot span rows).
- `Masonry` — packs children of varying height into columns; one shared
  distribution function keeps item order identical on web and native
  (round-robin, or `sequential`).

**Form controls.**

- `NumberInput` — a numeric field with increment/decrement steppers,
  `min` / `max` / `step` clamped on blur, and a `number | null` value.
- `PinInput` — a one-time-code field: one box per character, auto-advance,
  paste distribution; on native a single hidden input so OS SMS autofill works.
- `PasswordInput` — a password field with a show/hide toggle,
  `current-password` / `new-password` autocomplete, composes with `Field`.
- `Rating` — a star input with hover preview on web, press-to-set and
  press-again-to-clear on both, the radio-group keyboard grammar, `readOnly`,
  `disabled`, three sizes.
- `ButtonGroup` — `Root` / `Item`: related action buttons joined into one
  control, `horizontal` / `vertical`, `attached` or spaced, at Button's sizes
  and `primary` / `secondary` / `ghost` intents.
- `Stepper` — `Root` / `Step`: progress through a multi-step flow, horizontal
  or vertical, `linear` by default, `interactive` steps call back.

**Page furniture.**

- `Link` — an anchor on web and `Linking.openURL` on native, with `tone`,
  `underline`, `external` and `disabled`; no opinion about routers.
- `BottomNav` — `Root` / `Item`: three to five destinations pinned to the
  bottom of a phone screen, `showLabels`, `fixed`, `insetBottom` for the home
  indicator.
- `Stack` — a flex container that spaces children with the spacing tokens on
  both platforms and interleaves an optional `divider`.
- `VisuallyHidden` — assistive-tech-only content: an icon-only control's name,
  a table caption, or a `focusable` skip link on web.

**Interaction craft on existing leaves**, from a review against the vendored
Web Interface Guidelines checklist (no visual change at rest):

- Every transition and animation on a web leaf now has a `motion-reduce:`
  variant; `Spinner` slows to 3s rather than stopping.
- `Dialog`, `AlertDialog` and `Drawer` panels carry `overscroll-contain`, so
  scrolling to the end of a panel no longer scrolls the page behind it.
- Every pressable web leaf carries `touch-manipulation`, removing the
  double-tap zoom delay on touch.
- Every new web leaf exposes its visual state as `data-state` (and `data-*`
  siblings), so a consumer can style by state from a `className` alone.

Four of the new components — number field, tree view, transfer list, data grid
— were on this package's "desktop-first, not ported" list until now. Each came
off it by getting a touch-first native leaf rather than a port of the desktop
one; the README's "How it got here" records what each gives up there.

[#29](https://github.com/insolvia-ai/design-system/pull/29)

## 0.20.0 — minor

**Widen your range to take this:** `^0.19.x` will not resolve it.

React Native only. No web leaf changed, and no default moved on either
platform: an app with no `ThemeProvider`, or one passing only colours, renders
exactly as it did on 0.19.1.

- **`ThemeProvider` takes `radii` and `fonts` now — and 0.18.0's entry was
  wrong to say it already did.** That entry told you to set "`--radius-md` (or
  `ThemeProvider`'s `radii`)" and to "point `fonts.heading` at a serif". The
  web half was true; there was no such prop, so on React Native there was no
  way to do either. The native leaves read `radii` and the heading family
  straight out of `@insolvia-ai/tokens` into `StyleSheet.create`, which runs
  once at module load and no context can reach. They are read at render time
  now, the same way colours already are.

  ```tsx
  <ThemeProvider
    theme={{
      light: { primary: '#155E63' },
      radii: { md: 8 },
      fonts: { heading: 'Spectral_600SemiBold' },
    }}
  >
  ```

  This matters because the base theme states no corner and no display face on
  purpose — both are brand decisions. Until now a web consumer could make them
  and a React Native consumer could not, which made the 0.18.0 base
  un-re-brandable on one platform.

- **`radii` covers the corner steps — `none`, `xs`, `sm`, `md`, `lg`. `pill` is
  pinned and passing it does nothing.** The components that use `pill` are
  drawing a shape rather than rounding a corner — Switch's track and thumb,
  Avatar, Badge, RadioGroup's indicator, the Progress, Meter and Slider tracks
  — and a re-brand that wanted rounder cards has never meant it wanted a
  rectangular switch.

- **`fonts` takes ONE registered family name per role, never a CSS stack**, and
  the value is used verbatim rather than mapped per platform: a consumer naming
  a family has already registered exactly that family in its own app bundle.
  `heading` and `mono` only — `body` is deliberately absent, because the native
  leaves have never set a family for body copy (the platform's own sans
  renders, which is what `--font-body`'s stack asks for) and accepting one
  would restyle every existing native surface.

- **An unknown key is still ignored rather than rejected**, as with colours —
  `ThemeOverrides` stays a loose record. Check your spelling; a typo is silent.

[#28](https://github.com/insolvia-ai/design-system/pull/28)

## 0.19.1 — patch

- **No code changed. This file did.** 0.17.0's entry claimed a release you cannot
  install: it was merged, but never reached the registry, and `^0.17.0` therefore
  resolves nothing. It now says so at the top of the entry, and points at 0.18.0,
  which contains all of it. Nothing else moved — the entry itself is still the
  record of what that work was, because 0.18.0's entry does not describe it.
  `@insolvia-ai/tokens` 0.4.0 has the same marker, pointing at 0.5.0.

A gap in the version numbers is not itself a problem — npm has never required
them to be contiguous, and no consumer was ever on 0.17.0. A changelog that
advertises an unresolvable version is, which is the only thing fixed here.

[#27](https://github.com/insolvia-ai/design-system/pull/27)

## 0.19.0 — minor

**Widen your range to take this:** `^0.18.x` will not resolve it.

**React Native only, and it changes layout.** `Button`, `Toggle`,
`ToggleGroup.Root` and `Spinner` no longer stretch to the width of their parent
— they hug their content, exactly as their web leaves have always done. Web
consumers get nothing here.

The cause is one asymmetry worth knowing about even if you never read this
package's source: a React Native parent defaults to `alignItems: 'stretch'`, so
a child that declares no cross-axis size does not get its natural size, it gets
the PARENT's. Those four leaves declared none. Their web leaves are all
`inline-flex`, which hugs. So the same markup gave you a button that fitted its
label on web and one that ran the full width of the screen on a device — and
nothing in this repo could see it, because the tests render into jsdom and assert
roles and labels.

- **If you relied on a full-width native `Button` or `Toggle`, that is now
  yours to ask for:** `style={{ alignSelf: 'stretch' }}` on the control, or a
  parent that sizes it. This is the same edit you would already have made on
  web to get `w-full`, so the two platforms now need the same instruction
  instead of disagreeing by default.
- **`Spinner` was the worst of the four and the least visible.** Its `size` sets
  the diameter of the ring, but under react-native-web that lands on an inner
  view — the outer box stayed `width: auto` and stretched, so a 16px spinner sat
  centred in a full-width hole. Anything laid out beside it was pushed away by a
  box the size of the row.
- `Switch` and `IconButton` already agreed with their web leaves, through a
  definite width rather than an alignment, and are unchanged. So is `Ribbon`,
  which is absolutely positioned and whose width its parent never decided.

The rule is now written down — in `packages/design-system/CLAUDE.md` and the
component skill — because the package had two conventions and no statement of
which was right, so each new component guessed.

[#25](https://github.com/insolvia-ai/design-system/pull/25)

## 0.18.1 — patch

**On React Native, the focus ring is this package's again — everywhere, and for
everyone.** Two separate holes, same symptom: a focused control ringed in
Chromium's default blue instead of the ring `lib/native-focus.native.ts` exists
to draw. Nothing to change on your side; controls that were already correct are
untouched.

- **`Button`, `Toggle`, `IconButton` and `Chip` never adopted the ring at all.**
  It shipped with the text inputs and the migration stopped there, so every
  pressable in the package fell through to the browser's outline — hard against
  the control, no offset, and not a colour this design system owns. All four now
  draw it, following the OS colour scheme like every other native colour.
- **A caller's own `onFocus` silently turned the ring OFF** on `Input`,
  `Textarea` and `DateInput`. Those leaves wired the ring and then spread
  `{...props}` after it, so React took the caller's handler and dropped the
  package's — meaning the ring worked in the workbench, where no story passes
  one, and stopped the moment a consumer did. The handlers are pulled out of the
  spread now and both run, caller's first-class rather than dead code. **If you
  passed `onFocus` to one of these and lost the ring, that was this.**
  `Select`, `Combobox` and `Field` were checked and were already correct —
  their spreads land on a different element — so they are unchanged.

Every one of the seven is pinned by a test that fails without the fix.

[#24](https://github.com/insolvia-ai/design-system/pull/24)

## 0.18.0 — minor

**Widen your range to take this:** `^0.17.x` will not resolve it.

**Needs `@insolvia-ai/tokens` 0.5.0.** Bump both — this release is almost
entirely that one, reaching you through the generated `theme.css` this package
ships.

**This is a visual overhaul with no API change.** No prop, type or export moved;
nothing stops compiling. Every component looks different, because the default
theme is now monochrome and square.

- **The chrome is grey.** Navy and brass are gone; surfaces, borders, text and
  the primary fill are all steps on the neutral ramp. `tokens` 0.5.0 has the
  role-by-role table and the measured contrast.
- **Corners are square.** Every radius except `pill` is 0, so Buttons, Cards,
  Inputs, Chips, Dialogs and the rest render as rectangles. Set `--radius-md`
  (or `ThemeProvider`'s `radii`) to bring rounding back everywhere at once.
- **Headings are set in the body sans, not a serif.** `Text variant="display"`,
  `"heading"` and `"title"` all change face. The native leaf's per-platform
  mapping moved with the token — iOS `System`, Android `sans-serif` — so both
  leaves still agree, which is the whole reason that indirection exists. It is
  KEPT rather than deleted: point `fonts.heading` at a serif and it is still the
  one place the native leaves have to follow.
- **A `danger` Button's label is legible again.** Its foreground was the old
  brand's navy on a red fill; it is now measured at 6.06:1 light and 6.78:1
  dark.
- **Nothing about the override seams changed.** CSS custom properties on web and
  `ThemeProvider` on native work exactly as before — and are now the whole
  story, since the default theme states no brand for them to fight.

**If you were overriding tokens to escape the old brand, delete those
overrides first and see what you get.** A good deal of what consumers wrote to
neutralise navy-and-brass is now the default.

[#23](https://github.com/insolvia-ai/design-system/pull/23)

## 0.17.0 — minor

> **NEVER PUBLISHED — take 0.18.0 instead, which contains all of it.** This was a
> real merged release, but three pull requests reached `main` in one push and the
> publish job runs once per push, publishing whatever version the manifest holds
> at the end of it. It saw 0.18.0. `^0.17.0` resolves nothing; there is no 0.17.x
> in the registry and never will be. The entry stays because the work is real and
> 0.18.0's entry does not describe it — this is what you also get when you take
> that version. `@insolvia-ai/tokens` 0.4.0 was lost in the same push; take 0.5.0.

**Needs `@insolvia-ai/tokens` 0.4.0** for the neutral ramps, `--font-mono`, the
motion tokens, `danger-text` and the `overlay-*` roles — all of which are inside
0.5.0.

Two things at once: everything a consumer needs to build a themed video player
and a dense, metadata-heavy chrome, plus nine gaps a consumer had been papering
over in its own stylesheet, closed at the root. If you carry local workarounds
for any of the latter, this is the release that lets you delete them.

- **Focused text controls no longer zoom the page on iOS.** `theme.css` now
  carries an unlayered `@media (pointer: coarse)` rule holding `input`,
  `textarea` and `select` at `max(16px, 1em)`. iOS Safari zooms on focus
  whenever a field is under 16px, and this package's controls are `text-sm`
  (14px). The rule is keyed on pointer, not viewport width — the condition is
  touch, not narrow — and the fix is deliberately NOT `maximum-scale=1` in a
  viewport meta, which disables pinch-zoom and fails WCAG 1.4.4. Desktop is
  untouched.
- **New component: `Slider`.** An interactive range — controlled or
  uncontrolled, `min`/`max`/`step`, `onValueCommit` on release, an optional
  `buffered` secondary fill for a video seek bar, and a required accessible
  `label`. One component rather than a compound: the web leaf is a themed
  native `<input type="range">` whose track and thumb are pseudo-elements, not
  boxes (the props module holds the argument). The native leaf is a
  PanResponder drag over core RN primitives — no native-module dependency —
  with `accessibilityRole="adjustable"` and increment/decrement actions running
  the same step arithmetic as the web keyboard.
- **New component: `IconButton`.** A square icon-only button on Button's height
  scale (`sm` 32dp, `md` 44dp), named by a required `label` (aria-label + title
  on web, accessibilityLabel on native), with an optional presentational
  `pressed` for toggles. Intents are Button's three plus `danger` — the glyph
  rides on `primary-text`, the one foreground measured to clear WCAG 1.4.11 on
  the danger fill in both schemes — plus `overlay`, for controls drawn over
  media on the new `overlay-*` roles. **If you defined your own chrome roles
  over the neutral ramp, `overlay` replaces them.** Default intent is `ghost`,
  because an icon button is nearly always an affordance sitting on something
  else.
- **`IconButton` size `sm` meets a 44px hit area on coarse pointers.** A
  centred `::after` under `@media (pointer: coarse)` on web, `hitSlop` on
  native — the TARGET grows, the drawn box does not, which `min-width`/
  `min-height` could not have done. `md` is already 44 and gets nothing.
  **Delete any hand-applied touch-target class.** (Wrapping in `Tooltip` was
  rejected — a leaf may not import another component's leaf, and the extra
  wrapper would change your layout; the `title` from `label` covers the
  pointer case.)
- **New component: `Chip`, with a `chipClass` helper.** A bordered, pressable
  label — tag filters, a phone's nav row, a "which of these is involved"
  toggle. `pressed` is controlled and presentational (a control that owns its
  own pressed state is `Toggle`); both states carry a border and only its
  colour moves, so a chip row never reflows as you press. The helper is the
  primary interface for the case a component cannot serve: a router link takes
  a function `className` and cannot be a `<button>`. On React Native it
  shrink-wraps (`alignSelf: 'flex-start'`), so a chip in an ordinary column
  `View` hugs its label instead of running edge to edge — the web leaf's
  `shrink-0` already said as much, and a parent's default `stretch` would
  otherwise have overruled it.
- **`cn()` now knows this package's spacing scale, so your `className`
  overrides win.** `tailwind-merge`'s built-in theme is Tailwind's NUMERIC
  spacing scale, so `p-lg` and `gap-sm` were words it had never heard of and it
  kept both sides of a conflict — `twMerge('p-lg gap-sm', 'p-0 gap-0')`
  returned all four classes and the stylesheet decided which painted. Overriding
  a component's padding or gap from the outside was therefore impossible and
  needed an inline `style`. It now behaves exactly as a numeric override always
  did. **Delete those inline spacing styles.**
- **`truncate` now beats `text-balance`.** The same merge is taught that the two
  conflict, because `text-wrap: balance` also resets `text-wrap-mode: wrap` and
  so ran over `truncate`'s `white-space: nowrap`. This fixes a bare
  `className="truncate"` as well as the new prop below. **Delete any
  `style={{ textWrap: 'nowrap' }}` you added to make a heading elide.**
- **`Text` takes `truncate`.** One line, elided — `overflow-hidden
  text-ellipsis whitespace-nowrap` on web, `numberOfLines={1}` on native. The
  native half is why this is a prop and not a documented class: a
  `className="truncate"` did nothing at all on that leaf.
- **`Text` gains `family`** — `'body' | 'heading' | 'mono'`, overriding the
  family the variant implies. `mono` is the new tokens role, for ids, keys,
  durations, byte counts and timestamps. `tabular-nums` is deliberately not
  bundled in; a monospaced face already advances digits identically.
- **`Text variant="caption"` lays out as a BLOCK now. This is a visual
  change.** It was inline, so two captions — or a caption under a body line —
  ran onto one line with nothing between them, and `truncate` did nothing
  because an inline box has no width to elide against. The element is still a
  `<span>` (a caption often sits inside running text, and `<p>` cannot nest
  inside `<p>`); only the display moved. **If you were adding `className="block"`
  to your captions, delete it.** For the rare genuinely-inline caption, pass
  `inline` — web-only, since an RN `<Text>` already lays out either way
  depending on where you put it.
- **`Button` and `buttonClass` take `intent="danger"`**, on the `danger-text`
  foreground tokens 0.4.0 measures. It is the same fill row `IconButton` ships
  with here, so a text button and an icon button that destroy the same thing
  read as one control. **Delete any local `bg-danger` recipe.**
- **`Button` and `buttonClass` take `wrap`** for a sentence-length label —
  auto height and normal wrapping instead of a fixed height and
  `whitespace-nowrap`, which made an armed delete ("Confirm — delete 54 files")
  run off the side of a phone and give the page a horizontal scrollbar. The
  minimum height equals the old fixed height, so a one-line label is unchanged.
- **`Select`'s trigger label can truncate inside a constrained parent.** Its
  span is `min-w-0` now; without it a flex item will not shrink below its own
  text, so a `w-28` cap on the trigger was silently ignored and toolbars wrapped
  onto a second line at phone widths. `Combobox`'s wrapper and `Sidebar.Item`'s
  label got the same treatment for the same reason. **Delete any
  `[role="combobox"] > .truncate { min-width: 0 }` rule.**
- **`Toggle` and `ToggleGroup.Root` take `size`** (`sm` | `md`), set once on
  the group and overridable per member, plus `iconOnly` for a square,
  glyph-only member. `iconOnly` REQUIRES `label` in the type, so an unnamed
  icon toggle does not compile. A two-item icon group is narrow enough for a
  phone toolbar, which the default size was not.
- **`Toggle`'s `md` is 44dp now, up from 36. This is a visual change.** It set
  no height at all and landed at 36 from its padding, while every other `md`
  control in this package — Button, the Select trigger, every Wheel row — is
  44, the WCAG 2.5.5 floor each of them cites. Bottom-aligned in a form row
  that put two labels on two lines. **If you were normalising control heights
  in your own stylesheet, re-check that rule.**
- **`Dialog.Root`, `Drawer.Root` and `AlertDialog.Root` take
  `container?: HTMLElement | null`.** Every portal in that component then
  targets it instead of `document.body`. The reason is the Fullscreen API:
  the browser paints only descendants of the fullscreen element, so a dialog
  portalled to the body is invisible while anything is fullscreen — pass the
  fullscreen container and it paints. An element, deliberately not a ref (the
  portal target is read during render); hold it in state. Scroll lock stays on
  the body either way. `Popover` has no such prop because it never portals —
  its surface is anchored inline under its Root and follows the trigger into
  fullscreen already; two tests now pin that.
- **New theme tokens** (via `@insolvia-ai/tokens` 0.4.0): a 12-step neutral ramp
  (`--color-neutral-1…12`) with a matching alpha ramp
  (`--color-neutral-a1…a12`), light and dark; `--font-mono`;
  `--radius-none` / `--radius-xs`; motion tokens emitted on real Tailwind
  namespaces (`duration-fast`, `duration-base`, `ease-standard`);
  `--color-danger-text`; and the `--color-overlay-*` roles. All additive — no
  existing role moved.

[#20](https://github.com/insolvia-ai/design-system/pull/20)

## 0.16.0 — minor

**Widen your range to take this:** `^0.15.x` will not resolve it.

**Supersedes 0.15.0 — skip it.** 0.15.0 made these two panels accept elements
but kept wrapping a bare string in a `Text`, which left them the only
containers in the package with a conditional in them. This finishes the job.

- **On React Native, `Accordion.Panel` and `Collapsible.Panel` no longer wrap
  ANY child.** They are plain `View`s now, exactly like `Tabs.Panel`, and hold
  whatever you put in them.
- **You must wrap bare text in your own `<Text>`** — the ordinary React Native
  rule, which these two panels used to hide. A panel whose child is a plain
  string throws *"Text strings must be rendered within a `<Text>` component"* on
  a device. This is the migration, and it is mechanical:
  `<Accordion.Panel>Some prose</Accordion.Panel>` becomes
  `<Accordion.Panel><Text>Some prose</Text></Accordion.Panel>`.
- **Style that `Text` yourself if you want the old look.** The panel no longer
  contributes a text colour or size. The web leaves are unchanged and still mute
  panel prose by CSS cascade; React Native has no cascade, so the muted colour
  is now the caller's to apply. Nothing about this affects a web consumer.
- No prop, type or export moved, and both web leaves are untouched.

[#19](https://github.com/insolvia-ai/design-system/pull/19)

## 0.15.0 — minor

**Widen your range to take this:** `^0.14.x` will not resolve it.

- **`Accordion.Panel` and `Collapsible.Panel` hold arbitrary children on React
  Native now, not only prose.** Both wrapped every child in a `Text`, so a
  panel could not contain a `View` — no form, no table, no nested layout. A
  bare string (or number) is still wrapped and still renders in the panel's
  muted colour, so prose panels are unchanged and need no edit; anything else
  is passed straight through, as `Tabs.Panel` and both web leaves have always
  done.
- **If you worked around this, the workaround can go** — content flattened into
  one `Text`, or lifted out of the panel entirely, can move back in.
- On react-native-web the old wrapper failed quietly rather than loudly: it
  carries `display: inline` and sets the text-ancestor context, so a flex
  layout inside a panel collapsed into inline flow and a nested `Text` rendered
  as a `<span>` inheriting the panel's colour instead of its own. If a panel of
  yours looked subtly wrong, that was why.
- No prop, type or export moved, and the web leaves are untouched.

[#18](https://github.com/insolvia-ai/design-system/pull/18)

## 0.14.1 — patch

- **In a browser, an open `Select` list and an open `DateInput` picker now
  portal to `document.body`**, positioned from the measured control, instead of
  rendering inline where a wrapper `View` of your own could paint later
  siblings over them. Wrapping the `Field` in any number of your own wrappers
  no longer buries the open overlay, so a `zIndex: 'auto'` spread onto
  wrappers as a workaround can be removed. Focus stays on the trigger, and
  ids, `aria-controls` and `aria-activedescendant` are unchanged — but the
  open list is a child of `document.body` now, so tests that query it INSIDE
  the field's own subtree must query the document instead. On a real native
  device both overlays still render inline, unchanged.

[#17](https://github.com/insolvia-ai/design-system/pull/17)

## 0.14.0 — minor

**Widen your range to take this:** `^0.13.x` will not resolve it.

- **`w-*`, `min-w-*`, `max-w-*` and `basis-*` mean what Tailwind says again.**
  `theme.css` names its spacing steps `xs`/`sm`/`md`/`lg`/`xl`/`xxl`, and
  Tailwind v4 resolves those four utilities from `--spacing-*` *before* its own
  `--container-*` scale — so importing this stylesheet silently redefined them.
  `max-w-md` was `1rem`, not the `28rem` it reads as; `max-w-xl` was `2rem` and
  `max-w-sm` `0.5rem`. Anything capped that way collapsed to a few pixels wide
  and wrapped one word per line. The five keys Tailwind also has — `xs`, `sm`,
  `md`, `lg`, `xl` — now resolve to its container widths.
- **Check your markup for those four prefixes with a t-shirt key.** If you wrote
  one wanting the small value — a `w-md` you expected to be 16px — it changes
  size on this version. Write the length you meant (`w-[1rem]`).
- Everything else is untouched. `p-*`, `m-*`, `gap-*`, `size-*` and
  `h-*`/`min-h-*`/`max-h-*` still read the spacing steps; heights never
  consulted Tailwind's container scale, so there was nothing there to shadow.
  `max-w-xxl`, and any other key Tailwind has no container width for, keeps its
  spacing value too.
- No component changes size. Dialog and AlertDialog still cap at 28rem, Drawer
  at 20rem. They had been writing those lengths out longhand to dodge the bug
  and now say `max-w-md` and `max-w-xs`.

[#14](https://github.com/insolvia-ai/design-system/pull/14)

## 0.13.1 — patch

- **This file, and it now ships inside the package.** `CHANGELOG.md` is listed
  in `files`, so it can be read at
  `node_modules/@insolvia-ai/design-system/CHANGELOG.md` without leaving the
  consuming project. npm does not include a changelog automatically; before this,
  the tarball carried `src/`, `README.md` and `package.json` and nothing else,
  and every version above went unrecorded anywhere a consumer could reach.
- Entries are backfilled to 0.7.0, the first version published from this
  repository.
- Each published version now also gets a git tag and a GitHub Release, so two
  versions can be diffed for the first time.

[#13](https://github.com/insolvia-ai/design-system/pull/13)

## 0.13.0 — minor

**Widen your range to take this:** `^0.12.x` will not resolve it.

- `styles/theme.css` regenerated against `@insolvia-ai/tokens` 0.3.0, which
  gives the dark scheme its own `danger` and `success` values. On the dark
  canvas the old ones measured 2.9:1 and 3.5:1 against a 4.5:1 floor — below
  WCAG AA, in the colour `Field.Error` paints its message.
- No component source changed: every component already read the semantic token,
  so the fix landed entirely in the token layer.
- The accessibility gate now runs **once per colour scheme**. A story renders in
  one scheme per run, so the previous light-only gate could never have seen this.
- Contrast notes corrected in `text.props.ts`, `badge.props.ts`,
  `alert.props.ts` and `ribbon.props.ts`, which documented the superseded
  measurements.

[#10](https://github.com/insolvia-ai/design-system/pull/10)

## 0.12.2 — patch

- Native `Popover` and `Tooltip` rendered as narrow columns — 74pt and 73pt wide
  against web leaves at 320 and 251 — wrapping a word or two per line. Both
  carried a `maxWidth` and no `width`, so each shrank to fit a containing block
  that hugs its trigger by design, and the declared cap never applied.
- Native `Popover` also takes the web leaf's elevation, reusing the values
  `card.native.tsx` already uses for `raised`, so both floating surfaces lift the
  same way.
- Web leaves untouched.

[#7](https://github.com/insolvia-ai/design-system/pull/7)

## 0.12.1 — patch

- `Select`'s two leaves disagreed under the mouse. The web trigger now also
  shows its focus ring while the list is **open** — the trigger is the widget
  being driven while focus stays on it — matching what the native leaf already
  did on mouse-open.
- Native `Select` options now highlight on hover, driving the same `active`
  state the arrow keys drive, so `aria-activedescendant` follows the pointer on
  both leaves.

[#6](https://github.com/insolvia-ai/design-system/pull/6)

## 0.12.0 — minor

**Widen your range to take this:** `^0.11.x` will not resolve it.

- A date and time field with a picker: a scrolling wheel and a calendar, built
  over this package's own primitives and tokens, reached the way a browser's own
  date control reaches its calendar — a field with an icon on the right.
- Time entry exists for the first time.
- **Values are strings, not `Date`.** Constructing a `Date` from a date-only
  string introduces an off-by-a-day timezone bug; all three value shapes sort
  lexicographically in chronological order, so `min`/`max` stay one string
  compare in every mode.
- The picker is anchored rather than modal, and is not composed from `Popover`.

[#5](https://github.com/insolvia-ai/design-system/pull/5)

## 0.11.0 — minor

**Widen your range to take this:** `^0.10.x` will not resolve it.

- Nineteen new components, taking the catalogue from 22 to 41 — including a
  plain text `Input`, which `Field.Control` previously had nothing of its own to
  wrap.
- Each ships as the usual `props` / `.web` / `.native` trio, with tests on both
  leaves and a workbench story pairing them.
- Where a platform gap could not be closed it is documented at the seam rather
  than papered over: a native `Popover` and `Dropdown` have no press-outside
  dismissal, because React Native has no document to listen to and both
  workarounds defeat the non-modal point. `Popover.Close` is a part, not a
  flourish.

[#4](https://github.com/insolvia-ai/design-system/pull/4)

## 0.10.2 — minor

**Widen your range to take this:** `^0.8.x` will not resolve it.

Cross-leaf divergences, every one of them found by looking at the two leaves
side by side rather than by a test.

- `Dialog` and `AlertDialog` cards were **16px wide**. A named `max-w-md`
  resolved against this theme's spacing scale rather than Tailwind's container
  scale, so the card collapsed below its own padding.
- `Select`'s open list painted underneath the form beneath it once a `Field`
  wrapped it.
- Native `Checkbox`'s tick rendered black on the primary fill, ~1.6:1.
- Web press targets were 40px against native's 44 on `Select`, `DateInput` and
  `Button` — the WCAG 2.5.5 floor the native leaves already documented.
  `Field.Control` stays at 40, being a text input.
- Native text had no line height at all; 26 style keys across 11 leaves now
  carry the pairs the web leaves render.
- Headings rendered a serif on web and the system sans on native. Resolved per
  platform — **no font file ships**; registering one is the consuming app's job.
- `Accordion`'s web panel had no bottom padding.
- Native `ToggleGroup` could not be named, so the group takes `role="group"`.

[#2](https://github.com/insolvia-ai/design-system/pull/2)

## 0.8.3 — minor

**Widen your range to take this:** `^0.7.x` will not resolve it.

- Theming seams on both platforms, so nothing ships one brand: CSS custom
  properties on web, `ThemeProvider` on native.
- Every component gained a workbench story. Twenty of twenty-two had none, which
  meant the accessibility gate covered two of them.
- Accessibility became a **gate** rather than a report: every story now runs in a
  real browser and fails on any axe violation.

[#1](https://github.com/insolvia-ai/design-system/pull/1)

## 0.7.1 — patch

- `Select`'s open list painted behind the description text, the file button and
  the submit button following it in a form — legible enough to look like a
  rendering glitch, and impossible to click through. The elevation had been on
  the popup, where it could never work: a z-index on a child cannot lift its
  subtree past a sibling that comes after the whole control. It belongs on the
  root, and only while open.

## 0.7.0 — minor

First release published from this repository. `0.6.0` and earlier were published
from elsewhere, so the first version here had to be higher.

- No API or value changed. The only content difference is two generated banners
  naming paths that exist here; every token value is byte-identical, so the move
  perturbed no colour.
