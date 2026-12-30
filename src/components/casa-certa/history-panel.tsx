import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { SquarePenIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { removeConversation } from "@/lib/chat-sessions";
import { type Conversation, useConversations } from "@/lib/conversations";
import { Monogram } from "./monogram";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const timeFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

function formatWhen(timestamp: number): string {
  const date = new Date(timestamp);
  const isToday = date.toDateString() === new Date().toDateString();
  return `${isToday ? "Hoje" : dateFormat.format(date)}, ${timeFormat.format(date)}`;
}

export function HistoryPanel({ onNavigate }: { onNavigate?: () => void }) {
  const conversations = useConversations();
  const { conversationId } = useParams({ strict: false });
  const navigate = useNavigate();
  const [toDelete, setToDelete] = useState<Conversation | null>(null);

  const confirmDelete = () => {
    if (!toDelete) return;
    removeConversation(toDelete.id);
    if (toDelete.id === conversationId) void navigate({ to: "/" });
    setToDelete(null);
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <Monogram inverted />
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold">Casa Certa Finanças</p>
          <p className="text-xs text-sidebar-foreground/75">No app da imobiliária Casa Certa</p>
        </div>
      </div>

      <div className="px-4">
        <Button
          asChild
          className="h-11 w-full justify-start gap-3 rounded-xl bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
        >
          <Link to="/" onClick={() => onNavigate?.()}>
            <SquarePenIcon />
            Nova conversa
          </Link>
        </Button>
      </div>

      <nav aria-label="Histórico de conversas" className="mt-6 min-h-0 flex-1 overflow-y-auto px-4">
        <h2 className="px-2 text-sm font-semibold text-sidebar-foreground/75">Suas conversas</h2>
        {conversations.length === 0 ? (
          <p className="mt-2 px-2 text-sm leading-relaxed text-sidebar-foreground/75">
            Nenhuma conversa ainda. As que você começar ficam guardadas neste navegador.
          </p>
        ) : (
          <ul className="mt-2 space-y-1">
            {conversations.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-xl transition-colors focus-within:bg-sidebar-accent hover:bg-sidebar-accent has-[[aria-current=page]]:bg-sidebar-accent"
              >
                <Link
                  to="/conversa/$conversationId"
                  params={{ conversationId: item.id }}
                  onClick={() => onNavigate?.()}
                  className="min-w-0 rounded-xl px-3 py-2.5 outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                >
                  <span className="block truncate text-sm font-medium">{item.title}</span>
                  <span className="block text-xs text-sidebar-foreground/75">
                    {formatWhen(item.updatedAt)}
                  </span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Apagar conversa: ${item.title}`}
                  onClick={() => setToDelete(item)}
                  className="mr-1 text-sidebar-foreground/70 hover:bg-sidebar hover:text-sidebar-foreground"
                >
                  <Trash2Icon />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <p className="border-t border-sidebar-border px-6 py-4 text-xs leading-relaxed text-sidebar-foreground/75">
        Só consulta. Nenhum banco está conectado.
      </p>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar esta conversa?</AlertDialogTitle>
            <AlertDialogDescription>
              “{toDelete?.title}” sai do histórico deste navegador e não pode ser recuperada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Apagar conversa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
