import '@fontsource-variable/gabarito/index.css';
import '@fontsource/stix-two-text/400-italic.css';
import './styles/base.css';
import './styles/rack.css';
import './styles/play.css';
import { match, type Route } from './router.ts';
import { playScreen } from './screens/play.ts';
import { rackScreen } from './screens/rack.ts';
import { prefersReducedMotion } from './ui/dom.ts';

export interface Screen {
  root: HTMLElement;
  title: string;
  /** Runs once the screen is in the page. */
  enter?(): void;
  leave?(): void;
}

const app = document.querySelector<HTMLElement>('#app')!;
let current: Screen | undefined;

const screenFor = (route: Route): Screen => (route.screen === 'rack' ? rackScreen(route) : playScreen(route));

function show(moveFocus: boolean) {
  const swap = () => {
    current?.leave?.();
    current = screenFor(match(location.pathname));
    app.replaceChildren(current.root);
    document.title = current.title;
    scrollTo(0, 0);
    current.enter?.();
    if (moveFocus) app.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };
  // The unit's strip of paper grows into the level's backdrop. See `view-transition-name`.
  if (current && document.startViewTransition && !prefersReducedMotion()) document.startViewTransition(swap);
  else swap();
}

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
  if (!link || link.origin !== location.origin || link.target) return;
  event.preventDefault();
  if (link.pathname === location.pathname) return;
  // Name only the paper that was picked, so it alone makes the trip.
  document.querySelector('[data-leaving]')?.removeAttribute('data-leaving');
  link.closest('.strip')?.setAttribute('data-leaving', '');
  history.pushState(null, '', link.pathname);
  show(true);
});

addEventListener('popstate', () => show(true));
show(false);
