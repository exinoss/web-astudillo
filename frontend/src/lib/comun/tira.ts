import { esc } from "./html";
import { iconSvg } from "./iconos";
import { sinMovimiento } from "./movimiento";

const FLECHA = "boton-redondo bg-primary text-white disabled:opacity-40";

/** Marcado de una tira que activa `tiraDeTarjetas()`: `nombre` la describe, `que` dice qué pasan las flechas y `margen` las separa de las tarjetas. */
export const tiraHtml = (nombre: string, tarjetas: string, que: string, margen = "mt-2") => `<div data-card-scroll tabindex="0" role="region" aria-label="${esc(nombre)}" class="flex snap-x snap-mandatory items-start gap-4 overflow-x-auto pb-1 [scrollbar-color:#06317666_transparent] [scrollbar-width:thin]">
    ${tarjetas}
  </div>
  <div data-card-navigation hidden class="${margen} flex items-center justify-end gap-2">
    <button data-card-previous type="button" aria-label="Ver ${que} anteriores" class="${FLECHA}">${iconSvg("chevronLeft", 17)}</button>
    <button data-card-next type="button" aria-label="Ver ${que} siguientes" class="${FLECHA}">${iconSvg("chevronRight", 17)}</button>
  </div>`;

/** Tira de tarjetas con flechas y teclado; las flechas se ocultan si todas caben. Con `porPagina`, avanzan lo que se ve de una vez. */
export function tiraDeTarjetas(root: HTMLElement, porPagina = false) {
  const strip = root.querySelector<HTMLElement>("[data-card-scroll]")!;
  const navigation = root.querySelector<HTMLElement>("[data-card-navigation]")!;
  const previous = root.querySelector<HTMLButtonElement>("[data-card-previous]")!;
  const next = root.querySelector<HTMLButtonElement>("[data-card-next]")!;
  const update = () => {
    const maximum = strip.scrollWidth - strip.clientWidth;
    navigation.hidden = maximum < 2;
    previous.disabled = strip.scrollLeft < 2;
    next.disabled = strip.scrollLeft >= maximum - 2;
  };
  const move = (direction: number) => strip.scrollBy({
    left: direction * ((porPagina ? strip.clientWidth : strip.querySelector<HTMLElement>("article")!.offsetWidth) + 16),
    behavior: sinMovimiento() ? "instant" : "smooth",
  });
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  strip.addEventListener("scroll", update, { passive: true });
  strip.addEventListener("keydown", (event) => {
    if (event.target !== strip || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  });
  new ResizeObserver(update).observe(strip);
  update();
}
