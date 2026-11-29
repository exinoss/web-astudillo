import { tiraDeTarjetas } from "../../lib/comun/tira";
import { deslizar } from "../../lib/comun/carrusel";
import { montarVisor } from "../../lib/comun/visor-fotos";
import { activarVideo } from "../../lib/acerca-de-nosotros/acerca-de-carlos/reproductor";

/** Galería con visor de fotos; en celular se ve una foto y se pasa con flechas o deslizando. */
function gallery(root: HTMLElement) {
  const mobile = root.querySelector<HTMLElement>("[data-mobile-stage]")!;
  const total = root.querySelectorAll("[data-visor-foto]").length;
  const visor = montarVisor(root, (actual, foto) => {
    mobile.replaceChildren(...foto.childNodes);
    mobile.querySelector("img")?.classList.replace("object-contain", "object-cover");
    root.querySelectorAll("[data-counter]").forEach((counter) => { counter.textContent = `${actual + 1} / ${total}`; });
    root.querySelectorAll<HTMLButtonElement>("[data-previous]").forEach((button) => { button.disabled = actual === 0; });
    root.querySelectorAll<HTMLButtonElement>("[data-next]").forEach((button) => { button.disabled = actual === total - 1; });
  });
  root.querySelector<HTMLElement>("[data-gallery-open]")!.addEventListener("click", (e) => visor.abrir(visor.actual, e.currentTarget as HTMLElement));
  root.querySelectorAll("[data-previous]").forEach((button) => button.addEventListener("click", () => visor.ir(visor.actual - 1)));
  root.querySelectorAll("[data-next]").forEach((button) => button.addEventListener("click", () => visor.ir(visor.actual + 1)));
  deslizar(mobile, (paso) => visor.ir(visor.actual + paso));
}

/** Activa tarjetas, galería y video de una página «Por qué quiero ser alcalde» o «Conoce más». */
export function initAboutCarlosPage(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-card-strip]").forEach((tira) => tiraDeTarjetas(tira));
  root.querySelectorAll<HTMLElement>("[data-gallery]").forEach(gallery);
  root.querySelectorAll<HTMLElement>("[data-video-preview]").forEach(activarVideo);
}
