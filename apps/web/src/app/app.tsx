import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { Link } from "react-router";
import { Toaster } from "sonner";

import { StatusScreen } from "@/components/status-screen";
import { NotFoundArt } from "@/components/illustrations";
import { buttonLink } from "@/components/ui/button-link";

import { StickersPage } from "@/features/stickers/stickers-page";
import { AppLayout } from "./layout";

const AdminPage = lazy(() => import("@/features/whatsapp/admin-page").then((m) => ({ default: m.AdminPage })));

const ArtGallery = lazy(() => import("./art-gallery").then((m) => ({ default: m.ArtGallery })));

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: true } } });

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<StickersPage />} />
            <Route path="admin" element={<Suspense fallback={null}><AdminPage /></Suspense>} />
            {import.meta.env.DEV && <Route path="art" element={<Suspense fallback={null}><ArtGallery /></Suspense>} />}
            <Route path="*" element={<StatusScreen art={<NotFoundArt />} tag="Erro 404" title="Página não encontrada" description="O endereço não existe ou foi movido."><Link to="/" className={buttonLink}>Voltar ao início</Link></StatusScreen>} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster theme="light" position="bottom-right" richColors />
    </QueryClientProvider>
  );
}
