import type { ImageView } from "../comun/fotos";
import { tiraHtml } from "../comun/tira";
import { tarjetaVideo } from "../acerca-de-nosotros/acerca-de-carlos/video";

const TARJETA = "w-[calc((100%-2rem)/3)] shrink-0 snap-start max-laptop:w-[calc((100%-1rem)/2)] max-tablet:w-[85%]";
const SIZES = "(max-width: 760px) 85vw, (max-width: 1100px) 50vw, 380px";

/** Tira de la sección de videos de la portada: tarjetas verticales, 3 a la vista en escritorio, 2 en tablet y 1 en celular. */
export const tiraVideosPortada = (videos: { title: string; url: string; vertical: boolean; cover: ImageView }[]) =>
  tiraHtml("Videos", videos.map((v) => tarjetaVideo(v, "9:16", SIZES, TARJETA)).join(""), "videos", "mt-4");
