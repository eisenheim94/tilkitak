export type AnswerBlock =
  | { kind: "p"; text: string; strong: boolean }
  | { kind: "ul"; items: string[] };

// Answers keep the live site's line breaks: "* " starts a list item,
// "1. " starts a numbered lead-in line, any other line is a paragraph.
export function parseAnswer(answer: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  for (const line of answer.split("\n")) {
    if (line.startsWith("* ")) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(line.slice(2));
      else blocks.push({ kind: "ul", items: [line.slice(2)] });
    } else if (line.trim()) {
      blocks.push({ kind: "p", text: line, strong: /^\d+\.\s/.test(line) });
    }
  }
  return blocks;
}
