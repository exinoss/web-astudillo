import { afterAll, beforeAll, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { diff } from '../src/content/services/content';
import { HOME_CAROUSELS_SEED } from '../src/content/services/home-carousels';
import { AVISO_ENLACE_BOTON, AVISO_HORIZONTAL, AVISO_PIEZAS, AVISO_VIDEOS_PORTADA, MAX_VIDEOS_PORTADA, type Carrusel } from '../src/contracts/inicio';
import { migrate } from '../src/db/migrate';
import { PASSWORD, testApp } from './helpers';

const MEDIA = 'medios-pruebas-inicio';
const { sql, cookies, call, account, resetAccounts, draft, uploadPhoto } = testApp(MEDIA);
const PRINCIPAL = '/api/admin/contenido/inicio/principal';
const PIEZAS = '/api/admin/contenido/inicio/piezas';
const EQUIPO = '/api/admin/contenido/inicio/equipo';
const VIDEOS = '/api/admin/contenido/inicio/videos';
const SIN_EQUIPO = { fotos: [] };
const SIN_VIDEOS = { videos: [] };

const version = async (clave: Carrusel) => ((await draft()).versiones.inicio[clave] ?? null) as string | null;

/** Foto con la proporción de los banners de la portada. */
const photo = (color: string, width = 2400, height = 914) => uploadPhoto(color, width, height);

const retrato = { imagen: { original: 'pieza-respeto' }, alt: 'Retrato de Carlos Astudillo' };
const enlace = '/acerca-de-nosotros/';
type BannerGuardado = { imagen: { original?: string; foto?: { idMedio: number } }; celular: { idMedio: number } | null; alt: string };
/** Convierte un banner del borrador en el cuerpo que acepta la API. */
const cuerpoBanner = (b: BannerGuardado) => ({ imagen: b.imagen.foto ? { idMedio: b.imagen.foto.idMedio } : b.imagen, celular: b.celular?.idMedio ?? null, alt: b.alt });

beforeAll(async () => {
  await migrate(sql);
  await resetAccounts();
  await sql`TRUNCATE tb_inicio_carruseles`;
  await migrate(sql);
  await account('admin', 'admin');
  await account('coadmin', 'coadmin');
  await account('votante', 'votante');
});
afterAll(async () => {
  await rm(MEDIA, { recursive: true, force: true }).catch(() => {});
  await sql.close();
});

test('la semilla crea los dos carruseles con las imágenes del sitio, con versión y sin cambios pendientes', async () => {
  const c = await draft();
  expect(c.inicio).toEqual({ ...HOME_CAROUSELS_SEED, equipo: SIN_EQUIPO, videos: SIN_VIDEOS });
  expect(c.inicio.principal.banners[0].imagen).toEqual({ original: 'portada' });
  expect(c.inicio.piezas.piezas).toHaveLength(3);
  expect(Object.keys(c.versiones.inicio).sort()).toEqual(['piezas', 'principal']);
  const pending = await (await call('/api/admin/publicaciones/pendientes', 'GET', undefined, cookies.admin)).json();
  expect(pending.cambios.filter((x: { tipo: string }) => x.tipo === 'Portada')).toEqual([]);
});

test('un banner subido convive con el original, lleva su foto para celular y repetirlo no duplica nada', async () => {
  const [banner, celular] = await Promise.all([photo('#c0392b'), photo('#2980b9', 1520, 1140)]);
  expect(banner.anchos).toEqual([480, 960, 1600, 2000]);
  const body = {
    banners: [
      { imagen: { original: 'portada' }, celular: null, alt: 'Banner original' },
      { imagen: { idMedio: banner.idMedio }, celular: celular.idMedio, alt: '  Carlos con vecinos  ' },
    ],
    retrato, enlace, version: await version('principal'),
  };
  const first = await call(PRINCIPAL, 'PUT', body, cookies.coadmin);
  expect(first.status).toBe(200);
  const again = await call(PRINCIPAL, 'PUT', body, cookies.coadmin);
  expect(again.status).toBe(200);
  expect((await again.json()).version).toBe((await first.json()).version);
  const { banners } = (await draft()).inicio.principal;
  expect(banners[0]).toEqual({ imagen: { original: 'portada' }, celular: null, alt: 'Banner original' });
  expect(banners[1]).toMatchObject({ imagen: { foto: { idMedio: banner.idMedio } }, celular: { idMedio: celular.idMedio }, alt: 'Carlos con vecinos' });
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM tb_auditoria WHERE accion = 'carrusel_inicio_guardado'`;
  expect(n).toBe(1);
});

test('el primer banner no se puede quitar ni mover, y el borrador no cambia', async () => {
  const foto = await photo('#d35400');
  const portada = { imagen: { original: 'portada' }, celular: null, alt: 'Banner original' };
  const subido = { imagen: { idMedio: foto.idMedio }, celular: null, alt: 'Banner subido' };
  const antes = (await draft()).inicio.principal.banners;
  for (const banners of [[subido], [subido, portada]]) {
    const reply = await call(PRINCIPAL, 'PUT', { banners, retrato, enlace, version: await version('principal') }, cookies.coadmin);
    expect(reply.status).toBe(422);
    expect((await reply.json()).error).toBe('El primer banner no se puede quitar ni mover.');
  }
  expect((await draft()).inicio.principal.banners).toEqual(antes);
});

test('el primer banner se guarda siempre sin imagen para celular, también al repetir el envío', async () => {
  const celular = await photo('#16a085', 1520, 1140);
  const antes = (await draft()).inicio.principal.banners;
  const banners = antes.map((b: BannerGuardado, i: number) => ({ ...cuerpoBanner(b), celular: i ? b.celular?.idMedio ?? null : celular.idMedio }));
  const body = { banners, retrato, enlace, version: await version('principal') };
  const first = await call(PRINCIPAL, 'PUT', body, cookies.coadmin);
  expect(first.status).toBe(200);
  const again = await call(PRINCIPAL, 'PUT', body, cookies.coadmin);
  expect(again.status).toBe(200);
  expect((await again.json()).version).toBe((await first.json()).version);
  expect((await draft()).inicio.principal.banners).toEqual(antes);
});

test('dos personas guardando a la vez el mismo carrusel: una gana y la otra recibe 409 sin pisarla', async () => {
  const loaded = await version('piezas');
  const save = (alt: string) => call(PIEZAS, 'PUT', { piezas: [{ imagen: { original: 'pieza-ferrocarril' }, alt }], version: loaded }, cookies.coadmin);
  const replies = await Promise.all([save('Pieza de Ana'), save('Pieza de Luis')]);
  expect(replies.map(r => r.status).sort()).toEqual([200, 409]);
  expect((await replies.find(r => r.status === 409)!.json()).error).toContain('Otra persona');
  const winner = replies[0].status === 200 ? 'Pieza de Ana' : 'Pieza de Luis';
  expect((await draft()).inicio.piezas.piezas.map((p: { alt: string }) => p.alt)).toEqual([winner]);
});

test('una foto borrada desaparece de su carrusel; sin imágenes, vuelven las de la semilla', async () => {
  const foto = await photo('#8e44ad', 1080, 1350);
  expect((await call(PIEZAS, 'PUT', { piezas: [{ imagen: { idMedio: foto.idMedio }, alt: 'Pieza' }], version: await version('piezas') }, cookies.coadmin)).status).toBe(200);
  const nuevoRetrato = { imagen: { idMedio: foto.idMedio }, alt: 'Otro retrato' };
  const { banners } = (await draft()).inicio.principal;
  const body = banners.map(cuerpoBanner);
  expect((await call(PRINCIPAL, 'PUT', { banners: body, retrato: nuevoRetrato, enlace, version: await version('principal') }, cookies.coadmin)).status).toBe(200);
  await sql`DELETE FROM tb_medios WHERE id_medio = ${foto.idMedio}`;
  const { inicio } = await draft();
  expect(inicio.piezas).toEqual(HOME_CAROUSELS_SEED.piezas);
  expect(inicio.principal.retrato).toEqual(HOME_CAROUSELS_SEED.principal.retrato);
  expect(inicio.principal.banners).toHaveLength(2);
});

test('el carrusel del equipo empieza vacío, sin semilla; guarda imágenes horizontales y repetirlo no duplica nada', async () => {
  expect((await draft()).inicio.equipo).toEqual(SIN_EQUIPO);
  expect(await version('equipo')).toBeNull();
  const [a, b] = await Promise.all([photo('#16a085', 2000, 1167), photo('#2c3e50')]);
  const body = { fotos: [{ idMedio: a.idMedio, alt: '  Carlos con su equipo  ' }, { idMedio: b.idMedio, alt: 'Pancarta' }], version: null };
  const first = await call(EQUIPO, 'PUT', body, cookies.coadmin);
  const again = await call(EQUIPO, 'PUT', body, cookies.coadmin);
  expect([first.status, again.status]).toEqual([200, 200]);
  expect((await again.json()).version).toBe((await first.json()).version);
  const { fotos } = (await draft()).inicio.equipo;
  expect(fotos.map((f: { alt: string; foto: { idMedio: number } }) => [f.alt, f.foto.idMedio])).toEqual([['Carlos con su equipo', a.idMedio], ['Pancarta', b.idMedio]]);
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM tb_auditoria WHERE accion = 'carrusel_inicio_guardado' AND cambios->>'clave' = 'equipo'`;
  expect(n).toBe(1);
});

test('el carrusel del equipo rechaza imágenes verticales o cuadradas, puede quedar vacío y no vuelve a ninguna semilla', async () => {
  const [vertical, cuadrada, ancha] = await Promise.all([photo('#c0392b', 900, 1200), photo('#2980b9', 1000, 1000), photo('#27ae60')]);
  const save = async (ids: number[]) => call(EQUIPO, 'PUT', { fotos: ids.map(idMedio => ({ idMedio, alt: 'Foto' })), version: await version('equipo') }, cookies.coadmin);
  for (const id of [vertical.idMedio, cuadrada.idMedio]) {
    const reply = await save([ancha.idMedio, id]);
    expect(reply.status).toBe(422);
    expect((await reply.json()).error).toBe(AVISO_HORIZONTAL);
  }
  expect((await save([ancha.idMedio])).status).toBe(200);
  await sql`DELETE FROM tb_medios WHERE id_medio = ${ancha.idMedio}`;
  expect((await draft()).inicio.equipo).toEqual(SIN_EQUIPO);
  expect((await save([])).status).toBe(200);
  expect((await save(Array.from({ length: 9 }, () => ancha.idMedio))).status).toBe(422);
});

test('dos personas guardando a la vez el carrusel del equipo: una gana y la otra recibe 409 sin pisarla', async () => {
  const foto = await photo('#8e44ad');
  const loaded = await version('equipo');
  const save = (alt: string) => call(EQUIPO, 'PUT', { fotos: [{ idMedio: foto.idMedio, alt }], version: loaded }, cookies.coadmin);
  const replies = await Promise.all([save('Foto de Ana'), save('Foto de Luis')]);
  expect(replies.map(r => r.status).sort()).toEqual([200, 409]);
  const winner = replies[0].status === 200 ? 'Foto de Ana' : 'Foto de Luis';
  expect((await draft()).inicio.equipo.fotos.map((f: { alt: string }) => f.alt)).toEqual([winner]);
});

test('valida descripciones, fotos, cantidades, imágenes del sitio y permisos', async () => {
  const foto = await photo('#f39c12');
  const main = async (body: object, who = 'coadmin') =>
    (await call(PRINCIPAL, 'PUT', { banners: [{ imagen: { original: 'portada' }, celular: null, alt: 'Banner' }], retrato, enlace, version: await version('principal'), ...body }, cookies[who])).status;
  const pieces = async (piezas: object[]) => (await call(PIEZAS, 'PUT', { piezas, version: await version('piezas') }, cookies.coadmin)).status;
  const banner = (extra: object = {}) => ({ imagen: { idMedio: foto.idMedio }, celular: null, alt: 'Banner', ...extra });
  const portada = banner({ imagen: { original: 'portada' } });
  expect(await main({ banners: [portada, banner()] })).toBe(200);
  expect(await main({ banners: [] })).toBe(422);
  expect(await main({ banners: [portada, ...Array.from({ length: 5 }, () => banner())] })).toBe(422);
  expect(await main({ banners: [portada, banner({ alt: '   ' })] })).toBe(422);
  expect(await main({ banners: [portada, banner({ alt: '<b>Banner</b>' })] })).toBe(422);
  expect(await main({ banners: [portada, banner({ imagen: { idMedio: 999999 } })] })).toBe(422);
  expect(await main({ banners: [portada, banner({ celular: 999999 })] })).toBe(422);
  expect(await main({ banners: [portada, banner({ imagen: { original: 'otra' } })] })).toBe(422);
  expect(await main({ banners: [portada, banner({ imagen: { original: 'portada', idMedio: foto.idMedio } })] })).toBe(422);
  expect(await main({ retrato: { imagen: { original: 'portada' }, alt: '' } })).toBe(422);
  expect(await main({}, 'votante')).toBe(403);
  expect(await pieces([])).toBe(422);
  expect(await pieces(Array.from({ length: 9 }, () => ({ imagen: { original: 'pieza-ferrocarril' }, alt: 'Pieza' })))).toBe(422);
  expect(await pieces([{ imagen: { original: 'pieza-ferrocarril' }, alt: 'Pieza', extra: 1 }])).toBe(422);
  expect((await call(PIEZAS, 'PUT', { piezas: [{ imagen: { original: 'pieza-ferrocarril' }, alt: 'Pieza' }], version: null })).status).toBe(401);
});

// TikTok y los MP4 no se consultan a la plataforma al guardar: las pruebas no salen a la red.
const TIKTOK = 'https://www.tiktok.com/@scout2015/video/6718335390845095173?lang=es';
const video = (extra: object = {}) => ({ video: { titulo: 'Recorrido por el malecón', enlace: TIKTOK, vertical: true, idPortada: null, ...extra } });
const imagenPieza = { imagen: { original: 'pieza-ferrocarril' }, alt: 'Pieza' };

test('el carrusel de piezas guarda imágenes y videos en orden, con su portada, y repetirlo no duplica nada', async () => {
  const portada = await photo('#16a085', 1080, 1920);
  const body = { piezas: [imagenPieza, video({ titulo: '  Recorrido por el malecón  ', idPortada: portada.idMedio }), video({ titulo: 'Entrevista', enlace: 'https://cdn.ejemplo.com/entrevista.mp4', vertical: false })], version: await version('piezas') };
  const first = await call(PIEZAS, 'PUT', body, cookies.coadmin);
  const again = await call(PIEZAS, 'PUT', body, cookies.coadmin);
  expect([first.status, again.status]).toEqual([200, 200]);
  expect((await again.json()).version).toBe((await first.json()).version);
  const { piezas } = (await draft()).inicio.piezas;
  expect(piezas).toHaveLength(3);
  expect(piezas[0]).toEqual(imagenPieza);
  expect(piezas[1].video).toMatchObject({ titulo: 'Recorrido por el malecón', enlace: 'https://www.tiktok.com/@scout2015/video/6718335390845095173', vertical: true, portada: { idMedio: portada.idMedio } });
  expect(piezas[2].video).toEqual({ titulo: 'Entrevista', enlace: 'https://cdn.ejemplo.com/entrevista.mp4', vertical: false, portada: null });
  const pending = await (await call('/api/admin/publicaciones/pendientes', 'GET', undefined, cookies.admin)).json();
  expect(pending.cambios).toContainEqual({ tipo: 'Portada', descripcion: 'Carrusel de piezas' });
});

test('dos personas cambiando a la vez los videos del carrusel de piezas: una gana y la otra recibe 409 sin pisarla', async () => {
  const loaded = await version('piezas');
  const save = (titulo: string) => call(PIEZAS, 'PUT', { piezas: [video({ titulo })], version: loaded }, cookies.coadmin);
  const replies = await Promise.all([save('Video de Ana'), save('Video de Luis')]);
  expect(replies.map(r => r.status).sort()).toEqual([200, 409]);
  const winner = replies[0].status === 200 ? 'Video de Ana' : 'Video de Luis';
  expect((await draft()).inicio.piezas.piezas.map((p: { video: { titulo: string } }) => p.video.titulo)).toEqual([winner]);
});

test('el carrusel de piezas admite hasta 4 imágenes y 4 videos, valida cada video y no cambia al rechazarlos', async () => {
  const antes = (await draft()).inicio.piezas;
  const pieces = async (piezas: object[]) => {
    const reply = await call(PIEZAS, 'PUT', { piezas, version: await version('piezas') }, cookies.coadmin);
    return [reply.status, (await reply.json()).error] as const;
  };
  const cuatro = (pieza: object) => Array.from({ length: 4 }, () => pieza);
  expect((await pieces([...cuatro(imagenPieza), ...cuatro(video())]))[0]).toBe(200);
  expect(await pieces([...cuatro(imagenPieza), imagenPieza])).toEqual([422, AVISO_PIEZAS]);
  expect(await pieces([...cuatro(video()), video()])).toEqual([422, AVISO_PIEZAS]);
  const guardado = (await draft()).inicio.piezas;
  expect((await pieces([video({ enlace: 'https://ejemplo.com/video' })]))[0]).toBe(422);
  expect((await pieces([video({ enlace: 'https://vm.tiktok.com/ZM123/' })]))[1]).toStartWith('Pieza 1: Es un enlace corto');
  expect((await pieces([video({ titulo: '   ' })]))[0]).toBe(422);
  expect((await pieces([video({ titulo: '<b>Video</b>' })]))[0]).toBe(422);
  expect((await pieces([video({ idPortada: 999999 })]))[0]).toBe(422);
  expect((await pieces([{ video: { ...video().video, extra: 1 } }]))[0]).toBe(422);
  expect((await pieces([{ ...video(), alt: 'Pieza' }]))[0]).toBe(422);
  expect((await draft()).inicio.piezas).toEqual(guardado);
  expect(guardado).not.toEqual(antes);
});

test('la sección de videos empieza vacía, guarda sus videos en orden con su portada y repetirlo no duplica nada', async () => {
  expect((await draft()).inicio.videos).toEqual({ videos: [] });
  const portada = await photo('#2980b9', 1080, 1920);
  const body = { videos: [video({ titulo: '  Agua potable  ', idPortada: portada.idMedio }).video, video({ titulo: 'Video subido', enlace: '/medios/0123456789abcdef.mp4' }).video], version: await version('videos') };
  const first = await call(VIDEOS, 'PUT', body, cookies.coadmin);
  const again = await call(VIDEOS, 'PUT', body, cookies.coadmin);
  expect([first.status, again.status]).toEqual([200, 200]);
  expect((await again.json()).version).toBe((await first.json()).version);
  const { videos } = (await draft()).inicio.videos;
  expect(videos[0]).toMatchObject({ titulo: 'Agua potable', enlace: 'https://www.tiktok.com/@scout2015/video/6718335390845095173', vertical: true, portada: { idMedio: portada.idMedio } });
  expect(videos[1]).toEqual({ titulo: 'Video subido', enlace: '/medios/0123456789abcdef.mp4', vertical: true, portada: null });
  const pending = await (await call('/api/admin/publicaciones/pendientes', 'GET', undefined, cookies.admin)).json();
  expect(pending.cambios).toContainEqual({ tipo: 'Portada', descripcion: 'Videos' });
});

test('dos personas cambiando a la vez la sección de videos: una gana y la otra recibe 409 sin pisarla', async () => {
  const loaded = await version('videos');
  const save = (titulo: string) => call(VIDEOS, 'PUT', { videos: [video({ titulo }).video], version: loaded }, cookies.coadmin);
  const replies = await Promise.all([save('Video de Ana'), save('Video de Luis')]);
  expect(replies.map(r => r.status).sort()).toEqual([200, 409]);
  const winner = replies[0].status === 200 ? 'Video de Ana' : 'Video de Luis';
  expect((await draft()).inicio.videos.videos.map((v: { titulo: string }) => v.titulo)).toEqual([winner]);
});

test('la sección de videos admite hasta 12, valida cada video y los permisos, y no cambia al rechazarlos', async () => {
  const guardar = async (videos: object[], who = 'coadmin') => {
    const reply = await call(VIDEOS, 'PUT', { videos, version: await version('videos') }, cookies[who]);
    return [reply.status, (await reply.json()).error] as const;
  };
  const guardado = (await draft()).inicio.videos;
  expect((await guardar(Array.from({ length: MAX_VIDEOS_PORTADA + 1 }, () => video().video)))[0]).toBe(422);
  expect((await guardar([video({ enlace: 'https://vm.tiktok.com/ZM123/' }).video]))[1]).toStartWith('Video 1: Es un enlace corto');
  expect((await guardar([video({ titulo: '   ' }).video]))[0]).toBe(422);
  expect((await guardar([video({ idPortada: 999999 }).video]))[0]).toBe(422);
  expect((await guardar([{ ...video().video, extra: 1 }]))[0]).toBe(422);
  expect((await guardar([video().video], 'votante'))[0]).toBe(403);
  expect((await draft()).inicio.videos).toEqual(guardado);
  expect(AVISO_VIDEOS_PORTADA).toContain(String(MAX_VIDEOS_PORTADA));
});

test('el enlace del botón admite una página del sitio, las redes, YouTube o nada, y repetirlo no duplica nada', async () => {
  const { banners } = (await draft()).inicio.principal;
  const casos = [['/mi-equipo/', '/mi-equipo/'], ['  https://www.facebook.com/watch/?v=123  ', 'https://www.facebook.com/watch/?v=123'], ['https://youtu.be/abc', 'https://youtu.be/abc'], ['', '']];
  for (const [valor, guardado] of casos) {
    const body = { banners: banners.map(cuerpoBanner), retrato, enlace: valor, version: await version('principal') };
    const first = await call(PRINCIPAL, 'PUT', body, cookies.coadmin);
    const again = await call(PRINCIPAL, 'PUT', body, cookies.coadmin);
    expect([first.status, again.status]).toEqual([200, 200]);
    expect((await again.json()).version).toBe((await first.json()).version);
    expect((await draft()).inicio.principal.enlace).toBe(guardado);
  }
});

test('un enlace del botón que no es del sitio ni de las redes recibe 422 y el borrador no cambia', async () => {
  const { banners } = (await draft()).inicio.principal;
  const antes = (await draft()).inicio.principal.enlace;
  for (const valor of ['http://www.facebook.com/x', 'https://ejemplo.com/', 'javascript:alert(1)', '//ejemplo.com/', '/Página con espacios/', 'https://usuario:clave@www.facebook.com/']) {
    const reply = await call(PRINCIPAL, 'PUT', { banners: banners.map(cuerpoBanner), retrato, enlace: valor, version: await version('principal') }, cookies.coadmin);
    expect(reply.status).toBe(422);
    expect((await reply.json()).error).toBe(`Enlace del botón: ${AVISO_ENLACE_BOTON}`);
  }
  expect((await draft()).inicio.principal.enlace).toBe(antes);
});

test('dos personas cambiando a la vez el enlace del botón: una gana y la otra recibe 409 sin pisarla', async () => {
  const { banners } = (await draft()).inicio.principal;
  const loaded = await version('principal');
  const save = (valor: string) => call(PRINCIPAL, 'PUT', { banners: banners.map(cuerpoBanner), retrato, enlace: valor, version: loaded }, cookies.coadmin);
  const replies = await Promise.all([save('/mi-equipo/'), save('/acerca-de-nosotros/biografia/')]);
  expect(replies.map(r => r.status).sort()).toEqual([200, 409]);
  const winner = replies[0].status === 200 ? '/mi-equipo/' : '/acerca-de-nosotros/biografia/';
  expect((await draft()).inicio.principal.enlace).toBe(winner);
});

test('un carrusel guardado antes del botón editable usa el enlace de la semilla, y una publicación sin enlace no cuenta como cambio', async () => {
  await sql`UPDATE tb_inicio_carruseles SET contenido = contenido - 'enlace' WHERE clave = 'principal'`;
  const current = await draft();
  expect(current.inicio.principal.enlace).toBe(HOME_CAROUSELS_SEED.principal.enlace);
  const { enlace: _, ...principal } = current.inicio.principal;
  expect(diff({ ...current, inicio: { ...current.inicio, principal } }, current).filter(c => c.descripcion === 'Carrusel principal')).toEqual([]);
});

test('publicar congela los carruseles, los pendientes los nombran y un snapshot anterior sin ellos no cuenta como cambio', async () => {
  const pending = await (await call('/api/admin/publicaciones/pendientes', 'GET', undefined, cookies.admin)).json();
  expect(pending.cambios).toContainEqual({ tipo: 'Portada', descripcion: 'Carrusel principal' });
  expect(pending.cambios).toContainEqual({ tipo: 'Portada', descripcion: 'Carrusel del equipo' });
  expect((await call('/api/admin/publicaciones', 'POST', { confirmacion: PASSWORD }, cookies.admin)).status).toBe(200);
  const [{ contenido }] = await sql`SELECT contenido FROM tb_publicaciones ORDER BY id_publicacion DESC LIMIT 1`;
  expect(contenido.inicio.principal.banners).toHaveLength(2);
  const current = await draft();
  const seeded = { ...current, inicio: { ...HOME_CAROUSELS_SEED, equipo: SIN_EQUIPO, videos: SIN_VIDEOS } };
  const { inicio: _, ...older } = seeded;
  expect(diff(older, seeded).filter(c => c.tipo === 'Portada')).toEqual([]);
});
