import { afterAll, beforeAll, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { callPg } from "../src/db/call";
import { migrate } from "../src/db/migrate";
import { PASSWORD, testApp } from "./helpers";
import initial from '../database/contenido-inicial.json';
import { seedContent } from '../src/db/seed';
import { AVISO_HEIC } from '../src/contracts/media';
import { AVISO_EVIDENCIAS } from '../src/contracts/obras';
import { TEXTOS } from '../src/contracts/textos';
import { formatProblem, savePhoto } from '../src/content/services/media';
import { readdir } from 'node:fs/promises';
import { createAuthorization } from '../src/auth/services/authorization';
import { createConfirmation } from '../src/auth/services/confirmation';
import { createAttempts } from '../src/auth/services/limits';
import { createContent } from '../src/content/services/content';
import { createSecurity } from '../src/security';

const MEDIA = "medios-pruebas-contenido";
const { sql, config, cookies, call, account, resetAccounts, draft } = testApp(MEDIA);

const png = (w = 1200, h = 800) =>
  sharp({ create: { width: w, height: h, channels: 3, background: "#063176" } }).png().toBuffer();
async function upload(buffer: Buffer | Uint8Array, name = "foto.png", who = "coadmin") {
  const form = new FormData();
  form.append("foto", new File([new Uint8Array(buffer)], name));
  return call("/api/admin/medios", "POST", form, cookies[who]);
}

/** Versiones del borrador tal como las recibe el panel al cargarlo. */
const versiones = async () => (await (await call("/api/admin/contenido", "GET", undefined, cookies.coadmin)).json()).versiones;

beforeAll(async () => {
  await migrate(sql);
  // Primero las cuentas: su TRUNCATE en cascada también vacía el contenido que las referencia.
  await resetAccounts();
  await sql`TRUNCATE tb_publicaciones, tb_textos, tb_obra_fotos, tb_obra_hitos, tb_obras,
    tb_biografia_hitos, tb_propuesta_kpis, tb_propuestas, tb_medios RESTART IDENTITY CASCADE`;
  await migrate(sql); // vuelve a cargar el contenido inicial, que solo se inserta con tablas vacías
  await account("admin", "admin");
  await account("coadmin", "coadmin");
  await account("votante", "votante");
});
afterAll(async () => {
  // En Windows la carpeta puede seguir en uso un instante; queda ignorada por git.
  await rm(MEDIA, { recursive: true, force: true }).catch(() => {});
  await sql.close();
});

test("el contenido inicial viene de la semilla y solo lo leen quienes editan", async () => {
  expect((await call("/api/admin/contenido", "GET", undefined, cookies.votante)).status).toBe(403);
  const res = await call("/api/admin/contenido", "GET", undefined, cookies.coadmin);
  expect(res.status).toBe(200);
  const c = await res.json();
  expect(c.propuestas).toHaveLength(8);
  expect(c.propuestas[0]).toMatchObject({ slug: "agua-potable", kpis: [
    { etiqueta: "Cobertura meta", valor: "98%" }, { etiqueta: "Comunidades", valor: "32" }, { etiqueta: "Plazo", valor: "36 meses" },
  ] });
  expect(c.biografia).toHaveLength(6);
  expect(c.obras[0].hitos).toHaveLength(5);
  expect(c.textos).toEqual(initial.textos);
  expect(c.originales).toEqual(initial.textos);
});

test("los textos se guardan como texto plano y vuelven al valor por defecto con null", async () => {
  const put = async (clave: string, valor: string | null, who = "coadmin") =>
    call(`/api/admin/contenido/textos/${clave}`, "PUT", { valor, version: (await versiones()).textos[clave] ?? null }, cookies[who]);
  expect((await put("inicio.conoce.cita", "«Por ti, San Lorenzo»")).status).toBe(200);
  expect((await put("inicio.conoce.cita", "<img src=x onerror=alert(1)>")).status).toBe(422);
  expect((await put("inicio.conoce.cita", "texto\u0007oculto")).status).toBe(422);
  expect((await put("Inicio Cita", "x")).status).toBe(422);
  expect((await put("inicio.conoce.cita", "x", "votante")).status).toBe(403);
  let c = await (await call("/api/admin/contenido", "GET", undefined, cookies.coadmin)).json();
  expect(c.textos["inicio.conoce.cita"]).toBe("«Por ti, San Lorenzo»");
  expect((await put("inicio.conoce.cita", null)).status).toBe(200);
  c = await (await call("/api/admin/contenido", "GET", undefined, cookies.coadmin)).json();
  expect(c.textos).toEqual(initial.textos);
});

test("propuestas y cifras se guardan juntas", async () => {
  const body = { nombre: "Agua potable", categoria: "Servicios básicos", introduccion: "Agua para todos.\nCada barrio cuenta.",
    kpis: [{ etiqueta: "Comunidades", valor: "34" }, { etiqueta: "Plazo", valor: "30 meses" }] };
  const version = (await versiones()).propuestas["agua-potable"];
  const enDosLineas = await call("/api/admin/contenido/propuestas/agua-potable", "PUT", { ...body, nombre: "Agua\npotable", version }, cookies.coadmin);
  expect(enDosLineas.status).toBe(422);
  expect((await enDosLineas.json()).error).toBe("Nombre: escribe el texto en una sola línea");
  expect((await call("/api/admin/contenido/propuestas/agua-potable", "PUT", { ...body, version }, cookies.coadmin)).status).toBe(200);
  expect((await call("/api/admin/contenido/propuestas/no-existe", "PUT", { ...body, version }, cookies.coadmin)).status).toBe(404);
  const muchas = { ...body, version, kpis: Array.from({ length: 7 }, () => ({ etiqueta: "x", valor: "1" })) };
  expect((await call("/api/admin/contenido/propuestas/agua-potable", "PUT", muchas, cookies.coadmin)).status).toBe(422);
  const c = await (await call("/api/admin/contenido", "GET", undefined, cookies.coadmin)).json();
  expect(c.propuestas[0]).toMatchObject({ introduccion: "Agua para todos.\nCada barrio cuenta.", kpis: body.kpis });
});

test('repetir la semilla conserva originales, borradores y publicaciones', async () => {
  const before=await sql`SELECT contenido FROM tb_publicaciones ORDER BY id_publicacion`;
  const key='global.lema', original=initial.textos[key];
  expect((await call(`/api/admin/contenido/textos/${key}`, 'PUT', {valor:'Un lema editado.',version:null},cookies.coadmin)).status).toBe(200);
  await Promise.all([sql.begin(tx=>seedContent(tx)),sql.begin(tx=>seedContent(tx))]);
  const draft=await (await call('/api/admin/contenido','GET',undefined,cookies.coadmin)).json();
  expect(draft.textos[key]).toBe('Un lema editado.');
  expect(draft.originales[key]).toBe(original);
  expect(await sql`SELECT contenido FROM tb_publicaciones ORDER BY id_publicacion`).toEqual(before);
  const version=draft.versiones.textos[key];
  const reset=()=>call(`/api/admin/contenido/textos/${key}`,'PUT',{valor:null,version},cookies.coadmin);
  const replies=await Promise.all([reset(),reset()]);
  expect(replies.map(r=>r.status)).toEqual([200,200]);
  const restored=await (await call('/api/admin/contenido','GET',undefined,cookies.coadmin)).json();
  expect(restored.textos[key]).toBe(original);
  expect(restored.versiones.textos[key]).toBeUndefined();
});

test('cada texto del sitio acepta hasta su máximo y la API rechaza claves que el sitio no muestra', async () => {
  const save = async (clave: string, valor: string | null) =>
    call(`/api/admin/contenido/textos/${clave}`, 'PUT', { valor, version: (await versiones()).textos[clave] ?? null }, cookies.coadmin);
  const max = TEXTOS['global.lista'].max;
  expect((await save('global.lista', 'x'.repeat(max + 1))).status).toBe(422);
  expect((await save('global.lista', 'x'.repeat(max))).status).toBe(200);
  expect((await save('no.existe', 'Hola')).status).toBe(422);
  expect((await save('global.lista', null)).status).toBe(200);
});

test('subidas simultáneas de una misma foto dejan variantes completas y sin temporales', async () => {
  const buffer=await png();
  await Promise.all(Array.from({length:12},()=>savePhoto(buffer,MEDIA,'concurrente',[480,1280],true)));
  for(const width of [480,1280]) {
    const metadata=await sharp(join(MEDIA,`concurrente-${width}.webp`)).metadata();
    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(Math.min(width,1200));
  }
  expect((await readdir(MEDIA)).filter(name=>name.endsWith('.tmp'))).toEqual([]);
});

test("las fotos se validan por su contenido, se optimizan y pierden los metadatos", async () => {
  expect((await upload(new TextEncoder().encode("no soy una imagen"), "foto.jpg")).status).toBe(415);
  expect((await upload(await png(), "foto.png", "votante")).status).toBe(403);
  // Pocos bytes y muchos píxeles: se rechaza por sus medidas, con un aviso que lo dice.
  const grande = await upload(await sharp({ create: { width: 9000, height: 5000, channels: 3, background: "#ffffff" } }).jpeg().toBuffer(), "grande.jpeg");
  expect(grande.status).toBe(413);
  expect((await grande.json()).error).toBe("La foto mide 45 megapíxeles; el máximo es 40 (por ejemplo, 8000 × 5000 px). Redúcela y vuelve a subirla.");
  expect((await upload(await sharp(await png()).avif().toBuffer(), "foto.avif")).status).toBe(200);
  // HEIC y AVIF comparten contenedor: el códec decide. Un HEIC real no se puede generar aquí sin su códec.
  expect(formatProblem({ format: "heif", compression: "hevc" })).toBe(AVISO_HEIC);
  expect(formatProblem({ format: "heif", compression: "av1" })).toBeNull();
  expect(formatProblem({ format: "gif" })).toBe("Sube una foto JPG, PNG, WebP o AVIF");
  // JPEG con EXIF (autor y GPS ficticios): la versión guardada no debe conservarlo.
  const conExif = await sharp(await png(2000, 1000)).jpeg()
    .withExif({ IFD0: { Artist: "Prueba" }, IFD3: { GPSLatitudeRef: "N" } }).toBuffer();
  expect((await sharp(conExif).metadata()).exif).toBeDefined();
  const res = await upload(conExif, "foto.jpg");
  expect(res.status).toBe(200);
  const foto = await res.json();
  expect(foto).toMatchObject({ ancho: 2000, alto: 1000, anchos: [480, 960, 1600, 2000] });
  const guardada = await sharp(join(MEDIA, `${foto.nombre}-960.webp`)).metadata();
  expect(guardada).toMatchObject({ format: "webp", width: 960 });
  expect(guardada.exif).toBeUndefined();
  const pequena = await (await upload(await png(300, 200))).json();
  expect(pequena.anchos).toEqual([300]);
  // La misma foto otra vez (reintento, doble envío), incluso a la vez: se reutiliza, sin duplicar archivos.
  expect((await (await upload(conExif, "otra.jpg")).json()).idMedio).toBe(foto.idMedio);
  // Se cuenta antes y después: en Windows pueden quedar archivos de una ejecución anterior.
  const de640 = async () => (await Array.fromAsync(new Bun.Glob("*-640.webp").scan(MEDIA))).length;
  const antes = await de640();
  const nueva = await png(640, 480);
  const simultaneas = await Promise.all([upload(nueva), upload(nueva), upload(nueva)]);
  const idsSubidos = new Set(await Promise.all(simultaneas.map(async r => (await r.json()).idMedio)));
  expect(idsSubidos.size).toBe(1);
  expect(await de640()).toBe(antes + 1);
  // Durante el desarrollo el backend sirve el archivo; nombres raros no escapan de la carpeta.
  expect((await call(`/medios/${foto.nombre}-480.webp`)).status).toBe(200);
  expect((await call("/medios/..%2F..%2F.env")).status).toBe(404);
});

test("una foto PNG sin fondo conserva la transparencia en sus versiones (personas de «Mi equipo»)", async () => {
  const recortada = await sharp({ create: { width: 700, height: 820, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await png(300, 300), top: 260, left: 200 }]).png().toBuffer();
  const foto = await (await upload(recortada, "recortada.png")).json();
  const { data, info } = await sharp(join(MEDIA, `${foto.nombre}-480.webp`)).raw().toBuffer({ resolveWithObject: true });
  expect(info.channels).toBe(4);
  expect(data[3]).toBe(0);
});

test("biografía y obras guardan fotos existentes; el porcentaje no se guarda", async () => {
  const foto = await (await upload(await png())).json();
  const hito = { anios: "1990", titulo: "Raíces", texto: "Primer párrafo.\n\nSegundo párrafo.", idMedio: foto.idMedio, alt: "Carlos de niño" };
  const v = await versiones();
  expect((await call("/api/admin/contenido/biografia", "PUT", { hitos: [hito], version: v.biografia }, cookies.coadmin)).status).toBe(200);
  expect((await call("/api/admin/contenido/biografia", "PUT", { hitos: [{ ...hito, idMedio: 99999 }], version: v.biografia }, cookies.coadmin)).status).toBe(422);
  // El año solo admite cuatro cifras: ni letras ni años imposibles.
  for (const anios of ["19XX", "1990 a 1995", "185", "3000"])
    expect((await call("/api/admin/contenido/biografia", "PUT", { hitos: [{ ...hito, anios }], version: v.biografia }, cookies.coadmin)).status, anios).toBe(422);
  const obra = { nota: "Avanza la red.", hitos: [{ nombre: "Diseño", completado: true }, { nombre: "Obra", completado: false }],
    fotos: [{ idMedio: foto.idMedio, pie: "Tubería nueva" }] };
  expect((await call("/api/admin/contenido/obras/agua-potable", "PUT", { ...obra, version: v.obras["agua-potable"] }, cookies.coadmin)).status).toBe(200);
  const c = await (await call("/api/admin/contenido", "GET", undefined, cookies.coadmin)).json();
  expect(c.biografia).toEqual([{ anios: "1990", titulo: "Raíces", texto: hito.texto, alt: "Carlos de niño",
    foto: { idMedio: foto.idMedio, nombre: foto.nombre, ancho: 1200, alto: 800, anchos: [480, 960, 1200] } }]);
  expect(c.obras[0]).toMatchObject({ slug: "agua-potable", hitos: obra.hitos, fotos: [{ pie: "Tubería nueva", nombre: foto.nombre }] });
  expect(c.obras[0]).not.toHaveProperty("porcentaje");
});

test("el pie y la descripción de una foto admiten 300 caracteres y no más", async () => {
  const foto = await (await upload(await png())).json();
  const v = await versiones();
  const bio = (alt: string) => call("/api/admin/contenido/biografia", "PUT",
    { hitos: [{ anios: "1990", titulo: "Raíces", texto: "Texto.", idMedio: foto.idMedio, alt }], version: v.biografia }, cookies.coadmin);
  const obra = (pie: string) => call("/api/admin/contenido/obras/agua-potable", "PUT",
    { nota: "Avanza la red.", hitos: [], fotos: [{ idMedio: foto.idMedio, pie }], version: v.obras["agua-potable"] }, cookies.coadmin);
  expect((await bio("d".repeat(301))).status).toBe(422);
  expect((await obra("p".repeat(301))).status).toBe(422);
  expect((await bio("d".repeat(300))).status).toBe(200);
  expect((await obra("p".repeat(300))).status).toBe(200);
  const c = await (await call("/api/admin/contenido", "GET", undefined, cookies.coadmin)).json();
  expect(c.biografia[0].alt).toHaveLength(300);
  expect(c.obras.find((o: { slug: string }) => o.slug === "agua-potable").fotos[0].pie).toHaveLength(300);
});

const OBRA_VIDEOS = "/api/admin/contenido/obras/mercado-local";
const TIKTOK = "https://www.tiktok.com/@scout2015/video/6718335390845095173?lang=es";
const videoObra = (extra: object = {}, pie = "Así avanza la obra.") => ({ video: { enlace: TIKTOK, vertical: false, idPortada: null, ...extra }, pie });
const guardarEvidencias = async (fotos: unknown[], version?: string) =>
  call(OBRA_VIDEOS, "PUT", { nota: "Avanza.", hitos: [], fotos, version: version ?? (await versiones()).obras["mercado-local"] }, cookies.coadmin);

test("una obra guarda fotos y videos en orden, con su portada, y repetirlo no duplica nada", async () => {
  const [foto, portada] = await Promise.all([upload(await png()), upload(await png(1280, 720))].map(async r => (await r).json()));
  const fotos = [
    { idMedio: foto.idMedio, pie: "Tubería nueva" },
    videoObra({ idPortada: portada.idMedio }, "  Recorrido con los vecinos  "),
    videoObra({ enlace: "https://cdn.ejemplo.com/obra.mp4", vertical: true }, "Entrega de la obra"),
    videoObra({ enlace: "/medios/0123456789abcdef.mp4", vertical: true }, "Video subido"),
  ];
  const version = (await versiones()).obras["mercado-local"];
  const [first, again] = [await guardarEvidencias(fotos, version), await guardarEvidencias(fotos, version)];
  expect([first.status, again.status]).toEqual([200, 200]);
  expect((await again.json()).version).toBe((await first.json()).version);
  expect((await sql`SELECT count(*)::int AS n FROM tb_obra_fotos WHERE slug = 'mercado-local'`)[0].n).toBe(4);
  const guardadas = (await draft()).obras.find((o: { slug: string }) => o.slug === "mercado-local").fotos;
  expect(guardadas[0]).toMatchObject({ idMedio: foto.idMedio, pie: "Tubería nueva" });
  // TikTok dice el formato del video; un MP4 no, y se respeta el elegido.
  expect(guardadas[1]).toEqual({ pie: "Recorrido con los vecinos", video: {
    enlace: "https://www.tiktok.com/@scout2015/video/6718335390845095173", vertical: true,
    portada: { idMedio: portada.idMedio, nombre: portada.nombre, ancho: 1280, alto: 720, anchos: portada.anchos } } });
  expect(guardadas[2]).toEqual({ pie: "Entrega de la obra", video: { enlace: "https://cdn.ejemplo.com/obra.mp4", vertical: true, portada: null } });
  expect(guardadas[3]).toEqual({ pie: "Video subido", video: { enlace: "/medios/0123456789abcdef.mp4", vertical: true, portada: null } });
});

test("dos personas cambiando a la vez los videos de una obra: una gana y la otra recibe 409 sin pisarla", async () => {
  const loaded = (await versiones()).obras["mercado-local"];
  const replies = await Promise.all(["Primer video", "Segundo video"].map(pie => guardarEvidencias([videoObra({}, pie)], loaded)));
  expect(replies.map(r => r.status).sort()).toEqual([200, 409]);
  const winner = replies[0].status === 200 ? "Primer video" : "Segundo video";
  expect((await draft()).obras.find((o: { slug: string }) => o.slug === "mercado-local").fotos.map((f: { pie: string }) => f.pie)).toEqual([winner]);
});

test("una obra admite hasta 4 videos, valida cada uno y no cambia al rechazarlos", async () => {
  const antes = (await draft()).obras.find((o: { slug: string }) => o.slug === "mercado-local").fotos;
  const rechazo = async (fotos: unknown[]) => { const r = await guardarEvidencias(fotos); return [r.status, (await r.json()).error]; };
  expect(await rechazo(Array.from({ length: 5 }, () => videoObra()))).toEqual([422, AVISO_EVIDENCIAS]);
  expect(await rechazo([videoObra({ enlace: "https://ejemplo.com/video" })])).toEqual([422, "Video 1: Pega el enlace de un video de Facebook, TikTok, YouTube o Vimeo, o sube un video MP4."]);
  expect((await rechazo([videoObra({ idPortada: 999999 })]))[0]).toBe(422);
  expect((await rechazo([videoObra({}, "   ")]))[0]).toBe(422);
  expect((await rechazo([{ ...videoObra(), idMedio: 1 }]))[0]).toBe(422);
  expect((await draft()).obras.find((o: { slug: string }) => o.slug === "mercado-local").fotos).toEqual(antes);
  expect((await guardarEvidencias(Array.from({ length: 4 }, () => videoObra()))).status).toBe(200);
});

test("publicar congela el contenido, calcula lo pendiente y agrupa la cola", async () => {
  const pendientes = async () => (await (await call("/api/admin/publicaciones/pendientes", "GET", undefined, cookies.coadmin)).json()).cambios;
  expect(await pendientes()).toEqual(expect.arrayContaining([{ tipo: 'Propuesta', descripcion: 'Agua potable' }]));
  expect((await call("/api/admin/publicaciones", "POST", { confirmacion: PASSWORD }, cookies.votante)).status).toBe(403);
  expect((await call("/api/admin/publicaciones", "POST", {}, cookies.coadmin)).status).toBe(422);
  expect((await call("/api/admin/publicaciones", "POST", { confirmacion: "no-es-la-clave" }, cookies.coadmin)).status).toBe(403);
  expect(await pendientes()).toEqual(expect.arrayContaining([{ tipo: 'Propuesta', descripcion: 'Agua potable' }]));
  const primera = await (await call("/api/admin/publicaciones", "POST", { confirmacion: PASSWORD }, cookies.coadmin)).json();
  const segunda = await (await call("/api/admin/publicaciones", "POST", { confirmacion: PASSWORD }, cookies.admin)).json();
  expect(segunda.id).toBe(primera.id); // sigue en cola: se reemplaza, no se compila dos veces
  expect(await pendientes()).toEqual([]); // lo enviado a publicar ya no cuenta como pendiente
  // En cola todavía no es público; al compilarse sí, sin sesión.
  expect((await (await call("/api/contenido/publicado")).json()).textos).toEqual(initial.textos);
  const [tomada] = await callPg<{ id_publicacion: number; contenido: { propuestas: unknown[] } }>(sql, "publicationClaim");
  expect(tomada.id_publicacion).toBe(primera.id);
  expect(tomada.contenido.propuestas).toHaveLength(8);
  expect(await callPg(sql, "publicationClaim")).toEqual([]);
  // Mientras compila, pulsar «Publicar» otra vez devuelve la misma publicación en vez de crear otra.
  const repetida = await call("/api/admin/publicaciones", "POST", { confirmacion: PASSWORD }, cookies.admin);
  expect(repetida.status).toBe(200);
  expect(await repetida.json()).toEqual({ id: primera.id, estado: "publicando" });
  const publicado = await call("/api/contenido/publicado");
  expect(publicado.status).toBe(200);
  expect((await publicado.json()).propuestas).toHaveLength(8);
  await callPg(sql, "publicationFinish", [tomada.id_publicacion, true, null]);
  expect(await pendientes()).toEqual([]);
  expect((await call("/api/admin/publicaciones", "POST", { confirmacion: PASSWORD }, cookies.coadmin)).status).toBe(409);
  await call("/api/admin/contenido/textos/inicio.contacto.texto", "PUT", { valor: "Escríbenos.", version: null }, cookies.coadmin);
  expect(await pendientes()).toEqual([{ tipo: "Texto", descripcion: "inicio.contacto.texto" }]);
  // Una publicación fallida no reemplaza a la vigente, y el borrador nunca es público.
  const fallida = await (await call("/api/admin/publicaciones", "POST", { confirmacion: PASSWORD }, cookies.coadmin)).json();
  await callPg(sql, "publicationClaim");
  await callPg(sql, "publicationFinish", [fallida.id, false, "error"]);
  expect((await (await call("/api/contenido/publicado")).json()).textos).toEqual(initial.textos);
  const historial = await (await call("/api/admin/publicaciones?pagina=1", "GET", undefined, cookies.coadmin)).json();
  expect(historial).toMatchObject({ total: 3, pagina: 1, porPagina: 10, publicaciones: [
    { id: fallida.id, estado: "fallida" }, { id: primera.id, estado: "publicada" },
    { estado:'publicada' },
  ] });
  expect((await (await call("/api/admin/publicaciones?pagina=5", "GET", undefined, cookies.coadmin)).json()).total).toBe(3);
});

test("dos personas editando lo mismo: gana la primera y la segunda recibe 409; repetir es seguro", async () => {
  const v = await versiones(); // lo que ambas cargaron
  const texto = (valor: string, version: string | null) =>
    call("/api/admin/contenido/textos/pie.nombre", "PUT", { valor, version }, cookies.coadmin);
  expect((await texto("CARLOS A.", v.textos["pie.nombre"] ?? null)).status).toBe(200);
  expect((await texto("CARLOS A.", v.textos["pie.nombre"] ?? null)).status).toBe(200); // doble clic: sin cambios
  const conflicto = await texto("OTRO NOMBRE", v.textos["pie.nombre"] ?? null);        // la segunda persona
  expect(conflicto.status).toBe(409);
  expect((await conflicto.json()).error).toContain("Otra persona");
  const c = await (await call("/api/admin/contenido", "GET", undefined, cookies.coadmin)).json();
  expect(c.textos["pie.nombre"]).toBe("CARLOS A.");

  const propuesta = (nombre: string) => call("/api/admin/contenido/propuestas/educacion", "PUT", {
    nombre, categoria: "Aprendizaje", introduccion: "Intro.", kpis: [], version: v.propuestas.educacion,
  }, cookies.coadmin);
  expect((await propuesta("Educación de calidad")).status).toBe(200);
  expect((await propuesta("Otro nombre")).status).toBe(409);

  const obra = (nota: string) => call("/api/admin/contenido/obras/educacion", "PUT",
    { nota, hitos: [], fotos: [], version: v.obras.educacion }, cookies.coadmin);
  expect((await obra("Primera nota.")).status).toBe(200);
  expect((await obra("Segunda nota.")).status).toBe(409);

  const bio = (titulo: string) => call("/api/admin/contenido/biografia", "PUT", {
    hitos: [{ anios: "2000", titulo, texto: "Texto.", idMedio: null, alt: null }], version: v.biografia,
  }, cookies.coadmin);
  expect((await bio("Primer título")).status).toBe(200);
  expect((await bio("Primer título")).status).toBe(200); // idempotente aunque la versión ya no sea la actual
  expect((await bio("Segundo título")).status).toBe(409);

  // Cinco «Publicar» simultáneos (varias pestañas o personas): una sola publicación.
  const antes = (await sql`SELECT count(*)::int AS n FROM tb_publicaciones`)[0].n;
  const respuestas = await Promise.all(Array.from({ length: 5 }, (_, i) =>
    call("/api/admin/publicaciones", "POST", { confirmacion: PASSWORD }, cookies[i % 2 ? "admin" : "coadmin"])));
  expect(respuestas.map(r => r.status)).toEqual([200, 200, 200, 200, 200]);
  const ids = new Set(await Promise.all(respuestas.map(async r => (await r.json()).id)));
  expect(ids.size).toBe(1);
  expect((await sql`SELECT count(*)::int AS n FROM tb_publicaciones`)[0].n).toBe(antes + 1);
});

test('lo que se publica no mezcla dos guardados hechos mientras se lee el borrador', async () => {
  const saveText = async (clave: string, valor: string) => expect((await call(`/api/admin/contenido/textos/${clave}`, "PUT",
    { valor, version: (await draft()).versiones.textos[clave] ?? null }, cookies.coadmin)).status).toBe(200);
  await saveText("global.lema", `Cambio previo ${crypto.randomUUID()}`);
  const { versiones: v, propuestas } = await draft();
  const { slug, ...proposal } = propuestas.find((p: { slug: string }) => p.slug === "agua-potable");
  const marca = `Lectura ${crypto.randomUUID().slice(0, 8)}`;

  // Se intercalan dos guardados en orden (texto y después propuesta) justo después de leer los textos;
  // el resto de lecturas espera a que terminen.
  let armed = true, release!: () => void;
  const saved = new Promise<void>(r => { release = r; });
  const intercept = <T extends object>(db: T): T => new Proxy(db, {
    get(target, prop) {
      const value = Reflect.get(target, prop) as Function;
      if (prop === "begin") return (...args: unknown[]) => {
        const fn = args.pop() as (tx: T) => unknown;
        return value.call(target, ...args, (tx: T) => fn(intercept(tx)));
      };
      if (prop !== "unsafe") return typeof value === "function" ? value.bind(target) : value;
      return async (query: string, params?: unknown[]) => {
        if (!armed || !query.includes(" FROM fn_")) return value.call(target, query, params);
        if (!query.includes("fn_texts_list(")) { await saved; return value.call(target, query, params); }
        const rows = await value.call(target, query, params);
        armed = false;
        await saveText("pie.nombre", marca);
        expect((await call(`/api/admin/contenido/propuestas/${slug}`, "PUT",
          { ...proposal, nombre: marca, version: v.propuestas[slug] }, cookies.coadmin)).status).toBe(200);
        release();
        return rows;
      };
    },
  });
  const authorization = createAuthorization(sql, createSecurity(config));
  const confirmation = createConfirmation(sql, createAttempts(sql), { async send() {} });
  const { id } = await createContent(intercept(sql), authorization, confirmation).publish(cookies.coadmin.split("=")[1], PASSWORD, "127.0.0.1");
  expect(armed).toBe(false);
  const after = await draft();
  expect([after.textos["pie.nombre"], after.propuestas.find((p: { slug: string }) => p.slug === slug).nombre]).toEqual([marca, marca]);
  const [{ contenido }] = await sql`SELECT contenido FROM tb_publicaciones WHERE id_publicacion = ${id}`;
  const conTexto = contenido.textos["pie.nombre"] === marca;
  const conPropuesta = contenido.propuestas.find((p: { slug: string }) => p.slug === slug).nombre === marca;
  expect({ conTexto, conPropuesta }).toEqual({ conTexto, conPropuesta: conTexto });
});
