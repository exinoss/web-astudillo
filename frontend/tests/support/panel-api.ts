import type { Page } from '@playwright/test';
import initial from '../../../backend/database/contenido-inicial.json' with { type:'json' };
import { PARROQUIAS } from '../../../backend/src/contracts/parroquias';
import type { Aviso } from '../../../backend/src/contracts/avisos';
import type { DraftWorkEvidence, WorkEvidenceBody } from '../../src/lib/data/http/admin-api';

/** Lo que el panel simulado acepta para confirmar un cambio de rol o de estado. */
export const CONTRASENIA_PANEL = 'Ab1!xyz';
export const CODIGO_PANEL = '482913';

/** Escribe la contraseña en «Confirma que eres tú» y confirma con Enter. */
export async function confirmarConContrasenia(page: Page) {
  await page.locator('#confirmar-valor').fill(CONTRASENIA_PANEL);
  await page.locator('#confirmar-valor').press('Enter');
}
const photo = (id: number) => ({ idMedio: id, nombre: `foto-${id}`, ancho: 1600, alto: 1200, anchos: [480, 960, 1600] });

export function panelData(rol: 'admin' | 'coadmin') {
  const permisos = ['contenido.editar', 'contenido.publicar', 'medios.subir', 'participacion.ver', 'participacion.gestionar',
    ...(rol === 'admin' ? ['usuarios.ver', 'usuarios.rol.cambiar', 'usuarios.estado.cambiar'] : [])];
  return {
    profile: { id: 1, correo: 'ana@example.com', nombresCompletos: 'Ana Torres', direccion: null, rol,
      tieneContrasenia: true, tieneGoogle: false, permisos },
    draft: {
      textos: { ...initial.textos, 'pie.lema': 'Por ti, San Lorenzo.' } as Record<string, string>,
      originales: initial.textos,
      propuestas: [
        { slug: 'agua-potable', nombre: 'Agua potable', categoria: 'Servicios básicos', introduccion: 'Agua segura para cada hogar.',
          kpis: [{ etiqueta: 'Cobertura meta', valor: '98%' }, { etiqueta: 'Comunidades', valor: '32' }, { etiqueta: 'Plazo', valor: '36 meses' }] },
        { slug: 'educacion', nombre: 'Educación', categoria: 'Desarrollo social', introduccion: 'Escuelas dignas.',
          kpis: [{ etiqueta: 'Estudiantes', valor: '14,500' }] },
      ],
      biografia: [
        { anios: '1985', titulo: 'Infancia en San Lorenzo', texto: 'Creció junto al mar.', foto: photo(1), alt: 'Carlos de niño' },
        { anios: '2003', titulo: 'Estudios', texto: 'Se graduó.', foto: null, alt: null },
      ],
      obras: [{
        slug: 'agua-potable', nota: 'Avance de la red principal.', actualizadoEn: '2026-09-01T00:00:00Z',
        hitos: [{ nombre: 'Estudios', completado: true }, { nombre: 'Diseño', completado: false }],
        fotos: [{ ...photo(2), pie: 'Tubería instalada' }] as DraftWorkEvidence[],
      }],
      chat: [
        { pregunta: 'Ver propuestas', palabrasClave: 'propuesta, plan', respuesta: 'Revisa las siete propuestas.',
          enlaceTexto: 'Ver propuestas', enlaceRuta: '/#propuestas', destacada: true },
      ],
      acercaDeCarlos: {
        'por-que-quiero-ser-alcalde': { videos: [], entrevista: [], galeria: [] },
        'conoce-mas': { videos: [], entrevista: [], galeria: [] },
      } as Record<string, Record<string, unknown>>,
      miEquipo: {
        equipo: [
          { puesto: 'urbano-1', nombre: 'Rosa Valencia', presentacion: '', trayectoria: [], foto: photo(4) },
          { puesto: 'rural-1', nombre: 'Luis Cortez', presentacion: '', trayectoria: [], foto: null },
        ] as Record<string, unknown>[],
        parroquias: PARROQUIAS.map(p => p.slug === 'alto-tambo'
          ? { slug: p.slug, texto: 'Agua para los recintos.', fotos: [{ foto: photo(5), alt: 'Casa comunal' }] }
          : { slug: p.slug, texto: '', fotos: [] }) as Record<string, unknown>[],
      },
      // Como la API real recién migrada: los carruseles de la semilla, con las imágenes que vienen con el sitio.
      inicio: { ...structuredClone(initial.inicio), equipo: { fotos: [] }, videos: { videos: [] } } as Record<string, unknown>,
      // Como la API real: un texto sin cambiar no tiene versión. Los valores son md5 de ejemplo.
      versiones: {
        textos: { 'pie.lema': 'a'.repeat(32) } as Record<string, string>,
        propuestas: { 'agua-potable': 'b'.repeat(32), educacion: 'c'.repeat(32) } as Record<string, string>,
        biografia: 'd'.repeat(32),
        obras: { 'agua-potable': 'e'.repeat(32) } as Record<string, string>,
        chat: 'f'.repeat(32),
        acercaDeCarlos: { 'por-que-quiero-ser-alcalde': '1'.repeat(32), 'conoce-mas': '2'.repeat(32) } as Record<string, string>,
        // Como la API real: una parte de «Mi equipo» que nunca se guardó no tiene versión.
        miEquipo: { equipo: '3'.repeat(32), 'alto-tambo': '4'.repeat(32) } as Record<string, string>,
        inicio: { principal: '5'.repeat(32), piezas: '6'.repeat(32) } as Record<string, string>,
      },
    },
    alertas: [
      { id: 7, tipo: 'agua', sector: 'Barrio Central', referencia: null, descripcion: 'Fuga de agua en la tubería principal.',
        estado: 'recibida', creadoEn: '2026-09-30T15:00:00Z', foto: null, autor: 'María', correo: 'maria@example.com',
        publica: false, anonima: true, borrada: false },
    ],
    sinRespuesta: [{ clave: 'cuando hay caravana', ejemplo: '¿Cuándo hay caravana?', veces: 3, ultimaVez: '2026-09-30T15:00:00Z' }],
    pending: [] as { tipo: string; descripcion: string }[],
    savedPages: [] as Record<string, unknown>[],
    savedTeam: [] as Record<string, unknown>[],
    savedHome: [] as Record<string, unknown>[],
    uploads: 0,
    codigosEnviados: 0,
    videoCovers: [] as string[],
    users: Array.from({ length: 23 }, (_, i) => ({
      id: i + 2, correo: `persona${i + 2}@example.com`, nombresCompletos: `Persona ${i + 2}`,
      rol: i === 0 ? 'admin' : i < 3 ? 'coadmin' : 'votante', estado: i === 5 ? 'bloqueado' : 'activo',
    })),
    publications: [] as { id: number; estado: string; creadoEn: string; iniciadoEn: null; terminadoEn: null; autor: string; detalle: null }[],
    // Cómo termina la próxima publicación: el sitio simulado la da por terminada al instante.
    publishResult: 'publicada' as 'publicada' | 'fallida',
    avisos: [] as Aviso[],
    // Estados que va devolviendo la vista previa; el último se repite.
    preview: { states: ['en_cola', 'compilando', 'lista'], requests: 0, entered: false },
  };
}

export async function mockPanelApi(page: Page, data: ReturnType<typeof panelData>) {
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const body = () => route.request().postDataJSON();
    const json = (value: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) });
    const conflict = () => json({ error: 'Otra persona guardó cambios en este contenido mientras editabas. Recarga para ver su versión; lo tuyo no se guardó.' }, 409);
    const nextVersion = () => crypto.randomUUID().replaceAll('-', '');
    const path = url.pathname;
    if (path === '/api/me') return json(data.profile);
    if (path === '/api/admin/contenido') return json(data.draft);
    if (path === '/api/admin/avisos') return json({ avisos: data.avisos });
    if (path === '/api/admin/publicaciones/pendientes') return json({ cambios: data.pending });
    if (path === '/api/admin/publicaciones' && method === 'GET')
      return json({ total: data.publications.length, pagina: 1, porPagina: 10, publicaciones: data.publications });
    if (path === '/api/admin/publicaciones') {
      if (body().confirmacion !== CONTRASENIA_PANEL) return json({ error: 'La contraseña no es correcta' }, 403);
      data.publications.unshift({ id: data.publications.length + 1, estado: data.publishResult, creadoEn: new Date().toISOString(),
        iniciadoEn: null, terminadoEn: null, autor: 'Ana Torres', detalle: null });
      data.pending = [];
      return json({ id: data.publications.length });
    }
    const text = path.match(/^\/api\/admin\/contenido\/textos\/(.+)$/);
    if (text) {
      const key = decodeURIComponent(text[1]);
      if (body().version !== (data.draft.versiones.textos[key] ?? null)) return conflict();
      data.draft.textos[key] = body().valor ?? data.draft.originales[key as keyof typeof initial.textos];
      if (body().valor === null) delete data.draft.versiones.textos[key];
      else data.draft.versiones.textos[key] = nextVersion();
      data.pending.push({ tipo: 'Texto', descripcion: key });
      return json({ version: data.draft.versiones.textos[key] });
    }
    const work = path.match(/^\/api\/admin\/contenido\/obras\/(.+)$/);
    if (work) {
      const { version, ...fields } = body();
      if (version !== data.draft.versiones.obras[work[1]]) return conflict();
      Object.assign(data.draft.obras.find(o => o.slug === work[1])!, {
        ...fields, fotos: fields.fotos.map((f: WorkEvidenceBody): DraftWorkEvidence => ('video' in f
          ? { pie: f.pie, video: { enlace: f.video.enlace, vertical: f.video.vertical, portada: f.video.idPortada ? photo(f.video.idPortada) : null } }
          : { ...photo(f.idMedio), pie: f.pie })),
      });
      data.draft.versiones.obras[work[1]] = nextVersion();
      data.pending.push({ tipo: 'Obra', descripcion: 'Agua potable' });
      return json({ version: data.draft.versiones.obras[work[1]] });
    }
    if (path === '/api/admin/medios') {
      data.uploads++;
      return json(photo(90 + data.uploads - 1));
    }
    if (path === '/api/admin/medios/portada-video') {
      data.videoCovers.push(body().enlace);
      return body().enlace.includes('facebook.com') ? json(photo(91))
        : json({ error: 'No se pudo obtener la imagen de este video. Sube una portada.' }, 422);
    }
    if (path === '/api/admin/vista-previa') {
      if (method === 'POST') data.preview.requests++;
      return json({ estado: data.preview.states.length > 1 ? data.preview.states.shift() : data.preview.states[0] });
    }
    if (path === '/api/admin/vista-previa/entrar') {
      data.preview.entered = true;
      return json({});
    }
    const aboutCarlosPage = path.match(/^\/api\/admin\/contenido\/acerca-de-carlos\/(.+)$/);
    if (aboutCarlosPage) {
      const { version, ...page } = body();
      if (version !== data.draft.versiones.acercaDeCarlos[aboutCarlosPage[1]]) return conflict();
      data.savedPages.push({ slug: aboutCarlosPage[1], ...page });
      const withPhoto = (items: { idMedio: number }[]) => items.map(({ idMedio, ...rest }) => ({ ...rest, foto: photo(idMedio) }));
      data.draft.acercaDeCarlos[aboutCarlosPage[1]] = { ...page, galeria: withPhoto(page.galeria),
        videos: page.videos.map(({ idPortada, ...v }: { idPortada: number | null }) => ({ ...v, portada: idPortada ? photo(idPortada) : null })) };
      data.draft.versiones.acercaDeCarlos[aboutCarlosPage[1]] = nextVersion();
      data.pending = [...data.pending.filter(c => c.tipo !== 'Página'), { tipo: 'Página', descripcion: 'Por qué quiero ser alcalde' }];
      return json({ version: data.draft.versiones.acercaDeCarlos[aboutCarlosPage[1]] });
    }
    const team = path.match(/^\/api\/admin\/contenido\/mi-equipo\/(equipo|parroquias\/(.+))$/);
    if (team) {
      const key = team[2] ?? 'equipo';
      const { version, ...fields } = body();
      if (version !== (data.draft.versiones.miEquipo[key] ?? null)) return conflict();
      data.savedTeam.push({ clave: key, ...fields });
      if (key === 'equipo') data.draft.miEquipo.equipo = fields.personas.map(({ idMedio, ...p }: { idMedio: number | null }) => ({ ...p, foto: idMedio ? photo(idMedio) : null }));
      else data.draft.miEquipo.parroquias = data.draft.miEquipo.parroquias.map(p => p.slug !== key ? p
        : { slug: key, texto: fields.texto, fotos: fields.fotos.map((f: { idMedio: number; alt: string }) => ({ foto: photo(f.idMedio), alt: f.alt })) });
      data.draft.versiones.miEquipo[key] = nextVersion();
      data.pending.push({ tipo: 'Mi equipo', descripcion: key === 'equipo' ? 'Equipo' : PARROQUIAS.find(p => p.slug === key)!.nombre });
      return json({ version: data.draft.versiones.miEquipo[key] });
    }
    const home = path.match(/^\/api\/admin\/contenido\/inicio\/(principal|piezas|equipo|videos)$/);
    if (home) {
      const key = home[1];
      const { version, ...fields } = body();
      if (version !== (data.draft.versiones.inicio[key] ?? null)) return conflict();
      data.savedHome.push({ clave: key, ...fields });
      const image = (i: { idMedio?: number; original?: string }) => (i.idMedio ? { foto: photo(i.idMedio) } : { original: i.original });
      const conPortada = ({ idPortada, ...video }: { idPortada: number | null }) => ({ ...video, portada: idPortada ? photo(idPortada) : null });
      data.draft.inicio[key] = key === 'principal'
        ? { banners: fields.banners.map((b: { imagen: object; celular: number | null; alt: string }) => ({ imagen: image(b.imagen), celular: b.celular ? photo(b.celular) : null, alt: b.alt })),
          retrato: { imagen: image(fields.retrato.imagen), alt: fields.retrato.alt }, enlace: fields.enlace }
        : key === 'piezas' ? { piezas: fields.piezas.map((p: { imagen: object; alt: string } | { video: { idPortada: number | null } }) => {
          if (!('video' in p)) return { imagen: image(p.imagen), alt: p.alt };
          return { video: conPortada(p.video) };
        }) }
        : key === 'videos' ? { videos: fields.videos.map(conPortada) }
        : { fotos: fields.fotos.map((f: { idMedio: number; alt: string }) => ({ foto: photo(f.idMedio), alt: f.alt })) };
      data.draft.versiones.inicio[key] = nextVersion();
      data.pending.push({ tipo: 'Portada', descripcion: { principal: 'Carrusel principal', piezas: 'Carrusel de piezas', equipo: 'Carrusel del equipo', videos: 'Videos' }[key]! });
      return json({ version: data.draft.versiones.inicio[key] });
    }
    const proposal = path.match(/^\/api\/admin\/contenido\/propuestas\/(.+)$/);
    if (proposal) {
      const { version, ...fields } = body();
      if (version !== data.draft.versiones.propuestas[proposal[1]]) return conflict();
      Object.assign(data.draft.propuestas.find(p => p.slug === proposal[1])!, fields);
      data.draft.versiones.propuestas[proposal[1]] = nextVersion();
      data.pending.push({ tipo: 'Propuesta', descripcion: fields.nombre });
      return json({ version: data.draft.versiones.propuestas[proposal[1]] });
    }
    if (path === '/api/admin/contenido/chat') {
      if (body().version !== data.draft.versiones.chat) return conflict();
      data.draft.chat = body().respuestas;
      data.draft.versiones.chat = nextVersion();
      data.pending.push({ tipo: 'Chat', descripcion: 'Preguntas frecuentes' });
      return json({ version: data.draft.versiones.chat });
    }
    if (path === '/api/admin/chat/sin-respuesta') return json({ preguntas: data.sinRespuesta });
    if (path.startsWith('/api/admin/chat/sin-respuesta/')) {
      data.sinRespuesta = data.sinRespuesta.filter(p => p.clave !== decodeURIComponent(path.split('/').pop()!));
      return json({ ok: true });
    }
    if (path === '/api/admin/participacion/alertas' || path === '/api/admin/participacion/sugerencias') {
      const estado = url.searchParams.get('estado');
      const conteo = (list: { estado: string }[]) => Object.fromEntries(['recibida', 'en_revision', 'atendida']
        .map(s => [s, list.filter(i => i.estado === s).length]));
      const items = path.endsWith('alertas') ? data.alertas.filter(a => !a.borrada) : [];
      return json({ items: items.filter(i => !estado || i.estado === estado), pagina: 1, porPagina: 20,
        conteo: { alertas: conteo(data.alertas), sugerencias: conteo([]) } });
    }
    const review = path.match(/^\/api\/admin\/participacion\/alertas\/(\d+)\/estado$/);
    if (review) {
      const alerta = data.alertas.find(a => a.id === Number(review[1]))!;
      if (alerta.estado !== body().estado && alerta.estado !== body().estadoAnterior)
        return json({ error: 'Otra persona cambió el estado mientras tanto; recarga la lista.' }, 409);
      alerta.estado = body().estado;
      return json({ estado: alerta.estado });
    }
    const visibilidad = path.match(/^\/api\/admin\/participacion\/alertas\/(\d+)\/visibilidad$/);
    if (visibilidad) {
      const alerta = data.alertas.find(a => a.id === Number(visibilidad[1]))!;
      const { publica, anonima, anterior } = body();
      const igual = (v: { publica: boolean; anonima: boolean }) => v.publica === alerta.publica && v.anonima === alerta.anonima;
      if (!igual({ publica, anonima }) && !igual(anterior))
        return json({ error: 'Otra persona cambió la publicación mientras tanto; recarga la lista.' }, 409);
      Object.assign(alerta, { publica, anonima });
      return json({ publica, anonima });
    }
    const borrado = path.match(/^\/api\/admin\/participacion\/alertas\/(\d+)$/);
    if (borrado && route.request().method() === 'DELETE') {
      if (body().confirmacion !== CONTRASENIA_PANEL) return json({ error: 'La contraseña no es correcta' }, 403);
      data.alertas.find(a => a.id === Number(borrado[1]))!.borrada = true;
      return json({ borrada: true });
    }
    if (path === '/api/admin/usuarios') {
      const q = url.searchParams.get('q')?.toLowerCase() ?? '';
      const rol = url.searchParams.get('rol');
      const pagina = Number(url.searchParams.get('pagina') ?? 1);
      const rows = data.users.filter(u => (!q || `${u.nombresCompletos} ${u.correo}`.toLowerCase().includes(q)) && (!rol || u.rol === rol));
      return json({ total: rows.length, pagina, porPagina: 20, usuarios: rows.slice((pagina - 1) * 20, pagina * 20).map(u => {
        const allowed = u.rol !== 'admin';
        return { ...u, rolesAsignables: allowed ? ['votante', 'coadmin', 'admin'] : [], puedeCambiarEstado: allowed,
          motivoBloqueo: allowed ? null : 'No tienes permiso para modificar esta cuenta' };
      }) });
    }
    if (path === '/api/admin/confirmacion/codigo') {
      data.codigosEnviados++;
      return json({ ok: true });
    }
    const cambio = path.match(/^\/api\/admin\/usuarios\/(\d+)\/(rol|estado)$/);
    if (cambio) {
      const conContrasenia = data.profile.tieneContrasenia;
      if (body().confirmacion !== (conContrasenia ? CONTRASENIA_PANEL : CODIGO_PANEL))
        return json({ error: conContrasenia ? 'La contraseña no es correcta' : 'El código no es correcto o ya venció' }, 403);
      const user = data.users.find(u => u.id === Number(cambio[1]))!;
      const campo = cambio[2] as 'rol' | 'estado';
      const anterior = campo === 'rol' ? body().rolAnterior : body().estadoAnterior;
      if (user[campo] !== body()[campo] && user[campo] !== anterior)
        return json({ error: 'La cuenta cambió mientras tanto; recarga la lista' }, 409);
      (user as Record<string, unknown>)[campo] = body()[campo];
      return json({ id: user.id, rol: user.rol, estado: user.estado });
    }
    return json({ error: 'No encontrado' }, 404);
  });
}
