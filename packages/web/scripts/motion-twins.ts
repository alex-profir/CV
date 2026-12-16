// Motion and transparency twins (012-settings research R8): a Lightning CSS
// visitor that makes the visitor's own request in Settings do what the
// system's does, so no rule is written twice by hand.
//
// - After each `@media (prefers-reduced-motion: reduce)` rule, its style rules
//   again, each selector scoped to `:root[data-motion="reduce"]` (Always
//   reduce); the same for `prefers-reduced-transparency: reduce` and
//   `:root[data-transparency="solid"]` (Solid).
// - Each `@media (prefers-reduced-motion: no-preference)` rule's selectors are
//   scoped to `:root:not([data-motion="reduce"])`, so motion that runs only
//   without a request stops for Always reduce too.
//
// A selector that starts at the root (`:root`, `html`) takes the condition on
// that compound; any other takes it as an ancestor. Either way inside
// `:where()`: a media query adds nothing to a selector's weight, so neither
// does its twin's condition, and a later rule of the same weight, such as
// forced colors' steady cursor, still wins.
import { transform } from 'lightningcss';
import type { MediaQuery, ReturnedRule, Selector, Visitor } from 'lightningcss';

type Component = Selector[number];

// The root's attribute each request is, by feature and value.
const FEATURES = {
  'prefers-reduced-motion': { reduce: '[data-motion="reduce"]', 'no-preference': ':not([data-motion="reduce"])' },
  'prefers-reduced-transparency': { reduce: '[data-transparency="solid"]' },
} as const;

// A condition's components, as an ancestor (`:where(:root[…])`) and on the
// root's own compound (`:where([…])`), parsed by Lightning CSS itself.
export type Condition = { ancestor: Component[]; root: Component[] };

function components(text: string): Component[] {
  let found: Component[] | null = null;
  transform({
    filename: 'condition.css',
    code: Buffer.from(`${text} a { color: inherit }`),
    visitor: {
      Rule: {
        style(rule) {
          found = rule.value.selectors[0]!.slice(0, -2);
          return undefined;
        },
      },
    },
  });
  if (found === null) throw new Error(`Lightning CSS can't read the selector ${text}`);
  return found;
}

function rootCondition(attribute: string): Condition {
  return { ancestor: components(`:where(:root${attribute})`), root: components(`:root:where(${attribute})`).slice(1) };
}

// The rule without its `null` fields: Lightning CSS hands a visitor optional
// fields as `null` and can't read `null` back where it expects an absent one
// (as container-breakpoints.ts found).
function withoutNulls<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withoutNulls) as T;
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== null).map(([key, field]) => [key, withoutNulls(field)])) as T;
}

const startsAtRoot = (component: Component | undefined) => (component?.type === 'pseudo-class' && component.kind === 'root') || (component?.type === 'type' && component.name === 'html');

// The selector under the root condition.
export function scoped(selector: Selector, condition: Condition): Selector {
  if (startsAtRoot(selector[0])) return [selector[0]!, ...condition.root, ...selector.slice(1)];
  return [...condition.ancestor, { type: 'combinator', value: 'descendant' }, ...selector];
}

// The query's one feature and value, when it is one of FEATURES's, or null.
export function twinFeature(queries: MediaQuery[]): { name: keyof typeof FEATURES; value: string } | null {
  if (queries.length !== 1) return null;
  const condition = queries[0]!.condition;
  if (condition?.type !== 'feature' || condition.value.type !== 'plain' || !(condition.value.name in FEATURES)) return null;
  const value = condition.value.value;
  if (value.type !== 'ident') return null;
  if (queries[0]!.qualifier !== null || queries[0]!.mediaType !== 'all') throw new Error(`a ${condition.value.name} query with a media type can't have its twin`);
  return { name: condition.value.name as keyof typeof FEATURES, value: value.value };
}

export function motionTwins(): Visitor<never> {
  const conditions = new Map<string, Condition>();
  const condition = (text: string) => conditions.get(text) ?? conditions.set(text, rootCondition(text)).get(text)!;
  return {
    Rule: {
      media(rule) {
        const feature = twinFeature(rule.value.query.mediaQueries);
        if (feature === null) return undefined;
        const text = (FEATURES[feature.name] as Record<string, string>)[feature.value];
        if (text === undefined) return undefined;
        const scope = condition(text);
        const styles = rule.value.rules.map((child) => {
          if (child.type !== 'style') throw new Error(`a ${feature.name} rule holds a ${child.type} rule, which can't have its twin`);
          return { ...child, value: { ...child.value, selectors: child.value.selectors.map((selector) => scoped(selector, scope)) } };
        });
        if (feature.value === 'no-preference') return withoutNulls({ ...rule, value: { ...rule.value, rules: styles } }) as ReturnedRule;
        return withoutNulls([rule, ...styles]) as ReturnedRule[];
      },
    },
  };
}
