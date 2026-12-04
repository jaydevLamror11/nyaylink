import { replyBlocks, replySpans } from './assistant-reply-format';

type AssistantReplyProps = {
  content: string;
  language: string;
  streaming?: boolean;
};

export function AssistantReply({ content, language, streaming = false }: AssistantReplyProps) {
  const blocks = replyBlocks(content, streaming);
  const inline = (text: string, atEnd: boolean) =>
    replySpans(text, streaming && atEnd).map((span, index) =>
      span.bold ? <strong key={index} className="font-semibold text-ink">{span.text}</strong> : span.text,
    );

  return (
    <div
      lang={language}
      dir="auto"
      className="max-w-[62ch] space-y-3.5 break-words text-start text-[15px] leading-[1.7] text-ink-soft md:text-base"
    >
      {blocks.map((block, index) => {
        const last = index === blocks.length - 1;
        if (block.kind === 'heading') {
          return (
            <h2 key={index} dir="auto" className="border-s-2 border-bronze/60 ps-3 text-[1.05em] font-semibold leading-snug text-bronze-deep [&:not(:first-child)]:mt-5">
              {inline(block.text, last)}
            </h2>
          );
        }
        if (block.kind === 'paragraph') {
          return <p key={index} dir="auto" className="whitespace-pre-line">{inline(block.text, last)}</p>;
        }

        if ('items' in block) {
          const List = block.kind === 'ordered' ? 'ol' : 'ul';
          return (
            <List
              key={index}
              dir="auto"
              start={block.kind === 'ordered' ? block.items[0].number : undefined}
              className={`space-y-1.5 ps-6 marker:font-semibold marker:text-bronze-deep ${block.kind === 'ordered' ? 'list-decimal' : 'list-disc'}`}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} value={item.number} className="whitespace-pre-line ps-0.5">
                  {inline(item.text, last && itemIndex === block.items.length - 1)}
                </li>
              ))}
            </List>
          );
        }
      })}
    </div>
  );
}
