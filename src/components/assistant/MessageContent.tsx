import React from 'react';

// Renders the small Markdown subset the assistant uses (headings, bullets, **bold**) as React
// elements. Text is never injected as HTML, so model output cannot inject markup or scripts.

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={`${keyPrefix}-${i}`} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={`${keyPrefix}-${i}`}>{part}</React.Fragment>
    )
  );
}

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/;
const HEADING = /^\s{0,3}#{1,6}\s+(.*)$/;

export const MessageContent: React.FC<{ text: string }> = ({ text }) => {
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];

  const flush = (key: string) => {
    if (bullets.length === 0) return;
    const items = bullets;
    bullets = [];
    blocks.push(
      <ul key={key} className="list-disc pl-4 space-y-1">
        {items.map((item, i) => (
          <li key={i}>{renderInline(item, `${key}-${i}`)}</li>
        ))}
      </ul>
    );
  };

  text.split('\n').forEach((line, i) => {
    const bullet = BULLET.exec(line);
    if (bullet) {
      bullets.push(bullet[1]);
      return;
    }
    flush(`ul-${i}`);
    if (!line.trim()) return;
    const heading = HEADING.exec(line);
    blocks.push(
      heading ? (
        <p key={i} className="font-bold text-aerova-cream">
          {renderInline(heading[1], `h-${i}`)}
        </p>
      ) : (
        <p key={i}>{renderInline(line, `p-${i}`)}</p>
      )
    );
  });
  flush('ul-end');

  return <div className="space-y-2">{blocks}</div>;
};
