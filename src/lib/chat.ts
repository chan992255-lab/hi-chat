import type { ModelId } from './types';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface StreamOptions {
  messages: ChatMessage[];
  mode: ModelId;
  signal: AbortSignal;
  onDelta: (text: string) => void;
}

const FALLBACK_ERROR = '지금은 답변을 만들 수 없어요. 잠시 뒤 다시 시도해 주세요.';

export async function streamChat({ messages, mode, signal, onDelta }: StreamOptions): Promise<void> {
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, mode }),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new Error('인터넷 연결을 확인하고 다시 시도해 주세요.');
  }

  if (!res.ok) {
    let message = FALLBACK_ERROR;
    try {
      const data = await res.json();
      if (typeof data?.message === 'string' && data.message) message = data.message;
    } catch {
      /* keep fallback */
    }
    throw new Error(message);
  }

  if (!res.body) {
    const text = await res.text();
    if (text) onDelta(text);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let received = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (chunk) {
        received = true;
        onDelta(chunk);
      }
    }
    const tail = decoder.decode();
    if (tail) onDelta(tail);
  } finally {
    reader.releaseLock();
  }

  if (!received) throw new Error(FALLBACK_ERROR);
}
