import { useMemo, useRef, useState } from 'react';
import { MoreHorizontal, Moon, PanelLeft, Search, SquarePen, Sun, Trash2, Pencil } from 'lucide-react';
import Logo from './Logo';
import { cn } from '../lib/cn';
import type { Conversation } from '../lib/types';

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  open: boolean;
  isMobile: boolean;
  theme: 'dark' | 'light';
  onClose: () => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onToggleTheme: () => void;
}

const DAY = 86_400_000;

function groupConversations(list: Conversation[]) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const buckets: { label: string; items: Conversation[] }[] = [
    { label: '오늘', items: [] },
    { label: '어제', items: [] },
    { label: '지난 7일', items: [] },
    { label: '지난 30일', items: [] },
    { label: '이전', items: [] },
  ];
  for (const c of list) {
    if (c.updatedAt >= today) buckets[0].items.push(c);
    else if (c.updatedAt >= today - DAY) buckets[1].items.push(c);
    else if (c.updatedAt >= today - 7 * DAY) buckets[2].items.push(c);
    else if (c.updatedAt >= today - 30 * DAY) buckets[3].items.push(c);
    else buckets[4].items.push(c);
  }
  return buckets.filter((b) => b.items.length > 0);
}

export default function Sidebar({
  conversations,
  activeId,
  open,
  isMobile,
  theme,
  onClose,
  onNew,
  onSelect,
  onRename,
  onDelete,
  onToggleTheme,
}: Props) {
  const [query, setQuery] = useState('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [conversations, query]);

  const groups = useMemo(() => groupConversations(filtered), [filtered]);

  const startRename = (c: Conversation) => {
    setEditingId(c.id);
    setDraft(c.title);
    setMenuId(null);
    setConfirmId(null);
  };

  const commitRename = () => {
    if (editingId) {
      const next = draft.trim();
      if (next) onRename(editingId, next.slice(0, 80));
    }
    setEditingId(null);
  };

  return (
    <>
      {isMobile && open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] animate-pop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'z-40 flex h-full flex-col bg-panel',
          isMobile
            ? cn(
                'fixed inset-y-0 left-0 w-[282px] border-r border-line transition-transform duration-200 ease-out',
                open ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
              )
            : cn(
                'relative shrink-0 overflow-hidden border-r border-line transition-[width] duration-200 ease-out',
                open ? 'w-[262px]' : 'w-0 border-r-0',
              ),
        )}
        aria-hidden={!open}
      >
        <div className={cn('flex h-full flex-col', isMobile ? 'w-[282px]' : 'w-[262px]')}>
          <div className="flex items-center justify-between px-2.5 pb-1 pt-2.5">
            <div className="flex items-center gap-2 px-1">
              <Logo size={24} />
              <span className="text-[15.5px] font-semibold tracking-tight text-ink">Hi</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="사이드바 닫기"
              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-[var(--hover)] hover:text-ink"
            >
              <PanelLeft size={18} />
            </button>
          </div>

          <div className="px-2.5 pt-1.5">
            <button
              type="button"
              onClick={onNew}
              className="flex w-full items-center gap-2 rounded-full border border-line px-3 py-2 text-[13.5px] font-medium text-ink transition-colors hover:bg-[var(--hover)] active:scale-[0.99]"
            >
              <SquarePen size={15} />
              새 채팅
            </button>
          </div>

          <div className="px-2.5 pt-2">
            <div className="flex items-center gap-2 rounded-lg bg-[var(--hover)] px-2.5 py-[7px]">
              <Search size={14} className="shrink-0 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="대화 검색"
                className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
              />
            </div>
          </div>

          <nav className="thin-scroll mt-1 flex-1 overflow-y-auto px-2.5 pb-3">
            {groups.length === 0 && (
              <p className="px-2 py-6 text-center text-[12px] leading-5 text-muted">
                {query ? '검색 결과가 없어요' : '아직 대화가 없어요.\n첫 질문을 보내보세요.'}
              </p>
            )}

            {groups.map((group) => (
              <div key={group.label}>
                <div className="px-2 pb-1 pt-3 text-[11px] font-medium text-muted">{group.label}</div>
                <ul className="space-y-0.5">
                  {group.items.map((c) => {
                    const active = c.id === activeId;
                    const editing = editingId === c.id;
                    return (
                      <li key={c.id} className="relative">
                        {editing ? (
                          <input
                            ref={inputRef}
                            autoFocus
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename();
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="w-full rounded-lg border border-line bg-surface px-2 py-1.5 text-[13px] text-ink outline-none"
                          />
                        ) : (
                          <div
                            className={cn(
                              'group/item flex items-center rounded-lg transition-colors',
                              active ? 'bg-[var(--active)]' : 'hover:bg-[var(--hover)]',
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => onSelect(c.id)}
                              className="min-w-0 flex-1 truncate px-2 py-2 text-left text-[13px] text-ink"
                              title={c.title}
                            >
                              {c.title}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMenuId(menuId === c.id ? null : c.id);
                                setConfirmId(null);
                              }}
                              aria-label="대화 메뉴"
                              className={cn(
                                'mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-md text-muted transition-opacity hover:bg-[var(--surface-2)] hover:text-ink',
                                menuId === c.id ? 'opacity-100' : 'opacity-0 group-hover/item:opacity-100',
                              )}
                            >
                              <MoreHorizontal size={15} />
                            </button>
                          </div>
                        )}

                        {menuId === c.id && !editing && (
                          <div className="mb-1 ml-1 mt-1 flex items-center gap-1 animate-pop">
                            <button
                              type="button"
                              onClick={() => startRename(c)}
                              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-dim transition-colors hover:bg-[var(--hover)] hover:text-ink"
                            >
                              <Pencil size={11} /> 이름 변경
                            </button>
                            {confirmId === c.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDelete(c.id);
                                    setConfirmId(null);
                                    setMenuId(null);
                                  }}
                                  className="rounded-md bg-red-500/90 px-2 py-1 text-[11.5px] font-medium text-white"
                                >
                                  삭제
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmId(null)}
                                  className="rounded-md px-2 py-1 text-[11.5px] text-dim hover:bg-[var(--hover)]"
                                >
                                  취소
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmId(c.id)}
                                className="flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-red-400 transition-colors hover:bg-red-500/10"
                              >
                                <Trash2 size={11} /> 삭제
                              </button>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="border-t border-line p-2.5">
            <div className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#8B7BFF] to-[#22C7B8] text-[11.5px] font-semibold text-white">
                H
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-ink">나</div>
                <div className="text-[11px] text-muted">무료 플랜</div>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-[var(--hover)] hover:text-ink"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
