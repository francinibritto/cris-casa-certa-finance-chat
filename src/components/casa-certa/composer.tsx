import type { ChatStatus } from "ai";
import { ArrowUpIcon, SquareIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { MAX_MESSAGE_LENGTH } from "@/lib/cris";

export function Composer({
  status = "ready",
  onSend,
  onStop,
}: {
  status?: ChatStatus;
  onSend: (text: string) => void;
  onStop?: () => void;
}) {
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";

  // No celular, focar abriria o teclado sobre a resposta.
  useEffect(() => {
    if (!busy && window.matchMedia("(pointer: fine)").matches) {
      box.current?.querySelector("textarea")?.focus();
    }
  }, [busy]);

  const submit = () => {
    const message = text.trim();
    if (!message || busy) return;
    setText("");
    onSend(message);
  };

  return (
    <div
      ref={box}
      className="mx-auto w-full max-w-3xl px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <PromptInput
        onSubmit={submit}
        className="[&_[data-slot=input-group]]:rounded-2xl [&_[data-slot=input-group]]:bg-card [&_[data-slot=input-group]]:shadow-sm"
      >
        <PromptInputTextarea
          aria-label="Mensagem para a Cris"
          placeholder="Pergunte sobre contas, saldos ou gastos"
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(event) => setText(event.currentTarget.value)}
          onKeyDown={(event) => {
            // Enquanto a Cris responde, Enter não envia nem apaga o rascunho.
            if (event.key === "Enter" && !event.shiftKey && busy) event.preventDefault();
          }}
          className="min-h-12 px-4 pt-3.5 text-base"
        />
        <PromptInputFooter className="pl-4">
          <span className="text-xs font-normal text-muted-foreground">
            <span className="hidden sm:inline">Enter envia, Shift+Enter quebra a linha. </span>
            Não escreva dados bancários reais.
          </span>
          <PromptInputSubmit
            status={status}
            {...(onStop && { onStop })}
            disabled={!busy && text.trim().length === 0}
            aria-label={busy ? "Parar resposta" : "Enviar mensagem"}
            className="size-10 rounded-full"
          >
            {busy ? (
              <SquareIcon className="size-4 fill-current" />
            ) : (
              <ArrowUpIcon className="size-5" />
            )}
          </PromptInputSubmit>
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}
