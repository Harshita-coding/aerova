import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MessageContent } from '../../src/components/assistant/MessageContent';

const render = (text: string) => renderToStaticMarkup(createElement(MessageContent, { text }));

describe('assistant message rendering', () => {
  it('renders bold, headings and bullets without leaving markdown markers', () => {
    const html = render('## Answer\nShort **answer** first.\n\n- one\n- two with **bold**\n1. numbered');
    expect(html).toContain('<strong');
    expect(html).toContain('<ul');
    expect(html.match(/<li>/g)).toHaveLength(3);
    expect(html).not.toContain('**');
    expect(html).not.toContain('##');
  });

  it('never injects model output as HTML', () => {
    const html = render('<script>alert(1)</script> <img src=x onerror=alert(1)> **<b>x</b>**');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;');
  });

  it('leaves unmatched asterisks alone', () => {
    expect(render('2 * 3 = 6 and **unclosed')).toContain('2 * 3 = 6 and **unclosed');
  });
});
