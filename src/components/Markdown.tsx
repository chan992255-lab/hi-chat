import { memo, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { Check, Copy } from 'lucide-react';
import { useCopy } from '../lib/useCopy';

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'math', 'inlineMath'],
  attributes: {
    ...defaultSchema.attributes,
    a: [...(defaultSchema.attributes?.a ?? []), 'target', 'rel'],
  },
};

/**
 * Small fixes applied before parsing:
 * - `<br>` from a model is common inside table cells; rehype-raw renders it.
 * - Korean particles glued to a closing `**` (`**'말'**를`) do not close the emphasis
 *   under CommonMark's flanking rules, so a zero-width space is slipped in front of
 *   the delimiter. Code fences are left untouched.
 */
function normalize(text: string): string {
  return text
    .split(/(```[\s\S]*?```|`[^`\n]+`)/g)
    .map((part, index) => {
      if (index % 2 === 1) return part;
      return part.replace(/\*\*(?=[\u1100-\u11FF\u3131-\u318E\uAC00-\uD7A3])/g, '\u200B**');
    })
    .join('');
}

const LANG_LABEL: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  jsx: 'JSX',
  py: 'Python',
  python: 'Python',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
  cs: 'C#',
  go: 'Go',
  rs: 'Rust',
  rb: 'Ruby',
  php: 'PHP',
  swift: 'Swift',
  kotlin: 'Kotlin',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Zsh',
  md: 'Markdown',
  txt: 'Text',
  diff: 'Diff',
};

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const { copied, copy } = useCopy();
  const label = LANG_LABEL[lang.toLowerCase()] ?? (lang ? lang.toUpperCase() : 'Code');

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-line bg-[var(--code-bg)]">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
        <button
          type="button"
          onClick={() => copy(code)}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-dim transition-colors hover:bg-[var(--hover)] hover:text-ink"
          aria-label="코드 복사"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? '복사됨' : '복사'}
        </button>
      </div>
      <pre className="thin-scroll overflow-x-auto px-3.5 py-3">
        <code className="font-mono text-[12.5px] leading-relaxed text-ink">{code}</code>
      </pre>
    </div>
  );
}

function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (typeof node === 'object' && 'props' in (node as any)) {
    return nodeText((node as any).props?.children);
  }
  return '';
}

function MarkdownImpl({ text }: { text: string }) {
  return (
    <div className="md text-[15px] text-ink">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, SANITIZE_SCHEMA], rehypeKatex]}
        components={{
          pre({ children }) {
            const child: any = Array.isArray(children) ? children[0] : children;
            const className: string = child?.props?.className ?? '';
            const lang = className.replace(/^language-/, '');
            const code = nodeText(child?.props?.children).replace(/\n$/, '');
            return <CodeBlock lang={lang} code={code} />;
          },
          code({ className, children }) {
            return (
              <code className={className ?? 'inline-code'}>{children}</code>
            );
          },
          a({ href, children }) {
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
          table({ children }) {
            return (
              <div className="thin-scroll -mx-1 mb-3 overflow-x-auto px-1">
                <table className="w-full border-collapse text-[14px]">{children}</table>
              </div>
            );
          },
        }}
      >
        {normalize(text)}
      </ReactMarkdown>
    </div>
  );
}

export default memo(MarkdownImpl);
