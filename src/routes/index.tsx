import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";

import { Composer } from "@/components/casa-certa/composer";
import { Welcome } from "@/components/casa-certa/welcome";
import { startConversation } from "@/lib/chat-sessions";

const TITLE = "Casa Certa Finanças: converse com a Cris";
const DESCRIPTION =
  "Pergunte à Cris sobre contas, saldos e gastos antes de escolher seu novo lar. Demonstração com dados fictícios.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const send = (text: string) => {
    const conversationId = startConversation(text);
    void navigate({ to: "/conversa/$conversationId", params: { conversationId } });
  };

  return (
    <>
      <Welcome onSend={send} disabled={!hydrated} />
      <Composer onSend={send} />
    </>
  );
}
