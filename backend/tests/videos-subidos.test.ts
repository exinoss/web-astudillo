import { afterAll, beforeAll, expect, test } from "bun:test";
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { MAX_BYTES_VIDEO } from "../src/contracts/media";
import { migrate } from "../src/db/migrate";
import { testApp } from "./helpers";

const MEDIA = "medios-pruebas-videos";
const { sql, cookies, call, account, resetAccounts } = testApp(MEDIA);

/** Cabecera `ftyp` de un MP4 seguida de bytes de relleno. */
const mp4 = (relleno = 64) => new Uint8Array([0, 0, 0, 24, ...new TextEncoder().encode("ftypisom"), 0, 0, 2, 0, ...new TextEncoder().encode("isomiso2"), ...new Uint8Array(relleno).fill(7)]);
const fotograma = () => sharp({ create: { width: 1080, height: 1920, channels: 3, background: "#063176" } }).jpeg().toBuffer();

/** Sube desde el panel un video con su fotograma. */
async function subir(video: Uint8Array, who = "coadmin") {
  const form = new FormData();
  form.append("video", new File([new Uint8Array(video)], "video.mp4", { type: "video/mp4" }));
  form.append("fotograma", new File([new Uint8Array(await fotograma())], "fotograma.jpg", { type: "image/jpeg" }));
  return call("/api/admin/medios/video", "POST", form, cookies[who]);
}

beforeAll(async () => {
  await migrate(sql);
  await resetAccounts();
  await account("coadmin", "coadmin");
  await account("votante", "votante");
});
afterAll(async () => {
  await rm(MEDIA, { recursive: true, force: true }).catch(() => {});
  await sql.close();
});

test("solo quien sube fotos puede subir videos, y solo MP4 de hasta 95 MB", async () => {
  expect((await subir(mp4(), "votante")).status).toBe(403);
  expect((await subir(new Uint8Array(await fotograma()))).status).toBe(415);
  const grande = new Uint8Array(MAX_BYTES_VIDEO + 1);
  grande.set(mp4());
  expect((await subir(grande)).status).toBe(413);
});

test("el video se guarda tal cual y repetir la subida, también a la vez, da el mismo enlace sin duplicar archivos", async () => {
  const video = mp4(4096);
  const respuestas = await Promise.all([subir(video), subir(video)]);
  expect(respuestas.map(r => r.status)).toEqual([200, 200]);
  const [{ enlace }, otra] = await Promise.all(respuestas.map(r => r.json()));
  expect(otra.enlace).toBe(enlace);
  expect((await (await subir(video)).json()).enlace).toBe(enlace);
  const codigo = enlace.match(/^\/medios\/([a-f0-9]{16})\.mp4$/)![1];
  expect((await readdir(MEDIA)).sort()).toEqual([`${codigo}.jpg`, `${codigo}.mp4`]);
  expect(new Uint8Array(await Bun.file(join(MEDIA, `${codigo}.mp4`)).arrayBuffer())).toEqual(video);
  expect(await sharp(join(MEDIA, `${codigo}.jpg`)).metadata()).toMatchObject({ format: "jpeg", width: 1080 });
});
