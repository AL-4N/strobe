type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/**
 * Small element builder. `on*` functions become listeners, `style` takes an
 * object (CSS variables included), everything else is set as an attribute.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      element.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else if (key === 'style') {
      for (const [name, setting] of Object.entries(value as Record<string, string | number>)) {
        element.style.setProperty(name, String(setting));
      }
    } else {
      element.setAttribute(key, value === true ? '' : String(value));
    }
  }
  for (const child of children) if (child) element.append(child);
  return element;
}

/** A key cap beside what the key does. Only shown to people with a mouse, who most likely have a keyboard too. */
export const key = (name: string) => h('kbd', { 'aria-hidden': 'true' }, name);

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Text between asterisks is a physics symbol: "the loop is *2R* tall". */
export const withSymbols = (text: string) => text.split('*').map((part, i) => (i % 2 ? h('var', {}, part) : part));
