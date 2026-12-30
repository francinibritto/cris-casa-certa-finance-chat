import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";

import { ChatView } from "@/components/casa-certa/chat-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConversations } from "@/lib/conversations";

const TITLE = "Conversa com a Cris | Casa Certa Finanças";
const DESCRIPTION = "Uma conversa guardada só neste navegador. Demonstração com dados fictícios.";

export const Route = createFileRoute("/conversa/$conversationId")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConversationPage,
});

function ConversationPage() {
  const { conversationId } = Route.useParams();
  const hydrated = useHydrated();
  const exists = useConversations().some((item) => item.id === conversationId);

  if (!hydrated) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6" aria-label="Abrindo conversa">
        <Skeleton className="ml-auto h-11 w-56 rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }
  if (!exists) {
    return (
      <div className="m-auto max-w-md px-4 text-center">
        <h1 className="font-display text-2xl font-semibold">Conversa não encontrada</h1>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          O histórico fica guardado só no navegador em que a conversa começou.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Começar nova conversa</Link>
        </Button>
      </div>
    );
  }
  return <ChatView key={conversationId} conversationId={conversationId} />;
}
