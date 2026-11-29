import initial from '../../../../backend/database/contenido-inicial.json';
import type { Original } from '../../../../backend/src/contracts/inicio';
import { PUESTOS } from '../../../../backend/src/contracts/equipo';
import { PARROQUIAS } from '../../../../backend/src/contracts/parroquias';
import type { ContentRepository } from './content-repository';
import { citizenIcons, proposalIcons, proposalModels, proposalSites } from '../comun/presentacion';
import { type ApiAboutCarlosPage, toAboutCarlosPage } from './acerca-de-carlos';
import { parrafos } from '../comun/html';
import type { BiographyMilestone, AboutCarlosPage, AboutCarlosSlug, HomeCarousels, HomeImage, HomeVideo, MyTeam, Proposal, UploadedPicture, WorkProgress } from './types';

type ApiHomeImage = { original: Original } | { foto: UploadedPicture };
type ApiHomeVideo = { titulo: string; enlace: string; vertical: boolean; portada: UploadedPicture | null };
interface ApiHomeCarousels {
  principal: { banners: { imagen: ApiHomeImage; celular: UploadedPicture | null; alt: string }[]; retrato: { imagen: ApiHomeImage; alt: string }; enlace?: string };
  piezas: { piezas: ({ imagen: ApiHomeImage; alt: string } | { video: ApiHomeVideo })[] };
  equipo?: { fotos: { foto: UploadedPicture; alt: string }[] };
  videos?: { videos: ApiHomeVideo[] };
}

export interface Snapshot {
  version: 1;
  textos: Record<string, string>;
  originales?: Record<string, string>;
  propuestas: { slug: string; nombre: string; categoria: string; introduccion: string; kpis: { etiqueta: string; valor: string }[] }[];
  biografia: { anios: string; titulo: string; texto: string; alt: string | null; foto: UploadedPicture | null }[];
  obras: { slug: string; nota: string; actualizadoEn: string; hitos: { nombre: string; completado: boolean }[];
    fotos: ((UploadedPicture & { pie: string }) | { video: { enlace: string; vertical: boolean; portada: UploadedPicture | null }; pie: string })[] }[];
  chat?: { pregunta: string; destacada: boolean }[];
  acercaDeCarlos?: Record<string, ApiAboutCarlosPage>;
  miEquipo?: {
    equipo: { puesto: string; nombre: string; presentacion: string; trayectoria: string[]; foto: UploadedPicture | null }[];
    parroquias: { slug: string; texto: string; fotos: { foto: UploadedPicture; alt: string }[] }[];
  };
  inicio?: ApiHomeCarousels;
}

/** Imagen de la portada que entrega la API, en la forma que usa el sitio. */
const homeImage = (image: ApiHomeImage): HomeImage => ('foto' in image ? { photo: image.foto } : { original: image.original });
/** Video de la portada con los nombres del sitio. */
const homeVideo = (v: ApiHomeVideo): HomeVideo => ({ title: v.titulo, url: v.enlace, vertical: v.vertical, cover: v.portada });

export abstract class SnapshotRepository implements ContentRepository {
  protected abstract load(): Promise<Snapshot>;
  async getProposals(): Promise<Proposal[]> {
    return (await this.load()).propuestas.map(p => ({
      slug: p.slug, name: p.nombre, label: p.categoria, intro: p.introduccion,
      icon: proposalIcons[p.slug] ?? 'idea', model: proposalModels[p.slug], site: proposalSites[p.slug],
      kpis: p.kpis.map(k => ({ label: k.etiqueta, value: k.valor })),
    }));
  }
  async getProposal(slug: string) { return (await this.getProposals()).find(p => p.slug === slug); }
  async getCitizenLinks() {
    const { textos } = await this.load();
    return Object.entries(citizenIcons).map(([slug, icon]) => ({
      slug, icon, name: textos[`ciudadania.${slug}.nombre`], description: textos[`ciudadania.${slug}.descripcion`],
    }));
  }
  async getBiography(): Promise<BiographyMilestone[]> {
    return (await this.load()).biografia.map(h => ({
      years: h.anios, title: h.titulo, text: parrafos(h.texto),
      image: h.foto, alt: h.alt ?? h.titulo,
    }));
  }
  async getWorks(): Promise<WorkProgress[]> {
    return (await this.load()).obras.map(o => ({
      proposalSlug: o.slug, updatedAt: o.actualizadoEn.slice(0,10), note: o.nota,
      milestones: o.hitos.map(h => ({ name:h.nombre, done:h.completado })),
      evidence: o.fotos.map(f => ('video' in f
        ? { video: { url: f.video.enlace, vertical: f.video.vertical, cover: f.video.portada }, caption: f.pie }
        : { image: f, alt: f.pie, caption: f.pie })),
    }));
  }
  async getTexts() { return (await this.load()).textos; }
  async getInitialTexts() { return (await this.load()).originales ?? {}; }
  async getChatQuickReplies() { return ((await this.load()).chat ?? []).filter(c => c.destacada).map(c => c.pregunta); }
  async getAboutCarlosPage(slug: AboutCarlosSlug): Promise<AboutCarlosPage> {
    return toAboutCarlosPage((await this.load()).acercaDeCarlos?.[slug]);
  }
  async getMyTeam(): Promise<MyTeam> {
    const team = (await this.load()).miEquipo;
    return {
      // Una publicación anterior a los puestos fijos no trae `puesto`: esas personas no se muestran.
      members: (team?.equipo ?? []).flatMap(p => {
        const post = PUESTOS.find(x => x.clave === p.puesto);
        return post ? [{ name: p.nombre, post, image: p.foto, intro: p.presentacion, career: p.trayectoria }] : [];
      }),
      parishes: PARROQUIAS.map(({ slug, nombre }) => {
        const parish = team?.parroquias.find(p => p.slug === slug);
        return { slug, name: nombre, paragraphs: parrafos(parish?.texto ?? ''), photos: (parish?.fotos ?? []).map(f => ({ image: f.foto, alt: f.alt })) };
      }),
    };
  }
  async getHomeCarousels(): Promise<HomeCarousels> {
    const { principal, piezas, equipo, videos } = (await this.load()).inicio ?? (initial.inicio as ApiHomeCarousels);
    return {
      banners: principal.banners.map(b => ({ image: homeImage(b.imagen), mobile: b.celular, alt: b.alt })),
      portrait: { image: homeImage(principal.retrato.imagen), alt: principal.retrato.alt },
      link: principal.enlace ?? initial.inicio.principal.enlace,
      pieces: piezas.piezas.map(p => ('video' in p ? { video: homeVideo(p.video) } : { image: homeImage(p.imagen), alt: p.alt })),
      team: (equipo?.fotos ?? []).map(f => ({ image: f.foto, alt: f.alt })),
      videos: (videos?.videos ?? []).map(homeVideo),
    };
  }
}
