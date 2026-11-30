import { Check, Copy, RefreshCw } from 'lucide-react';
import Logo from './Logo';
import Markdown from './Markdown';
import { useCopy } from '../lib/useCopy';
import { cn } from '../lib/cn';
import type { Message } from '../lib/types';

interface Props {
  message: Message;
  streaming?: boolean;
  canRegenerate?: boolean;
  onRegenerate?: () => void;
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-[var(--hover)] hover:text-ink active:scale-95"
    >
      {children}
    </button>
  );
}

export default function MessageItem({ message, streaming, canRegenerate, onRegenerate }: Props) {
  const { copied, copy } = useCopy();

  if (message.role === 'user') {
    return (
      <div className="flex w-full justify-end animate-fadeUp">
        <div className="max-w-[86%] whitespace-pre-wrap break-words rounded-3xl bg-[var(--user-bubble)] px-4 py-2.5 text-[15px] leading-relaxed text-ink sm:max-w-[78%]">
          {message.content}
        </div>
      </div>
    );
  }

  const empty = !message.content;

  return (
    <div className="group flex w-full gap-3 animate-fadeUp">
      <div className="mt-[3px] hidden shrink-0 sm:block">
        <Logo size={26} />
      </div>
      <div className="min-w-0 flex-1">
        {empty ? (
          <div className="flex h-7 items-center gap-2 text-[13px] text-muted">
            <span className="sm:hidden">
              <Logo size={22} />
            </span>
            <span className="typing inline-flex items-center">
              <span />
              <span />
              <span />
            </span>
          </div>
        ) : (
          <div className="break-words">
            <Markdown text={streaming ? `${message.content}▍` : message.content} />
          </div>
        )}

        {!streaming && !empty && (
          <div
            className={cn(
              'mt-1 flex items-center gap-0.5 transition-opacity',
              'opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100',
            )}
          >
            <IconButton label={copied ? '복사됨' : '복사'} onClick={() => copy(message.content)}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
            </IconButton>
            {canRegenerate && onRegenerate && (
              <IconButton label="다시 생성" onClick={onRegenerate}>
                <RefreshCw size={15} />
              </IconButton>
            )}
            {message.error && <span className="ml-1 text-[11px] text-muted">응답을 받지 못했어요</span>}
          </div>
        )}
      </div>
    </div>
  );
}
