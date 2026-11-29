import { mostrarCarga } from "../../../lib/comun/animaciones";
import { marcarVacios } from "../../../lib/comun/campos";
import { showStatus } from "../../../lib/cuenta/auth/page";
import type { Profile } from "../../../lib/data/auth-repository";
import { adminApi, type Draft, type Photo } from "../../../lib/data/http/admin-api";
import { esc } from "../../../lib/comun/html";
import { iconSvg } from "../../../lib/comun/iconos";
import { AVISO_GUARDANDO, bloquearMientras } from "../../../lib/comun/cambios";
import { ACEPTA_FOTOS, FORMATOS_FOTO, MAX_MB_FOTO } from "../../../../../backend/src/contracts/media";
import { LARGOS } from "../../../../../backend/src/contracts/limites";
import { GHOST } from "../../../lib/cuenta/panel/campos";
import { TARJETA_CUENTA } from "../../../lib/cuenta/tarjeta";
import { pedirAvisos } from "../../../lib/comun/avisos";
import { BORRADOR_GUARDADO, notificar, type Notificacion } from "../../../lib/comun/notificacion";

export { ACEPTA_FOTOS, esc, FORMATOS_FOTO, iconSvg, LARGOS, MAX_MB_FOTO };
export { ayudaEnLinea, BOTON, enlazarLista, field, filtro, GHOST, GRUPO, LEYENDA, PESTANA, PESTANA_NORMAL, PRINCIPAL, selector, HINT, ICON_BUTTON, ICON_DANGER, DANGER, LABEL, moveButtons, selectField, subirBajar, TEXTO_ETIQUETA, thumb, tituloConAyuda, upload } from "../../../lib/cuenta/panel/campos";

export const DRAFT_PILL = "pildora border border-secondary/60 bg-warning-soft text-warning-ink";
/** Pastilla «Borrador sin publicar» encima del formulario; `margen` cambia su separación. */
export const avisoBorrador = (pendiente: boolean, margen = "-mt-2 mb-5") =>
  pendiente ? `<p class="${margen}"><span class="${DRAFT_PILL}">Borrador sin publicar</span></p>` : "";
export const fechaHora = new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" });

// Sin el permiso de publicar no se conoce lo pendiente: el botón queda siempre activo.
const nothingToPreview = () => can("contenido.publicar") && !state.pending.length;

/** El panel (index.ts) abre `ruta` en la pestaña de vista previa al pulsarlo. */
export const previewButton = (ruta: string) =>
  `<button type="button" class="${GHOST} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent" data-vista-previa="${esc(ruta)}" ${nothingToPreview() ? "disabled" : ""}>${iconSvg("eye", 18)} Vista previa del borrador</button>`;

/** «Vista previa del borrador» de `ruta` y «Guardar borrador», en el orden del pie de cada formulario. */
export const botonesGuardar = (ruta: string) => `
          ${previewButton(ruta)}
          <button type="submit" class="button">Guardar borrador</button>`;

/** Pie de un formulario del panel con sus botones; `extra` añade clases al contenedor. */
export const acciones = (ruta: string, extra = "") => `
      <div class="${extra} flex flex-wrap justify-end gap-2.5 border-t border-t-base-300 pt-[18px] max-tablet:flex-col-reverse">${botonesGuardar(ruta)}
      </div>`;

/** Tarjeta blanca con borde superior amarillo, como las de cuenta. */
export const card = (title: string, inner: string, extra = "") => `
  <section class="${TARJETA_CUENTA} px-8 py-7 max-tablet:px-4 max-tablet:py-5 ${extra}">
    ${title ? `<h2 class="m-0 mb-4 text-[2rem] leading-[1.05] max-tablet:text-[1.8rem]">${esc(title)}</h2>` : ""}
    ${inner}
  </section>`;

/** Valor sin espacios a los lados de un campo del panel. */
export const value = (root: ParentNode, selector: string) =>
  (root.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)?.value ?? "").trim();


export const state = {
  profile: null as Profile | null,
  draft: null as Draft | null,
  pending: [] as { tipo: string; descripcion: string }[],
};

const status = document.querySelector<HTMLElement>("#panel-estado")!;
const publishButton = document.querySelector<HTMLButtonElement>("#panel-publicar")!;

/** Mensaje accesible bajo las pestañas; los errores de la API llegan ya en lenguaje genérico. */
export function notify(message: string, error = false) {
  showStatus(status, message, error);
  status.scrollIntoView({ block: "nearest" });
}

/** Confirma con la notificación global y quita el mensaje de debajo de las pestañas, que ya no aplica. */
export function confirmarCambio(n: Notificacion) {
  status.hidden = true;
  notificar(n);
}

/** Espera una carga sin bloquear y, si falla (por ejemplo, sin red), avisa del error en lugar de no mostrar nada. */
export const cargar = (carga: unknown, mensaje = "No se pudo cargar.") =>
  void Promise.resolve(carga).catch((error) => notify(error instanceof Error ? error.message : mensaje, true));

/** Avisa del error y marca los campos obligatorios vacíos de `raiz`. */
export function avisarVacios(raiz: ParentNode, message: string) {
  notify(message, true);
  marcarVacios(raiz);
}

/** Indica si la cuenta tiene ese permiso. */
export const can = (permission: string) => state.profile?.permisos.includes(permission) ?? false;

/** Actualiza lo pendiente de publicar y el contador del botón de la cabecera. */
export async function reloadPending() {
  if (!can("contenido.publicar")) return;
  state.pending = (await adminApi.pending()).cambios;
  syncPublishButton();
}

/** Vuelve a leer el borrador y lo pendiente de publicar. */
export const recargarBorrador = () => Promise.all([adminApi.draft().then((draft) => { state.draft = draft; }), reloadPending()]);

/** Guarda, recarga el borrador, vuelve a dibujar con `despues` y confirma que quedó como borrador. */
export async function guardarYRecargar(guardar: () => Promise<unknown>, despues: () => unknown) {
  await guardar();
  await recargarBorrador();
  await despues();
  confirmarCambio(BORRADOR_GUARDADO);
}

/** Actualiza el botón «Publicar» y los de vista previa. */
export function syncPublishButton() {
  publishButton.querySelector("span")!.textContent = state.pending.length
    ? `Publicar cambios (${state.pending.length})` : "Sin cambios por publicar";
  publishButton.disabled = !state.pending.length;
  document.querySelectorAll<HTMLButtonElement>("[data-vista-previa]").forEach((b) => { b.disabled = nothingToPreview(); });
}

/** Indica si ese cambio está pendiente de publicar. */
export const isPending = (tipo: string, descripcion: string) =>
  state.pending.some((c) => c.tipo === tipo && c.descripcion === descripcion);

/** Ejecuta la acción con el botón bloqueado y el error como aviso; con `carga`, el loader cubre las secciones. Devuelve si la ejecutó. */
export async function busy(button: HTMLButtonElement | null, action: () => Promise<void>, carga?: string) {
  const run = async () => {
    const terminarCarga = carga ? mostrarCarga(document.querySelector<HTMLElement>("#panel-secciones")!, carga) : () => {};
    try {
      await action();
      // Guardar o cambiar un estado puede resolver un aviso: la campana se pone al día.
      pedirAvisos();
    } catch (error) {
      notify(error instanceof Error ? error.message : "No se pudo completar la acción.", true);
    } finally {
      terminarCarga();
    }
  };
  if (button) return bloquearMientras(button, run);
  await run();
  return true;
}

let subiendo = false;
/** Sube las fotos de `campo` una a una (una sola subida a la vez en el panel); `alSubir` devuelve false para detenerse. Devuelve si subieron todas. */
export async function subirFotos(campo: HTMLInputElement, archivos: File[], alSubir: (foto: Photo) => boolean | void) {
  if (subiendo) {
    notify("Espera a que termine la subida en curso.", true);
    return false;
  }
  subiendo = true;
  let todas = false;
  try {
    // Ocupa el bloqueo del envío de su formulario: guardar a mitad de la subida dejaría fuera la foto nueva.
    const empezo = await busy(campo.form?.querySelector<HTMLButtonElement>("button[type=submit]") ?? null, async () => {
      for (const [i, archivo] of archivos.entries()) {
        notify(archivos.length > 1 ? `Subiendo foto ${i + 1} de ${archivos.length}…` : "Subiendo la foto…");
        if (alSubir(await adminApi.upload(archivo)) === false) return;
      }
      todas = true;
    }, "Subiendo…");
    if (!empezo) {
      // Sin vaciarlo, elegir el mismo archivo otra vez no dispara `change`.
      campo.value = "";
      notify(AVISO_GUARDANDO, true);
    }
  } finally {
    subiendo = false;
  }
  return todas;
}

/** Ejecuta la subida de un video con el envío de su formulario bloqueado y el loader, como `subirFotos`. */
export async function subirVideo(campo: HTMLInputElement, accion: () => Promise<void>) {
  const empezo = await busy(campo.form?.querySelector<HTMLButtonElement>("button[type=submit]") ?? null, async () => {
    notify("Subiendo el video…");
    await accion();
    notify("Video subido. Completa los datos y guarda el borrador.");
  }, "Subiendo el video…");
  if (empezo === false) notify(AVISO_GUARDANDO, true);
}
