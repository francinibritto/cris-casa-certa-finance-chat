import { useChat } from "@ai-sdk/react";
import { getStaticToolName, isStaticToolUIPart, isTextUIPart } from "ai";
import { RotateCcwIcon, TriangleAlertIcon } from "lucide-react";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Suggestion } from "@/components/ai-elements/suggestion";
import { Tool, ToolContent, ToolHeader, ToolInput } from "@/components/ai-elements/tool";
import { Button } from "@/components/ui/button";
import { getSession, sendTo } from "@/lib/chat-sessions";
import { type CrisMessage, errorMessage, isToolName, SUGGESTIONS, TOOL_TITLES } from "@/lib/cris";
import { Composer } from "./composer";
import { Monogram } from "./monogram";
import { ResultCard } from "./result-card";

const textOf = (message: CrisMessage | undefined) =>
  message?.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join("") ?? "";

export function ChatView({ conversationId }: { conversationId: string }) {
  const { messages, status, error, stop, regenerate } = useChat({
    chat: getSession(conversationId),
  });
  const busy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);
  const send = (text: string) => sendTo(conversationId, text);
  // Página recarregada ou resposta parada antes de a Cris escrever algo.
  const unanswered = !busy && !error && (last?.role === "user" || last?.parts.length === 0);
  const waiting = busy && (last?.role === "user" || !isTextUIPart(last?.parts.at(-1) ?? NO_PART));
  const lastQuestion = textOf(messages.filter((message) => message.role === "user").at(-1));

  return (
    <>
      <h1 className="sr-only">Conversa com a Cris</h1>
      <Conversation initial="instant" className="min-h-0">
        <ConversationContent className="mx-auto w-full max-w-3xl gap-7 px-4 py-6">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}

          {waiting && (
            <div className="flex items-center gap-3" role="status">
              {last?.role === "user" && <Monogram className="size-7" />}
              <Shimmer className="text-[0.9375rem]">A Cris está consultando seus dados…</Shimmer>
            </div>
          )}

          {(error || unanswered) && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 bg-card p-4"
            >
              <TriangleAlertIcon className="size-5 shrink-0 text-destructive" aria-hidden="true" />
              <p className="min-w-48 flex-1 text-sm leading-relaxed">
                {error ? errorMessage(error) : "A resposta foi interrompida antes de terminar."}
              </p>
              <Button variant="outline" onClick={() => void regenerate()}>
                <RotateCcwIcon />
                Tentar de novo
              </Button>
            </div>
          )}

          {!busy && !error && !unanswered && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Outras perguntas">
              {SUGGESTIONS.filter((item) => item !== lastQuestion).map((item) => (
                <Suggestion
                  key={item}
                  suggestion={item}
                  onClick={send}
                  className="h-9 bg-card text-sm font-normal"
                />
              ))}
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton aria-label="Ir para a última mensagem" className="bg-card" />
      </Conversation>
      <Composer status={status} onSend={send} onStop={() => void stop()} />
    </>
  );
}

const NO_PART = { type: "step-start" } as const;

function ChatMessage({ message }: { message: CrisMessage }) {
  if (message.role === "user") {
    return (
      <Message from="user" className="max-w-[85%]">
        <MessageContent className="break-words whitespace-pre-wrap">
          {textOf(message)}
        </MessageContent>
      </Message>
    );
  }
  if (message.parts.length === 0) return null;
  return (
    <Message from="assistant" className="max-w-full gap-3">
      <div className="flex items-center gap-2.5">
        <Monogram className="size-7" />
        <span className="font-display font-semibold">Cris</span>
      </div>
      <MessageContent className="w-full gap-3">
        {message.parts.map((part, index) => {
          if (isTextUIPart(part)) {
            return (
              <MessageResponse key={index}>
                {part.text.replaceAll("US$ ", "US$\u00a0")}
              </MessageResponse>
            );
          }
          if (part.type === "data-semIA") {
            return (
              <p key={index} className="text-xs text-muted-foreground">
                Resposta automática: a IA da Cris está indisponível agora, mas os números vêm dos
                mesmos dados.
              </p>
            );
          }
          if (!isStaticToolUIPart(part)) return null;
          const name = getStaticToolName(part);
          return (
            <div key={part.toolCallId} className="space-y-2">
              {part.state === "output-available" && <ResultCard result={part.output} />}
              <Tool defaultOpen={false} className="border-none bg-transparent">
                <ToolHeader
                  className="w-fit px-1 py-1"
                  type={part.type}
                  state={part.state}
                  title={isToolName(name) ? TOOL_TITLES[name] : name}
                />
                <ToolContent>
                  <ToolInput input={part.input} />
                  {part.state === "output-error" && (
                    <p className="text-sm text-destructive">{part.errorText}</p>
                  )}
                </ToolContent>
              </Tool>
            </div>
          );
        })}
      </MessageContent>
    </Message>
  );
}
