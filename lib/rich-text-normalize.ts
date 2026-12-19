import type { JSONContent } from "@tiptap/core";

/**
 * Joins paragraphs that were split mid-sentence — typically text pasted
 * from a PDF/Word document, or a manual Enter where the line happened to
 * wrap in the editor. Such a split only looks right at one exact width;
 * on any other screen it leaves an orphaned word followed by a forced new
 * line.
 *
 * Deliberately conservative, so intentional breaks survive: two adjacent
 * top-level paragraphs are merged only when the first one does not end in
 * sentence punctuation AND the second one starts with a lowercase letter.
 * Headings ("Arbeidsmetode"), empty spacer paragraphs and new sentences
 * are never touched. Hard breaks (Shift+Enter) are left alone.
 */
export function mergeBrokenParagraphs(doc: JSONContent): JSONContent {
  if (doc.type !== "doc" || !doc.content) return doc;

  const merged: JSONContent[] = [];
  for (const node of doc.content) {
    const previous = merged[merged.length - 1];
    if (previous && isMidSentenceSplit(previous, node)) {
      merged[merged.length - 1] = joinParagraphs(previous, node);
    } else {
      merged.push(node);
    }
  }
  return { ...doc, content: merged };
}

const SENTENCE_END = /[.!?:;…"»)]$/;
const STARTS_LOWERCASE = /^\p{Ll}/u;

function isMidSentenceSplit(first: JSONContent, second: JSONContent): boolean {
  if (first.type !== "paragraph" || second.type !== "paragraph") return false;
  if ((first.attrs?.textAlign ?? null) !== (second.attrs?.textAlign ?? null)) {
    return false;
  }

  const firstInline = first.content ?? [];
  const secondInline = second.content ?? [];
  if (firstInline.length === 0 || secondInline.length === 0) return false;
  // A trailing/leading hard break means the author placed a line break
  // on purpose.
  if (firstInline[firstInline.length - 1].type !== "text") return false;
  if (secondInline[0].type !== "text") return false;

  const firstText = plainText(firstInline).trimEnd();
  const secondText = plainText(secondInline).trimStart();
  if (!firstText || !secondText) return false;

  return !SENTENCE_END.test(firstText) && STARTS_LOWERCASE.test(secondText);
}

function joinParagraphs(first: JSONContent, second: JSONContent): JSONContent {
  const firstInline = first.content ?? [];
  const secondInline = second.content ?? [];
  const lastText = firstInline[firstInline.length - 1].text ?? "";
  const nextText = secondInline[0].text ?? "";
  const needsSpace = !/\s$/.test(lastText) && !/^\s/.test(nextText);

  return {
    ...first,
    content: [
      ...firstInline,
      ...(needsSpace ? [{ type: "text", text: " " }] : []),
      ...secondInline,
    ],
  };
}

function plainText(inline: JSONContent[]): string {
  return inline
    .map((node) => (node.type === "text" ? (node.text ?? "") : "\n"))
    .join("");
}
