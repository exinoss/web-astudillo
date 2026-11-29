// Lo usan el backend para validar y normalizar el enlace, y el frontend para montar el reproductor.

type VideoProvider = 'youtube' | 'facebook' | 'tiktok' | 'vimeo' | 'mp4';

export interface VideoSource {
  provider: VideoProvider;
  url: string;
  embed: string;
  vertical: boolean;
}

export const VIDEO_URL_MAX = 500;
export const PROVIDER_NAMES: Record<VideoProvider, string> = {
  youtube: 'YouTube', facebook: 'Facebook', tiktok: 'TikTok', vimeo: 'Vimeo', mp4: 'el enlace',
};

const VIDEO_SUBIDO = /^\/medios\/([a-f0-9]{16})\.mp4$/;

/** Código de un MP4 subido al sitio (`/medios/<código>.mp4`); null si el enlace es de otro sitio. */
export const codigoVideoSubido = (enlace: string) => VIDEO_SUBIDO.exec(enlace.trim())?.[1] ?? null;

/** Ruta de la página para compartir un MP4 subido (`/videos/<código>/`); null si el video está en otra plataforma. */
export function paginaVideoSubido(enlace: string) {
  const codigo = codigoVideoSubido(enlace);
  return codigo && `/videos/${codigo}/`;
}

/** Dominio del enlace sin `www.` ni los prefijos de las versiones móviles. */
const host = (url: URL) => url.hostname.toLowerCase().replace(/^(www|m|web|mobile)\./, '');

/** Reconoce un enlace de video admitido; null si no es de un proveedor admitido o no es seguro. */
export function videoSource(value: string): VideoSource | null {
  const text = value.trim();
  if (!text || text.length > VIDEO_URL_MAX) return null;
  if (codigoVideoSubido(text)) return { provider: 'mp4', vertical: false, url: text, embed: text };
  let url: URL;
  try { url = new URL(text); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const name = host(url);
  const path = url.pathname.split('/').filter(Boolean);

  if (name === 'youtube.com' || name === 'youtu.be') {
    const short = path[0] === 'shorts';
    const id = name === 'youtu.be' ? path[0] : short || path[0] === 'embed' || path[0] === 'live' ? path[1] : url.searchParams.get('v');
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return {
      provider: 'youtube', vertical: short,
      url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
      embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
    };
  }
  if (name === 'facebook.com') {
    const reel = path[0] === 'reel' && /^\d{5,25}$/.test(path[1] ?? '');
    const watch = path[0] === 'watch' && /^\d{5,25}$/.test(url.searchParams.get('v') ?? '');
    // /<página>/videos/<id> y la forma antigua /<página>/videos/<título>/<id>.
    const video = (path.length === 3 || path.length === 4) && path[1] === 'videos'
      && /^[\w.-]{1,100}$/.test(path[0]) && /^\d{5,25}$/.test(path.at(-1)!);
    if (!reel && !watch && !video) return null;
    const href = reel ? `https://www.facebook.com/reel/${path[1]}/`
      : watch ? `https://www.facebook.com/watch/?v=${url.searchParams.get('v')}`
      : `https://www.facebook.com/${path.join('/')}/`;
    const size = reel ? 'width=267&height=476' : 'width=560&height=315';
    return {
      provider: 'facebook', vertical: reel, url: href,
      embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false&autoplay=true&${size}`,
    };
  }
  if (name === 'tiktok.com') {
    const valid = path.length === 3 && /^@[\w.]{2,40}$/.test(path[0]) && path[1] === 'video' && /^\d{10,25}$/.test(path[2]);
    if (!valid) return null;
    return {
      provider: 'tiktok', vertical: true, url: `https://www.tiktok.com/${path.join('/')}`,
      embed: `https://www.tiktok.com/player/v1/${path[2]}?autoplay=1&rel=0`,
    };
  }
  if (name === 'vimeo.com' || name === 'player.vimeo.com') {
    const index = path.findIndex(part => /^\d{5,12}$/.test(part));
    if (index < 0) return null;
    const id = path[index];
    const hash = url.searchParams.get('h') ?? path[index + 1];
    const privateHash = hash && /^[a-f0-9]{6,20}$/i.test(hash) ? hash : null;
    return {
      provider: 'vimeo', vertical: false,
      url: `https://vimeo.com/${id}${privateHash ? `/${privateHash}` : ''}`,
      embed: `https://player.vimeo.com/video/${id}?autoplay=1${privateHash ? `&h=${privateHash}` : ''}`,
    };
  }
  if (/\.mp4$/i.test(url.pathname)) {
    // El navegador reproduce el MP4: se exige un dominio para evitar IP literales y nombres de red local.
    const domain = url.hostname.toLowerCase().replace(/\.$/, '');
    if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(domain) || !/[a-z]/.test(domain.split('.').at(-1)!)
      || /(?:^|\.)(?:localhost|local|internal|lan|home|corp|intranet|test|invalid|home\.arpa)$/.test(domain)) return null;
    url.hash = '';
    return { provider: 'mp4', vertical: false, url: url.href, embed: url.href };
  }
  return null;
}

/** Si el enlace dice el formato del video; si no (Facebook sin «reel», Vimeo y MP4), lo elige quien lo añade. */
export const formatoEnEnlace = (s: VideoSource) => s.provider === 'youtube' || s.provider === 'tiktok' || (s.provider === 'facebook' && s.vertical);

/** Por qué una plataforma no deja mostrar un video en el sitio. */
export type MotivoNoInsertable = 'bloqueado' | 'no-existe';

/** Aviso para la API y el panel cuando la plataforma no deja mostrar el video en el sitio. */
export function avisoNoInsertable(provider: VideoProvider, motivo: MotivoNoInsertable) {
  if (motivo === 'no-existe') return 'Este video no existe o es privado. Revisa el enlace o hazlo público.';
  if (provider === 'facebook') return 'Facebook no permite mostrar este video en otros sitios, normalmente por la música. Elige otro, quítale la música o súbelo a YouTube.';
  if (provider === 'youtube') return 'YouTube no permite mostrar este video en otros sitios porque su dueño lo desactivó. Elige otro.';
  return 'Vimeo no permite mostrar este video en este sitio. Cambia su privacidad para permitir insertarlo o elige otro.';
}

const SHORT_LINK ='Es un enlace corto para compartir y no se puede reproducir en la página. Ábrelo en el navegador y copia el enlace de la barra de direcciones';

/** Mensaje para el panel y la API cuando el enlace no es admitido; explica los enlaces cortos de compartir. */
export function videoLinkProblem(value: string) {
  let url: URL | null = null;
  try { url = new URL(value.trim()); } catch { url = null; }
  const name = url ? host(url) : '';
  const path = url?.pathname.split('/').filter(Boolean) ?? [];
  if (name === 'facebook.com' && path[0] === 'share' || name === 'fb.watch')
    return `${SHORT_LINK}: empieza por facebook.com/reel/ o contiene /videos/.`;
  if (name === 'vm.tiktok.com' || name === 'vt.tiktok.com' || (name === 'tiktok.com' && path[0] === 't'))
    return `${SHORT_LINK}: tiene la forma tiktok.com/@usuario/video/…`;
  return 'Pega el enlace de un video de Facebook, TikTok, YouTube o Vimeo, o sube un video MP4.';
}
