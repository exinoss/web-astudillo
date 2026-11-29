// Formatos que se pueden subir: el panel y las alertas los ofrecen y el backend los comprueba por su contenido.
export const ACEPTA_FOTOS = 'image/jpeg,image/png,image/webp,image/avif';
export const FORMATOS_FOTO = 'JPG, PNG, WebP o AVIF';
export const MAX_MB_FOTO = 8;
export const MAX_BYTES_FOTO = MAX_MB_FOTO * 1024 * 1024;
// Tope de píxeles por debajo del de sharp: una imagen «bomba» pequeña en bytes no agota la memoria del servidor
// ni la del navegador que la muestra (una JPEG de 100 MP puede pesar 4 MB).
export const MAX_PIXELES = 40_000_000;
/** Aviso para una foto que pasa del máximo de megapíxeles. */
export const avisoMegapixeles = (pixeles: number) =>
  `La foto mide ${(pixeles / 1e6).toLocaleString('es', { maximumFractionDigits: 1 })} megapíxeles; `
  + `el máximo es ${MAX_PIXELES / 1e6} (por ejemplo, 8000 × 5000 px). Redúcela y vuelve a subirla.`;
export const ACEPTA_VIDEO = 'video/mp4';
export const MAX_MB_VIDEO = 95;
export const MAX_BYTES_VIDEO = MAX_MB_VIDEO * 1024 * 1024;
export const AVISO_VIDEO_GRANDE = `El video supera los ${MAX_MB_VIDEO} MB.`;
export const AVISO_HEIC = 'Las fotos HEIC no se pueden subir: súbela desde el mismo iPhone o envíatela por WhatsApp y prueba de nuevo.';
