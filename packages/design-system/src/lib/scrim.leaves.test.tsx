// Every modal dims the page with `overlayScrim`, near-black in both schemes —
// never `ink`, which is the LIGHT text colour under dark, and once turned the
// page behind a dark modal pale grey instead of darker. jsdom cannot see the
// colour, so what is pinned is the role each web backdrop paints with.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AlertDialog } from '../alert-dialog';
import { Dialog } from '../dialog';
import { Drawer } from '../drawer';

describe('modal scrims (web leaves)', () => {
  it.each([
    [
      'Dialog',
      '[data-dialog-backdrop]',
      <Dialog.Root key="d" defaultOpen>
        <Dialog.Backdrop />
      </Dialog.Root>,
    ],
    [
      'AlertDialog',
      '[data-alert-dialog-backdrop]',
      <AlertDialog.Root key="a" defaultOpen>
        <AlertDialog.Backdrop />
      </AlertDialog.Root>,
    ],
    [
      'Drawer',
      '[data-drawer-backdrop]',
      <Drawer.Root key="r" defaultOpen>
        <Drawer.Backdrop />
      </Drawer.Root>,
    ],
  ])('%s dims with overlayScrim, not ink', (_name, selector, ui) => {
    render(ui);
    const backdrop = document.querySelector(selector);
    expect(backdrop).toHaveClass('bg-overlay-scrim/40');
    expect(backdrop?.className).not.toMatch(/bg-ink/);
  });
});
