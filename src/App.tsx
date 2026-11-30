import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, PanelLeft, SquarePen, Sun } from 'lucide-react';
import Sidebar from './components/Sidebar';
import ModelMenu from './components/ModelMenu';
import Home from './components/Home';
import MessageItem from './components/MessageItem';
import Composer from './components/Composer';
import { streamChat, type ChatMessage } from './lib/chat';
import { loadStore, saveStore } from './lib/storage';
import {
  uid,
  type Conversation,
  type Message,
  type ModelId,
  type Store,
} from './lib/types';

function useIsMobile(breakpoint = 1024) {
  const [mobile, setMobile] = useState(() => window.innerWidth < breakpoint);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const onChange = () => setMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [breakpoint]);
  return mobile;
}

function makeTitle(text: string) {
  const line = text.replace(/\s+/g, ' ').trim();
  if (!line) return '새 채팅';
  return line.length > 30 ? `${line.slice(0, 30)}…` : line;
}

export default function App() {
  const [store, setStore] = useState<Store>(() => loadStore());
  const [input, setInput] = useState('');
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);

  const abortRef = useRef<AbortController | null>(null);
  const streamingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const loadedRef = useRef(false);

  const active = useMemo(
    () => store.conversations.find((c) => c.id === store.activeId) ?? null,
    [store.conversations, store.activeId],
  );

  /* ---------------------------------------------------------------- */
  /* persistence & theme                                               */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      return;
    }
    saveStore(store);
  }, [store]);

  useEffect(() => {
    document.documentElement.dataset.theme = store.settings.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', store.settings.theme === 'dark' ? '#212121' : '#ffffff');
    }
  }, [store.settings.theme]);

  useEffect(() => {
    setSidebarOpen(!isMobile);
  }, [isMobile]);

  /* ---------------------------------------------------------------- */
  /* scrolling                                                         */
  /* ---------------------------------------------------------------- */

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 96;
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (stickRef.current) el.scrollTop = el.scrollHeight;
  }, [active?.messages]);

  useEffect(() => {
    stickRef.current = true;
    const el = scrollRef.current;
    if (el) requestAnimationFrame(() => (el.scrollTop = el.scrollHeight));
  }, [store.activeId]);

  /* ---------------------------------------------------------------- */
  /* mutations                                                         */
  /* ---------------------------------------------------------------- */

  const patchMessage = useCallback((convId: string, msgId: string, patch: Partial<Message>) => {
    setStore((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== convId
          ? c
          : { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) },
      ),
    }));
  }, []);

  const runAssistant = useCallback(
    async (convId: string, history: ChatMessage[], botId: string, model: ModelId) => {
      streamingRef.current = true;
      setStreamingId(botId);
      stickRef.current = true;
      const controller = new AbortController();
      abortRef.current = controller;

      let acc = '';
      let raf = 0;
      let last = 0;
      const flush = () => patchMessage(convId, botId, { content: acc });

      try {
        await streamChat({
          messages: history,
          mode: model,
          signal: controller.signal,
          onDelta: (chunk) => {
            acc += chunk;
            const now = performance.now();
            if (now - last > 45) {
              last = now;
              flush();
            } else if (!raf) {
              raf = requestAnimationFrame(() => {
                raf = 0;
                last = performance.now();
                flush();
              });
            }
          },
        });
      } catch (err) {
        const aborted = (err as Error).name === 'AbortError';
        if (!aborted) {
          const message = (err as Error).message || '답변을 받지 못했어요.';
          if (acc) {
            patchMessage(convId, botId, { content: `${acc}\n\n---\n\n_${message}_` });
          } else {
            patchMessage(convId, botId, { content: message, error: true });
          }
        }
      } finally {
        if (raf) cancelAnimationFrame(raf);
        flush();
        streamingRef.current = false;
        abortRef.current = null;
        setStreamingId(null);
        if (!acc) {
          // nothing came back — drop the empty bubble
          setStore((prev) => ({
            ...prev,
            conversations: prev.conversations.map((c) =>
              c.id !== convId ? c : { ...c, messages: c.messages.filter((m) => m.id !== botId) },
            ),
          }));
        }
        stickRef.current = true;
      }
    },
    [patchMessage],
  );

  const send = useCallback(
    (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || streamingRef.current) return;

      const now = Date.now();
      const userMsg: Message = { id: uid(), role: 'user', content: text, createdAt: now };
      const botMsg: Message = {
        id: uid(),
        role: 'assistant',
        content: '',
        createdAt: now + 1,
        model: store.settings.model,
      };

      const existing = store.conversations.find((c) => c.id === store.activeId) ?? null;
      const convId = existing ? existing.id : uid();
      const history: ChatMessage[] = [
        ...(existing?.messages ?? []).filter((m) => !m.error && m.content.trim()),
        userMsg,
      ].map((m) => ({ role: m.role, content: m.content }));

      setStore((prev) => {
        const conversations = [...prev.conversations];
        const idx = conversations.findIndex((c) => c.id === convId);
        if (idx === -1) {
          conversations.unshift({
            id: convId,
            title: makeTitle(text),
            createdAt: now,
            updatedAt: now,
            messages: [userMsg, botMsg],
          });
        } else {
          const conv = conversations[idx];
          conversations[idx] = {
            ...conv,
            title: conv.messages.length === 0 ? makeTitle(text) : conv.title,
            messages: [...conv.messages, userMsg, botMsg],
            updatedAt: now,
          };
        }
        return { ...prev, conversations, activeId: convId };
      });

      setInput('');
      if (isMobile) setSidebarOpen(false);
      void runAssistant(convId, history, botMsg.id, store.settings.model);
    },
    [input, store, isMobile, runAssistant],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const regenerate = useCallback(() => {
    if (!active || streamingRef.current) return;
    const messages = active.messages;
    if (messages.length === 0) return;
    const last = messages[messages.length - 1];
    if (last.role !== 'assistant') return;

    const history: ChatMessage[] = messages
      .slice(0, messages.length - 1)
      .filter((m) => !m.error && m.content.trim())
      .map((m) => ({ role: m.role, content: m.content }));

    const botMsg: Message = {
      id: uid(),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      model: store.settings.model,
    };

    setStore((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== active.id
          ? c
          : { ...c, messages: [...c.messages.slice(0, -1), botMsg], updatedAt: Date.now() },
      ),
    }));

    void runAssistant(active.id, history, botMsg.id, store.settings.model);
  }, [active, store.settings.model, runAssistant]);

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    setStore((prev) => ({ ...prev, activeId: null }));
    setInput('');
    if (isMobile) setSidebarOpen(false);
    stickRef.current = true;
  }, [isMobile]);

  const selectConversation = useCallback(
    (id: string) => {
      if (id === store.activeId) {
        if (isMobile) setSidebarOpen(false);
        return;
      }
      abortRef.current?.abort();
      setStore((prev) => ({ ...prev, activeId: id }));
      if (isMobile) setSidebarOpen(false);
    },
    [store.activeId, isMobile],
  );

  const renameConversation = useCallback((id: string, title: string) => {
    setStore((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => (c.id === id ? { ...c, title } : c)),
    }));
  }, []);

  const deleteConversation = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      conversations: prev.conversations.filter((c) => c.id !== id),
      activeId: prev.activeId === id ? null : prev.activeId,
    }));
  }, []);

  const setModel = useCallback((model: ModelId) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, model } }));
  }, []);

  const toggleTheme = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' },
    }));
  }, []);

  /* ---------------------------------------------------------------- */
  /* render                                                            */
  /* ---------------------------------------------------------------- */

  const showHome = !active || active.messages.length === 0;
  const streaming = streamingId !== null;
  const lastAssistantId = useMemo(() => {
    if (!active) return null;
    for (let i = active.messages.length - 1; i >= 0; i -= 1) {
      if (active.messages[i].role === 'assistant') return active.messages[i].id;
    }
    return null;
  }, [active]);

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-bg text-ink">
      <Sidebar
        conversations={store.conversations}
        activeId={store.activeId}
        open={sidebarOpen}
        isMobile={isMobile}
        theme={store.settings.theme}
        onClose={() => setSidebarOpen(false)}
        onNew={newChat}
        onSelect={selectConversation}
        onRename={renameConversation}
        onDelete={deleteConversation}
        onToggleTheme={toggleTheme}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 px-2 sm:px-3">
          <div className="flex min-w-0 items-center gap-0.5">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="사이드바 열기"
                className="grid h-9 w-9 place-items-center rounded-lg text-dim transition-colors hover:bg-[var(--hover)] hover:text-ink"
              >
                <PanelLeft size={19} />
              </button>
            )}
            {!sidebarOpen && (
              <button
                type="button"
                onClick={newChat}
                aria-label="새 채팅"
                className="grid h-9 w-9 place-items-center rounded-lg text-dim transition-colors hover:bg-[var(--hover)] hover:text-ink"
              >
                <SquarePen size={18} />
              </button>
            )}
            <ModelMenu value={store.settings.model} onChange={setModel} />
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={store.settings.theme === 'dark' ? '라이트 모드' : '다크 모드'}
              className="grid h-9 w-9 place-items-center rounded-lg text-dim transition-colors hover:bg-[var(--hover)] hover:text-ink"
            >
              {store.settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div
              className="ml-1 grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[#8B7BFF] to-[#22C7B8] text-[11.5px] font-semibold text-white"
              aria-hidden="true"
            >
              H
            </div>
          </div>
        </header>

        {showHome ? (
          <Home
            onPick={(prompt) => {
              setInput(prompt);
              if (!prompt.endsWith('\n\n')) {
                send(prompt);
              } else {
                requestAnimationFrame(() => {
                  const el = document.querySelector('textarea');
                  el?.focus();
                });
              }
            }}
          />
        ) : (
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="thin-scroll flex-1 overflow-y-auto overscroll-contain"
          >
            <div className="mx-auto w-full max-w-chat space-y-6 px-4 pb-8 pt-3 sm:px-6 sm:pt-5">
              {active.messages.map((m) => (
                <MessageItem
                  key={m.id}
                  message={m}
                  streaming={m.id === streamingId}
                  canRegenerate={m.id === lastAssistantId && !streaming}
                  onRegenerate={regenerate}
                />
              ))}
            </div>
          </div>
        )}

        <Composer
          value={input}
          onChange={setInput}
          onSend={() => send()}
          onStop={stop}
          streaming={streaming}
          autoFocusKey={store.activeId}
          placeholder={showHome ? '무엇이든 물어보세요' : '메시지를 입력하세요'}
        />
      </main>
    </div>
  );
}
