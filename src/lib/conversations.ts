import { useSyncExternalStore } from "react";

import type { CrisMessage } from "./cris";

const STORAGE_KEY = "casa-certa:conversas:v1";
const TITLE_LENGTH = 60;

export interface Conversation {
  id: string;
  title: string;
  updatedAt: number;
  messages: CrisMessage[];
}

const EMPTY: Conversation[] = [];
const listeners = new Set<() => void>();
let cache: Conversation[] | null = null;

function isConversation(value: unknown): value is Conversation {
  const item = value as Partial<Conversation> | null;
  return (
    typeof item?.id === "string" &&
    typeof item.title === "string" &&
    typeof item.updatedAt === "number" &&
    Array.isArray(item.messages)
  );
}

function read(): Conversation[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isConversation) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): Conversation[] {
  cache ??= read();
  return cache;
}

function write(next: Conversation[]) {
  cache = [...next].sort((a, b) => b.updatedAt - a.updatedAt);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch (error) {
    // Sem espaço ou armazenamento bloqueado: a conversa segue só nesta visita.
    console.warn("Histórico não foi salvo neste navegador", error);
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    cache = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useConversations(): Conversation[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function findConversation(id: string): Conversation | undefined {
  return getSnapshot().find((item) => item.id === id);
}

export function createConversation(id: string, text: string, messages: CrisMessage[]) {
  const title = text.replace(/\s+/g, " ").trim();
  write([
    {
      id,
      title: title.length > TITLE_LENGTH ? `${title.slice(0, TITLE_LENGTH - 1)}…` : title,
      updatedAt: Date.now(),
      messages,
    },
    ...getSnapshot(),
  ]);
}

/** Não recria uma conversa apagada enquanto a resposta ainda chegava. */
export function saveMessages(id: string, messages: CrisMessage[]) {
  if (!findConversation(id)) return;
  write(
    getSnapshot().map((item) =>
      item.id === id
        ? {
            ...item,
            messages: messages.filter((message) => message.parts.length > 0),
            updatedAt: Date.now(),
          }
        : item,
    ),
  );
}

export function deleteConversation(id: string) {
  write(getSnapshot().filter((item) => item.id !== id));
}
