import { STORAGE_KEY, type Conversation, type ModelId, type Store } from './types';

export const defaultStore = (): Store => ({
  version: 1,
  conversations: [],
  activeId: null,
  settings: { theme: 'dark', model: 'hi-4o' },
});

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultStore();
    const parsed = JSON.parse(raw) as Partial<Store>;
    if (!parsed || typeof parsed !== 'object') return defaultStore();
    const conversations: Conversation[] = Array.isArray(parsed.conversations)
      ? parsed.conversations
          .filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages))
          .map((c) => ({
            id: c.id,
            title: typeof c.title === 'string' && c.title ? c.title : '새 채팅',
            createdAt: Number(c.createdAt) || Date.now(),
            updatedAt: Number(c.updatedAt) || Date.now(),
            messages: c.messages
              .filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
              .map((m) => ({
                id: String(m.id ?? Math.random().toString(36).slice(2)),
                role: m.role,
                content: typeof m.content === 'string' ? m.content : '',
                createdAt: Number(m.createdAt) || Date.now(),
                model: m.model,
                error: Boolean(m.error),
              })),
          }))
      : [];
    const settings: Partial<Store['settings']> = parsed.settings ?? {};
    const theme = settings.theme === 'light' ? 'light' : 'dark';
    const model: ModelId =
      settings.model === 'hi-think' || settings.model === 'hi-study' ? settings.model : 'hi-4o';
    const activeId =
      parsed.activeId && conversations.some((c) => c.id === parsed.activeId) ? parsed.activeId : null;
    return { version: 1, conversations, activeId, settings: { theme, model } };
  } catch {
    return defaultStore();
  }
}

let timer: number | undefined;

export function saveStore(store: Store) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    try {
      const compact: Store = {
        ...store,
        // keep the most recent 100 conversations, and drop streaming leftovers of nothing
        conversations: store.conversations
          .slice()
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .slice(0, 100),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      /* storage full or unavailable — keep working in memory */
    }
  }, 180);
}

export function clearStore() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
