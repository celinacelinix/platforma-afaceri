import * as R from 'react/jsx-dev-runtime';
import { cuTexte } from './texte';
export { Fragment } from 'react/jsx-dev-runtime';
export type { JSX } from 'react/jsx-dev-runtime';
const X = R as unknown as { jsxDEV: (t: unknown, p: unknown, k: unknown, s: boolean, src: unknown, self: unknown) => unknown };
export const jsxDEV = (t: unknown, p: Record<string, unknown>, k: unknown, s: boolean, src: unknown, self: unknown) =>
  cuTexte((t2, p2, k2) => X.jsxDEV(t2, p2, k2, Array.isArray(p2.children), src, self), t, p, [k]);
