import { codigoVideoSubido } from "../../../../../backend/src/contracts/video";
import { contentRepository } from "../../data";
import type { UploadedPicture } from "../../data/types";

export interface VideoSubido { codigo: string; titulo: string; url: string; vertical: boolean; cover: UploadedPicture | null }

/** MP4 subidos al sitio que están publicados, uno por archivo, con el título con que se muestran (en las obras, su pie). */
export async function videosSubidos(): Promise<VideoSubido[]> {
  const [alcalde, conoceMas, carruseles, obras] = await Promise.all([
    contentRepository.getAboutCarlosPage("por-que-quiero-ser-alcalde"), contentRepository.getAboutCarlosPage("conoce-mas"),
    contentRepository.getHomeCarousels(), contentRepository.getWorks(),
  ]);
  const todos = [
    ...alcalde.videos, ...conoceMas.videos,
    ...carruseles.pieces.flatMap((p) => ("video" in p ? [p.video] : [])),
    ...carruseles.videos,
    ...obras.flatMap((o) => o.evidence.flatMap((e) => ("video" in e ? [{ ...e.video, title: e.caption }] : []))),
  ];
  const porCodigo = new Map<string, VideoSubido>();
  for (const v of todos) {
    const codigo = codigoVideoSubido(v.url);
    if (codigo && !porCodigo.has(codigo)) porCodigo.set(codigo, { codigo, titulo: v.title, url: v.url, vertical: v.vertical, cover: v.cover });
  }
  return [...porCodigo.values()];
}
