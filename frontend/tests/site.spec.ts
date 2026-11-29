import { test, expect, type Page } from './support/prueba';


test('en escritorio, los menús responden al ratón y al teclado, los puntos cambian de diapositiva y el texto grande se conserva al recargar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Acerca de mí' })).toBeVisible();
  await page.getByRole('button', { name: 'Propuestas', exact: true }).hover();
  await expect(page.locator('#proposals-menu')).toBeVisible();
  await page.locator('#proposals-menu a').first().hover();
  await expect(page.locator('#proposals-menu')).toBeVisible();
  await page.locator('#proposals-menu a').first().focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#proposals-menu')).toBeHidden();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#proposals-menu a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ver diapositiva 2' }).click();
  await expect(page.locator('[data-slide="1"]')).toBeVisible();
  await page.getByRole('button', { name: 'Ver diapositiva 1' }).click();
  await expect(page.locator('[data-slide="0"]')).toBeVisible();
  await page.getByRole('button', { name: 'Herramientas de accesibilidad' }).click();
  await page.getByRole('button', { name: 'Aumentar texto' }).click();
  await expect(page.locator('html')).toHaveClass(/text-large/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/text-large/);
  expect(errors).toEqual([]);
});

test('en celular, una propuesta se abre en tres toques desde el menú', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.getByRole('button', { name: 'Propuestas', exact: true }).click();
  await expect(page.locator('#proposals-menu')).toBeVisible();
  await page.locator('#proposals-menu').getByRole('link', { name: 'Agua potable' }).click();
  await expect(page).toHaveURL(/propuestas\/agua-potable/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Agua potable');
});

test('los enlaces internos y las imágenes de la portada existen', async ({ page, request }) => {
  await page.goto('/');
  const links = await page.locator('a[href^="/"]').evaluateAll(nodes => [...new Set(nodes.map(n => n.getAttribute('href')!.split('#')[0]).filter(Boolean))]);
  for (const href of links) expect((await request.get(href)).ok(), href).toBeTruthy();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.locator('#contacto').scrollIntoViewIfNeeded();
    await page.locator('img[loading="lazy"]').evaluateAll(images => images.forEach(img => { (img as HTMLImageElement).loading = 'eager'; }));
    await expect.poll(() => page.locator('img').evaluateAll(images => images.filter(img => img.getClientRects().length > 0).every(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0))).toBeTruthy();
  }
});

test('el carrusel avanza solo y se detiene con «Reducir movimiento»', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.clock.fastForward(6500);
  await expect(page.locator('[data-slide="1"]')).toBeVisible();
  await page.getByRole('button', { name: 'Herramientas de accesibilidad' }).click();
  await page.getByRole('button', { name: 'Reducir movimiento' }).click();
  await expect(page.getByRole('button', { name: 'Reducir movimiento' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Ver diapositiva 1' }).click();
  await expect(page.locator('[data-slide="0"]')).toBeVisible();
  await page.clock.fastForward(13000);
  await expect(page.locator('[data-slide="0"]')).toBeVisible();
});

test('en celular, Alerta ciudadana se abre desde el menú Ciudadanía', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.getByRole('button', { name: 'Ciudadanía' }).click();
  await page.locator('#citizen-menu').getByRole('link', { name: 'Alerta ciudadana' }).click();
  await expect(page).toHaveURL(/alerta-ciudadana/);
});

test('en celular, las tarjetas de propuestas son blancas y la portada enlaza Facebook y TikTok', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.proposal-card').first()).toHaveCSS('background-color', 'rgb(254, 255, 255)');
  await expect(page.locator('a[href="https://www.facebook.com/carlosastudillo7"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://www.tiktok.com/@carlosastudillo01"]')).toHaveCount(1);
});

test('el modelo 3D de una propuesta solo se carga al verse y reemplaza su portada', async ({ page }) => {
  // Tan baja que el bloque queda bajo el pliegue y fuera del margen de precarga de 200 px.
  await page.setViewportSize({ width: 390, height: 400 });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto('/propuestas/tecnologias-emergentes/');
  await page.waitForLoadState('load');
  await page.waitForTimeout(500);
  // Vite pide `?url` para conocer la ruta; esa respuesta no carga el visor pesado.
  expect(requests.filter(u => /model-viewer|\.glb$/.test(u) && !new URL(u).searchParams.has('url'))).toEqual([]);
  await expect(page.locator('.model-3d-poster')).toBeVisible();
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  const viewer = page.locator('model-viewer');
  await expect.poll(() => viewer.evaluate((v: any) => v.loaded), { timeout: 30000 }).toBe(true);
  // En CI, con varios navegadores a la vez, el primer fotograma tras cargar puede tardar más de 5 s.
  await expect(page.locator('.model-3d-poster')).toHaveCount(0, { timeout: 15000 });
  const size = await viewer.evaluate((v: any) => v.getDimensions());
  expect(size.x).toBeCloseTo(3.29, 2);
  expect(size.y).toBeCloseTo(1.419, 2);
  expect(errors).toEqual([]);
});

test('la propuesta de educación carga su modelo 3D', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/propuestas/educacion/');
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('model-viewer').evaluate((v: any) => v.loaded), { timeout: 30000 }).toBe(true);
  await expect(page.locator('model-viewer')).toHaveAttribute('disable-pan', '');
  await expect(page.locator('.model-3d-poster')).toHaveCount(0, { timeout: 15000 });
  expect(errors).toEqual([]);
});

// El estadio dibujado sin GPU (CI) tardaría minutos: se sirve un modelo ligero en su lugar.
async function servirModeloLigero(page: Page, antes?: () => Promise<void>) {
  let fallar = false;
  await page.route('**/models/centro-de-alto-rendimiento.glb*', async route => {
    if (fallar) return route.abort();
    await antes?.();
    await route.fulfill({ path: 'public/models/tecnologias-emergentes.glb', contentType: 'model/gltf-binary' });
  });
  return (valor: boolean) => { fallar = valor; };
}
const MODELO_PESADO = '/propuestas/centro-de-alto-rendimiento/';
const visorCargado = (page: Page) => expect.poll(() => page.locator('model-viewer').evaluate((v: any) => v.loaded), { timeout: 30000 }).toBe(true);

test('un modelo 3D pesado espera al botón, muestra su progreso y se reutiliza en la siguiente visita', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const modelos: string[] = [];
  page.on('request', r => /\.glb/.test(r.url()) && r.url().startsWith('http') && modelos.push(r.url()));
  await servirModeloLigero(page);
  await page.goto(MODELO_PESADO);
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  const boton = page.getByRole('button', { name: /^Ver el modelo 3D · \d+ MB$/ });
  await expect(boton).toBeVisible();
  await page.waitForTimeout(500);
  expect(modelos).toEqual([]);
  await boton.click();
  await visorCargado(page);
  // Se oculta en el mismo `load` que quita el póster: en CI puede tardar más de 5 s, como en la prueba anterior.
  await expect(page.locator('.model-3d-progreso')).toBeHidden({ timeout: 15000 });
  await expect(page.getByRole('progressbar', { name: 'Descarga del modelo 3D', includeHidden: true })).toHaveAttribute('aria-valuenow', '100');
  // El foco queda en el lienzo interno de model-viewer; desde fuera, activeElement es el propio visor.
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('MODEL-VIEWER');
  modelos.length = 0;
  await page.reload();
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  await visorCargado(page);
  await expect(boton).toBeHidden();
  expect(modelos).toEqual([]);
  expect(errors).toEqual([]);
});

test('el modelo 3D del estadio se puede desplazar y un clic en el cielo lo vuelve a centrar', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await servirModeloLigero(page);
  await page.goto(MODELO_PESADO);
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /^Ver el modelo 3D/ }).click();
  await visorCargado(page);
  const visor = page.locator('model-viewer');
  await expect(visor).not.toHaveAttribute('disable-pan');
  await visor.evaluate((v: any) => { v.autoRotate = false; });
  const caja = (await visor.boundingBox())!;
  const fueraDelCentro = () => visor.evaluate((v: any) => {
    const t = v.getCameraTarget(), c = v.getBoundingBoxCenter();
    return Math.hypot(t.x - c.x, t.z - c.z);
  });
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down({ button: 'right' });
  for (let i = 1; i <= 10; i++) await page.mouse.move(caja.x + caja.width / 2 - i * 10, caja.y + caja.height / 2);
  await page.mouse.up({ button: 'right' });
  await expect.poll(fueraDelCentro).toBeGreaterThan(0.1);
  await page.mouse.click(caja.x + 8, caja.y + 8);
  await expect.poll(fueraDelCentro).toBeLessThan(0.01);
  expect(errors).toEqual([]);
});

test('si falla la descarga de un modelo 3D pesado, vuelve a ofrecer el botón', async ({ page }) => {
  const fallar = await servirModeloLigero(page);
  fallar(true);
  await page.goto(MODELO_PESADO);
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  const boton = page.getByRole('button', { name: /^Ver el modelo 3D · \d+ MB$/ });
  await boton.click();
  await expect(boton).toBeVisible();
  await expect(page.locator('.model-3d-progreso')).toBeHidden();
  await expect(page.locator('.model-3d-poster')).toBeVisible();
  fallar(false);
  await boton.click();
  await visorCargado(page);
});

test('la animación de carga del 3D se mueve y se queda quieta con «Reducir movimiento»', async ({ page }) => {
  let soltar = () => {};
  const espera = new Promise<void>(r => { soltar = r; });
  await servirModeloLigero(page, () => espera);
  await page.goto(MODELO_PESADO);
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /^Ver el modelo 3D · \d+ MB$/ }).click();
  const loader = page.locator('.model-3d-progreso-loader');
  await expect(loader.locator('canvas')).toBeVisible();
  await expect(page.locator('.model-3d-progreso')).toContainText('Descargando');
  const primera = await loader.screenshot();
  await expect.poll(async () => (await loader.screenshot()).equals(primera), { timeout: 8000 }).toBe(false);
  await page.getByRole('button', { name: 'Herramientas de accesibilidad' }).click();
  await page.getByRole('button', { name: 'Reducir movimiento' }).click();
  await page.waitForTimeout(500);
  const quieta = await loader.screenshot();
  await page.waitForTimeout(800);
  expect((await loader.screenshot()).equals(quieta)).toBe(true);
  soltar();
  await visorCargado(page);
});

test('las propuestas sin modelo no cargan el visor 3D', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto('/propuestas/agua-potable/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await expect(page.locator('.model-3d')).toHaveCount(0);
  expect(requests.filter(u => /model-viewer|\.glb$/.test(u))).toEqual([]);
});

test('el modelo 3D respeta «Reducir movimiento» y la rueda solo hace zoom dentro de su marco', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.addInitScript(() => localStorage.setItem('reduce-motion', 'true'));
  await page.goto('/propuestas/tecnologias-emergentes/');
  const viewer = page.locator('model-viewer');
  await expect.poll(() => viewer.evaluate((v: any) => v.loaded), { timeout: 30000 }).toBe(true);
  await expect(viewer).not.toHaveAttribute('auto-rotate');
  const radius = () => viewer.evaluate((v: any) => v.getCameraOrbit().radius);
  const scrollY = () => page.evaluate(() => window.scrollY);
  const before = await radius();
  await viewer.hover();
  const scrollInside = await scrollY();
  await page.mouse.wheel(0, -300);
  await expect.poll(radius).toBeLessThan(before);
  expect(await scrollY()).toBe(scrollInside);
  await page.mouse.move(1420, 950);
  await page.mouse.wheel(0, 200);
  await expect.poll(scrollY).toBeGreaterThan(scrollInside);
  await page.getByRole('button', { name: 'Herramientas de accesibilidad' }).click();
  await page.getByRole('button', { name: 'Reducir movimiento' }).click();
  await expect(viewer).toHaveAttribute('auto-rotate', '');
});

test('si falla el visor 3D, ofrece un botón para reintentar', async ({ page }) => {
  let fail = true;
  await page.route('**/model-viewer*.js', route => (fail ? route.abort() : route.continue()));
  await page.goto('/propuestas/tecnologias-emergentes/');
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  const retry = page.getByRole('button', { name: 'Ver en 3D' });
  await expect(retry).toBeVisible();
  await expect(page.locator('.model-3d-poster')).toBeVisible();
  fail = false;
  await retry.click();
  await expect.poll(() => page.locator('model-viewer').evaluate((v: any) => v.loaded), { timeout: 30000 }).toBe(true);
  await expect(retry).toBeHidden();
});

test('si falla el archivo 3D, conserva la portada y permite reintentar la descarga', async ({ page }) => {
  let fallar = true;
  let solicitudes = 0;
  await page.route('**/models/*.glb*', route => {
    solicitudes++;
    return fallar ? route.abort() : route.continue();
  });
  await page.goto('/propuestas/tecnologias-emergentes/');
  await page.locator('.model-3d').scrollIntoViewIfNeeded();
  const retry = page.getByRole('button', { name: 'Ver en 3D' });
  await expect(retry).toBeVisible();
  await expect(page.locator('.model-3d-poster')).toBeVisible();
  fallar = false;
  await retry.click();
  await expect.poll(() => page.locator('model-viewer').evaluate((v: any) => v.loaded), { timeout: 30000 }).toBe(true);
  expect(solicitudes).toBeGreaterThan(1);
  await expect(page.locator('.model-3d-poster')).toHaveCount(0);
  await expect(retry).toBeHidden();
});

test('las flechas del carrusel principal avanzan y retroceden dentro del carrusel', async ({ page }) => {
  await page.goto('/');
  const slides = page.locator('.hero-slides');
  await expect(slides.getByRole('button', { name: 'Diapositiva siguiente' })).toBeVisible();
  await slides.getByRole('button', { name: 'Diapositiva siguiente' }).click();
  await expect(page.locator('[data-slide="1"]')).toBeVisible();
  await slides.getByRole('button', { name: 'Diapositiva anterior' }).click();
  await expect(page.locator('[data-slide="0"]')).toBeVisible();
});

for (const ancho of [390, 1440]) {
  test(`el botón de accesibilidad no se monta sobre «Volver arriba» a ${ancho}px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 844 });
    await page.goto('/');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('.back-to-top')).toHaveClass(/is-visible/);
    const [a, b] = await Promise.all(['.back-to-top', '.access-toggle'].map(s =>
      page.locator(s).evaluate(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; })));
    const separados = a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left;
    expect(separados).toBe(true);
  });
}

test('el modelo 3D entra y sale de pantalla completa', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/propuestas/tecnologias-emergentes/');
  const boton = page.getByRole('button', { name: 'Ver en pantalla completa' });
  await expect(boton).toBeVisible({ timeout: 30000 });
  await boton.click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.classList.contains('model-3d-visor'))).toBe(true);
  await page.getByRole('button', { name: 'Salir de pantalla completa' }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
});

test('sin la API de pantalla completa el visor ocupa la ventana y Escape lo cierra', async ({ page }) => {
  await page.addInitScript(() => { delete (Element.prototype as any).requestFullscreen; });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/propuestas/tecnologias-emergentes/');
  // Con la franja de KPI el visor queda bajo el pliegue, y el modelo solo carga cuando se ve.
  await page.locator('.model-3d-visor').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Ver en pantalla completa' }).click({ timeout: 30000 });
  const visor = page.locator('.model-3d-visor');
  // Por clase y no por texto: las utilidades de Tailwind también contienen «is-expandido».
  const expandido = () => visor.evaluate(el => el.classList.contains('is-expandido'));
  await expect.poll(expandido).toBe(true);
  expect(await visor.evaluate(el => el.getBoundingClientRect().height)).toBe(844);
  await expect(page.locator('model-viewer')).toHaveAttribute('touch-action', 'none');
  await page.keyboard.press('Escape');
  await expect.poll(expandido).toBe(false);
  await expect(page.locator('model-viewer')).toHaveAttribute('touch-action', 'pan-y');
});

test('obras en ejecución muestra el avance y los hitos de cada propuesta', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Ciudadanía' }).hover();
  await page.locator('#citizen-menu').getByRole('link', { name: 'Obras en ejecución' }).click();
  await page.waitForURL('**/ciudadania/obras-en-ejecucion/');
  await expect(page.locator('.obra')).toHaveCount(8);
  await expect(page.getByText('Datos provisionales de ejemplo')).toBeVisible();
  const barra = page.getByRole('progressbar', { name: 'Avance de Agua potable' });
  await expect(barra).toHaveAttribute('aria-valuenow', '60');
  await expect(page.locator('.obra').first().getByRole('listitem')).toHaveCount(5);
  await page.locator('.obra').first().getByRole('link', { name: 'Ver propuesta' }).click();
  await page.waitForURL('**/propuestas/agua-potable/');
});

test('las ocho propuestas llenan la rejilla; «¿Y tú, qué propones?» y «Avance de obras» van a la mitad, y apiladas en celular', async ({ page }) => {
  for (const [ancho, columnas] of [[1440, 4], [768, 2], [390, 2], [320, 1]]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto('/');
    const tarjetas = page.locator('.proposal-card');
    await expect(tarjetas).toHaveCount(8);
    await expect(tarjetas.last()).toHaveAttribute('href', '/propuestas/mercado-local/');
    const franja = page.locator('#propuestas a[href="/ciudadania/sugerencias/"]');
    const obras = page.locator('#propuestas a[href="/ciudadania/obras-en-ejecucion/"]');
    const [rejilla, caja, primera, avance] = await Promise.all([franja.locator('..'), franja, tarjetas.first(), obras].map(l => l.boundingBox()));
    if (ancho > 760) {
      expect(avance!.y).toBeCloseTo(caja!.y, 0);
      expect(caja!.width + avance!.width).toBeLessThan(rejilla!.width);
      expect(caja!.width).toBeGreaterThan(rejilla!.width * 0.45);
    } else {
      expect(caja!.width).toBeCloseTo(rejilla!.width, 0);
      expect(avance!.width).toBeCloseTo(rejilla!.width, 0);
      expect(avance!.y).toBeGreaterThan(caja!.y);
    }
    expect(Math.round(rejilla!.width / primera!.width)).toBe(columnas);
    expect(caja!.y).toBeGreaterThan((await tarjetas.last().boundingBox())!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

test('la propuesta con sitio propio lo enlaza en una tarjeta que abre otra pestaña', async ({ page }) => {
  await page.goto('/propuestas/mercado-local/');
  const tarjeta = page.getByRole('link', { name: 'Mercado Local, mercado.lanuevahistoria.tech (abre en otra pestaña)' });
  await expect(tarjeta).toHaveAttribute('href', 'https://mercado.lanuevahistoria.tech/');
  await expect(tarjeta).toHaveAttribute('target', '_blank');
  await expect(tarjeta).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.locator('.model-3d')).toHaveCount(0);
  await expect(page.getByText('Aún no hay fotos ni videos del avance de esta obra.')).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Avance de Mercado local' })).toHaveAttribute('aria-valuenow', '20');
});

test('cada obra muestra su progreso junto a un carrusel de evidencias', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/ciudadania/obras-en-ejecucion/');
  const carrusel = page.getByRole('region', { name: 'Evidencias del avance de Agua potable' });
  const tarjeta = page.locator('.obra').first();
  const [t, c] = await Promise.all([tarjeta, carrusel].map(l => l.evaluate(el => el.getBoundingClientRect())));
  expect(c.left).toBeGreaterThan(t.right);
  expect(Math.round(c.top)).toBe(Math.round(t.top));
  await expect(carrusel.locator('[data-diapositiva]:visible')).toHaveCount(1);
  await expect(carrusel.locator('[data-posicion]')).toHaveText('1 / 3');
  await carrusel.getByRole('button', { name: 'Foto siguiente' }).click();
  await expect(carrusel.getByText('2 / 3')).toBeVisible();
  await expect(carrusel.getByText('Foto de prueba 2', { exact: true })).toBeVisible();
  await carrusel.getByRole('button', { name: 'Foto anterior' }).click();
  await carrusel.getByRole('button', { name: 'Foto anterior' }).click();
  await expect(carrusel.getByText('3 / 3')).toBeVisible();
  await expect(page.getByText('Aún no hay fotos ni videos del avance de esta obra.')).toHaveCount(6);
  const ampliar = carrusel.getByRole('button', { name: 'Ampliar: Foto de prueba 3' });
  await ampliar.click();
  const visor = page.getByRole('dialog', { name: 'Evidencias del avance de Agua potable' });
  await expect(visor.locator('[data-visor-contador]')).toHaveText('3 / 3');
  await page.keyboard.press('Escape');
  await expect(visor).toBeHidden();
  await expect(ampliar).toBeFocused();
});

test('los videos de una obra van entre sus fotos, se reproducen en su caja y se detienen al cambiar de diapositiva', async ({ page }) => {
  await page.route(/youtube-nocookie\.com|tiktok\.com/, route => route.fulfill({ contentType: 'text/html', body: '' }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/ciudadania/obras-en-ejecucion/');
  const carrusel = page.getByRole('region', { name: 'Evidencias del avance de Mercado municipal' });
  await expect(carrusel.locator('[data-posicion]')).toHaveText('1 / 3');
  await expect(carrusel.locator('[data-visor-abrir]')).toHaveCount(1);
  await carrusel.getByRole('button', { name: 'Foto siguiente' }).click();
  const reproducir = carrusel.getByRole('button', { name: 'Reproducir el video: Recorrido por el mercado' });
  await expect(reproducir).toContainText('Ver video · YouTube');
  await expect(carrusel.getByText('Recorrido por el mercado', { exact: true })).toBeVisible();
  const caja = carrusel.locator('[data-diapositiva]:not([hidden]) [data-video-stage]');
  const antes = await caja.boundingBox();
  expect(antes!.width / antes!.height).toBeCloseTo(16 / 9, 1);
  await reproducir.click();
  await expect(caja.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  const reproduciendo = await caja.boundingBox();
  expect([reproduciendo!.width, reproduciendo!.height]).toEqual([antes!.width, antes!.height]);
  await carrusel.getByRole('button', { name: 'Foto siguiente' }).click();
  await expect(carrusel.locator('iframe')).toHaveCount(0);
  const vertical = await carrusel.locator('[data-diapositiva]:not([hidden]) [data-video-stage]').boundingBox();
  expect(vertical!.width / vertical!.height).toBeCloseTo(9 / 16, 1);
  await carrusel.getByRole('button', { name: 'Foto anterior' }).click();
  await expect(reproducir).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('en celular, el acordeón de una obra con videos dice «Fotos y videos», y la propuesta también los muestra', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/ciudadania/obras-en-ejecucion/');
  await page.getByRole('button', { name: 'Fotos y videos del avance (3)' }).click();
  const carrusel = page.getByRole('region', { name: 'Evidencias del avance de Mercado municipal' });
  await carrusel.getByRole('button', { name: 'Foto siguiente' }).press('Enter');
  const caja = await carrusel.locator('[data-diapositiva]:not([hidden]) [data-video-stage]').boundingBox();
  const marco = await carrusel.boundingBox();
  expect(caja!.width).toBeLessThanOrEqual(marco!.width + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.goto('/propuestas/mercado-municipal/');
  await expect(page.locator('[data-carrusel] [data-video-preview]')).toHaveCount(2);
});

test('en móvil las fotos de cada obra se despliegan desde un acordeón', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ciudadania/obras-en-ejecucion/');
  const boton = page.getByRole('button', { name: 'Fotos del avance (3)' }).first();
  const carrusel = page.getByRole('region', { name: 'Evidencias del avance de Agua potable' });
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(carrusel).toBeHidden();
  await boton.click();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await expect(carrusel).toBeVisible();
  // En celular se pasa de foto deslizando: las flechas no se ven, pero siguen para el teclado y los lectores de pantalla.
  const siguiente = carrusel.getByRole('button', { name: 'Foto siguiente' });
  expect((await siguiente.boundingBox())!.width).toBeLessThanOrEqual(1);
  await siguiente.press('Enter');
  await expect(carrusel.getByText('2 / 3')).toBeVisible();
  await boton.click();
  await expect(carrusel).toBeHidden();
});

for (const ancho of [390, 1440]) test(`un pie largo no tapa la foto de la obra: el marco crece hacia abajo y la foto no se mueve (${ancho} px)`, async ({ page }) => {
  await page.setViewportSize({ width: ancho, height: 900 });
  await page.goto('/ciudadania/obras-en-ejecucion/');
  if (ancho < 761) await page.getByRole('button', { name: 'Fotos del avance (3)' }).first().click();
  const carrusel = page.getByRole('region', { name: 'Evidencias del avance de Agua potable' });
  const medir = () => carrusel.evaluate((el) => {
    const figura = el.querySelector('[data-diapositiva]:not([hidden])')!;
    const [foto, pie] = [figura.querySelector('img')!, figura.querySelector('figcaption')!].map(n => n.getBoundingClientRect());
    return { foto: [Math.round(foto.top - el.getBoundingClientRect().top), Math.round(foto.height)], pie: pie.top, finFoto: foto.bottom, alto: el.getBoundingClientRect().height };
  });
  const antes = await medir();
  await carrusel.locator('[data-diapositiva]:not([hidden]) figcaption').evaluate((pie) => { pie.textContent = 'Vecinos y equipo técnico recorren la obra. '.repeat(7).slice(0, 300); });
  const despues = await medir();
  expect(despues.foto).toEqual(antes.foto);
  expect(despues.pie).toBeGreaterThanOrEqual(despues.finFoto - 1);
  expect(despues.alto).toBeGreaterThan(antes.alto);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});
