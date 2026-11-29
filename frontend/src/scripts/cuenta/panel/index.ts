import { mostrarCarga } from "../../../lib/comun/animaciones";
import { desmarcarAlEscribir } from "../../../lib/comun/campos";
import { setAccountNav } from "../../../lib/cuenta/auth/navigation";
import { authRepository } from "../../../lib/data/auth";
import { ApiError } from "../../../lib/data/http/api-client";
import { alCambiarAvisos, avisosActuales, type Aviso } from "../../../lib/comun/avisos";
import { iconSvg } from "../../../lib/comun/iconos";
import { activarAyudas } from "../../../lib/cuenta/panel/ayuda";
import { renderBiography } from "./biografia";
import { abrirVideo, renderAboutCarlos } from "./acerca-de-carlos";
import { renderMyTeam } from "./mi-equipo";
import { renderChat } from "./chat";
import { abrirObra, renderWorks } from "./obras";
import { filtrarParticipacion, renderParticipation } from "./participacion";
import { renderProposals } from "./propuestas";
import { publish, renderPublications } from "./publicaciones";
import { renderTexts } from "./textos";
import { can, cargar, recargarBorrador, state } from "./ui";
import { renderUsers } from "./usuarios";
import { nombreRol } from "../../../../../backend/src/contracts/roles";

activarAyudas(document);

const TABS: Record<string, { title: string; render: (section: HTMLElement) => unknown }> = {
  propuestas: { title: "Propuestas", render: renderProposals },
  biografia: { title: "Biografía", render: renderBiography },
  obras: { title: "Obras en ejecución", render: renderWorks },
  "acerca-de-carlos": { title: "Acerca de Carlos", render: renderAboutCarlos },
  "mi-equipo": { title: "Mi equipo", render: renderMyTeam },
  textos: { title: "Textos y redes sociales", render: renderTexts },
  chat: { title: "Chat", render: renderChat },
  participacion: { title: "Participación ciudadana", render: renderParticipation },
  publicaciones: { title: "Publicaciones", render: renderPublications },
  usuarios: { title: "Usuarios", render: renderUsers },
};
desmarcarAlEscribir(document.querySelector<HTMLElement>("#panel-secciones")!);

const loading = document.querySelector<HTMLElement>("#panel-cargando")!;
const tablist = document.querySelector<HTMLElement>("#panel-pestanias")!;
const tabs = [...tablist.querySelectorAll<HTMLButtonElement>("[data-pestania]")];
const publishButton = document.querySelector<HTMLButtonElement>("#panel-publicar")!;

/** Pestañas visibles para la cuenta. */
const available = () => tabs.filter((t) => !t.hidden).map((t) => t.dataset.pestania!);

/** Muestra la pestaña pedida (o la primera disponible) y la vuelve a pintar con el borrador actual. */
function open(id: string, focus = false) {
  if (!available().includes(id)) id = available()[0];
  for (const tab of tabs) {
    const active = tab.dataset.pestania === id;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.querySelector<HTMLElement>(`#seccion-${tab.dataset.pestania}`)!.hidden = !active;
  }
  if (focus) tabs.find((t) => t.dataset.pestania === id)!.focus();
  document.querySelector("#panel-titulo")!.textContent = TABS[id].title;
  document.title = `${TABS[id].title} · Panel de administración · Carlos Astudillo`;
  if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  cargar(TABS[id].render(document.querySelector<HTMLElement>(`#seccion-${id}`)!), "No se pudo cargar la sección.");
}

/** Marca en rojo las pestañas donde hay algo publicado que no se ve bien. */
function marcarPestanias(avisos: Aviso[]) {
  const conError = new Set(avisos.filter((a) => a.tipo === "error").map((a) => a.ruta.split("#")[1]));
  for (const tab of tabs) {
    const marcada = conError.has(tab.dataset.pestania!);
    if (marcada === tab.hasAttribute("data-aviso")) continue;
    tab.toggleAttribute("data-aviso", marcada);
    tab.querySelector("[data-marca-aviso]")?.remove();
    tab.removeAttribute("aria-label");
    if (!marcada) continue;
    tab.setAttribute("aria-label", `${TABS[tab.dataset.pestania!].title}, tiene avisos`);
    tab.insertAdjacentHTML("beforeend", `<span data-marca-aviso class="ml-1.5 inline-grid align-[-3px]">${iconSvg("alert", 16)}</span>`);
  }
}

/** Prepara la sección del aviso con que se entró (`?aviso=…`) antes de abrir su pestaña. */
function prepararAviso(clave: string | null) {
  if (!clave) return;
  history.replaceState(null, "", location.pathname + location.hash);
  const [tipo, valor, numero] = clave.split(":");
  if (tipo === "video" && valor === "obra") abrirObra(numero);
  else if (tipo === "video") abrirVideo(valor, Number(numero));
  else if (tipo === "alertas" || tipo === "sugerencias") filtrarParticipacion(tipo, valor);
}

/** Conecta las pestañas al clic y al teclado. */
function bindTabs() {
  tabs.forEach((tab) => tab.addEventListener("click", () => open(tab.dataset.pestania!)));
  // Teclado del patrón de pestañas: flechas, Inicio y Fin (también se puede usar Tab y clic).
  tablist.addEventListener("keydown", (e) => {
    const ids = available();
    const index = ids.indexOf(tabs.find((t) => t.getAttribute("aria-selected") === "true")!.dataset.pestania!);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: ids.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    open(ids[(next + ids.length) % ids.length], true);
  });
  window.addEventListener("hashchange", () => open(location.hash.slice(1)));
  // Con nombre fijo, una segunda vista previa reutiliza la pestaña abierta; sin noopener, esa pestaña puede
  // cerrarse sola al salir y devolver aquí (lib/comun/vista-previa.ts).
  document.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>("[data-vista-previa]");
    if (button) window.open(`/cuenta/vista-previa/?ruta=${encodeURIComponent(button.dataset.vistaPrevia!)}`, "vista-previa");
  });
  publishButton.addEventListener("click", () => {
    open("publicaciones");
    void publish(publishButton, document.querySelector<HTMLElement>("#seccion-publicaciones")!);
  });
}

/** Carga el perfil y el borrador y abre el panel. */
async function start() {
  const done = mostrarCarga(loading, "Cargando el panel…");
  try {
    state.profile = await authRepository.getProfile();
    setAccountNav(true);
    if (!can("contenido.editar")) throw new ApiError(403, "Sin permiso");
    await recargarBorrador();
  } catch (error) {
    loading.hidden = true;
    // Sin sesión se va al acceso; cualquier otro rechazo se muestra con el mismo texto genérico.
    if (error instanceof ApiError && error.status === 401) return location.assign("/cuenta/");
    document.querySelector<HTMLElement>("#panel-sin-acceso")!.hidden = false;
    return;
  } finally {
    done();
  }
  loading.hidden = true;
  const role = document.querySelector<HTMLElement>("#panel-rol")!;
  role.textContent = nombreRol(state.profile.rol);
  role.hidden = false;
  document.querySelector("#panel-quien")!.textContent =
    `${state.profile.nombresCompletos ?? state.profile.correo} · Los cambios se guardan como borrador hasta que publicas.`;
  publishButton.hidden = !can("contenido.publicar");
  tabs.find((t) => t.dataset.pestania === "publicaciones")!.hidden = !can("contenido.publicar");
  tabs.find((t) => t.dataset.pestania === "usuarios")!.hidden = !can("usuarios.ver");
  tabs.find((t) => t.dataset.pestania === "participacion")!.hidden = !can("participacion.ver");
  tablist.hidden = false;
  bindTabs();
  const aviso = new URLSearchParams(location.search).get("aviso");
  prepararAviso(aviso);
  open(location.hash.slice(1));
  // En celular la barra de pestañas se desplaza: se lleva hasta la del aviso.
  if (aviso) tabs.find((t) => t.getAttribute("aria-selected") === "true")?.scrollIntoView({ block: "nearest", inline: "center" });
  marcarPestanias(avisosActuales());
  alCambiarAvisos(marcarPestanias);
}

void start();
