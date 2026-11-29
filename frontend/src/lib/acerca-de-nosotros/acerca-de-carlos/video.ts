import { esc, escLines, img } from "../../comun/html";
import { iconSvg } from "../../comun/iconos";
import { paginaVideoSubido } from "../../../../../backend/src/contracts/video";
import { absoluteUrl } from "../../comun/seo";
import { PROVIDER_NAMES, videoSource, type VideoSource } from "./reproductor";
import type { AboutCarlosPageView } from "./vista";
import type { ImageView } from "../../comun/fotos";

export const CIRCULO_PLAY = `<span class="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-primary transition-transform group-hover:scale-105">${iconSvg("play", 18)}</span>`;

/** Círculo con el triángulo y el texto del botón que reproduce el video. */
export const verVideo = (texto: string) => `<span class="flex items-center gap-2.5 text-[0.9rem] font-bold">
          ${CIRCULO_PLAY}
          ${texto}
        </span>`;

const COMPARTIR = "absolute right-3 z-20 grid size-11 place-items-center rounded-full bg-white text-primary [box-shadow:0_2px_10px_#0006] transition-transform hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent in-data-[reproduciendo]:hidden";

/** Enlace que se comparte de un video: su página si es un MP4 subido o, si no, su enlace en la plataforma. */
const enlaceParaCompartir = (source: VideoSource) => {
  const pagina = paginaVideoSubido(source.url);
  return pagina ? absoluteUrl(pagina) : source.url;
};

/** Lo que va dentro de `[data-video-stage]`: la portada con su degradado, el botón que reproduce, el de compartir (arriba si el recuadro es angosto) y el aviso de error. */
export const portadaReproducible = (source: VideoSource, titulo: string, texto: string, cover: ImageView, sizes: string, compartirArriba = false) => `
      ${img(cover, "", "absolute inset-0 h-full w-full object-cover object-[50%_25%]", sizes)}
      <div aria-hidden="true" class="absolute inset-0 [background:linear-gradient(to_top,#063176e6_0%,transparent_45%)]"></div>
      <button data-video-play type="button" aria-label="Reproducir el video: ${esc(titulo)}" class="group absolute inset-0 flex items-end p-4 text-left text-white">${verVideo(texto)}</button>
      <button data-video-share="${esc(enlaceParaCompartir(source))}" data-titulo="${esc(titulo)}" type="button" aria-label="Compartir el video: ${esc(titulo)}" class="${COMPARTIR} ${compartirArriba ? "top-3" : "bottom-3"}">${iconSvg("share", 22)}</button>
      ${videoError(source)}`;

/** Bloque de un video con su título, su texto y su portada; `i` numera su título para la sección y `nivel` es el de ese título. */
export function videoSection(v: AboutCarlosPageView["videos"][number], i: number, nivel: 1 | 2 = 2) {
  const source = videoSource(v.url);
  if (!source) return "";
  return `
<section data-public-video aria-labelledby="video-titulo-${i + 1}" class="mt-9 first:mt-0 max-tablet:mt-8${v.vertical ? " grid grid-cols-[300px_minmax(0,1fr)] items-center gap-x-10 max-tablet:grid-cols-1" : ""}">
  <div${v.vertical ? ' class="col-start-2 row-start-1 max-tablet:col-start-1"' : ""}>
    <h${nivel} id="video-titulo-${i + 1}" class="mb-3 text-[2rem]">${esc(v.title)}</h${nivel}>
    ${v.description ? `<p class="mt-0 mb-4 max-w-[420px] text-[1rem] leading-[1.7]">${escLines(v.description)}</p>` : ""}
  </div>
  <div data-video-preview data-embed="${esc(source.embed)}" data-provider="${source.provider}" class="min-w-0 ${v.vertical ? "col-start-1 row-start-1 max-w-[300px] max-tablet:row-start-2" : "max-w-[650px]"}">
    <div data-video-stage class="relative overflow-hidden rounded-[12px] bg-primary ${v.vertical ? "aspect-[9/16]" : "aspect-video"}">${portadaReproducible(source, v.title, `Ver video · ${PROVIDER_NAMES[source.provider]}`, v.cover, v.vertical ? "300px" : "(max-width: 760px) calc(100vw - 40px), 650px")}
    </div>
  </div>
</section>`;
}

type VideoEnTarjeta = { title: string; url: string; vertical: boolean; cover: ImageView; medium?: string | null };

/** Tarjeta que reproduce el video dentro de ella, con su portada, su medio (si lo tiene) y su título; `marco` es la proporción de la tarjeta. */
export function tarjetaVideo(v: VideoEnTarjeta, marco: "16:9" | "9:16", sizes: string, clase = "") {
  const source = videoSource(v.url);
  if (!source) return "";
  const horizontal = marco === "16:9";
  // El reproductor de TikTok y de los reels no cabe en 16:9: la portada se ve completa sobre el azul y, al reproducir, la caja pasa a 9:16.
  const fondo = horizontal
    ? (v.vertical ? "grid aspect-video place-items-center bg-primary group-data-[reproduciendo]:aspect-auto" : "")
    : (v.vertical ? "" : "grid aspect-[9/16] place-items-center bg-primary");
  const caja = horizontal
    ? (v.vertical ? "h-full aspect-[9/16] group-data-[reproduciendo]:h-auto group-data-[reproduciendo]:w-full group-data-[reproduciendo]:max-w-[300px]" : "aspect-video")
    : (v.vertical ? "aspect-[9/16]" : "w-full aspect-video");
  const angosto = horizontal && v.vertical;
  const texto = angosto ? "" : horizontal ? `Ver video · ${PROVIDER_NAMES[source.provider]}` : "Ver video";
  return `<article data-video-preview data-embed="${esc(source.embed)}" data-provider="${source.provider}" class="group overflow-hidden rounded-[10px] border border-base-300 bg-base-100 [box-shadow:0_6px_0_#06317614] ${clase}">
      <div class="${fondo}">
        <div data-video-stage class="relative overflow-hidden bg-primary ${caja}">${portadaReproducible(source, v.title, texto, v.cover, sizes, angosto)}
        </div>
      </div>
      <div class="p-4">
        ${v.medium ? `<span class="pildora bg-accent text-primary">${esc(v.medium)}</span>` : ""}
        <h3 class="${v.medium ? "mt-2" : "mt-0"} mb-0 font-sans text-[1rem] leading-snug font-bold">${esc(v.title)}</h3>
      </div>
    </article>`;
}

/** Entrevistas en tarjetas con su portada, su medio y su título; cada una se reproduce dentro de su tarjeta. */
export function mediaInterviewsSection(videos: AboutCarlosPageView["videos"]) {
  const cards = videos.map((v) => tarjetaVideo(v, "16:9", v.vertical ? "300px" : "(max-width: 760px) calc(100vw - 40px), 420px")).filter(Boolean);
  if (!cards.length) return "";
  return `
<section aria-labelledby="entrevistas-titulo" class="mt-9 max-tablet:mt-8">
  <h2 id="entrevistas-titulo" class="m-0 text-[2rem]">Entrevistas</h2>
  <span aria-hidden="true" class="short-line mt-3 block bg-accent"></span>
  <p class="mt-4 mb-0 max-w-[560px] text-[1rem] leading-[1.7]">Lo que Carlos ha contado en los medios sobre San Lorenzo.</p>
  <div class="mt-6 grid grid-cols-2 items-start gap-[18px] max-tablet:grid-cols-1">${cards.join("")}</div>
</section>`;
}

/** Aviso sobre la portada cuando el reproductor no carga, con «Reintentar» y el enlace a su plataforma. */
export const videoError = (source: VideoSource) => `
      <div data-video-error hidden class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-primary px-5 text-center text-white">
        ${iconSvg("alert", 28)}
        <strong class="text-base">El video no está disponible.</strong>
        <button data-video-retry type="button" class="min-h-11 rounded-control border border-white px-4 text-sm font-bold">Reintentar</button>
        <a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Ver en ${PROVIDER_NAMES[source.provider]}</a>
      </div>`;
