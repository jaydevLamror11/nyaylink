type ReplyListItem = { text: string; number?: number };

type ReplyBlock =
  | { kind: 'heading' | 'paragraph'; text: string }
  | { kind: 'ordered' | 'unordered'; items: ReplyListItem[] };

export function replyBlocks(source: string, streaming: boolean): ReplyBlock[] {
  // Recognize only the markup the reply UI supports. The renderer uses text nodes
  // for everything else and never inserts provider HTML into the DOM.
  const plain = source
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<\/?[a-z][a-z0-9:-]*(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi, '');
  const lines = (streaming ? plain.replace(/<(?:\/?[a-z][^<>\r\n]*|\/?|!--[^<>]*)$/i, '') : plain)
    .split(/\r\n?|\n/);
  const blocks: ReplyBlock[] = [];
  let previous: ReplyBlock | undefined;

  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) {
      // A blank line separates paragraphs, while a list may have loose spacing.
      if (previous?.kind === 'paragraph') previous = undefined;
      continue;
    }
    if (streaming && index === lines.length - 1 && /^(?:#{1,6}|[-*+•]|\d{1,9}[.)])$/.test(line)) break;

    const heading = /^#{1,6}\s+(.+?)(?:\s+#+)?$/.exec(line)?.[1]
      ?? /^(\*\*|__)([^*_]+?)\1(:?)$/.exec(line)?.slice(2).join('')
      ?? (/^(What this means|What to keep ready|Possible next steps):?$/i.test(line) ? line : undefined);
    if (heading) {
      blocks.push({ kind: 'heading', text: heading });
      previous = undefined;
      continue;
    }

    const ordered = /^(\d{1,9})[.)]\s+(.+)$/.exec(line);
    const bullet = /^[-*+•]\s+(.+)$/.exec(line);
    if (ordered || bullet) {
      const kind = ordered ? 'ordered' : 'unordered';
      const item = { text: (ordered ?? bullet)![ordered ? 2 : 1], number: ordered ? Number(ordered[1]) : undefined };
      if (previous?.kind !== kind) {
        previous = { kind, items: [] };
        blocks.push(previous);
      }
      previous.items.push(item);
      continue;
    }

    if (previous && 'items' in previous && /^\s{2,}\S/.test(raw)) {
      previous.items[previous.items.length - 1].text += '\n' + line;
    } else if (previous?.kind === 'paragraph') {
      previous.text += '\n' + line;
    } else {
      previous = { kind: 'paragraph', text: line };
      blocks.push(previous);
    }
  }

  return blocks;
}

export function replySpans(text: string, streaming: boolean) {
  const spans: { text: string; bold: boolean }[] = [];
  let start = 0;
  for (const match of text.matchAll(/(\*\*|__)(?=\S)([^\n]+?)\1/g)) {
    spans.push({ text: text.slice(start, match.index), bold: false }, { text: match[2], bold: true });
    start = match.index + match[0].length;
  }
  const tail = text.slice(start);
  const unfinished = streaming ? /^([\s\S]*?)(\*\*|__)(\S[^\n]*)?$/.exec(tail) : null;
  if (unfinished) {
    spans.push({ text: unfinished[1], bold: false });
    if (unfinished[3]) spans.push({ text: unfinished[3].replace(/[*_]$/, ''), bold: true });
  } else {
    spans.push({ text: streaming ? tail.replace(/(?:\*|(?<!\w)_)$/, '') : tail, bold: false });
  }
  return spans;
}
