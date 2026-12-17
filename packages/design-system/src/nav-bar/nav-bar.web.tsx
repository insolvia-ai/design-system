// WEB LEAF — plain React DOM + Tailwind.
import * as React from 'react';

import { cn } from '../lib/cn';
import { focusRing } from '../lib/styles';
import type { NavBarLinkOwnProps } from './nav-bar.props';

// A landmark `<nav>` with an accessible name, so screen-reader users can jump
// straight to it and tell it apart from the footer's own nav.
const NavBarRoot = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<'nav'>>(
  ({ className, 'aria-label': ariaLabel = 'Main', ...props }, ref) => (
    <nav
      ref={ref}
      aria-label={ariaLabel}
      className={cn(
        'flex w-full items-center justify-between gap-lg border-b-hairline border-line bg-bg px-lg py-md',
        className,
      )}
      {...props}
    />
  ),
);
NavBarRoot.displayName = 'NavBar.Root';

const NavBarBrand = React.forwardRef<HTMLAnchorElement, React.ComponentPropsWithoutRef<'a'>>(
  // `children` is threaded explicitly rather than left to the spread so
  // jsx-a11y can see the anchor has content.
  ({ className, href = '/', children, ...props }, ref) => (
    <a
      ref={ref}
      href={href}
      className={cn(
        'rounded-sm font-heading text-lg font-semibold text-brand no-underline',
        focusRing,
        'touch-manipulation',
        className,
      )}
      {...props}
    >
      {children}
    </a>
  ),
);
NavBarBrand.displayName = 'NavBar.Brand';

const NavBarLinks = React.forwardRef<HTMLUListElement, React.ComponentPropsWithoutRef<'ul'>>(
  ({ className, ...props }, ref) => (
    <ul ref={ref} className={cn('flex list-none items-center gap-lg p-0', className)} {...props} />
  ),
);
NavBarLinks.displayName = 'NavBar.Links';

export interface NavBarLinkProps extends React.ComponentPropsWithoutRef<'a'>, NavBarLinkOwnProps {}

const NavBarLink = React.forwardRef<HTMLAnchorElement, NavBarLinkProps>(
  ({ className, active = false, children, ...props }, ref) => (
    <li>
      <a
        ref={ref}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'rounded-md font-body text-sm no-underline transition-colors duration-fast ease-standard compact:flex compact:h-7 compact:items-center compact:px-sm compact:text-[13px] compact:font-medium',
          active
            ? 'bg-surface-alt font-medium text-ink'
            : 'text-muted hover:bg-surface-alt hover:text-ink active:bg-surface-alt',
          focusRing,
          'touch-manipulation',
          className,
        )}
        {...props}
      >
        {children}
      </a>
    </li>
  ),
);
NavBarLink.displayName = 'NavBar.Link';

const NavBarActions = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center gap-sm', className)} {...props} />
  ),
);
NavBarActions.displayName = 'NavBar.Actions';

export const NavBar = {
  Root: NavBarRoot,
  Brand: NavBarBrand,
  Links: NavBarLinks,
  Link: NavBarLink,
  Actions: NavBarActions,
};
