import * as R from 'react/jsx-runtime';
import { cuTexte } from './texte';
export { Fragment } from 'react/jsx-runtime';
export type { JSX } from 'react/jsx-runtime';
type F = Parameters<typeof cuTexte>[0];
const X = R as unknown as { jsx: F; jsxs: F };
export const jsx = (t: unknown, p: Record<string, unknown>, k?: string) => cuTexte(X.jsx, t, p, [k]);
export const jsxs = (t: unknown, p: Record<string, unknown>, k?: string) => cuTexte(X.jsxs, t, p, [k]);
