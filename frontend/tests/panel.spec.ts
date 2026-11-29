import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { expect, test, type Locator } from './support/prueba';
import { CODIGO_PANEL, CONTRASENIA_PANEL, confirmarConContrasenia, mockPanelApi, panelData } from './support/panel-api';
import { avisoNoInsertable } from '../../backend/src/contracts/video';

test('un visitante sin permiso no ve el panel ni el enlace en su cuenta', async ({ page }) => {
  const data = panelData('coadmin');
  data.profile.permisos = [];
  await mockPanelApi(page, data);
  await page.goto('/cuenta/');
  await expect(page.locator('#profile-panel')).toBeVisible();
  await expect(page.locator('#admin-panel-link')).toBeHidden();
  await page.goto('/cuenta/panel/');
  await expect(page.getByText('No tienes permiso para ver esta página.')).toBeVisible();
  await expect(page.locator('#panel-pestanias')).toBeHidden();
});

test('un coadmin edita y publica, pero no ve Usuarios', async ({ page }) => {
  const data = panelData('coadmin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/');
  await page.locator('#admin-panel-link').click();
  await expect(page.getByRole('tab', { name: 'Propuestas' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Usuarios' })).toBeHidden();
  await expect(page.locator('#panel-rol')).toHaveText('Coadmin');

  // Marcar un hito sube el avance al momento; guardar deja el cambio pendiente de publicar.
  await page.getByRole('tab', { name: 'Obras' }).click();
  await expect(page.locator('#seccion-obras')).toContainText('50 %');
  await page.getByLabel('Hito 2 completado').check();
  await expect(page.locator('#seccion-obras')).toContainText('100 %');
  await expect(page.locator('#seccion-obras')).toContainText('Terminada');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('#panel-publicar')).toContainText('Publicar cambios (1)');
  await page.locator('#panel-publicar').click();
  await expect(page.getByRole('dialog', { name: 'Confirma que eres tú' })).toContainText('Vas a publicar 1 cambio en el sitio.');
  await confirmarConContrasenia(page);
  await expect(page.getByRole('tab', { name: 'Publicaciones' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#historial')).toContainText('Publicada');
  await expect(page.locator('#panel-publicar')).toBeDisabled();
});

test('un admin filtra, pagina y desactiva cuentas confirmando con su contraseña', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#usuarios');
  const section = page.locator('#seccion-usuarios');
  await expect(section.locator('#usuarios-total')).toHaveText('23 cuentas');
  await expect(section.locator('#usuarios-rol option')).toHaveText(['Todos', 'Admin', 'Coadmin', 'Analista', 'Votante']);
  await section.getByRole('button', { name: 'Página 2' }).click();
  await expect(section.getByText('persona24@example.com').first()).toBeVisible();
  // Las cuentas protegidas solo muestran el motivo genérico.
  await section.locator('#usuarios-rol').selectOption('admin');
  await expect(section.getByText('No tienes permiso para modificar esta cuenta').first()).toBeVisible();
  await section.getByRole('button', { name: 'Limpiar filtros' }).click();
  await section.locator('#usuarios-buscar').fill('persona4@');
  await expect(section.locator('#usuarios-total')).toHaveText('1 cuenta');
  await section.getByRole('button', { name: 'Desactivar' }).first().click();
  const dialogo = page.getByRole('dialog', { name: 'Confirma que eres tú' });
  await expect(dialogo).toContainText('Vas a desactivar la cuenta de Persona 4. Se cerrarán sus sesiones.');
  await page.locator('#confirmar-valor').fill(CONTRASENIA_PANEL);
  await dialogo.getByRole('button', { name: 'Desactivar' }).click();
  await expect(page.locator('#panel-estado')).toContainText('Cuenta desactivada');
  expect(data.users.find(u => u.id === 4)!.estado).toBe('bloqueado');
});

test('cambiar un rol pide la contraseña; una incorrecta o cancelar no cambian nada', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#usuarios');
  const section = page.locator('#seccion-usuarios');
  await section.locator('#usuarios-buscar').fill('persona5@');
  await expect(section.locator('#usuarios-total')).toHaveText('1 cuenta');
  const fila = section.locator('.max-tablet\\:hidden [data-guardar-rol]').locator('..');
  await fila.locator('select').selectOption('coadmin');
  await fila.getByRole('button', { name: 'Guardar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Confirma que eres tú' });
  await expect(dialogo).toContainText('Vas a cambiar el rol de Persona 5 a Coadmin.');
  await expect(page.locator('#confirmar-valor')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  expect(data.users.find(u => u.id === 5)!.rol).toBe('votante');
  await fila.getByRole('button', { name: 'Guardar' }).click();
  await dialogo.getByRole('button', { name: 'Cambiar rol' }).click();
  await expect(dialogo.getByRole('alert')).toHaveText('Escribe tu contraseña.');
  await page.locator('#confirmar-valor').fill('otra');
  await dialogo.getByRole('button', { name: 'Cambiar rol' }).click();
  await expect(dialogo.getByRole('alert')).toHaveText('La contraseña no es correcta');
  expect(data.users.find(u => u.id === 5)!.rol).toBe('votante');
  await page.locator('#confirmar-valor').fill(CONTRASENIA_PANEL);
  await dialogo.getByRole('button', { name: 'Cambiar rol' }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: 'Rol actualizado' })).toBeVisible();
  expect(data.users.find(u => u.id === 5)!.rol).toBe('coadmin');
});

test('confirmar dos veces seguidas envía el cambio una sola vez', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  let envios = 0;
  await page.route('**/api/admin/usuarios/*/estado', async (route) => {
    envios++;
    await new Promise((r) => setTimeout(r, 800));
    await route.fallback();
  });
  await page.goto('/cuenta/panel/#usuarios');
  const section = page.locator('#seccion-usuarios');
  await section.locator('#usuarios-buscar').fill('persona4@');
  await expect(section.locator('#usuarios-total')).toHaveText('1 cuenta');
  await section.getByRole('button', { name: 'Desactivar' }).first().click();
  await page.locator('#confirmar-valor').fill(CONTRASENIA_PANEL);
  await page.locator('#confirmar-valor').press('Enter');
  await page.locator('#confirmar-valor').press('Enter');
  await expect(page.locator('#panel-estado')).toContainText('Cuenta desactivada');
  expect(envios).toBe(1);
});

test('una cuenta sin contraseña confirma con el código enviado a su correo', async ({ page }) => {
  const data = panelData('admin');
  data.profile.tieneContrasenia = false;
  data.profile.tieneGoogle = true;
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#usuarios');
  const section = page.locator('#seccion-usuarios');
  await section.locator('#usuarios-buscar').fill('persona4@');
  await expect(section.locator('#usuarios-total')).toHaveText('1 cuenta');
  await section.getByRole('button', { name: 'Desactivar' }).first().click();
  const dialogo = page.getByRole('dialog', { name: 'Confirma que eres tú' });
  await expect(dialogo).toContainText('Te enviaremos un código a ana@example.com.');
  await expect(dialogo.getByRole('button', { name: 'Desactivar' })).toBeDisabled();
  await dialogo.getByRole('button', { name: 'Enviar código' }).click();
  await expect(dialogo).toContainText('Te enviamos un código a ana@example.com.');
  await expect(dialogo.getByRole('button', { name: /^Reenviar código en \d+ s$/ })).toBeDisabled();
  expect(data.codigosEnviados).toBe(1);
  await expect(page.locator('#confirmar-valor')).toBeFocused();
  await page.locator('#confirmar-valor').fill('000000');
  await dialogo.getByRole('button', { name: 'Desactivar' }).click();
  await expect(dialogo.getByRole('alert')).toHaveText('El código no es correcto o ya venció');
  await page.locator('#confirmar-valor').fill(CODIGO_PANEL);
  await dialogo.getByRole('button', { name: 'Desactivar' }).click();
  await expect(page.locator('#panel-estado')).toContainText('Cuenta desactivada');
  expect(data.users.find(u => u.id === 4)!.estado).toBe('bloqueado');
});

test('el panel no se desborda de 320 px a escritorio', async ({ page }) => {
  await mockPanelApi(page, panelData('admin'));
  await page.goto('/cuenta/panel/');
  await expect(page.locator('#panel-pestanias')).toBeVisible();
  for (const tab of ['propuestas', 'biografia', 'obras', 'acerca-de-carlos', 'mi-equipo', 'textos', 'chat', 'participacion', 'publicaciones', 'usuarios'])
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/cuenta/panel/#${tab}`);
      await expect(page.locator(`#seccion-${tab}`)).not.toBeEmpty();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${tab} a ${width}px`).toBeLessThanOrEqual(1);
    }
});

const GRIS = 'rgb(213, 219, 227)';
const AZUL = 'rgb(6, 49, 118)';

test('Publicar y Guardar borrador solo se encienden cuando hay cambios', async ({ page }) => {
  const data = panelData('coadmin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#propuestas');
  const publicar = page.locator('#panel-publicar');
  await expect(publicar).toBeDisabled();
  await expect(publicar).toHaveCSS('background-color', GRIS);
  const guardar = page.locator('#seccion-propuestas').getByRole('button', { name: 'Guardar borrador' });
  await expect(guardar).toBeDisabled();
  await page.locator('#propuesta-nombre').fill('Agua potable para todos');
  await expect(guardar).toBeEnabled();
  await expect(guardar).toHaveCSS('background-color', AZUL);
  // Deshacer el cambio lo vuelve a apagar.
  await page.locator('#propuesta-nombre').fill('Agua potable');
  await expect(guardar).toBeDisabled();
  await page.locator('#propuesta-nombre').fill('Agua potable para todos');
  await guardar.click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  await expect(publicar).toBeEnabled();
  await expect(publicar).toHaveCSS('background-color', AZUL);
  await expect(page.locator('#seccion-propuestas').getByRole('button', { name: 'Guardar borrador' })).toBeDisabled();
});

test('Guardar borrador sigue bloqueado mientras se guarda, aunque se siga escribiendo', async ({ page }) => {
  const data = panelData('coadmin');
  await mockPanelApi(page, data);
  let puts = 0, fail = false, release = () => {}, gate = Promise.resolve();
  const hold = () => { gate = new Promise<void>((r) => { release = r; }); };
  await page.route('**/api/admin/contenido/propuestas/**', async (route) => {
    if (route.request().method() !== 'PUT') return route.fallback();
    puts++;
    await gate;
    if (fail) return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Fallo de prueba' }) });
    return route.fallback();
  });
  await page.goto('/cuenta/panel/#propuestas');
  const section = page.locator('#seccion-propuestas');
  const guardar = section.getByRole('button', { name: 'Guardar borrador' });
  const nombre = page.locator('#propuesta-nombre');

  hold();
  fail = true;
  await nombre.fill('Agua potable para todos');
  await guardar.click();
  await expect.poll(() => puts).toBe(1);
  await page.locator('#propuesta-intro').fill('Agua segura y continua para cada hogar.');
  await expect(guardar).toBeDisabled();
  await nombre.press('Enter');
  await guardar.dblclick({ force: true });
  // Volver a dibujar el formulario (reordenar una cifra) no habilita el botón nuevo.
  await section.getByRole('button', { name: 'Bajar cifra 1' }).click();
  await expect(guardar).toBeDisabled();
  await page.waitForTimeout(300);
  expect(puts).toBe(1);

  release();
  await expect(page.locator('#panel-estado')).toContainText('Fallo de prueba');
  await expect(guardar).toBeEnabled();
  await expect(nombre).toHaveValue('Agua potable para todos');

  fail = false;
  data.draft.versiones.propuestas['agua-potable'] = '9'.repeat(32);
  await guardar.click();
  await expect(page.locator('#panel-estado')).toContainText('Otra persona guardó cambios');
  await expect(nombre).toHaveValue('Agua potable para todos');
  await expect(guardar).toBeEnabled();
  expect(puts).toBe(2);

  await page.reload();
  await nombre.fill('Agua potable para todos');
  await guardar.click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  await expect(guardar).toBeDisabled();
  expect(puts).toBe(3);
});

const TIKTOK = 'https://www.tiktok.com/@scout2015/video/6718335390845095173';
for (const { seccion, nombre = seccion, api, campo, preparar, abrir } of [
  { seccion: 'biografia', api: '**/api/admin/contenido/biografia', campo: (s: Locator) => s.locator('#hito-titulo') },
  { seccion: 'obras', api: '**/api/admin/contenido/obras/**', campo: (s: Locator) => s.locator('#obra-nota') },
  { seccion: 'acerca-de-carlos', api: '**/api/admin/contenido/acerca-de-carlos/**', campo: (s: Locator) => s.locator('#video-titulo-0'),
    preparar: (d: ReturnType<typeof panelData>) => { d.draft.acercaDeCarlos['por-que-quiero-ser-alcalde'].videos = [{ titulo: 'Video', descripcion: null, enlace: TIKTOK, vertical: true, portada: null }]; } },
  { seccion: 'mi-equipo', nombre: 'mi equipo', api: '**/api/admin/contenido/mi-equipo/equipo', campo: (s: Locator) => s.locator('#persona-nombre-0') },
  { seccion: 'mi-equipo', nombre: 'parroquias', api: '**/api/admin/contenido/mi-equipo/parroquias/**', campo: (s: Locator) => s.locator('#parroquia-texto'),
    abrir: (s: Locator) => s.getByRole('button', { name: 'Parroquias', exact: true }).click() },
]) {
  test(`${nombre}: un solo guardado aunque se escriba mientras responde`, async ({ page }) => {
    const data = panelData('admin');
    preparar?.(data);
    await mockPanelApi(page, data);
    let puts = 0, release = () => {};
    const gate = new Promise<void>((r) => { release = r; });
    await page.route(api, async (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      puts++;
      await gate;
      // El doble del panel no simula el guardado de la biografía.
      return seccion === 'biografia'
        ? route.fulfill({ contentType: 'application/json', body: JSON.stringify({ version: '3'.repeat(32) }) })
        : route.fallback();
    });
    await page.goto(`/cuenta/panel/#${seccion}`);
    const section = page.locator(`#seccion-${seccion}`);
    await abrir?.(section);
    const guardar = section.getByRole('button', { name: 'Guardar borrador' });
    await campo(section).fill('Primer cambio de prueba');
    await guardar.click();
    await expect.poll(() => puts).toBe(1);
    await campo(section).fill('Segundo cambio de prueba');
    await expect(guardar).toBeDisabled();
    await guardar.click({ force: true });
    release();
    await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
    await expect(guardar).toBeDisabled();
    expect(puts).toBe(1);
  });
}

test('participación: el estado se cambia y un cambio ajeno no se pisa', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#participacion');
  const section = page.locator('#seccion-participacion');
  await expect(section).toContainText('Fuga de agua en la tubería principal.');
  await expect(section.getByRole('button', { name: 'Recibida (1)' })).toBeVisible();
  const guardar = section.getByRole('button', { name: 'Guardar' });
  await expect(guardar).toBeDisabled();
  await section.getByLabel('Estado', { exact: true }).selectOption('en_revision');
  await expect(guardar).toBeEnabled();
  // Otra persona la marcó como atendida mientras tanto: 409 y no se pisa.
  data.alertas[0].estado = 'atendida';
  await guardar.click();
  await expect(page.locator('#panel-estado')).toContainText('Otra persona cambió el estado');
  expect(data.alertas[0].estado).toBe('atendida');
  await page.reload();
  await section.getByLabel('Estado', { exact: true }).selectOption('recibida');
  await section.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Estado actualizado a «Recibida»' })).toBeVisible();
  expect(data.alertas[0].estado).toBe('recibida');
});

test('participación: la foto de una alerta se amplía en el visor, sin abrir su dirección', async ({ page }) => {
  const data = panelData('admin');
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  Object.assign(data.alertas[0], { foto: { miniatura: png, grande: png } });
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#participacion');
  const ampliar = page.locator('#seccion-participacion').getByRole('button', { name: 'Ampliar la foto de la alerta' });
  await ampliar.click();
  const visor = page.getByRole('dialog', { name: 'Foto de la alerta' });
  await expect(visor.getByRole('img', { name: 'Foto de la alerta' })).toBeVisible();
  await expect(visor).toContainText('Barrio Central · Fuga de agua en la tubería principal.');
  expect(page.context().pages()).toHaveLength(1);
  await page.keyboard.press('Escape');
  await expect(visor).toBeHidden();
  await expect(ampliar).toBeFocused();
});

test('participación: publicar, mostrar el nombre y borrar con la contraseña', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  let patches = 0, listas = 0, release = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  page.on('request', (r) => { if (new URL(r.url()).pathname === '/api/admin/participacion/alertas') listas++; });
  await page.route('**/api/admin/participacion/alertas/*/visibilidad', async (route) => {
    patches++;
    await gate;
    return route.fallback();
  });
  await page.goto('/cuenta/panel/#participacion');
  const section = page.locator('#seccion-participacion');
  const publicada = section.getByRole('switch', { name: 'Publicada en el sitio' });
  const nombre = section.getByRole('switch', { name: 'Mostrar el nombre' });
  await expect(publicada).toHaveAttribute('aria-checked', 'false');
  await expect(nombre).toHaveAttribute('aria-checked', 'false');
  const listasAlCargar = listas;
  await publicada.focus();
  await page.keyboard.press('Enter');
  // Cambia antes de que responda la API y queda bloqueado mientras tanto.
  await expect(publicada).toHaveAttribute('aria-checked', 'true');
  await expect(publicada.locator('span').first()).toHaveClass(/justify-end bg-primary/);
  await expect(publicada).toBeDisabled();
  release();
  await expect(page.locator('[data-notificacion]')).toContainText('Alerta publicada en el sitio');
  await expect(publicada).toBeEnabled();
  await expect(publicada).toBeFocused();
  expect(patches).toBe(1);
  expect(listas).toBe(listasAlCargar);
  expect(data.alertas[0]).toMatchObject({ publica: true, anonima: true });
  // Otra persona la retiró del sitio mientras tanto: 409, el interruptor vuelve y la lista muestra el valor real.
  data.alertas[0].publica = false;
  await nombre.click();
  await expect(page.locator('#panel-estado')).toContainText('Otra persona cambió la publicación');
  await expect(nombre).toHaveAttribute('aria-checked', 'false');
  await expect(publicada).toHaveAttribute('aria-checked', 'false');
  expect(listas).toBe(listasAlCargar + 1);
  expect(data.alertas[0]).toMatchObject({ publica: false, anonima: true });

  await page.reload();
  await section.getByRole('button', { name: 'Borrar alerta' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Confirma que eres tú' });
  await expect(dialogo).toContainText('Vas a borrar la alerta de María');
  await page.locator('#confirmar-valor').fill('equivocada');
  await dialogo.getByRole('button', { name: 'Borrar' }).click();
  await expect(dialogo).toContainText('La contraseña no es correcta');
  await page.locator('#confirmar-valor').fill(CONTRASENIA_PANEL);
  await dialogo.getByRole('button', { name: 'Borrar' }).click();
  await expect(page.locator('[data-notificacion]')).toContainText('Alerta borrada');
  await expect(section).not.toContainText('Fuga de agua en la tubería principal.');
  expect(data.alertas[0].borrada).toBe(true);
});

test('redes sociales: WhatsApp acepta el enlace de la comunidad e Instagram se añade, aunque empiece vacío', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#textos');
  const instagram = page.getByLabel('Instagram (opcional)', { exact: true });
  await expect(instagram).toHaveValue('');
  await instagram.fill('https://www.instagram.com/carlosastudillo/');
  await page.locator('#red-whatsapp').fill('https://chat.whatsapp.com/AbCdEf1234567890xyZ?mode=r_c');
  await page.locator('#redes-form').getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.textos['enlace.whatsapp']).toBe('https://chat.whatsapp.com/AbCdEf1234567890xyZ');
  expect(data.draft.textos['enlace.instagram']).toBe('https://www.instagram.com/carlosastudillo/');
  await expect(page.locator('#red-whatsapp')).toHaveValue('https://chat.whatsapp.com/AbCdEf1234567890xyZ');
});

test('redes sociales: WhatsApp se escribe como número y se guarda en formato internacional', async ({ page }) => {
  const data = panelData('admin');
  const facebook = data.draft.textos['enlace.facebook'];
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#textos');
  const form = page.locator('#redes-form');
  await expect(page.locator('#red-whatsapp')).toHaveValue('+593961368214');
  const guardar = form.getByRole('button', { name: 'Guardar borrador' });
  await expect(guardar).toBeDisabled();
  await page.locator('#red-whatsapp').fill('098 565 8595');
  await guardar.click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.textos['enlace.whatsapp']).toBe('593985658595');
  expect(data.draft.textos['enlace.facebook']).toBe(facebook);
  await expect(page.locator('#red-whatsapp')).toHaveValue('+593985658595');
});

test('chat: se añade una pregunta desde «sin respuesta» y se guarda', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#chat');
  const section = page.locator('#seccion-chat');
  const guardar = section.getByRole('button', { name: 'Guardar borrador' });
  await expect(guardar).toBeDisabled();
  await section.getByRole('button', { name: 'Crear respuesta' }).click();
  await expect(page.locator('#faq-pregunta-1')).toHaveValue('¿Cuándo hay caravana?');
  await page.locator('#faq-claves-1').fill('caravana, recorrido');
  await page.locator('#faq-respuesta-1').fill('La agenda se publica en Facebook cada semana.');
  await guardar.click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.chat).toHaveLength(2);
  expect(data.draft.chat[1]).toMatchObject({ pregunta: '¿Cuándo hay caravana?', palabrasClave: 'caravana, recorrido', destacada: false });
  await section.getByRole('button', { name: 'Descartar' }).click();
  await expect(section).toContainText('Por ahora el chat respondió todo');
});

test('chat: el enlace se elige por el nombre de la página y se ve como quedará', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#chat');
  const pagina = page.locator('#faq-enlace-ruta-0');
  await expect(pagina).toHaveValue('/#propuestas');
  expect(await pagina.locator('optgroup').evaluateAll((g) => g.map((x) => x.getAttribute('label'))))
    .toEqual(['Portada', 'Propuestas', 'Ciudadanía', 'Acerca de mí', 'Información legal']);
  await pagina.selectOption({ label: 'Agua potable' });
  await expect(page.locator('#seccion-chat [data-probar]').first()).toHaveAttribute('href', '/propuestas/agua-potable/');
  await page.locator('#faq-enlace-texto-0').fill('Ver la propuesta de agua');
  await expect(page.locator('#seccion-chat [data-vista-chat]').first().getByRole('link')).toHaveText('Ver la propuesta de agua');
  await page.locator('#seccion-chat').getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.chat[0]).toMatchObject({ enlaceRuta: '/propuestas/agua-potable/', enlaceTexto: 'Ver la propuesta de agua' });

  await pagina.selectOption('');
  await expect(page.locator('#seccion-chat [data-probar]').first()).toBeHidden();
});

test('obras: la foto subida se ve al momento, no se puede guardar mientras sube y se guarda con su pie', async ({ page }) => {
  const data = panelData('coadmin');
  await mockPanelApi(page, data);
  // Una red lenta: mientras sube, el loader cubre las secciones.
  await page.route('**/api/admin/medios', async route => { await new Promise(r => setTimeout(r, 800)); await route.fallback(); });
  await page.goto('/cuenta/panel/#obras');
  const section = page.locator('#seccion-obras');
  await expect(section.locator('img')).toHaveCount(1);
  await page.locator('#obra-fotos').setInputFiles('src/assets/pieza-respeto-cuadrada.jpg');
  const carga = page.locator('#panel-secciones [role="status"]').filter({ hasText: 'Subiendo…' });
  await expect(carga).toContainText('Subiendo…');
  const guardar = section.getByRole('button', { name: 'Guardar borrador' });
  await page.locator('#obra-nota').fill('Avance de la zanja');
  await expect(guardar).toBeDisabled();
  await expect(page.locator('#panel-estado')).toContainText('Fotos subidas');
  await expect(carga).toHaveCount(0);
  await expect(guardar).toBeEnabled();
  await expect(section.locator('img')).toHaveCount(2);
  await expect.poll(() => section.locator('img').nth(1).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.locator('#evidencia-pie-1').fill('Zanja abierta');
  await section.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.obras[0].fotos.map(f => ['idMedio' in f ? f.idMedio : null, f.pie])).toEqual([[2, 'Tubería instalada'], [90, 'Zanja abierta']]);
});

test('obras: un video se añade por su enlace con la portada de su plataforma y se guarda después de las fotos', async ({ page }) => {
  const data = panelData('coadmin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#obras');
  const section = page.locator('#seccion-obras');
  const enlace = page.locator('#video-enlace-nuevo');
  const anadir = section.getByRole('button', { name: 'Añadir video' });
  await expect(anadir).toBeDisabled();
  await enlace.fill('https://vm.tiktok.com/ZM123/');
  await expect(page.locator('#video-detectado-nuevo')).toContainText('Es un enlace corto');
  await expect(anadir).toBeDisabled();
  await enlace.fill('https://www.facebook.com/reel/4119395378341161/');
  await expect(page.locator('#video-detectado-nuevo')).toHaveText('Enlace válido · Facebook');
  await anadir.click();
  await expect(section.getByText('Video 1 · Facebook')).toBeVisible();
  await expect(page.locator('#evidencia-pie-1')).toBeFocused();
  await expect(enlace).toHaveValue('');
  await expect(section.getByRole('group', { name: 'Formato' })).toHaveCount(0);
  await expect.poll(() => data.videoCovers).toEqual(['https://www.facebook.com/reel/4119395378341161/']);
  await expect(section.locator('li img')).toHaveCount(2);
  await page.locator('#evidencia-pie-1').fill('Recorrido por la obra');
  await section.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.obras[0].fotos[1]).toMatchObject({ pie: 'Recorrido por la obra',
    video: { enlace: 'https://www.facebook.com/reel/4119395378341161/', vertical: true, portada: { idMedio: 91 } } });
});

test('obras: un MP4 subido se añade solo, con su formato, un fotograma de portada y el enlace para compartir', async ({ page }) => {
  const data = panelData('coadmin');
  await mockPanelApi(page, data);
  const video = await readFile(new URL('./support/video-prueba.mp4', import.meta.url));
  const ENLACE = '/medios/0123456789abcdef.mp4';
  await page.route('**/api/admin/medios/video', route => route.fulfill({ json: { enlace: ENLACE } }));
  await page.route(`**${ENLACE}`, route => route.fulfill({ contentType: 'video/mp4', body: video }));
  await page.goto('/cuenta/panel/#obras');
  const section = page.locator('#seccion-obras');
  await page.locator('#video-archivo-nuevo').setInputFiles({ name: 'obra.mp4', mimeType: 'video/mp4', buffer: video });
  await expect(section.getByText('Video 1 · Archivo MP4')).toBeVisible();
  await expect(section.getByRole('link', { name: /\/videos\/0123456789abcdef\/$/ })).toBeVisible();
  await expect(section.locator('[name="video-formato-1"][value="vertical"]')).toBeChecked();
  await expect(section.locator('li img')).toHaveCount(2);
  await page.locator('#evidencia-pie-1').fill('Así quedó la obra');
  await section.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.obras[0].fotos[1]).toMatchObject({ pie: 'Así quedó la obra', video: { enlace: ENLACE, vertical: true, portada: { idMedio: 90 } } });
});

test('obras: el formato solo se pregunta si el enlace no lo dice, y con 4 videos ya no se pueden añadir más', async ({ page }) => {
  const data = panelData('coadmin');
  const video = (enlace: string) => ({ pie: 'Video', video: { enlace, vertical: false, portada: null } });
  data.draft.obras[0].fotos.push(video('https://vimeo.com/76979871'), ...Array.from({ length: 3 }, () => video('https://www.youtube.com/watch?v=dQw4w9WgXcQ')));
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#obras');
  const section = page.locator('#seccion-obras');
  await expect(section.getByRole('group', { name: 'Formato' })).toHaveCount(1);
  await expect(section.getByText('Ya hay 4 videos.')).toBeVisible();
  await expect(page.locator('#video-enlace-nuevo')).toHaveCount(0);
  await section.getByRole('button', { name: 'Quitar video 1' }).click();
  await expect(section.getByRole('group', { name: 'Formato' })).toHaveCount(0);
  await expect(page.locator('#video-enlace-nuevo')).toBeVisible();
});

test('obras: si la plataforma no deja mostrar un video, no se guarda y el video queda marcado en rojo', async ({ page }) => {
  const data = panelData('coadmin');
  const reel = 'https://www.facebook.com/reel/4119395378341161/';
  data.draft.obras[0].fotos.push({ pie: 'Recorrido', video: { enlace: reel, vertical: true, portada: null } });
  await mockPanelApi(page, data);
  const aviso = avisoNoInsertable('facebook', 'bloqueado');
  await page.route(/\/api\/admin\/contenido\/obras\//, (r) => r.request().method() !== 'PUT' ? r.fallback()
    : r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ error: `Video 1: ${aviso}` }) }));
  await page.goto('/cuenta/panel/#obras');
  await expect(page.locator('#video-detectado-1')).toBeHidden();
  await page.locator('#obra-nota').fill('Avance de la red.');
  await page.locator('#seccion-obras').getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('#panel-estado')).toHaveText('Quita el video 1 y añade otro.');
  await expect(page.locator('#video-detectado-1')).toHaveText(aviso);
  await expect(page.locator('#video-detectado-1')).toHaveClass(/text-error/);
});

for (const ancho of [320, 1440]) test(`obras: al pulsar la miniatura de un video se reproduce debajo de su nombre y «Cerrar» lo quita sin dejar un tacho bajo el puntero (${ancho} px)`, async ({ page }) => {
  await page.setViewportSize({ width: ancho, height: 900 });
  const data = panelData('coadmin');
  data.draft.obras[0].fotos.push({ pie: 'Recorrido', video: { enlace: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', vertical: false, portada: null } });
  await mockPanelApi(page, data);
  await page.route(/youtube-nocookie\.com/, route => route.fulfill({ contentType: 'text/html', body: '' }));
  await page.goto('/cuenta/panel/#obras');
  const section = page.locator('#seccion-obras');
  await section.getByRole('button', { name: 'Ver el video 1' }).click();
  await expect(section.locator('[data-reproductor="1"] iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  // Al cerrarse, la fila se acorta: lo que queda bajo el puntero no puede ser un botón de quitar.
  const cerrar = (await section.getByRole('button', { name: 'Cerrar' }).boundingBox())!;
  const scroll = await page.evaluate(() => scrollY);
  await page.mouse.click(cerrar.x + cerrar.width / 2, cerrar.y + cerrar.height / 2);
  await expect(section.locator('iframe')).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(scroll);
  await expect(section.locator('[data-reproductor="1"]')).toBeHidden();
  await expect(section.getByRole('button', { name: 'Ver el video 1' })).toBeFocused();
  await page.mouse.click(cerrar.x + cerrar.width / 2, cerrar.y + cerrar.height / 2);
  await expect(section.getByText('Video 1 · YouTube')).toBeVisible();
  expect(data.draft.obras[0].fotos).toHaveLength(2);
});

test('obras: el aviso de un video abre su obra en el panel', async ({ page }) => {
  const data = panelData('coadmin');
  data.draft.obras.push({ ...structuredClone(data.draft.obras[0]), slug: 'educacion', nota: 'Escuela nueva.' });
  data.draft.versiones.obras.educacion = 'f'.repeat(32);
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/?aviso=video%3Aobra%3Aeducacion%3A1#obras');
  await expect(page.locator('#obra-selector')).toHaveValue('educacion');
  await expect(page.locator('#obra-nota')).toHaveValue('Escuela nueva.');
});

test('obras: una foto elegida mientras se guarda no se sube y avisa', async ({ page }) => {
  const data = panelData('coadmin');
  await mockPanelApi(page, data);
  await page.route('**/api/admin/contenido/obras/**', async route => { await new Promise(r => setTimeout(r, 1500)); await route.fallback(); });
  await page.goto('/cuenta/panel/#obras');
  await page.locator('#obra-nota').fill('Avance de la zanja');
  await page.locator('#seccion-obras').getByRole('button', { name: 'Guardar borrador' }).click();
  await page.locator('#obra-fotos').setInputFiles('src/assets/pieza-respeto-cuadrada.jpg');
  await expect(page.locator('#panel-estado')).toHaveText('Espera a que termine de guardarse y vuelve a elegir la foto.');
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.uploads).toBe(0);
});

test('propuestas y obras: cambiar de elemento y volver conserva lo escrito sin guardar', async ({ page }) => {
  const data = panelData('coadmin');
  data.draft.obras.push({ ...structuredClone(data.draft.obras[0]), slug: 'educacion', nota: 'Escuela nueva.' });
  data.draft.versiones.obras.educacion = 'f'.repeat(32);
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#propuestas');
  await page.locator('#propuesta-nombre').fill('Agua potable para todos');
  await page.locator('#kpi-agregar').click();
  await page.locator('#kpi-etiqueta-3').fill('Hogares');
  await page.locator('[data-propuesta="educacion"]').click();
  await expect(page.locator('#propuesta-nombre')).toHaveValue('Educación');
  await page.locator('[data-propuesta="agua-potable"]').click();
  await expect(page.locator('#propuesta-nombre')).toHaveValue('Agua potable para todos');
  await expect(page.locator('#kpi-etiqueta-3')).toHaveValue('Hogares');
  await expect(page.locator('#seccion-propuestas').getByRole('button', { name: 'Guardar borrador' })).toBeEnabled();

  await page.getByRole('tab', { name: 'Obras' }).click();
  await page.locator('#obra-nota').fill('Red principal terminada.');
  await page.getByLabel('Hito 2 completado').check();
  await page.locator('#obra-selector').selectOption('educacion');
  await expect(page.locator('#obra-nota')).toHaveValue('Escuela nueva.');
  await page.locator('#obra-selector').selectOption('agua-potable');
  await expect(page.locator('#obra-nota')).toHaveValue('Red principal terminada.');
  await expect(page.getByLabel('Hito 2 completado')).toBeChecked();
  await page.locator('#seccion-obras').getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('[data-notificacion]')).toContainText('Guardado como borrador');
  expect(data.draft.obras[0].nota).toBe('Red principal terminada.');
});

test('en fondo claro y alto contraste, los banners de Cuenta y del Panel pierden el naranja como los demás', async ({ page }) => {
  await mockPanelApi(page, panelData('admin'));
  for (const path of ['/cuenta/', '/cuenta/panel/']) {
    await page.goto(path);
    const fondos = () => page.evaluate(() => [document.body, document.querySelector('section.detail-banner')!]
      .map((el) => getComputedStyle(el).backgroundColor));
    const [body, banner] = await fondos();
    expect(banner).not.toBe(body);
    for (const setting of ['light-bg', 'high-contrast']) {
      await page.getByRole('button', { name: 'Herramientas de accesibilidad' }).click();
      await page.locator(`[data-setting="${setting}"]`).click();
      await expect.poll(async () => new Set(await fondos()).size).toBe(1);
      await page.locator(`[data-setting="${setting}"]`).click();
      await page.keyboard.press('Escape');
    }
  }
});

test('fotos del panel: se rechaza antes de subir una de más de 40 megapíxeles y no se suben dos a la vez', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  let subidas = 0;
  await page.route('**/api/admin/medios', async route => { subidas++; await new Promise(r => setTimeout(r, 1200)); await route.fallback(); });
  await page.goto('/cuenta/panel/#mi-equipo');
  await expect(page.locator('#persona-foto-0')).toBeAttached();
  const enorme = await sharp({ create: { width: 9000, height: 5000, channels: 3, background: '#2e86c1' } }).jpeg().toBuffer();
  await page.locator('#persona-foto-0').setInputFiles({ name: 'enorme.jpg', mimeType: 'image/jpeg', buffer: enorme });
  await expect(page.locator('#panel-estado')).toContainText('megapíxeles');
  expect(subidas).toBe(0);

  await page.locator('#persona-foto-0').setInputFiles('src/assets/pieza-respeto-cuadrada.jpg');
  await expect(page.locator('#panel-estado')).toContainText('Subiendo la foto');
  await page.locator('#persona-foto-1').setInputFiles('src/assets/pieza-respeto-cuadrada.jpg');
  await expect(page.locator('#panel-estado')).toHaveText('Espera a que termine la subida en curso.');
  await expect(page.locator('#panel-estado')).toContainText('Foto subida');
  expect(subidas).toBe(1);
});

test('Publicaciones es la última pestaña del panel', async ({ page }) => {
  await mockPanelApi(page, panelData('admin'));
  await page.goto('/cuenta/panel/');
  await expect(page.getByRole('tab').last()).toHaveText('Publicaciones');
  await expect(page.getByRole('tab').nth(-2)).toHaveText('Usuarios');
});

test('biografía: el año solo acepta cifras', async ({ page }) => {
  const data = panelData('admin');
  await mockPanelApi(page, data);
  await page.goto('/cuenta/panel/#biografia');
  const year = page.locator('#hito-anios');
  await expect(year).toHaveValue('1985');
  await year.fill('');
  await year.pressSequentially('19xx9a5');
  await expect(year).toHaveValue('1995');
  await expect(page.locator('#hito-anios-lista option').first()).toHaveAttribute('value', String(new Date().getFullYear() + 1));
  await year.fill('');
  await page.locator('#seccion-biografia').getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('#panel-estado')).toContainText('Elige el año');
});

test('guardar con campos vacíos los marca y lleva el foco al primero; escribir quita la marca', async ({ page }) => {
  await mockPanelApi(page, panelData('coadmin'));
  await page.goto('/cuenta/panel/');
  const nombre = page.locator('#propuesta-nombre'), categoria = page.locator('#propuesta-categoria'), cifra = page.locator('#kpi-valor-1');
  await categoria.fill('');
  await cifra.fill('');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('#panel-estado')).toHaveText('Completa todos los campos, también etiqueta y cifra de cada KPI.');
  for (const campo of [categoria, cifra]) {
    await expect(campo).toHaveAttribute('aria-invalid', 'true');
    await expect(campo).toHaveAccessibleDescription('Completa este campo.');
  }
  await expect(categoria).toBeFocused();
  await expect(nombre).not.toHaveAttribute('aria-invalid');
  await categoria.fill('Servicios básicos');
  await expect(categoria).not.toHaveAttribute('aria-invalid');
  await expect(page.locator('#propuesta-categoria-error')).toBeHidden();
  await expect(cifra).toHaveAttribute('aria-invalid', 'true');
  // El foco engrosa el propio borde en vez de dibujar un contorno separado.
  await nombre.focus();
  await expect(nombre).toHaveCSS('outline-style', 'none');
  await expect(nombre).toHaveCSS('box-shadow', 'rgb(5, 73, 148) 0px 0px 0px 1px inset');
});

test('el enlace del video se ve verde si es válido, rojo si no y normal si está vacío, también con el foco', async ({ page }) => {
  await mockPanelApi(page, panelData('coadmin'));
  await page.goto('/cuenta/panel/#acerca-de-carlos');
  await page.locator('[data-acerca-seccion="video"]').first().click();
  await page.getByRole('button', { name: 'Añadir video' }).click();
  const enlace = page.locator('#video-enlace-0');
  const borde = (color: string) => expect(enlace).toHaveCSS('box-shadow', `${color} 0px 0px 0px 1px inset`);
  await enlace.fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await borde('rgb(30, 122, 60)');
  await enlace.fill('https://ejemplo.com/nada');
  await borde('rgb(165, 9, 19)');
  await enlace.fill('');
  await borde('rgb(5, 73, 148)');
});

test('si falla la red al filtrar usuarios o al paginar publicaciones, el panel lo avisa', async ({ page }) => {
  const data = panelData('admin');
  data.publications = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, estado: 'publicada', creadoEn: '2026-11-01T10:00:00.000Z', iniciadoEn: null, terminadoEn: null, autor: 'Ana', detalle: null }));
  await mockPanelApi(page, data);
  const estado = page.locator('#panel-estado');

  await page.goto('/cuenta/panel/#usuarios');
  const usuarios = page.locator('#seccion-usuarios');
  await expect(usuarios.locator('#usuarios-total')).toHaveText('23 cuentas');
  await page.route(/\/api\/admin\/usuarios\?/, (r) => r.abort());
  await usuarios.locator('#usuarios-rol').selectOption('admin');
  await expect(estado).toHaveText('No se pudo conectar. Inténtalo de nuevo.');

  await page.goto('/cuenta/panel/#publicaciones');
  const publicaciones = page.locator('#seccion-publicaciones');
  await expect(publicaciones.locator('#historial')).toContainText('#12');
  await page.route(/\/api\/admin\/publicaciones\?pagina=/, (r) => r.abort());
  await publicaciones.getByRole('button', { name: 'Página 2' }).click();
  await expect(estado).toHaveText('No se pudo conectar. Inténtalo de nuevo.');
});

test('si la plataforma no deja mostrar el video, no se guarda y el aviso aparece junto al enlace', async ({ page }) => {
  await mockPanelApi(page, panelData('coadmin'));
  const aviso = avisoNoInsertable('facebook', 'bloqueado');
  let intentos = 0;
  await page.route(/\/api\/admin\/contenido\/acerca-de-carlos\//, (r) => {
    if (r.request().method() !== 'PUT') return r.fallback();
    intentos++;
    return r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ error: `Video 1: ${aviso}` }) });
  });
  await page.goto('/cuenta/panel/#acerca-de-carlos');
  await page.locator('#seccion-acerca-de-carlos').getByLabel('Página', { exact: true }).selectOption('conoce-mas');
  await page.locator('[data-acerca-seccion="video"]').first().click();
  await page.getByRole('button', { name: 'Añadir video' }).click();
  await page.locator('#video-titulo-0').fill('Carlos en el barrio');
  const enlace = page.locator('#video-enlace-0');
  await enlace.fill('https://www.facebook.com/reel/4119395378341161/');
  await expect(page.locator('#video-detectado-0')).toContainText('Enlace válido · Facebook');
  await expect(page.locator('#video-nota-0')).toBeHidden();

  // Se guarda desde otra sección: el panel vuelve a «Video» para mostrar el aviso.
  await page.locator('[data-acerca-seccion="galeria"]').first().click();
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('#panel-estado')).toHaveText('Revisa el enlace del video 1.');
  await expect(page.locator('[data-acerca-seccion="video"]').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#video-detectado-0')).toHaveText(aviso);
  await expect(enlace).toHaveAttribute('aria-invalid', 'true');
  expect(intentos).toBe(1);

  await enlace.fill('https://www.tiktok.com/@carlosastudillo01/video/7400000000000000000');
  await expect(enlace).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#video-detectado-0')).toContainText('Enlace válido · TikTok');
  await expect(page.locator('#video-nota-0')).toHaveText('Si usa música con derechos, en el sitio puede verse sin sonido.');
});
