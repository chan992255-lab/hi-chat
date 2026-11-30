import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { MODELS, modelInfo, type ModelId } from '../lib/types';
import { cn } from '../lib/cn';

interface Props {
  value: ModelId;
  onChange: (id: ModelId) => void;
}

export default function ModelMenu({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const current = modelInfo(value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[15px] font-semibold text-ink transition-colors hover:bg-[var(--hover)]"
      >
        <span className="max-w-[140px] truncate">{current.name}</span>
        <ChevronDown
          size={15}
          className={cn('text-muted transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-[248px] origin-top-left animate-pop rounded-2xl border border-line bg-[var(--panel)] p-1.5 shadow-2xl shadow-black/30"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-medium text-muted">모델 선택</p>
          {MODELS.map((m) => {
            const active = m.id === value;
            return (
              <button
                key={m.id}
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(m.id);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--hover)]',
                  active && 'bg-[var(--hover)]',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium leading-5 text-ink">{m.name}</div>
                  <div className="text-[11.5px] leading-4 text-muted">{m.tagline}</div>
                </div>
                {active && <Check size={15} className="mt-1 text-ink" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
