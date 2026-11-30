import { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowUp, Square } from 'lucide-react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
  disabled?: boolean;
  autoFocusKey?: string | null;
  placeholder?: string;
}

export default function Composer({
  value,
  onChange,
  onSend,
  onStop,
  streaming,
  disabled,
  autoFocusKey,
  placeholder = '무엇이든 물어보세요',
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(el.scrollHeight, 200);
    el.style.height = `${next}px`;
  }, [value]);

  useEffect(() => {
    if (window.matchMedia('(min-width: 1024px)').matches) ref.current?.focus();
  }, [autoFocusKey]);

  const canSend = value.trim().length > 0 && !streaming && !disabled;

  return (
    <div className="safe-b shrink-0 px-3 pb-2 pt-1 sm:px-4 sm:pb-3">
      <div className="mx-auto w-full max-w-chat">
        <div className="relative rounded-[26px] border border-line bg-surface px-2.5 py-2 shadow-[0_1px_0_rgba(0,0,0,0.02)] focus-within:border-[var(--line)]">
          <div className="flex items-end gap-1.5">
            <textarea
              ref={ref}
              rows={1}
              value={value}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (canSend) onSend();
                }
              }}
              className="thin-scroll max-h-[200px] min-h-[36px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-6 text-ink outline-none placeholder:text-muted"
            />
            {streaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="응답 중지"
                className="mb-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sendbg text-sendfg transition-transform active:scale-95"
              >
                <Square size={14} fill="currentColor" strokeWidth={0} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                aria-label="메시지 보내기"
                className="mb-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sendbg text-sendfg transition-all enabled:active:scale-95 disabled:cursor-not-allowed disabled:bg-[var(--surface-2)] disabled:text-muted"
              >
                <ArrowUp size={18} strokeWidth={2.6} />
              </button>
            )}
          </div>
        </div>
        <p className="mt-2 select-none text-center text-[11px] leading-4 text-muted">
          Hi는 실수할 수 있습니다. 중요한 정보는 확인하세요.
        </p>
      </div>
    </div>
  );
}
