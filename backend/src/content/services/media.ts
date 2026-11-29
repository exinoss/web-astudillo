import type { SQL } from 'bun';
import { link, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { PERMISSIONS } from '../../auth/permissions';
import type { Authorization } from '../../auth/types';
import { AVISO_HEIC, AVISO_VIDEO_GRANDE, avisoMegapixeles, FORMATOS_FOTO, MAX_BYTES_FOTO, MAX_BYTES_VIDEO, MAX_MB_FOTO, MAX_PIXELES } from '../../contracts/media';
import { videoLinkProblem, videoSource } from '../../contracts/video';
import { fetchVideoCover } from './video-cover';
import { callPg } from '../../db/call';
import { ApiError } from '../../http';
import { sha256 } from '../../security';
import type { Photo } from '../types';

// 2000: los banners de la portada ocupan todo el ancho, hasta 1947 px.
const WIDTHS = [480, 960, 1600, 2000];
const FORMATS = new Set(['jpeg', 'png', 'webp']);
const WRONG_FORMAT = `Sube una foto ${FORMATOS_FOTO}`;

type MediaRow = { id_medio: number; nombre: string; ancho: number; alto: number; anchos: number[] };

/** Convierte una fila de medios en la foto que entrega la API. */
export const toPhoto = (row: MediaRow): Photo => ({
  idMedio: row.id_medio, nombre: row.nombre, ancho: row.ancho, alto: row.alto, anchos: row.anchos,
});

/** Las fotos que existen entre las pedidas; una borrada no aparece en el mapa. */
export async function photosById(sql: SQL, ids: number[]) {
  const unique = [...new Set(ids)];
  if (!unique.length) return new Map<number, Photo>();
  const rows = await callPg<MediaRow>(sql, 'mediaDetails', [unique.join(',')]);
  return new Map(rows.map(row => [row.id_medio, toPhoto(row)]));
}

/** Null si la foto se puede guardar; si no, el aviso. HEIC y AVIF comparten contenedor (`heif`) y se distinguen por el códec. */
export function formatProblem({ format, compression }: { format?: string; compression?: string }) {
  if (format === 'heif') return compression === 'av1' ? null : compression === 'hevc' ? AVISO_HEIC : WRONG_FORMAT;
  return format && FORMATS.has(format) ? null : WRONG_FORMAT;
}

/** Escribe `target` desde un temporal, una sola vez: si ya existe, lo deja como está. */
async function writeOnce(target: string, write: (temporary: string) => Promise<unknown>) {
  const temporary = `${target}.${randomBytes(4).toString('hex')}.tmp`;
  try {
    await write(temporary);
    // Windows no reemplaza un archivo que otro envío está leyendo.
    await link(temporary, target).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') throw error;
    });
  } finally {
    await rm(temporary, { force: true });
  }
}

/** Lee las medidas de la foto y rechaza la que no se puede guardar. */
async function checkPhoto(input: Buffer) {
  // Leer las medidas no abre la imagen: el tope de píxeles se comprueba aquí para avisar con un mensaje claro.
  const metadata = await sharp(input, { limitInputPixels: false }).metadata()
    .catch(() => { throw new ApiError(415, WRONG_FORMAT); });
  const problem = formatProblem(metadata);
  if (problem) throw new ApiError(415, problem);
  const pixels = (metadata.width ?? 0) * (metadata.height ?? 0);
  if (pixels > MAX_PIXELES) throw new ApiError(413, avisoMegapixeles(pixels));
  return metadata;
}

/** Valida la foto por su contenido y la guarda sin metadatos como `<nombre>-<ancho>.webp` en cada ancho que cabe (todos con `allSizes`). */
export async function savePhoto(input: Buffer, dir: string, name: string, sizes: number[], allSizes = false) {
  const metadata = await checkPhoto(input);
  // Orientaciones EXIF 5 a 8 giran la foto 90°: ancho y alto se intercambian.
  const turned = (metadata.orientation ?? 1) >= 5;
  const width = (turned ? metadata.height : metadata.width) ?? 0;
  const height = (turned ? metadata.width : metadata.height) ?? 0;
  const widths = allSizes ? sizes : sizes.filter(w => w < width).concat(Math.min(width, sizes.at(-1)!))
    .filter((w, i, all) => all.indexOf(w) === i).sort((a, b) => a - b);
  const base = sharp(input, { limitInputPixels: MAX_PIXELES }).rotate();
  await mkdir(dir, { recursive: true });
  // Una versión detrás de otra: abierta, la foto completa ocupa ancho × alto × canales en memoria, y abrirla
  // para todas a la vez multiplicaría ese pico. Reducir desde una versión ya reducida cambiaría el resultado.
  for (const w of widths) {
    await writeOnce(join(dir, `${name}-${w}.webp`),
      temporary => base.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(temporary));
  }
  return { width, height, widths };
}

/** Servicio para subir fotos y videos y guardar las portadas de los videos. */
export function createMedia(sql: SQL, authorization: Authorization, mediaDir: string, fetchCover = fetchVideoCover) {
  async function store(actor: number, input: Buffer): Promise<Photo> {
    // Idempotente: la misma foto otra vez (reintento, doble envío) devuelve la ya guardada.
    const hash = sha256(input);
    const [existing] = await callPg<MediaRow>(sql, 'mediaByHash', [hash]);
    if (existing) return toPhoto(existing);
    const name = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}`;
    const { width, height, widths } = await savePhoto(input, mediaDir, name, WIDTHS);
    const [row] = await callPg<MediaRow>(sql, 'mediaCreate', [actor, name, width, height, widths.join(','), hash]);
    if (row) return toPhoto(row);
    // Otra subida simultánea del mismo archivo ganó: se usa la suya y se borran estos archivos.
    await Promise.all(widths.map(w => `${name}-${w}.webp`).map(file => rm(join(mediaDir, file), { force: true })));
    const [winner] = await callPg<MediaRow>(sql, 'mediaByHash', [hash]);
    if (!winner) throw new ApiError(403, 'Permiso insuficiente');
    return toPhoto(winner);
  }

  /** Guarda el fotograma como `<código>.jpg` para la vista previa en redes, que no siempre acepta WebP. */
  async function storeFrame(frame: Buffer, code: string) {
    await checkPhoto(frame);
    await writeOnce(join(mediaDir, `${code}.jpg`), temporary => sharp(frame, { limitInputPixels: MAX_PIXELES }).rotate()
      .resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 80 }).toFile(temporary));
  }

  return {
    async upload(access: string | undefined, file: File): Promise<Photo> {
      const actor = await authorization.require(access, PERMISSIONS.mediaUpload);
      if (file.size > MAX_BYTES_FOTO) throw new ApiError(413, `La foto supera los ${MAX_MB_FOTO} MB`);
      return store(actor.id_usuario, Buffer.from(await file.arrayBuffer()));
    },

    /** Guarda el MP4 tal cual como `/medios/<código>.mp4`; el mismo archivo da siempre el mismo enlace. */
    async uploadVideo(access: string | undefined, video: File, frame: File) {
      await authorization.require(access, PERMISSIONS.mediaUpload);
      if (video.size > MAX_BYTES_VIDEO) throw new ApiError(413, AVISO_VIDEO_GRANDE);
      if (frame.size > MAX_BYTES_FOTO) throw new ApiError(413, `La foto supera los ${MAX_MB_FOTO} MB`);
      const input = new Uint8Array(await video.arrayBuffer());
      if (new TextDecoder().decode(input.subarray(4, 8)) !== 'ftyp') throw new ApiError(415, 'Sube un video MP4');
      const code = sha256(input).slice(0, 16);
      await mkdir(mediaDir, { recursive: true });
      await storeFrame(Buffer.from(await frame.arrayBuffer()), code);
      await writeOnce(join(mediaDir, `${code}.mp4`), temporary => Bun.write(temporary, input));
      return { enlace: `/medios/${code}.mp4` };
    },

    async videoCover(access: string | undefined, link: string): Promise<Photo> {
      const actor = await authorization.require(access, PERMISSIONS.mediaUpload);
      const source = videoSource(link);
      if (!source) throw new ApiError(422, `Video: ${videoLinkProblem(link)}`);
      const image = await fetchCover(source, MAX_BYTES_FOTO).catch(() => null);
      if (!image) throw new ApiError(422, 'No se pudo obtener la imagen de este video. Sube una portada.');
      return store(actor.id_usuario, image);
    },
  };
}
