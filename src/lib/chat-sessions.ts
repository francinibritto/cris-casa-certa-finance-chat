import { Chat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  generateId,
  getStaticToolName,
  isTextUIPart,
  isStaticToolUIPart,
} from "ai";

import {
  createConversation,
  deleteConversation,
  findConversation,
  saveMessages,
} from "./conversations";
import type { CrisMessage, HistoryPart } from "./cris";

/** Uma sessão por conversa: trocar de conversa não interrompe a resposta em andamento. */
const sessions = new Map<string, Chat<CrisMessage>>();

/** Só texto e parâmetros vão ao servidor; ele refaz as consultas. */
function toHistory(messages: CrisMessage[]) {
  return messages
    .map((message) => ({
      role: message.role,
      parts: message.parts.flatMap((part): HistoryPart[] => {
        if (isTextUIPart(part)) return part.text ? [{ type: "text", text: part.text }] : [];
        if (isStaticToolUIPart(part) && part.state === "output-available") {
          return [
            { type: "tool", id: part.toolCallId, name: getStaticToolName(part), input: part.input },
          ];
        }
        return [];
      }),
    }))
    .filter((message) => message.parts.length > 0);
}

const userMessage = (text: string): CrisMessage => ({
  id: generateId(),
  role: "user",
  parts: [{ type: "text", text }],
});

export function getSession(id: string): Chat<CrisMessage> {
  const existing = sessions.get(id);
  if (existing) return existing;
  const session = new Chat<CrisMessage>({
    id,
    messages: findConversation(id)?.messages ?? [],
    transport: new DefaultChatTransport<CrisMessage>({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages }) => ({ body: { messages: toHistory(messages) } }),
    }),
    onFinish: ({ messages }) => saveMessages(id, messages),
  });
  sessions.set(id, session);
  return session;
}

export function startConversation(text: string): string {
  const id = crypto.randomUUID();
  createConversation(id, text, [userMessage(text)]);
  void getSession(id).regenerate();
  return id;
}

export function sendTo(id: string, text: string) {
  const session = getSession(id);
  const message = userMessage(text);
  saveMessages(id, [...session.messages, message]);
  void session.sendMessage(message);
}

export function removeConversation(id: string) {
  void sessions.get(id)?.stop();
  sessions.delete(id);
  deleteConversation(id);
}
