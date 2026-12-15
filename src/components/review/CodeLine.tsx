import { useMemo } from "react";
import { highlightCode } from "../../utils/codeHighlight";

/** Highlighted code, inline so it fits in a block, a row or a button. */
export default function CodeLine({ source, language }: { source: string; language: string }) {
  const { html } = useMemo(() => highlightCode(source, language), [source, language]);
  return <code className="review-code" dangerouslySetInnerHTML={{ __html: html }} />;
}
