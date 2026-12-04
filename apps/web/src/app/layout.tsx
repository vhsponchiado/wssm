import { RefreshCw } from "lucide-react";
import { Link, Outlet } from "react-router";

import { NotFoundArt, ServerDownArt } from "@/components/illustrations";
import { LogoMark } from "@/components/logo-mark";
import { StatusScreen } from "@/components/status-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/access/access";
import { ApiError } from "@/lib/api";

function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <LogoMark className="-rotate-6 transition-transform duration-300 ease-out group-hover:rotate-0 group-hover:scale-105" />
      <span className="grid leading-none">
        <span className="text-[17px] font-bold tracking-tight">WSSM</span>
        <span className="mt-1 hidden text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase sm:block">WhatsApp Sound Sticker Maker</span>
      </span>
    </Link>
  );
}

export function AppLayout() {
  const { data, error, isError, refetch, isFetching } = useSession();
  // A rota da sessão sumiu: esta aba está com uma versão antiga do app (ex.: depois de um deploy).
  const outdated = error instanceof ApiError && error.status === 404;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            {data && !isError && (
              <Badge tone={data.whatsappConnected ? "success" : "danger"}>
                <span className="relative flex size-2">
                  {data.whatsappConnected && <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary-strong opacity-50" />}
                  <span className="relative inline-flex size-2 rounded-full bg-current" />
                </span>
                {data.whatsappConnected ? "WhatsApp conectado" : "WhatsApp offline"}
              </Badge>
            )}
            <Link to="/admin" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Admin</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 pb-20 sm:px-6">
        {outdated ? (
          <StatusScreen art={<NotFoundArt />} tone="accent" tag="Nova versão" title="App atualizado" description="O WSSM foi atualizado enquanto esta aba estava aberta. Recarregue a página para continuar.">
            <Button onClick={() => window.location.reload()}><RefreshCw />Recarregar página</Button>
          </StatusScreen>
        ) : isError ? (
          <StatusScreen art={<ServerDownArt />} tag="Sem conexão" title="Servidor indisponível" description="Não conseguimos falar com o servidor. Verifique a conexão e tente de novo.">
            <Button onClick={() => void refetch()} disabled={isFetching}><RefreshCw className={isFetching ? "animate-spin" : ""} />Tentar de novo</Button>
          </StatusScreen>
        ) : <Outlet />}
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">Cliente não oficial do WhatsApp. Use uma conta dedicada.</footer>
    </div>
  );
}
