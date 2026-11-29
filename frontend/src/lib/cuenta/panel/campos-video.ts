import { ACEPTA_VIDEO, AVISO_VIDEO_GRANDE, MAX_BYTES_VIDEO, MAX_MB_VIDEO } from "../../../../../backend/src/contracts/media";
import { codigoVideoSubido, paginaVideoSubido, VIDEO_URL_MAX } from "../../../../../backend/src/contracts/video";
import { avisoNoInsertable, videoLinkProblem, videoSource, type VideoSource } from "../../acerca-de-nosotros/acerca-de-carlos/reproductor";
import { esc } from "../../comun/html";
import { iconSvg } from "../../comun/iconos";
import { adminApi, type Photo } from "../../data/http/admin-api";
import { field, FILA_BOTONES, GHOST, GRUPO, HINT, ICON_DANGER, LEYENDA, TEXTO_ETIQUETA, thumb, tituloConAyuda, upload } from "./campos";

export const PROVIDERS = { youtube: "YouTube", facebook: "Facebook", tiktok: "TikTok", vimeo: "Vimeo", mp4: "Archivo MP4" };
const RADIO = "flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-base-300 px-3 text-[0.82rem] font-bold has-checked:border-primary has-checked:bg-primary-soft focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-neutral";

/** Opciones de radio como botones, con la marca dibujada antes de cada texto. */
export const radios = (name: string, options: [string, string, string][], checked: string) => options.map(([val, label, mark]) => `
  <label class="${RADIO}"><input type="radio" name="${name}" value="${val}" ${val === checked ? "checked" : ""} class="sr-only" />${mark}${label}</label>`).join("");

/** Botón para subir un MP4 en lugar de pegar el enlace del video `n`. */
export const botonVideoMp4 = (n: number | "nuevo") => upload(`video-archivo-${n}`, "Subir video MP4", false, ACEPTA_VIDEO);

/** Campo del enlace del video `n`, con el botón para subir un MP4, su estado y la nota de TikTok. */
export const campoEnlace = (n: number, valor: string) => `<div>
          ${field({ id: `video-enlace-${n}`, label: "Enlace del video", value: valor, max: VIDEO_URL_MAX, hint: `O sube un video MP4 de hasta ${MAX_MB_VIDEO} MB.`, ayuda: `Pega el enlace de Facebook, TikTok, YouTube o Vimeo tal como aparece en la barra del navegador al abrir el video, o sube un video MP4 de hasta ${MAX_MB_VIDEO} MB.`, required: true })}
          <div class="mt-2.5">${botonVideoMp4(n)}</div>
          <p id="video-detectado-${n}" role="status" class="m-0 mt-2 flex min-h-7 items-center gap-2 text-[0.85rem] font-bold"></p>
          <p id="video-nota-${n}" class="${HINT}" hidden>Si usa música con derechos, en el sitio puede verse sin sonido.</p>
        </div>`;

/** Formato horizontal o vertical del video `n`. */
export const campoFormato = (n: number, vertical: boolean) => `<fieldset class="${GRUPO}">
          <legend class="${LEYENDA}">Formato</legend>
          <div class="flex flex-wrap gap-3">${radios(`video-formato-${n}`, [
            ["horizontal", "Horizontal", '<span aria-hidden="true" class="h-3 w-5 rounded-[2px] border-2 border-current"></span>'],
            ["vertical", "Vertical", '<span aria-hidden="true" class="h-5 w-3 rounded-[2px] border-2 border-current"></span>'],
          ], vertical ? "vertical" : "horizontal")}</div>
          <p class="${HINT}">Los reels y los videos de TikTok son verticales.</p>
        </fieldset>`;

/** Portada del video `n`: quitarla, cambiarla o usar la de su plataforma; `miniatura` la muestra junto a los botones. */
export function campoPortada(n: number, portada: Photo | null, miniatura = true) {
  const quitar = `<button type="button" data-video-cover-remove="${n}" class="${ICON_DANGER}" aria-label="Quitar la portada del video ${n + 1}">${iconSvg("trash", 18)}</button>`;
  const cover = portada
    ? `${miniatura ? `<img src="${esc(thumb(portada))}" alt="" class="h-20 w-14 rounded-control object-cover" />` : ""}${quitar}${upload(`video-portada-${n}`, "Cambiar portada")}`
    : upload(`video-portada-${n}`, "Subir portada");
  const medidas = "1080 × 1920 px si el video es vertical y 1280 × 720 px si es horizontal.";
  const ayuda = `Es la imagen que se ve antes de reproducir. Al pegar el enlace se usa la del video si su plataforma la ofrece; si no, una imagen de la campaña. Puedes subir otra: ${medidas}`;
  return `<div>${tituloConAyuda(`<span class="${TEXTO_ETIQUETA}">Portada</span>`, `video-portada-ayuda-${n}`, "Portada", ayuda)}<div class="${FILA_BOTONES}">${cover}<button type="button" data-video-cover-auto="${n}" class="${GHOST}" hidden>${iconSvg("image", 17)} Usar la imagen del video</button></div>
          <p class="${HINT}">${medidas}</p></div>`;
}

/** Marca el video `i` con el aviso de la plataforma que no deja mostrarlo; cambiar el enlace lo quita. */
export function marcarNoInsertable(root: ParentNode, i: number, mensaje: string) {
  const input = root.querySelector<HTMLInputElement>(`#video-enlace-${i}`), status = root.querySelector<HTMLElement>(`#video-detectado-${i}`);
  if (!status) return;
  status.textContent = mensaje;
  status.classList.add("text-error");
  input?.removeAttribute("data-valido");
  input?.setAttribute("aria-invalid", "true");
}

/** Si `error` es el rechazo de la API a un video que su plataforma no deja mostrar («Video 2: …»), su posición en `enlaces` y el aviso. */
export function videoRechazado(error: unknown, enlaces: string[]) {
  const [, numero, texto] = (error instanceof Error && error.message.match(/^Video (\d+): (.+)$/)) || [];
  const i = Number(numero) - 1;
  const source = texto && enlaces[i] ? videoSource(enlaces[i]) : null;
  return source && (["bloqueado", "no-existe"] as const).some((m) => avisoNoInsertable(source.provider, m) === texto) ? { i, texto } : null;
}

/** Página del sitio para compartir un MP4 subido; null si el video está en otra plataforma. */
export function enlaceCompartir(enlace: string) {
  const ruta = paginaVideoSubido(enlace);
  return ruta && `${location.origin}${ruta}`;
}

/** Si se puede poner de portada una imagen del propio video: la de su plataforma o un fotograma del MP4 subido. */
export const portadaAutomatica = (source: VideoSource) => source.provider !== "mp4" || Boolean(codigoVideoSubido(source.url));

const AVISO_NO_REPRODUCIBLE = "Este video no se puede reproducir en el navegador. Expórtalo en MP4 (H.264) y vuelve a subirlo.";

/** Fotograma JPEG del primer segundo del video y si es vertical; falla si el navegador no puede reproducirlo. */
export function fotogramaDe(src: string) {
  const video = Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "auto", src });
  return new Promise<{ foto: Blob; vertical: boolean }>((resolve, reject) => {
    const fallo = () => reject(new Error(AVISO_NO_REPRODUCIBLE));
    video.addEventListener("error", fallo, { once: true });
    video.addEventListener("loadeddata", () => { video.currentTime = Math.min(1, video.duration / 10 || 0); }, { once: true });
    video.addEventListener("seeked", () => {
      const lienzo = Object.assign(document.createElement("canvas"), { width: video.videoWidth, height: video.videoHeight });
      if (!lienzo.width || !lienzo.height) return fallo();
      lienzo.getContext("2d")!.drawImage(video, 0, 0);
      lienzo.toBlob((foto) => (foto ? resolve({ foto, vertical: lienzo.height > lienzo.width }) : fallo()), "image/jpeg", 0.9);
    }, { once: true });
  }).finally(() => video.removeAttribute("src"));
}

/** Imagen del video para su portada: un fotograma si es un MP4 subido o, si no, la que ofrece su plataforma. */
export async function portadaDelVideo(enlace: string) {
  if (!codigoVideoSubido(enlace)) return adminApi.videoCover(enlace);
  const { foto } = await fotogramaDe(enlace);
  return adminApi.upload(new File([foto], "portada.jpg", { type: "image/jpeg" }));
}

/** Al elegir un MP4 para el video `n`, lo sube y pone su enlace como si se hubiera pegado; `ejecutar` bloquea y muestra la carga de cada pantalla. */
export function subirVideoMp4(root: ParentNode, n: number | "nuevo", ejecutar: (campo: HTMLInputElement, accion: () => Promise<void>) => Promise<unknown>, alSubir?: () => void) {
  const campo = root.querySelector<HTMLInputElement>(`#video-archivo-${n}`);
  campo?.addEventListener("change", () => {
    const archivo = campo.files?.[0];
    campo.value = "";
    if (!archivo) return;
    void ejecutar(campo, async () => {
      if (archivo.size > MAX_BYTES_VIDEO) throw new Error(AVISO_VIDEO_GRANDE);
      const local = URL.createObjectURL(archivo);
      const { foto, vertical } = await fotogramaDe(local).finally(() => URL.revokeObjectURL(local));
      const { enlace } = await adminApi.uploadVideo(archivo, foto);
      const input = root.querySelector<HTMLInputElement>(`#video-enlace-${n}`);
      if (!input) return;
      input.value = enlace;
      input.dataset.vertical = String(vertical);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      alSubir?.();
    });
  });
}

/** Muestra si el enlace del video `n` es válido o por qué no, y devuelve su plataforma; con `ajustar`, marca su formato. */
export function comprobarEnlace(root: ParentNode, n: number | "nuevo", ajustar: boolean) {
  const input = root.querySelector<HTMLInputElement>(`#video-enlace-${n}`)!;
  const status = root.querySelector<HTMLElement>(`#video-detectado-${n}`)!;
  const text = input.value.trim();
  const source = text ? videoSource(text) : null;
  const compartir = enlaceCompartir(text);
  if (source && compartir && input.dataset.vertical) source.vertical = input.dataset.vertical === "true";
  const marca = `<span aria-hidden="true" class="grid size-7 shrink-0 place-items-center rounded-full bg-success text-white">${iconSvg("check", 17)}</span>`;
  if (source && compartir) status.innerHTML = `${marca}<span class="min-w-0 text-success">Video subido · Para compartir, después de publicar: <a href="${esc(compartir)}" target="_blank" rel="noopener" class="break-all underline underline-offset-4">${esc(compartir)}</a></span>`;
  else if (source) status.innerHTML = `${marca}<span class="text-success">Enlace válido · ${PROVIDERS[source.provider]}</span>`;
  else status.textContent = text ? videoLinkProblem(text) : "";
  status.classList.toggle("text-error", Boolean(text) && !source);
  input.setAttribute("aria-invalid", String(Boolean(text) && !source));
  input.toggleAttribute("data-valido", Boolean(source));
  const nota = root.querySelector<HTMLElement>(`#video-nota-${n}`);
  if (nota) nota.hidden = source?.provider !== "tiktok";
  if (source && ajustar) root.querySelectorAll<HTMLInputElement>(`[name="video-formato-${n}"]`).forEach((r) => { r.checked = (r.value === "vertical") === source.vertical; });
  const auto = root.querySelector<HTMLElement>(`[data-video-cover-auto="${n}"]`);
  if (auto) auto.hidden = !source || !portadaAutomatica(source);
  return source;
}
