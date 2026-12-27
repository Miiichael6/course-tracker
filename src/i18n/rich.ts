import { createElement, Fragment, type ReactNode } from "react";
import { t } from "./index.ts";
import type { TextKey } from "./languages.ts";

/** Like `t`, with elements as params: `rich("Hoy llevas {done}", { done: <strong>2</strong> })`. */
export function rich(key: TextKey, params: Record<string, ReactNode>): ReactNode {
  // Splitting by a pattern with one group alternates what surrounds the placeholders with their names.
  return t(key)
    .split(/\{(\w+)\}/)
    .map((part, index) => createElement(Fragment, { key: index }, index % 2 === 0 ? part : params[part]));
}
