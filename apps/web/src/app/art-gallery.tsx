import { StickerPreview } from "@/features/stickers/components/sticker-preview";
import { NotFoundArt, SentArt, ServerDownArt, WhatsAppOfflineArt } from "@/components/illustrations";

const demo = { ok: true as const, id: "demo", isAnimated: true, stickerBytes: 61478, audioSeconds: 3, hasAudio: true, warnings: [], audioUrl: null, preview: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#a3e635"/><circle cx="35" cy="42" r="6" fill="#1e2a3b"/><circle cx="65" cy="42" r="6" fill="#1e2a3b"/><path d="M30 62q20 22 40 0" stroke="#1e2a3b" stroke-width="6" fill="none" stroke-linecap="round"/></svg>') };

/** Galeria das ilustrações. Só existe em desenvolvimento (`/art`). */
export function ArtGallery() {
  const items = [["Servidor fora do ar", <ServerDownArt />], ["Não encontrada", <NotFoundArt />], ["WhatsApp offline", <WhatsAppOfflineArt />], ["Enviada", <SentArt />]] as const;
  return (
    <div className="grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
      {items.map(([name, art]) => (
        <figure key={name} className="grid justify-items-center gap-2 rounded-lg border bg-card p-4">{art}<figcaption className="text-sm font-bold">{name}</figcaption></figure>
      ))}
      <div className="col-span-2 lg:col-span-4 lg:mx-auto lg:w-[28rem]"><StickerPreview prepared={demo} /></div>
    </div>
  );
}
