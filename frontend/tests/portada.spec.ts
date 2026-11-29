import { expect, test } from './support/prueba';

test('las cifras de la portada se ven grandes, con su texto, y cuentan hasta el valor', async ({ page }) => {
  await page.goto('/');
  const banda = page.locator('[data-cifras]');
  await banda.scrollIntoViewIfNeeded();
  await expect(banda.locator('[data-cifra="visitas"]')).toHaveText('12.480');
  await expect(banda.locator('[data-cifra="voces"]')).toHaveText('356');
  await expect(banda).toContainText('Visitas al sitio');
  await expect(banda).toContainText('Voces ciudadanas recibidas');
  await expect(page.getByText('Respeto', { exact: true })).toHaveCount(0);
  const tamano = await banda.locator('[data-cifra="visitas"]').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(tamano).toBeGreaterThanOrEqual(54);
});

test('«Personas que se sumaron» invita a sumarse solo a quien no tiene sesión', async ({ page }) => {
  await page.goto('/');
  const banda = page.locator('[data-cifras]');
  await banda.scrollIntoViewIfNeeded();
  await expect(banda.locator('[data-cifra="personas"]')).toHaveText('1.248');
  await expect(banda).toContainText('Personas que se sumaron');
  await expect(banda.getByRole('link', { name: 'Súmate' })).toHaveAttribute('href', '/cuenta/registro/');

  // Sesión real: si `/api/me` falla, el sitio borra la marca de sesión y vuelve a mostrar «Súmate».
  await page.route('**/api/me', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({
    id: 1, correo: 'maria@example.com', rol: 'votante', nombresCompletos: 'María', direccion: '', tieneContrasenia: true, tieneGoogle: false, permisos: [],
  }) }));
  await page.addInitScript(() => localStorage.setItem('astudillo:sesion', '1'));
  const perfil = page.waitForResponse('**/api/me');
  await page.goto('/');
  await perfil;
  await page.waitForTimeout(300);
  await expect(page.locator('[data-cifras]').getByRole('link', { name: 'Súmate' })).toBeHidden();
});

test('con «Reducir movimiento» las cifras aparecen sin contar', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.documentElement.classList.add('reduce-motion'));
  const visitas = page.locator('[data-cifra="visitas"]');
  await visitas.scrollIntoViewIfNeeded();
  await expect(visitas).toHaveText('12.480');
});

test('el botón flotante de WhatsApp aparece al pasar el primer banner y no está en la cuenta', async ({ page }) => {
  await page.goto('/');
  const flotante = page.locator('.whatsapp-flotante');
  await expect(flotante).toBeHidden();
  await page.locator('#contacto').scrollIntoViewIfNeeded();
  await expect(flotante).toBeVisible();
  await expect(flotante).toHaveAttribute('href', /^https:\/\/wa\.me\/\d+$/);
  // Redondo: el radio llega al menos a la mitad del lado.
  expect(await flotante.evaluate((a: HTMLElement) => [a.offsetWidth, a.offsetHeight, parseFloat(getComputedStyle(a).borderRadius) >= 22])).toEqual([44, 44, true]);
  await page.goto('/cuenta/acceso/');
  await expect(page.locator('.whatsapp-flotante')).toHaveCount(0);
});

test('la franja de redes muestra un botón por cada red con enlace, de 44 px o más, sin desplazamiento en 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/#contacto');
  const botones = page.locator('#contacto').getByRole('link');
  await expect(botones).toHaveText(['Facebook', 'TikTok', 'WhatsApp']);
  await expect(botones.first()).toHaveAttribute('aria-label', /abre en otra pestaña/);
  for (const boton of await botones.all()) expect((await boton.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('la portada muestra, antes de las redes, las primeras preguntas de «Conoce más» numeradas', async ({ page }) => {
  await page.goto('/');
  const seccion = page.locator('#preguntas');
  await expect(seccion.getByRole('heading', { level: 2 })).toHaveText('Lo que San Lorenzo quiere saber.');
  await expect(seccion.locator('summary')).toHaveText([/^\s*01\s*¿Qué significa San Lorenzo para ti\?/, /^\s*02\s*¿Cómo es un día tuyo\?/]);
  await seccion.getByText('¿Cómo es un día tuyo?').click();
  await expect(seccion.getByText('Otra respuesta de prueba.')).toBeVisible();
  await expect(seccion.getByRole('link', { name: 'Ver todas las preguntas' })).toHaveAttribute('href', '/acerca-de-nosotros/conoce-mas/');
  expect(await page.evaluate(() => document.querySelector('#preguntas')!.nextElementSibling?.id)).toBe('contacto');
});

test('el banner 1 amplía al candidato bajo el ratón, sin moverse con «Reducir movimiento», y no pasa de diapositiva', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const recorte = page.locator('[data-slide="0"] .silueta-recorte');
  const escala = () => recorte.evaluate((el) => getComputedStyle(el).transform);
  await page.locator('.hero-slides').hover({ position: { x: 1260, y: 200 } });
  await expect.poll(escala).toBe('matrix(1.05, 0, 0, 1.05, 0, 0)');
  await expect(page.locator('.silueta-portada image').first()).toHaveAttribute('href', /portada-sin-candidato/);
  await page.clock.runFor(7000);
  await expect(page.locator('[data-slide="0"]')).toBeVisible();
  await page.evaluate(() => document.documentElement.classList.add('reduce-motion'));
  await expect.poll(escala).toBe('none');
});

test('en celular el banner 1 muestra al candidato recortado sobre el público, sin descargar la foto de escritorio', async ({ page }) => {
  const pedidas: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'image') pedidas.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/');
  const banner = page.locator('[data-slide="0"]');
  await expect(banner.locator('img[src*="candidato-portada-recorte"]')).toBeVisible();
  await expect.poll(() => banner.locator('picture img').evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/fondo-publico-equipo/);
  await expect(banner.locator('.silueta-portada')).toBeHidden();
  const escritorio = await banner.locator('picture img').evaluate((img: HTMLImageElement) => img.srcset);
  expect(escritorio).toMatch(/portada/);
  expect(pedidas.filter((url) => /portada-sin-candidato/.test(url) || escritorio.includes(new URL(url).pathname))).toEqual([]);
});
