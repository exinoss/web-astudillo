import { esc } from "../../comun/html";
import { tiraHtml } from "../../comun/tira";
import type { ImageView } from "../../comun/fotos";
import { editable } from "./html";

export type CardView = ImageView & { alt: string };

/** Franja de tarjetas fijas con su título editable, flechas y desplazamiento con teclado. */
export function cardsSection(titleKey: string, texts: Record<string, string>, list: CardView[]) {
  return `
<section data-card-strip aria-labelledby="tarjetas-titulo" class="mt-9 max-tablet:mt-8">
  <h2 id="tarjetas-titulo" class="mb-5 text-[2rem]">${editable("span", titleKey, texts, "")}</h2>
  ${tiraHtml(texts[titleKey] ?? "", list.map((card) => `<article class="flex w-[260px] max-w-full min-w-0 shrink-0 snap-start max-tablet:w-[200px]">
      <img src="${esc(card.src)}"${card.srcset ? ` srcset="${esc(card.srcset)}" sizes="(max-width: 760px) 200px, 260px"` : ""} width="${card.width}" height="${card.height}" alt="${esc(card.alt)}" loading="lazy" decoding="async" class="h-auto w-full rounded-[16px]" />
    </article>`).join(""), "tarjetas")}
</section>`;
}
