import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
// `screen` is for the NATIVE pane's open list only: in a browser the native
// leaf portals it to document.body — out of every stacking context, and
// therefore out of `pair()`'s reach. The web leaf's list stays inline in its
// pane and keeps the scoped queries.
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';
import { Text, View } from 'react-native';

import { Select as SelectWeb } from '@design-system/select/select.web.tsx';
import { Select as SelectNative } from '@design-system/select/select.native.tsx';
import type { SelectOption, SelectValue } from '@design-system/select/select.props.ts';
import { Field as FieldWeb } from '@design-system/field/field.web.tsx';
import { Field as FieldNative } from '@design-system/field/field.native.tsx';
import { Button as ButtonWeb } from '@design-system/button/button.web.tsx';
import { Button as ButtonNative } from '@design-system/button/button.native.tsx';
import { Avatar as AvatarWeb } from '@design-system/avatar/avatar.web.tsx';
import { Avatar as AvatarNative } from '@design-system/avatar/avatar.native.tsx';

import { LeafPair, pair } from './leaf-pair.tsx';
import { InkText } from './ink-text.tsx';

const STARSHIPS = [
  { value: 'xwing', label: 'X-wing — starfighter' },
  { value: 'freighter', label: 'YT-1300 — light freighter' },
  { value: 'destroyer', label: 'Star Destroyer — capital ship' },
  { value: 'sailbarge', label: 'Sail barge — pleasure craft', disabled: true },
] satisfies readonly SelectOption[];

/**
 * Args live on the shared surface (`select.props.ts`): both leaves take
 * `onValueChange`, so unlike Button no bridging name is needed. `defaultValue`
 * gets no control — it seeds UNCONTROLLED state, so twiddling it after mount
 * would change nothing and a control that does nothing teaches the wrong
 * lesson about the prop.
 */
type SelectArgs = {
  options: readonly SelectOption[];
  placeholder: string;
  disabled: boolean;
  defaultValue: SelectValue;
  onValueChange: (next: string) => void;
};

const meta = {
  title: 'Forms/Select',
  component: SelectWeb,
  parameters: { layout: 'fullscreen' },
  args: {
    options: STARSHIPS,
    placeholder: 'Choose a ship',
    disabled: false,
    defaultValue: null,
    onValueChange: fn(),
  },
  argTypes: {
    defaultValue: { control: false },
  },
  render: (args) => (
    <LeafPair
      web={
        <LabelledWeb
          options={args.options}
          placeholder={args.placeholder}
          disabled={args.disabled}
          defaultValue={args.defaultValue}
          onValueChange={args.onValueChange}
        />
      }
      native={
        <LabelledNative
          options={args.options}
          placeholder={args.placeholder}
          disabled={args.disabled}
          defaultValue={args.defaultValue}
          onValueChange={args.onValueChange}
        />
      }
    />
  ),
} satisfies Meta<SelectArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The play walks the whole select-only-combobox contract in each pane: click
 * opens the listbox, arrows move the highlight (click-open highlights nothing,
 * so two ArrowDowns land on the second option), Enter commits it, the list
 * closes and the trigger shows the choice. The keyboard grammar itself is
 * unit-tested in `select.props.test.ts`; this proves each LEAF's wiring of it.
 */
export const Basic: Story = {
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('web leaf: open, arrow to an option, commit', async () => {
      await userEvent.click(web.getByRole('combobox'));
      // Waited for: the list fades in from `@starting-style`, and its first
      // frame is opacity 0, which `toBeVisible` reads as hidden.
      await waitFor(() => expect(web.getByRole('listbox')).toBeVisible());
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      // Call COUNTS, not just lastCalledWith — the two panes share one fn()
      // arg, so a pane that silently drops its keystrokes would otherwise be
      // vouched for by the other pane's earlier call.
      await expect(args.onValueChange).toHaveBeenCalledTimes(1);
      await expect(args.onValueChange).toHaveBeenLastCalledWith('freighter');
      await waitFor(() => expect(web.queryByRole('listbox')).not.toBeInTheDocument());
      await expect(web.getByRole('combobox')).toHaveTextContent('YT-1300 — light freighter');
    });

    await step('native leaf: arrows move the highlight, a press commits', async () => {
      const trigger = native.getByRole('combobox');
      await userEvent.click(trigger);
      // The native list is portaled to document.body — `screen`, not `native`.
      // The web pane's list closed in the previous step, so the role is
      // unambiguous.
      await expect(screen.getByRole('listbox')).toBeVisible();
      // Focused explicitly: react-native-web's Pressable opens on the click
      // without taking focus from it, and `userEvent.keyboard` types into
      // whatever is focused.
      trigger.focus();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await expect(trigger.getAttribute('aria-activedescendant')).toMatch(/option-freighter$/);
      // Commit by PRESSING the option, not Enter — deliberately, twice over.
      // A press is the interaction a real native consumer has (a phone has no
      // arrow keys), and Enter currently trips a real leaf bug: react-native-web
      // synthesizes an onPress from the Enter key, so the commit's close is
      // immediately toggled back open by the trigger's own onPress. That fix is
      // a packages/ change with its own release; when it lands, this step
      // should go back to committing with {Enter} to pin it.
      await userEvent.click(screen.getByRole('option', { name: 'YT-1300 — light freighter' }));
      await expect(args.onValueChange).toHaveBeenCalledTimes(2);
      await expect(args.onValueChange).toHaveBeenLastCalledWith('freighter');
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
      await expect(native.getByRole('combobox')).toHaveTextContent('YT-1300 — light freighter');
    });
  },
};

/**
 * THE REGRESSION STORY. Do not delete this one.
 *
 * 0.7.1 fixed a Select whose open list painted *behind* the content following
 * it in a form — legible enough to look like a rendering glitch, and impossible
 * to click through. It was a `.native` leaf bug, and the report opens: "reported
 * from a real browser, and invisible to every test in this package."
 *
 * The elevation that fixed it reached exactly one level, so the bug returned
 * the moment a CONSUMER wrapped the Field in a wrapper of its own — under
 * react-native-web every wrapper View is a stacking context, and z-index only
 * orders siblings. That is why the native pane here nests the Field inside a
 * plain wrapper View: the wrapper is the regression's trigger, and the portal
 * (`src/lib/overlay-portal.native.ts` — the open list renders as a child of
 * document.body) is what makes it survivable. If the wrapper ever hides the
 * list again, this story is the thing that shows it.
 *
 * It is invisible to tests because nothing about the DOM is wrong. The elements
 * are present, labelled, and in the right order; only the paint order is wrong,
 * and paint order is not something jsdom has. The native tests assert the
 * portal's mechanism — the listbox's parent — but they cannot tell you the
 * list is *visible*.
 *
 * So: open each list and look. The list must cover the description, the
 * button, and the second field. The play exercises the web list, closes it,
 * then leaves the NATIVE list open — deliberately in that order, and
 * deliberately not both. Both cannot be open at once even by hand: the web
 * leaf closes on any outside mousedown and the native leaf closes on trigger
 * blur, so opening the second always closes the first. Ending open on the
 * native side puts the leaf where the bug lived in front of both the human eye
 * and the axe pass, which runs AFTER the play and so audits the open-listbox
 * state on every CI run.
 */
/**
 * Assert the open list actually PAINTS over what is under it — not merely that
 * it is in the document.
 *
 * `toBeVisible()` cannot see this. It checks `display`, `visibility`, `opacity`
 * and attachment, all of which a list buried under a sibling still passes, so
 * the 0.7.1 stacking bug was free to return the moment the Select was wrapped
 * in a Field and nothing failed. axe has no opinion about paint order either.
 * `elementFromPoint` is the only instrument here that does, and it needs real
 * layout — which is why this lives in the browser-run workbench rather than
 * beside the leaf in jsdom, where it would silently pass forever.
 *
 * Sampled down the list rather than at one point: the bug hid the TOP of the
 * list under the paragraph and the middle under the submit button, while the
 * tail below both stayed clear. A single probe picks a winner by luck.
 */
function expectPaintsOnTop(list: HTMLElement): void {
  const box = list.getBoundingClientRect();
  const covered = [0.1, 0.35, 0.6, 0.85]
    .map((fraction) => {
      const y = box.top + box.height * fraction;
      const hit = document.elementFromPoint(box.left + box.width / 2, y);
      return hit?.closest('[role="listbox"]') ? null : `${Math.round(fraction * 100)}%`;
    })
    .filter(Boolean);

  if (covered.length > 0) {
    throw new Error(
      `The open listbox is painted OVER at ${covered.join(', ')} of its height. ` +
        'Something is on top of it — the 0.7.1 stacking bug. ' +
        'Check that the open list still portals to document.body ' +
        '(src/lib/overlay-portal.native.ts) — inline, no elevation can carry ' +
        'it past a consumer wrapper.',
    );
  }
}

export const OpenInsideAForm: Story = {
  name: 'Open, inside a form (0.7.1 regression)',
  render: () => (
    <LeafPair
      note="Open each list. It must paint OVER the text and the button below it — in BOTH panes, and in the native pane through the consumer wrapper around its Field. This is the 0.7.1 stacking bug; the native leaf is where it happened."
      web={
        <div style={{ display: 'grid', gap: 12 }}>
          <LabelledWeb />
          <p style={{ margin: 0, fontSize: 13, opacity: 0.75 }}>
            The list above must cover this paragraph when it is open.
          </p>
          <ButtonWeb size="lg">Continue</ButtonWeb>
        </div>
      }
      native={
        <View style={{ gap: 12 }}>
          {/* The wrapper is the point: a plain consumer View is a stacking
              context under react-native-web, and it is exactly what the
              one-level Field elevation could never carry the list past. */}
          <View>
            <LabelledNative />
          </View>
          <NativeNote />
          <ButtonNative size="lg">Continue</ButtonNative>
        </View>
      }
    />
  ),
  play: async ({ canvasElement, step }) => {
    const { web, native } = pair(canvasElement);

    await step('web list opens over the form, then closes', async () => {
      await userEvent.click(web.getByRole('combobox'));
      // Waited for: the list fades in from `@starting-style`, and its first
      // frame is opacity 0, which `toBeVisible` reads as hidden.
      await waitFor(() => expect(web.getByRole('listbox')).toBeVisible());
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(web.queryByRole('listbox')).not.toBeInTheDocument());
    });

    await step('native list opens and STAYS open for axe and the eye', async () => {
      await userEvent.click(native.getByRole('combobox'));
      // Portaled to document.body — `screen`, not the pane; the web list is
      // closed, so the role is unambiguous.
      await expect(screen.getByRole('listbox')).toBeVisible();
      expectPaintsOnTop(screen.getByRole('listbox'));
    });
  },
};

/**
 * Disabled is asserted, not clicked: the web trigger is a real disabled
 * `<button>`, the native one can only speak ARIA through react-native-web.
 */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const { web, native } = pair(canvasElement);
    await expect(web.getByRole('combobox')).toBeDisabled();
    await expect(native.getByRole('combobox')).toHaveAttribute('aria-disabled', 'true');
  },
};

export const WithSelection: Story = {
  args: { defaultValue: 'freighter' },
};

const CREW = [
  { value: 'leia', label: 'Leia Organa', initials: 'LO' },
  { value: 'han', label: 'Han Solo', initials: 'HS' },
  { value: 'chewie', label: 'Chewbacca', initials: 'C' },
];

/**
 * `icon` on each option: drawn before the label in the list, and on the
 * trigger once that option is chosen. Each pane builds its own options because
 * the icon is a node of that leaf's renderer — a DOM avatar cannot sit inside
 * the native pane. The label stays the accessible name; the icon is hidden.
 */
export const WithIcons: Story = {
  args: { defaultValue: 'leia' },
  // The options are built inside `CrewWeb`/`CrewNative`, not inline here: an
  // element nested in a prop sends Storybook's JSX source printer into
  // unbounded recursion ("Invalid string length") in the dev workbench.
  render: (args) => (
    <LeafPair
      web={<CrewWeb defaultValue={args.defaultValue} />}
      native={<CrewNative defaultValue={args.defaultValue} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const { web, native } = pair(canvasElement);
    await expect(web.getByRole('combobox')).toHaveAccessibleName('Ship class');
    await expect(web.getByRole('combobox')).toHaveTextContent('Leia Organa');
    await expect(native.getByRole('combobox')).toHaveTextContent('Leia Organa');
  },
};

function CrewWeb({ defaultValue }: { defaultValue: SelectValue }) {
  const options = CREW.map(({ initials, ...option }) => ({
    ...option,
    icon: (
      <AvatarWeb.Root size="sm">
        <AvatarWeb.Fallback>{initials}</AvatarWeb.Fallback>
      </AvatarWeb.Root>
    ),
  }));
  return (
    <LabelledWeb options={options} placeholder="Choose a crew member" defaultValue={defaultValue} />
  );
}

function CrewNative({ defaultValue }: { defaultValue: SelectValue }) {
  const options = CREW.map(({ initials, ...option }) => ({
    ...option,
    icon: (
      <AvatarNative.Root size="sm">
        <AvatarNative.Fallback>{initials}</AvatarNative.Fallback>
      </AvatarNative.Root>
    ),
  }));
  return (
    <LabelledNative
      options={options}
      placeholder="Choose a crew member"
      defaultValue={defaultValue}
    />
  );
}

const FILTERS = [
  { value: 'me', label: 'Assigned to me' },
  { value: 'all', label: 'Everyone' },
] satisfies readonly SelectOption[];
const PRIORITIES = [
  { value: 'any', label: 'All priorities' },
  { value: 'high', label: 'High' },
] satisfies readonly SelectOption[];

/** The quiet chip trigger: view filters in a header. Closed, so the screenshot shows the chips. */
export const Chip: Story = {
  render: () => (
    <LeafPair
      web={
        <div style={{ display: 'flex', gap: 8 }}>
          <SelectWeb variant="chip" aria-label="Owner" options={FILTERS} defaultValue="me" />
          <SelectWeb
            variant="chip"
            aria-label="Priority"
            options={PRIORITIES}
            placeholder="All priorities"
          />
        </div>
      }
      native={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SelectNative variant="chip" aria-label="Owner" options={FILTERS} defaultValue="me" />
          <SelectNative
            variant="chip"
            aria-label="Priority"
            options={PRIORITIES}
            placeholder="All priorities"
          />
        </View>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const { web, native } = pair(canvasElement);
    for (const pane of [web, native]) {
      await expect(pane.getByRole('combobox', { name: 'Owner' })).toHaveTextContent(
        'Assigned to me',
      );
      await expect(pane.getByRole('combobox', { name: 'Priority' })).toHaveTextContent(
        'All priorities',
      );
    }
  },
};

/**
 * A React Native `Text` rather than a `<p>`, because inside the native pane the
 * surrounding tree is react-native-web — dropping raw DOM in the middle of it
 * would not be what a React Native consumer renders, and this pane's whole job
 * is to be exactly that.
 */
function NativeNote() {
  return (
    <InkText style={{ fontSize: 13, opacity: 0.75 }}>
      The list above must cover this paragraph when it is open.
    </InkText>
  );
}

/**
 * Every Select in these stories is wrapped in a labelled Field, and that is not
 * decoration.
 *
 * A bare `<Select placeholder="…">` has no accessible name — a placeholder is
 * not a label — so the a11y gate fails it with `aria-input-field-name`. That
 * failure is correct and it is the STORY's fault, not the component's: this
 * package's whole position is that an input is rendered through Field, which is
 * what supplies the label and wires the ids. A story that skips it is showing
 * the component being used wrongly, and would have taught the gate to accept an
 * unlabelled input.
 */
function LabelledWeb(props: Partial<React.ComponentProps<typeof SelectWeb>>) {
  return (
    <FieldWeb.Root>
      <FieldWeb.Label>Ship class</FieldWeb.Label>
      <SelectWeb options={STARSHIPS} placeholder="Choose a ship" {...props} />
    </FieldWeb.Root>
  );
}

function LabelledNative(props: Partial<React.ComponentProps<typeof SelectNative>>) {
  return (
    <FieldNative.Root>
      <FieldNative.Label>Ship class</FieldNative.Label>
      <SelectNative options={STARSHIPS} placeholder="Choose a ship" {...props} />
    </FieldNative.Root>
  );
}
