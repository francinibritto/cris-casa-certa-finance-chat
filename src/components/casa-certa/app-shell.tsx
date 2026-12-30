import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, FlaskConicalIcon, MenuIcon, SquarePenIcon } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AboutDemo } from "./about-demo";
import { HistoryPanel } from "./history-panel";
import { Monogram } from "./monogram";

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="hidden w-72 shrink-0 lg:block">
        <HistoryPanel />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 bg-card px-2 py-2 lg:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-lg" aria-label="Abrir histórico">
                <MenuIcon className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[86%] max-w-xs border-none p-0 [&>button]:text-sidebar-foreground"
            >
              <SheetTitle className="sr-only">Histórico</SheetTitle>
              <SheetDescription className="sr-only">
                Suas conversas com a Cris neste navegador
              </SheetDescription>
              <HistoryPanel onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <Monogram className="size-8" />
          <p className="min-w-0 flex-1 truncate font-display text-lg font-semibold">
            Casa Certa Finanças
          </p>
          <Button asChild variant="ghost" size="icon-lg">
            <Link to="/" aria-label="Nova conversa">
              <SquarePenIcon className="size-5" />
            </Link>
          </Button>
        </header>

        <div className="hidden items-center gap-1.5 bg-card px-8 py-3.5 text-sm text-muted-foreground lg:flex">
          <span>Casa Certa Imobiliária</span>
          <ChevronRightIcon className="size-3.5" aria-hidden="true" />
          <span>Alugar um imóvel</span>
          <ChevronRightIcon className="size-3.5" aria-hidden="true" />
          <span className="font-semibold text-foreground">Meu orçamento</span>
        </div>

        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 bg-accent px-4 py-1.5 text-accent-foreground lg:px-8">
          <FlaskConicalIcon className="size-4" aria-hidden="true" />
          <p className="text-sm leading-tight">
            <strong className="font-semibold whitespace-nowrap">
              Demonstração · Dados fictícios
            </strong>
            <span className="block text-xs whitespace-nowrap sm:ml-3 sm:inline sm:text-sm">
              Referência: 25/09/2026
            </span>
          </p>
          <AboutDemo />
        </div>

        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
