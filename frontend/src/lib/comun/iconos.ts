// Trazados de los iconos del sitio (24×24, trazo). Los usan Icon.astro y los scripts que
// generan HTML en el navegador, así ambos dibujan exactamente lo mismo.
export const ICON_PATHS: Record<string, string> = {
  arrow: "M5 12h14m-6-6 6 6-6 6",
  chevron: "m6 9 6 6 6-6",
  chevronLeft: "m15 18-6-6 6-6",
  chevronRight: "m9 18 6-6-6-6",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  collapse: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",
  obras: "M4 20h16M6 16v-3M10 16V9M14 16v-5M18 16V5",
  water: "M12 3s-7 8-7 12a7 7 0 0 0 14 0c0-4-7-12-7-12Zm-3 12a3 3 0 0 0 3 3",
  sport: "M6.5 8.5v7M4 10v3M17.5 8.5v7M20 10v3M6.5 12h11",
  market:
    "M4 10v10h16V10M3 10l2-6h14l2 6M3 10c0 3 4 3 4 0 0 3 5 3 5 0 0 3 5 3 5 0 0 3 4 3 4 0M9 20v-6h6v6",
  bag: "M5 8h14l-1 13H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2m-6 4a3 3 0 0 0 6 0",
  bus: "M5 17V5q0-2 7-2t7 2v12H5Zm0-9h14M8 13h1m6 0h1M7 17v3m10-3v3",
  leaf: "M12 21v-9m0 0C12 8 9 5 5 5c0 4 3 7 7 7Zm0 0c0-4 3-7 7-7 0 4-3 7-7 7Z",
  book: "M12 5v16M12 5C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 1Z",
  tech: "M8 8h8v8H8zM10 3v3m4-3v3m-4 12v3m4-3v3M3 10h3m-3 4h3m12-4h3m-3 4h3",
  idea: "M9 18h6m-6 3h6M8 15a7 7 0 1 1 8 0l-1 3H9l-1-3Zm4-15v2M1 8h2m18 0h2",
  alert: "m12 3 10 18H2L12 3Zm0 6v5m0 3v1",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  chat: "M21 11a9 9 0 0 1-9 9H3l1-5a9 9 0 1 1 17-4ZM8 11h.01m4 0h.01m4 0h.01",
  location:
    "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  user: "M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z",
  person:
    "M15 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0M3 9l9 2 9-2M12 11v5m0 0-5 6m5-6 5 6",
  close: "m6 6 12 12M6 18 18 6",
  logout: "M10 17l5-5-5-5M15 12H3M21 3v18",
  chevronUp: "m6 15 6-6 6 6",
  zoomIn:
    "M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm3 9.5-4.9-4.9M8.5 11h5M11 8.5v5",
  zoomOut:
    "M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm3 9.5-4.9-4.9M8.5 11h5",
  grayscale: "M5 5v14M9.5 5v14M14 5v14M18.5 5v14",
  contrastHalf: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 3v18",
  contrastNegative: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18",
  lightBg: "M4.5 5.5h15v13h-15zM4.5 9.5h15",
  underlineLinks: "M7 4v6a5 5 0 0 0 10 0V4M5 20h14",
  readableFont: "m6 20 6-16 6 16M8.5 14.5h7",
  reduceMotion: "M9.5 5v14M14.5 5v14",
  reset: "M20 12a8 8 0 1 1-2.3-5.6M20.5 3.5v5h-5",
  menu: "M4 6h16M4 12h16M4 18h16",
  check: "m5 12 4 4L19 6",
  external:
    "M14 3h7v7m0-7L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5",
  facebook:
    "M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.026 4.388 11.02 10.125 11.927v-8.436H7.078v-3.49h3.047V9.414c0-3.025 1.792-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.97H15.83c-1.49 0-1.956.931-1.956 1.887v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.093 24 18.1 24 12.073Z",
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5h.01",
  tiktok:
    "M16.6 3c.4 2.7 1.9 4.4 4.4 4.6v3.2c-1.7.1-3.2-.4-4.4-1.3v6.8a5.8 5.8 0 1 1-5-5.8c.4 0 .8 0 1.1.1v3.2a2.7 2.7 0 1 0 1.5 2.4V3h2.4Z",
  whatsapp:
    "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.3-.6-1.5-.7-.2-.1-.4-.1-.5.1-.2.2-.6.7-.8.9-.1.2-.3.2-.5.1a6.8 6.8 0 0 1-2-1.2 7.4 7.4 0 0 1-1.4-1.8c-.1-.2 0-.4.1-.5l.3-.4.2-.4c.1-.1 0-.3 0-.4L10.2 8c-.1-.3-.3-.3-.5-.3h-.4c-.2 0-.4.1-.6.3-.2.3-.8.8-.8 2 0 1.2.8 2.4 1 2.6.1.2 1.7 2.7 4.2 3.7.6.3 1 .4 1.4.5.6.2 1.1.1 1.5.1.5-.1 1.3-.6 1.5-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3Z",
  upload: "M12 16V4m-5 5 5-5 5 5M4 20h16",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  plus: "M12 5v14M5 12h14",
  up: "m6 15 6-6 6 6",
  edit: "M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  camera: "M4 8h3l2-3h6l2 3h3v11H4V8Zm8 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  bulb: "M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z",
  road: "M8 3 4 21M16 3l4 18M12 4v2m0 4v3m0 4v3",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3",
  volume: "M4 9v6h4l5 4V5L8 9H4Zm12 0a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11",
  volumeOff: "M4 9v6h4l5 4V5L8 9H4Zm12 1 5 5m0-5-5 5",
  play: "m8 5 11 7-11 7Z",
  pause: "M6 5h4v14H6ZM14 5h4v14h-4Z",
  share: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01",
};

export const FILLED = new Set(["facebook", "tiktok", "whatsapp", "play", "pause"]);

/** Icono como texto SVG para HTML generado desde scripts. */
export function iconSvg(name: string, size = 24, clase = "") {
  const filled = FILLED.has(name);
  return `<svg${clase ? ` class="${clase}"` : ""} width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="${filled ? "none" : "currentColor"}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[name] ?? ICON_PATHS.arrow}"/></svg>`;
}
