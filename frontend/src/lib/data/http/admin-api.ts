import type { Puesto } from '../../../../../backend/src/contracts/equipo';
import type { Carrusel, Original } from '../../../../../backend/src/contracts/inicio';
import type { Aviso } from '../../../../../backend/src/contracts/avisos';
import type { ApiAboutCarlosPage } from '../acerca-de-carlos';
import type { AboutCarlosSlug, ParticipationState, SentAlert, SentSuggestion, UploadedPicture } from '../types';
import { sessionRequest as call } from './api-client';
import { MAX_PIXELES, avisoMegapixeles } from '../../../../../backend/src/contracts/media';
import { medidasArchivo } from '../../comun/foto-local';

export type { AboutCarlosSlug };
export interface Photo extends UploadedPicture { idMedio: number }
export interface DraftProposal { slug: string; nombre: string; categoria: string; introduccion: string; kpis: { etiqueta: string; valor: string }[] }
export interface DraftBiographyItem { anios: string; titulo: string; texto: string; foto: Photo | null; alt: string | null }
export interface DraftWork {
  slug: string; nota: string; actualizadoEn: string;
  hitos: { nombre: string; completado: boolean }[];
  fotos: DraftWorkEvidence[];
}
export type DraftWorkEvidence = (Photo & { pie: string }) | { video: { enlace: string; vertical: boolean; portada: Photo | null }; pie: string };
export type WorkEvidenceBody = { idMedio: number; pie: string } | { video: { enlace: string; vertical: boolean; idPortada: number | null }; pie: string };
/** Pregunta frecuente del chat; `enlaceRuta` es una página del propio sitio. */
export interface ChatAnswer {
  pregunta: string; palabrasClave: string; respuesta: string;
  enlaceTexto: string | null; enlaceRuta: string | null; destacada: boolean;
}
export type DraftAboutCarlosPage = ApiAboutCarlosPage<Photo>;
export interface AboutCarlosPageBody {
  videos: (Omit<DraftAboutCarlosPage['videos'][number], 'portada'> & { idPortada: number | null })[];
  entrevista: DraftAboutCarlosPage['entrevista'];
  galeria: { idMedio: number; alt: string; pie: string }[];
}
export interface DraftMyTeam {
  equipo: { puesto: Puesto; nombre: string; presentacion: string; trayectoria: string[]; foto: Photo | null }[];
  parroquias: { slug: string; texto: string; fotos: { foto: Photo; alt: string }[] }[];
}
export type DraftHomeImage = { original: Original } | { foto: Photo };
export type HomeImageBody = { original: Original } | { idMedio: number };
export interface DraftHomeCarousels {
  principal: { banners: { imagen: DraftHomeImage; celular: Photo | null; alt: string }[]; retrato: { imagen: DraftHomeImage; alt: string }; enlace: string };
  piezas: { piezas: DraftHomePiece[] };
  equipo: { fotos: { foto: Photo; alt: string }[] };
  videos: { videos: DraftHomeVideo[] };
}
export type DraftHomeVideo = { titulo: string; enlace: string; vertical: boolean; portada: Photo | null };
export type DraftHomePiece = { imagen: DraftHomeImage; alt: string } | { video: DraftHomeVideo };
export type TeamMemberBody = Omit<DraftMyTeam['equipo'][number], 'foto'> & { idMedio: number | null };
interface HomeTeamBody { fotos: { idMedio: number; alt: string }[] }
interface HomeMainBody {
  banners: { imagen: HomeImageBody; celular: number | null; alt: string }[];
  retrato: { imagen: HomeImageBody; alt: string };
  enlace: string;
}
export type HomeVideoBody = Omit<DraftHomeVideo, 'portada'> & { idPortada: number | null };
interface HomePiecesBody { piezas: ({ imagen: HomeImageBody; alt: string } | { video: HomeVideoBody })[] }
/**
 * Versión de cada parte del borrador al cargarlo. Se envía al guardar: si otra persona guardó
 * antes, la API responde 409 y no se pisa su cambio. Un texto nunca cambiado no tiene versión.
 */
interface DraftVersions {
  textos: Record<string, string>;
  propuestas: Record<string, string>;
  biografia: string;
  obras: Record<string, string>;
  chat: string;
  acercaDeCarlos: Record<AboutCarlosSlug, string>;
  miEquipo: Record<string, string>;
  inicio: Partial<Record<Carrusel, string>>;
}
/** Borrador vivo del contenido; misma forma que se congela al publicar, más sus versiones. */
export interface Draft {
  textos: Record<string, string>;
  originales: Record<string, string>;
  propuestas: DraftProposal[];
  biografia: DraftBiographyItem[];
  obras: DraftWork[];
  chat: ChatAnswer[];
  acercaDeCarlos: Record<AboutCarlosSlug, DraftAboutCarlosPage>;
  miEquipo: DraftMyTeam;
  inicio: DraftHomeCarousels;
  versiones: DraftVersions;
}
type Saved = { version: string | null };
export type PreviewState = 'en_cola' | 'compilando' | 'lista' | 'fallida';
export interface Page { total: number; pagina: number; porPagina: number }
export interface AdminUser {
  id: number; correo: string; nombresCompletos: string | null; rol: string; estado: 'activo' | 'bloqueado';
  rolesAsignables: string[]; puedeCambiarEstado: boolean; motivoBloqueo: string | null;
}
export type ReviewedAlert = SentAlert & { autor: string | null; correo: string; publica: boolean; anonima: boolean };
export type ReviewedSuggestion = SentSuggestion & { autor: string | null; correo: string; anonima: boolean };
export type ParticipationVisibility = { publica?: boolean; anonima: boolean };
export type ParticipationKind = 'alertas' | 'sugerencias';
export interface ParticipationPage<T> extends Omit<Page, 'total'> {
  items: T[];
  conteo: Record<ParticipationKind, Record<ParticipationState, number>>;
}
export type { ParticipationState };
export interface Publication {
  id: number; estado: 'en_cola' | 'publicando' | 'publicada' | 'fallida';
  creadoEn: string; iniciadoEn: string | null; terminadoEn: string | null; autor: string | null; detalle: string | null;
}

export const PREVIEW_EXIT = '/api/vista-previa/salir';

/** Llamadas del panel y del modo edición. La autorización real la decide el backend. */
export const adminApi = {
  draft: () => call<Draft>('/api/admin/contenido'),
  saveText: (clave: string, valor: string | null, version: string | null) =>
    call<Saved>(`/api/admin/contenido/textos/${encodeURIComponent(clave)}`, 'PUT', { valor, version }),
  saveProposal: (slug: string, body: Omit<DraftProposal, 'slug'>, version: string) =>
    call<Saved>(`/api/admin/contenido/propuestas/${slug}`, 'PUT', { ...body, version }),
  saveBiography: (hitos: { anios: string; titulo: string; texto: string; idMedio: number | null; alt: string | null }[], version: string) =>
    call<Saved>('/api/admin/contenido/biografia', 'PUT', { hitos, version }),
  saveWork: (slug: string, body: { nota: string; hitos: DraftWork['hitos']; fotos: WorkEvidenceBody[] }, version: string) =>
    call<Saved>(`/api/admin/contenido/obras/${slug}`, 'PUT', { ...body, version }),
  /** Rechaza antes de enviar una foto de más de `MAX_PIXELES`, como hará el backend. */
  upload: async (file: File) => {
    const medidas = await medidasArchivo(file);
    if (medidas && medidas.ancho * medidas.alto > MAX_PIXELES) throw new Error(avisoMegapixeles(medidas.ancho * medidas.alto));
    const form = new FormData();
    form.append('foto', file);
    return call<Photo>('/api/admin/medios', 'POST', form);
  },
  uploadVideo: (video: File, fotograma: Blob) => {
    const form = new FormData();
    form.append('video', video);
    form.append('fotograma', fotograma, 'fotograma.jpg');
    return call<{ enlace: string }>('/api/admin/medios/video', 'POST', form);
  },
  videoCover: (enlace: string) => call<Photo>('/api/admin/medios/portada-video', 'POST', { enlace }),
  saveAboutCarlosPage: (slug: AboutCarlosSlug, body: AboutCarlosPageBody, version: string) =>
    call<Saved>(`/api/admin/contenido/acerca-de-carlos/${slug}`, 'PUT', { ...body, version }),
  saveTeam: (personas: TeamMemberBody[], version: string | null) =>
    call<Saved>('/api/admin/contenido/mi-equipo/equipo', 'PUT', { personas, version }),
  saveParish: (slug: string, body: { texto: string; fotos: { idMedio: number; alt: string }[] }, version: string | null) =>
    call<Saved>(`/api/admin/contenido/mi-equipo/parroquias/${slug}`, 'PUT', { ...body, version }),
  saveHomeMain: (body: HomeMainBody, version: string | null) => call<Saved>('/api/admin/contenido/inicio/principal', 'PUT', { ...body, version }),
  saveHomePieces: (body: HomePiecesBody, version: string | null) => call<Saved>('/api/admin/contenido/inicio/piezas', 'PUT', { ...body, version }),
  saveHomeTeam: (body: HomeTeamBody, version: string | null) => call<Saved>('/api/admin/contenido/inicio/equipo', 'PUT', { ...body, version }),
  saveHomeVideos: (body: { videos: HomeVideoBody[] }, version: string | null) => call<Saved>('/api/admin/contenido/inicio/videos', 'PUT', { ...body, version }),
  saveChat: (respuestas: ChatAnswer[], version: string) => call<Saved>('/api/admin/contenido/chat', 'PUT', { respuestas, version }),
  unanswered: () => call<{ preguntas: { clave: string; ejemplo: string; veces: number; ultimaVez: string }[] }>('/api/admin/chat/sin-respuesta'),
  discardUnanswered: (clave: string) => call(`/api/admin/chat/sin-respuesta/${encodeURIComponent(clave)}`, 'DELETE'),
  participation: <T>(tipo: ParticipationKind, pagina: number, estado?: ParticipationState) =>
    call<ParticipationPage<T>>(`/api/admin/participacion/${tipo}?${new URLSearchParams({ pagina: String(pagina), ...(estado ? { estado } : {}) })}`),
  // Se envía el estado que se veía: si otra persona lo cambió mientras tanto, la API responde 409.
  changeParticipationState: (tipo: ParticipationKind, id: number, estado: ParticipationState, estadoAnterior: ParticipationState) =>
    call<{ estado: ParticipationState }>(`/api/admin/participacion/${tipo}/${id}/estado`, 'PATCH', { estado, estadoAnterior }),
  changeParticipationVisibility: (tipo: ParticipationKind, id: number, nueva: ParticipationVisibility, anterior: ParticipationVisibility) =>
    call<ParticipationVisibility>(`/api/admin/participacion/${tipo}/${id}/visibilidad`, 'PATCH', { ...nueva, anterior }),
  deleteParticipation: (tipo: ParticipationKind, id: number, confirmacion: string) =>
    call(`/api/admin/participacion/${tipo}/${id}`, 'DELETE', { confirmacion }),
  /** Idempotente: con el mismo borrador devuelve la vista previa ya pedida o lista. */
  requestPreview: () => call<{ estado: PreviewState }>('/api/admin/vista-previa', 'POST'),
  previewState: () => call<{ estado: PreviewState | null }>('/api/admin/vista-previa'),
  enterPreview: () => call<object>('/api/admin/vista-previa/entrar', 'POST'),
  // Sin seguir la redirección: la pestaña la sigue después con `location.assign`.
  leavePreview: () => fetch(PREVIEW_EXIT, { redirect: 'manual', credentials: 'same-origin' }).catch(() => {}),
  pending: () => call<{ cambios: { tipo: string; descripcion: string }[] }>('/api/admin/publicaciones/pendientes'),
  /** Idempotente: si lo mismo ya está en cola o compilándose, devuelve esa publicación. */
  publish: (confirmacion: string) => call<{ id: number; estado: Publication['estado'] }>('/api/admin/publicaciones', 'POST', { confirmacion }),
  publications: (pagina: number) => call<Page & { publicaciones: Publication[] }>(`/api/admin/publicaciones?pagina=${pagina}`),
  avisos: () => call<{ avisos: Aviso[] }>('/api/admin/avisos'),
  users: (filtros: { q?: string; rol?: string; estado?: string; pagina: number }) => {
    const query = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => [k, String(v)]));
    return call<Page & { usuarios: AdminUser[] }>(`/api/admin/usuarios?${query}`);
  },
  /** Envía el rol que se veía (409 si otro admin lo cambió) y la contraseña o el código de quien hace el cambio. */
  changeRole: (id: number, rol: string, rolAnterior: string, confirmacion: string) =>
    call(`/api/admin/usuarios/${id}/rol`, 'PATCH', { rol, rolAnterior, confirmacion }),
  changeState: (id: number, estado: 'activo' | 'bloqueado', estadoAnterior: 'activo' | 'bloqueado', confirmacion: string) =>
    call(`/api/admin/usuarios/${id}/estado`, 'PATCH', { estado, estadoAnterior, confirmacion }),
  sendConfirmationCode: () => call('/api/admin/confirmacion/codigo', 'POST'),
};
