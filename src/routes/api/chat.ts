import { createFileRoute } from "@tanstack/react-router";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { z } from "zod";

import {
  type CrisMessage,
  type ErrorCode,
  type HistoryMessage,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES,
} from "@/lib/cris";
import { answer, toErrorCode } from "@/lib/cris.server";

const partSchema = z.union([
  z.object({ type: z.literal("text"), text: z.string().max(8000) }),
  z.object({
    type: z.literal("tool"),
    id: z.string().min(1).max(200),
    name: z.string().max(60),
    input: z.record(z.string(), z.unknown()),
  }),
]);

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), parts: z.array(partSchema).max(20) }))
    .min(1),
});

const fail = (code: ErrorCode, status: number) =>
  new Response(code, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

function isAnswerable(messages: HistoryMessage[]): boolean {
  const last = messages.at(-1);
  if (last?.role !== "user") return false;
  const text = last.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
  return text.trim().length > 0 && text.length <= MAX_MESSAGE_LENGTH;
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = bodySchema.safeParse(await request.json().catch(() => null));
        if (!body.success || !isAnswerable(body.data.messages)) return fail("indisponivel", 400);
        if (body.data.messages.length > MAX_MESSAGES) return fail("longa", 413);

        return createUIMessageStreamResponse({
          stream: createUIMessageStream<CrisMessage>({
            execute: ({ writer }) => answer(body.data.messages, writer),
            onError: toErrorCode,
          }),
        });
      },
    },
  },
});
