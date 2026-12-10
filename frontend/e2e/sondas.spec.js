import { test, expect, request } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readSheet } from 'read-excel-file/node';

const claveQA = 'Frase exclusiva de pruebas DeepTrack 2026';
let provision, administradorQA;

async function enviar(ctx, ruta, data) {
  const respuesta = await ctx.get('/api/auth/csrf');
  expect(respuesta.ok()).toBeTruthy();
  const csrf = await respuesta.json();
  return ctx.post(ruta, {headers:{[csrf.headerName]:csrf.token},data});
}

// Provisiona cuentas independientes únicamente en el H2 efímero de Playwright.
async function crearCuentaQA(rol) {
  const usuario = 'qa-' + randomUUID();
  const alta = await enviar(provision, '/api/usuarios', {
    nombreCompleto:'QA ' + rol, usuarioLogin:usuario, password:claveQA, rol
  });
  expect(alta.status()).toBe(201);
  return usuario;
}

test.beforeAll(async () => {
  provision = await request.newContext({baseURL:'http://localhost:5173'});
  const acceso = await enviar(provision,'/api/auth/login',{usuario:'admin',password:'admin123'});
  expect(acceso.status(),'Inicio de sesión del aprovisionador H2').toBe(200);
});
test.beforeEach(async () => {
  administradorQA = await crearCuentaQA('ADMINISTRADOR');
});
test.afterAll(async () => {
  if (provision) {
    try { await enviar(provision,'/api/auth/logout',{}); }
    finally { await provision.dispose(); }
  }
});

async function login(page, usuario = administradorQA, password = claveQA) {
  await page.goto('/');
  await page.getByLabel('Usuario', { exact: true }).fill(usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  const respuesta = page.waitForResponse(r => r.url().endsWith('/api/auth/login') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  expect((await respuesta).status(), 'Estado HTTP del inicio de sesión').toBe(200);
  await expect(page.getByRole('button', { name: 'Cerrar sesión', exact: true })).toBeVisible();
}

async function abrirMapa(page) {
  await page.getByRole('button', { name: 'Mapa de pozos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mapa de pozos' })).toBeVisible();
  await expect(page.locator('.sonda-row').first()).toBeVisible();
}
const fila = (page, id) => page.locator('.sonda-row').filter({ has: page.getByText(id, { exact: true }) });
const guardar = page => page.getByRole('button', { name: 'Guardar sonda', exact: true }).click();
const leerHistorico = async (page, id) => {
  const res = await page.request.get('/api/sondas/' + id + '/historico?rango=mes');
  expect(res.ok()).toBeTruthy();
  return (await res.json()).map(l => l.profundidadM);
};

test('flujo real: decimales, CSV, filtros, retiro y reactivación sin pérdida de histórico', async ({ page }) => {
  const errores = [];
  page.on('pageerror', error => errores.push(error.message));
  await login(page);
  await abrirMapa(page);
  await expect(page.getByText('Falta la API Key de Google Maps.', { exact: false })).toBeVisible();
  const id = 'QA-E2E-DEC-' + randomUUID().slice(0,8);
  await page.getByRole('button', { name: '+ Nueva', exact: true }).click();
  await page.locator('#s-id').fill(id);
  await page.locator('#s-cuadrante').fill('QA');
  await page.locator('#s-lat').fill('27.35');
  await page.locator('#s-lng').fill('-109.95');
  await page.locator('#s-prof').fill('12.34');
  await guardar(page);
  await expect(fila(page, id)).toContainText('12.34 m');

  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('#s-prof').fill('-2.35');
  await guardar(page);
  await expect(fila(page, id)).toContainText('-2.35 m');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);

  // Editar metadatos sin modificar una lectura decimal no crea un duplicado.
  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(page.locator('#s-prof')).toHaveValue('');
  await expect(page.getByText('Última lectura registrada: -2.35 m.', {exact:false})).toBeVisible();
  await page.locator('#s-cuadrante').fill('QA1');
  await guardar(page);
  await expect(fila(page, id)).toContainText('QA1');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);

  await page.getByRole('button', { name: 'Reportes', exact: true }).click();
  await expect(page.locator('tr').filter({ hasText: id })).toContainText('-2.35 m');
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar CSV (Excel)', exact: true }).click();
  const archivo = await descarga;
  const csv = await readFile(await archivo.path(), 'utf8');
  const linea = csv.split(/\r?\n/).find(l => l.startsWith('"' + id + '",'));
  expect(csv).toContain('DATOS FICTICIOS DE DESARROLLO');
  expect(linea).toBeDefined();
  expect(linea.split(',').slice(-2)).toEqual(['-2.35', '12.34']);
  const xlsxValle = page.waitForEvent('download');
  await page.getByRole('button', {name: 'Exportar Excel (.xlsx)', exact: true}).click();
  const archivoValle = await (await xlsxValle).path();
  expect((await readSheet(archivoValle, 'Resumen'))[0][1]).toBe('DATOS FICTICIOS DE DESARROLLO');
  expect((await readSheet(archivoValle, 'Sondas')).some(r => r[0] === id)).toBeTruthy();

  await abrirMapa(page);
  await fila(page, id).getByRole('button', { name: 'Ver tendencia' }).click();
  await expect(page.getByRole('dialog')).toContainText('-2.35 m');
  const indicadores = page.getByRole('region', { name: 'Indicadores del periodo' });
  await expect(indicadores).toContainText('12.34 m');
  await expect(indicadores).toContainText('-14.69 m');
  const detalle = await (await page.request.get('/api/sondas/' + id)).json();
  expect(detalle.ultimaLecturaFechaHora).toBeTruthy();
  expect(detalle.vigenciaLectura).toBe('RECIENTE');
  await expect(page.getByRole('region', { name: 'Última medición' })).toContainText('Lectura reciente');
  await expect(page.locator('.recharts-line')).toBeVisible();
  const xlsxEvento = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar Excel', exact: true }).click();
  const xlsx = await xlsxEvento;
  expect(xlsx.suggestedFilename()).toMatch(new RegExp('^DeepTrack-' + id + '-mes-.*\\.xlsx;
  const archivoExcel = await xlsx.path();
  const filas = await readSheet(archivoExcel, 'Lecturas');
  expect(filas.slice(1).map(f => f[1])).toEqual([12.34, -2.35]);
  const resumenExcel = Object.fromEntries((await readSheet(archivoExcel, 'Resumen')).slice(1));
  expect(resumenExcel['Periodo seleccionado']).toBe('Último mes');
  expect(resumenExcel['Lecturas válidas']).toBe(2);
  expect(resumenExcel['Variación última - primera (m)']).toBeCloseTo(-14.69);
  const pdfEvento = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar PDF', exact: true }).click();
  const pdf = await pdfEvento;
  expect(pdf.suggestedFilename()).toMatch(new RegExp('^DeepTrack-' + id + '-mes-.*\\.pdf;
  const pdfContenido = (await readFile(await pdf.path())).toString('latin1');
  expect(pdfContenido.startsWith('%PDF-')).toBeTruthy();
  expect(pdfContenido).toContain(id);
  expect(pdfContenido).toContain('-14.69 m');
  await page.getByRole('button', { name: 'Último año', exact: true }).click();
  await expect(page.locator('.recharts-line')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  page.once('dialog', d => d.accept());
  await fila(page, id).getByRole('button', { name: 'Retirar', exact: true }).click();
  await expect(fila(page, id)).toContainText('RETIRADA');
  await page.getByLabel('Condición (sondas activas)').selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await page.getByRole('combobox', { name: 'Estado', exact: true }).selectOption('RETIRADA');
  await expect(fila(page, id)).toBeVisible();
  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(page.locator('#s-prof')).toBeDisabled();
  await page.locator('#s-cuadrante').fill('QA2');
  await guardar(page);
  await expect(fila(page, id)).toContainText('QA2');
  await expect(fila(page, id)).toContainText('RETIRADA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);

  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('#s-estado').selectOption('ACTIVA');
  await guardar(page);
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(fila(page, id)).toContainText('ACTIVA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect(errores).toEqual([]);
});

test('una consulta retrasada no deshace una edición posterior', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'SN-YQ-012';
  const previo = await (await page.request.get('/api/sondas')).json();
  let liberar, interceptada;
  const espera = new Promise(resolve => { liberar = resolve; });
  const iniciada = new Promise(resolve => { interceptada = resolve; });
  let primera = true;
  let solicitudAntigua;
  let finalizarRuta;
  const rutaFinalizada = new Promise(resolve => { finalizarRuta = resolve; });
  await page.route('**/api/sondas', async route => {
    if (route.request().method() !== 'GET' || !primera) return route.continue();
    primera = false;
    solicitudAntigua = route.request();
    interceptada();
    try {
      await espera;
      await route.fulfill({ json: previo });
    } catch (error) {
      // La petición antigua puede estar cancelada por el navegador.
      if (!solicitudAntigua.failure()) throw error;
    } finally { finalizarRuta(); }
  });
  try {
    await page.getByRole('button', { name: /Actualizar datos/ }).click();
    await iniciada;
    const cancelada = page.waitForEvent('requestfailed', { predicate: r => r === solicitudAntigua, timeout: 15000 });
    await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
    await page.locator('#s-cuadrante').fill('QARACE');
    await guardar(page);
    await expect(fila(page, id)).toContainText('QARACE');
    liberar();
    await cancelada;
    await rutaFinalizada;
    expect(solicitudAntigua.failure()).not.toBeNull();
    await expect(fila(page, id)).toContainText('QARACE');
  } finally {
    liberar();
    if (!page.isClosed()) await page.unrouteAll({ behavior: 'wait' });
  }
});

test('analista no puede acceder a gestión de usuarios', async ({ page }) => {
  const analista = await crearCuentaQA('ANALISTA');
  await login(page, analista, claveQA);
  await expect(page.getByRole('button', { name: 'Usuarios', exact: true })).toHaveCount(0);
  expect((await page.request.get('/api/usuarios')).status()).toBe(403);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
});

test('sonda sin mediciones y filtro de vigencia independiente', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'QA-SIN-' + randomUUID().slice(0,8);
  await page.getByRole('button', { name: '+ Nueva', exact: true }).click();
  await page.locator('#s-id').fill(id);
  await page.locator('#s-cuadrante').fill('QA');
  await page.locator('#s-lat').fill('27.35');
  await page.locator('#s-lng').fill('-109.95');
  await guardar(page);
  await expect(fila(page, id)).toContainText('Sin mediciones');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('SIN_DATOS');
  await expect(fila(page, id)).toBeVisible();
  await page.getByRole('combobox', { name: 'Condición (sondas activas)', exact: true }).selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await fila(page, id).getByRole('button', { name: 'Ver tendencia' }).click();
  await expect(page.getByText('Sin lecturas válidas en el periodo seleccionado.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar PDF', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Exportar Excel', exact: true })).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Indicadores del periodo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  // Simula una lectura atrasada.
  const sondas = await (await page.request.get('/api/sondas')).json();
  const anterior = 'SN-YQ-012';
  const respuesta = sondas.map(s => s.idSonda === anterior
    ? { ...s, vigenciaLectura: 'ATRASADA', ultimaLecturaFechaHora: '2026-01-01T12:00:00' } : s);
  await page.route('**/api/sondas', route => route.fulfill({ json: respuesta }));
  await page.getByRole('button', { name: /Actualizar datos/ }).click();
  await expect(fila(page, anterior)).toContainText('Lectura atrasada');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('ATRASADA');
  await expect(fila(page, anterior)).toBeVisible();
  await expect(fila(page, id)).toHaveCount(0);
});

test('análisis avanzado e intervalo individual con exportación personalizada', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Estadísticas', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Análisis avanzado' });
  await expect(panel.getByRole('heading', { name: 'Estadísticas por cuadrante' })).toBeVisible();
  await panel.getByRole('checkbox', { name: /SN-YQ-012/ }).check();
  await panel.getByRole('checkbox', { name: /SN-YQ-045/ }).check();
  await panel.getByRole('button', { name: 'Aplicar análisis' }).click();
  const comparacion = panel.getByRole('region', { name: 'Comparación entre sondas' });
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-012'})).toBeVisible();
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-045'})).toBeVisible();
  await expect(comparacion.locator('.recharts-line')).toHaveCount(2);
  const respuesta = await page.request.get('/api/estadisticas/analisis?desde=2026-11-26&hasta=2100-01-01');
  expect(respuesta.status()).toBe(400);

  await abrirMapa(page);
  await fila(page, 'SN-YQ-012').getByRole('button', { name: 'Ver tendencia' }).click();
  const modal = page.getByRole('dialog');
  const desde = await modal.getByRole('textbox', {name:'Desde'}).count() ? modal.getByRole('textbox', {name:'Desde'}) : modal.getByLabel('Desde', {exact:true});
  const hasta = modal.getByLabel('Hasta', {exact:true});
  const fin = await hasta.inputValue();
  await desde.fill(fin);
  await modal.getByRole('button', {name:'Aplicar fechas'}).click();
  await expect(modal.getByText('Periodo aplicado: '+fin+' a '+fin)).toBeVisible();
  await expect(modal.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  const evento = page.waitForEvent('download');
  await modal.getByRole('button',{name:'Exportar Excel'}).click();
  const descarga = await evento;
  expect(descarga.suggestedFilename()).toContain('personalizado-'+fin+'_'+fin);
  const filas = await readSheet(await descarga.path(),'Lecturas');
  expect(filas.length).toBeGreaterThan(1);
  expect(filas.slice(1).every(r => r[0].startsWith(fin))).toBeTruthy();
});

test('auditoría solo para administrador y cambio de contraseña revoca sesión', async ({page})=>{
  await login(page);
  const idAuditoria = 'QA-AUD-' + randomUUID().slice(0,8);
  const altaSonda = await enviar(page.request, '/api/sondas', {idSonda:idAuditoria,cuadrante:'QA',latitud:27.35,longitud:-109.95,estado:'ACTIVA'});
  expect(altaSonda.status()).toBe(201);
  const analista = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Auditoría',exact:true}).click();
  const panel=page.getByRole('region',{name:'Registro de auditoría'});
  await expect(panel.getByText('Inicio de sesión',{exact:true}).last()).toBeVisible();
  await panel.getByLabel('Filtrar actividad').selectOption('SONDA_ALTA');
  await expect(panel.getByRole('row').filter({hasText:idAuditoria})).toBeVisible();
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  await login(page,analista,claveQA);
  await expect(page.getByRole('button',{name:'Auditoría',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/auditoria')).status()).toBe(403);
  await page.getByRole('button',{name:'Configuración',exact:true}).click();
  await page.getByLabel('Contraseña actual',{exact:true}).fill(claveQA);
  await page.getByLabel('Nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByLabel('Confirmar nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByRole('button',{name:'Cambiar contraseña',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  await login(page,analista,'Frase de pruebas 2026 segura');
});

test('QA 0.22: fuente confirmada, guardado protegido, calendario y navegación móvil', async ({page}) => {
  await page.route('**/api/configuracion/capacidades', route => route.fulfill({status:503,json:{message:'No disponible'}}));
  await login(page);
  await expect(page.getByText('Fuente sin confirmar',{exact:true}).first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Reintentar configuración'})).toBeVisible();
  await abrirMapa(page);
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toHaveCount(0);
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const detalle=page.getByRole('dialog');
  await expect(detalle.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  await expect(detalle.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await detalle.getByRole('button',{name:'Cerrar',exact:true}).click();
  await page.unroute('**/api/configuracion/capacidades');
  await page.getByRole('button',{name:'Reintentar configuración'}).click();
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toBeVisible();
  await expect(page.getByText('Datos de desarrollo',{exact:true}).first()).toBeVisible();

  const id='QA-PEND-' + randomUUID().slice(0,8);
  let liberar;
  const espera=new Promise(resolve=>{liberar=resolve;});
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='POST') return route.continue();
    await espera;
    await route.continue();
  });
  await page.getByRole('button',{name:'+ Nueva',exact:true}).click();
  const modal=page.getByRole('dialog');
  await modal.getByLabel('ID de sonda').fill(id);
  await modal.getByLabel('Cuadrante').fill('QA');
  await modal.getByLabel('Latitud').fill('27.35');
  await modal.getByLabel('Longitud').fill('-109.95');
  await guardar(page);
  try {
    await expect(modal.getByRole('button',{name:'Cerrar',exact:true})).toBeDisabled();
    await expect(modal.getByRole('button',{name:'Cancelar'})).toBeDisabled();
    await expect(modal.getByLabel('Cuadrante')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(modal).toBeVisible();
  } finally { liberar(); }
  await expect(modal).toHaveCount(0);
  await expect(fila(page,id)).toBeVisible();
  await page.unroute('**/api/sondas');

  // Reproducir cambio de año sin recargar la SPA y conservar el periodo seleccionado.
  await page.clock.setFixedTime(new Date('2025-12-31T12:00:00'));
  await page.getByRole('button',{name:'Reportes',exact:true}).click();
  const anio=page.getByLabel('Año',{exact:true}), mes=page.getByLabel('Mes',{exact:true});
  await expect(anio).toHaveValue('2025');
  await mes.selectOption('11');
  await page.clock.setFixedTime(new Date('2026-01-01T12:00:00'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(anio.locator('option[value="2026"]')).toHaveCount(1);
  await expect(anio).toHaveValue('2025');
  await expect(mes).toHaveValue('11');
  await anio.selectOption('2026');
  await expect(mes).toHaveValue('1');
  await expect(mes.locator('option[value="2"]')).toHaveAttribute('disabled', '');
  await expect(mes.locator('option[value="1"]')).not.toHaveAttribute('disabled', '');

  await page.setViewportSize({width:390,height:844});
  const menu=page.getByRole('button',{name:'Abrir navegación'});
  await menu.click();
  const nav=page.getByRole('dialog',{name:'Navegación principal'});
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(nav.getByRole('button',{name:'Cerrar sesión'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(nav).toHaveCount(0);
  await expect(menu).toBeFocused();
  await menu.click();
  await nav.getByRole('button',{name:'Mapa de pozos',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Mapa de pozos',exact:true})).toBeVisible();
  await expect(nav).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1)).toBeTruthy();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:/Activar modo/}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',/light|dark/);
});

test('histórico demasiado grande no permite exportar datos parciales', async ({page}) => {
  await login(page);
  await abrirMapa(page);
  await page.route('**/api/sondas/SN-YQ-012/historico?*',route=>route.fulfill({status:422,json:{message:'El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.'}}));
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const modal=page.getByRole('dialog');
  await expect(modal.getByText('El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.')).toBeVisible();
  await expect(modal.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await expect(modal.getByRole('button',{name:'Exportar PDF'})).toBeDisabled();
});

test('centro de alertas consulta criterios e historial autenticado', async ({page}) => {
  await login(page);
  await page.getByRole('button', {name:'Alertas', exact:true}).click();
  await expect(page.getByRole('region', {name:'Centro de alertas'})).toBeVisible();
  await expect(page.getByText('Límites habilitados', {exact:true})).toBeVisible();
  await page.getByLabel('Sonda del historial').selectOption('SN-YQ-012');
  await expect(page.getByText(/mediciones críticas o de advertencia/)).toBeVisible();
});

test('calidad de datos y salud del sistema con permisos y recuperación', async ({page}) => {
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await login(page);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByText('Sondas activas',{exact:true})).toBeVisible();
  await expect(calidad.getByText('Fechas ausentes',{exact:true}).or(calidad.getByText('Fecha ausente',{exact:true}))).toBeVisible();
  await page.getByRole('button',{name:'Salud del sistema',exact:true}).click();
  const salud=page.getByRole('region',{name:'Salud del sistema',exact:true});
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  await page.route('**/api/salud/lista',route=>route.fulfill({status:503,json:{estado:'NO_DISPONIBLE'}}));
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('No disponible',{exact:true})).toBeVisible();
  await page.unroute('**/api/salud/lista');
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  const usuario = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
  await login(page,usuario,claveQA);
  await expect(page.getByRole('button',{name:'Salud del sistema',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/salud/lista')).status()).toBe(403);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  await expect(page.getByRole('region',{name:'Calidad de datos',exact:true})).toBeVisible();
  expect(errores).toEqual([]);
});

test('sonda con coordenadas incorrectas permanece en lista y calidad', async ({page})=>{
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='GET') return route.continue();
    const res=await route.fetch();
    if(!res.ok()) return route.fulfill({response:res});
    const sondas=await res.json();
    const original=sondas.find(s=>s.idSonda==='SN-YQ-012');
    if(original) sondas.push({...original,idSonda:'QA-COORDENADAS',latitud:null,longitud:200});
    await route.fulfill({response:res,json:sondas});
  });
  await login(page);
  await abrirMapa(page);
  await expect(fila(page,'QA-COORDENADAS')).toBeVisible();
  await expect(page.getByText('1 sonda sin ubicación válida; no se muestra en el mapa.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByRole('row').filter({hasText:'QA-COORDENADAS'})).toContainText('Coordenadas inválidas');
});
));
  const archivoExcel = await xlsx.path();
  const filas = await readSheet(archivoExcel, 'Lecturas');
  expect(filas.slice(1).map(f => f[1])).toEqual([12.34, -2.35]);
  const resumenExcel = Object.fromEntries((await readSheet(archivoExcel, 'Resumen')).slice(1));
  expect(resumenExcel['Periodo seleccionado']).toBe('Último mes');
  expect(resumenExcel['Lecturas válidas']).toBe(2);
  expect(resumenExcel['Variación última - primera (m)']).toBeCloseTo(-14.69);
  const pdfEvento = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar PDF', exact: true }).click();
  const pdf = await pdfEvento;
  expect(pdf.suggestedFilename()).toMatch(/^DeepTrack-QA-E2E-DECIMAL-mes-.*\.pdf$/);
  const pdfContenido = (await readFile(await pdf.path())).toString('latin1');
  expect(pdfContenido.startsWith('%PDF-')).toBeTruthy();
  expect(pdfContenido).toContain('QA-E2E-DECIMAL');
  expect(pdfContenido).toContain('-14.69 m');
  await page.getByRole('button', { name: 'Último año', exact: true }).click();
  await expect(page.locator('.recharts-line')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  page.once('dialog', d => d.accept());
  await fila(page, id).getByRole('button', { name: 'Retirar', exact: true }).click();
  await expect(fila(page, id)).toContainText('RETIRADA');
  await page.getByLabel('Condición (sondas activas)').selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await page.getByRole('combobox', { name: 'Estado', exact: true }).selectOption('RETIRADA');
  await expect(fila(page, id)).toBeVisible();
  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(page.locator('#s-prof')).toBeDisabled();
  await page.locator('#s-cuadrante').fill('QA2');
  await guardar(page);
  await expect(fila(page, id)).toContainText('QA2');
  await expect(fila(page, id)).toContainText('RETIRADA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);

  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('#s-estado').selectOption('ACTIVA');
  await guardar(page);
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(fila(page, id)).toContainText('ACTIVA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect(errores).toEqual([]);
});

test('una consulta retrasada no deshace una edición posterior', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'SN-YQ-012';
  const previo = await (await page.request.get('/api/sondas')).json();
  let liberar, interceptada;
  const espera = new Promise(resolve => { liberar = resolve; });
  const iniciada = new Promise(resolve => { interceptada = resolve; });
  let primera = true;
  let solicitudAntigua;
  let finalizarRuta;
  const rutaFinalizada = new Promise(resolve => { finalizarRuta = resolve; });
  await page.route('**/api/sondas', async route => {
    if (route.request().method() !== 'GET' || !primera) return route.continue();
    primera = false;
    solicitudAntigua = route.request();
    interceptada();
    try {
      await espera;
      await route.fulfill({ json: previo });
    } catch (error) {
      // La petición antigua puede estar cancelada por el navegador.
      if (!solicitudAntigua.failure()) throw error;
    } finally { finalizarRuta(); }
  });
  try {
    await page.getByRole('button', { name: /Actualizar datos/ }).click();
    await iniciada;
    const cancelada = page.waitForEvent('requestfailed', { predicate: r => r === solicitudAntigua, timeout: 15000 });
    await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
    await page.locator('#s-cuadrante').fill('QARACE');
    await guardar(page);
    await expect(fila(page, id)).toContainText('QARACE');
    liberar();
    await cancelada;
    await rutaFinalizada;
    expect(solicitudAntigua.failure()).not.toBeNull();
    await expect(fila(page, id)).toContainText('QARACE');
  } finally {
    liberar();
    if (!page.isClosed()) await page.unrouteAll({ behavior: 'wait' });
  }
});

test('analista no puede acceder a gestión de usuarios', async ({ page }) => {
  const analista = await crearCuentaQA('ANALISTA');
  await login(page, analista, claveQA);
  await expect(page.getByRole('button', { name: 'Usuarios', exact: true })).toHaveCount(0);
  expect((await page.request.get('/api/usuarios')).status()).toBe(403);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
});

test('sonda sin mediciones y filtro de vigencia independiente', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'QA-E2E-SIN-DATOS';
  await page.getByRole('button', { name: '+ Nueva', exact: true }).click();
  await page.locator('#s-id').fill(id);
  await page.locator('#s-cuadrante').fill('QA');
  await page.locator('#s-lat').fill('27.35');
  await page.locator('#s-lng').fill('-109.95');
  await guardar(page);
  await expect(fila(page, id)).toContainText('Sin mediciones');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('SIN_DATOS');
  await expect(fila(page, id)).toBeVisible();
  await page.getByRole('combobox', { name: 'Condición (sondas activas)', exact: true }).selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await fila(page, id).getByRole('button', { name: 'Ver tendencia' }).click();
  await expect(page.getByText('Sin lecturas válidas en el periodo seleccionado.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar PDF', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Exportar Excel', exact: true })).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Indicadores del periodo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  // Simula una lectura atrasada.
  const sondas = await (await page.request.get('/api/sondas')).json();
  const anterior = 'SN-YQ-012';
  const respuesta = sondas.map(s => s.idSonda === anterior
    ? { ...s, vigenciaLectura: 'ATRASADA', ultimaLecturaFechaHora: '2026-01-01T12:00:00' } : s);
  await page.route('**/api/sondas', route => route.fulfill({ json: respuesta }));
  await page.getByRole('button', { name: /Actualizar datos/ }).click();
  await expect(fila(page, anterior)).toContainText('Lectura atrasada');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('ATRASADA');
  await expect(fila(page, anterior)).toBeVisible();
  await expect(fila(page, id)).toHaveCount(0);
});

test('análisis avanzado e intervalo individual con exportación personalizada', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Estadísticas', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Análisis avanzado' });
  await expect(panel.getByRole('heading', { name: 'Estadísticas por cuadrante' })).toBeVisible();
  await panel.getByRole('checkbox', { name: /SN-YQ-012/ }).check();
  await panel.getByRole('checkbox', { name: /SN-YQ-045/ }).check();
  await panel.getByRole('button', { name: 'Aplicar análisis' }).click();
  const comparacion = panel.getByRole('region', { name: 'Comparación entre sondas' });
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-012'})).toBeVisible();
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-045'})).toBeVisible();
  await expect(comparacion.locator('.recharts-line')).toHaveCount(2);
  const respuesta = await page.request.get('/api/estadisticas/analisis?desde=2026-11-26&hasta=2100-01-01');
  expect(respuesta.status()).toBe(400);

  await abrirMapa(page);
  await fila(page, 'SN-YQ-012').getByRole('button', { name: 'Ver tendencia' }).click();
  const modal = page.getByRole('dialog');
  const desde = await modal.getByRole('textbox', {name:'Desde'}).count() ? modal.getByRole('textbox', {name:'Desde'}) : modal.getByLabel('Desde', {exact:true});
  const hasta = modal.getByLabel('Hasta', {exact:true});
  const fin = await hasta.inputValue();
  await desde.fill(fin);
  await modal.getByRole('button', {name:'Aplicar fechas'}).click();
  await expect(modal.getByText('Periodo aplicado: '+fin+' a '+fin)).toBeVisible();
  await expect(modal.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  const evento = page.waitForEvent('download');
  await modal.getByRole('button',{name:'Exportar Excel'}).click();
  const descarga = await evento;
  expect(descarga.suggestedFilename()).toContain('personalizado-'+fin+'_'+fin);
  const filas = await readSheet(await descarga.path(),'Lecturas');
  expect(filas.length).toBeGreaterThan(1);
  expect(filas.slice(1).every(r => r[0].startsWith(fin))).toBeTruthy();
});

test('auditoría solo para administrador y cambio de contraseña revoca sesión', async ({page})=>{
  await login(page);
  const idAuditoria = 'QA-AUD-' + randomUUID().slice(0,8);
  const altaSonda = await enviar(page.request, '/api/sondas', {idSonda:idAuditoria,cuadrante:'QA',latitud:27.35,longitud:-109.95,estado:'ACTIVA'});
  expect(altaSonda.status()).toBe(201);
  const analista = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Auditoría',exact:true}).click();
  const panel=page.getByRole('region',{name:'Registro de auditoría'});
  await expect(panel.getByText('Inicio de sesión',{exact:true}).last()).toBeVisible();
  await panel.getByLabel('Filtrar actividad').selectOption('SONDA_ALTA');
  await expect(panel.getByRole('row').filter({hasText:idAuditoria})).toBeVisible();
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  await login(page,analista,claveQA);
  await expect(page.getByRole('button',{name:'Auditoría',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/auditoria')).status()).toBe(403);
  await page.getByRole('button',{name:'Configuración',exact:true}).click();
  await page.getByLabel('Contraseña actual',{exact:true}).fill(claveQA);
  await page.getByLabel('Nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByLabel('Confirmar nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByRole('button',{name:'Cambiar contraseña',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  await login(page,analista,'Frase de pruebas 2026 segura');
});

test('QA 0.22: fuente confirmada, guardado protegido, calendario y navegación móvil', async ({page}) => {
  await page.route('**/api/configuracion/capacidades', route => route.fulfill({status:503,json:{message:'No disponible'}}));
  await login(page);
  await expect(page.getByText('Fuente sin confirmar',{exact:true}).first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Reintentar configuración'})).toBeVisible();
  await abrirMapa(page);
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toHaveCount(0);
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const detalle=page.getByRole('dialog');
  await expect(detalle.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  await expect(detalle.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await detalle.getByRole('button',{name:'Cerrar',exact:true}).click();
  await page.unroute('**/api/configuracion/capacidades');
  await page.getByRole('button',{name:'Reintentar configuración'}).click();
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toBeVisible();
  await expect(page.getByText('Datos de desarrollo',{exact:true}).first()).toBeVisible();

  const id='QA-E2E-PENDIENTE';
  let liberar;
  const espera=new Promise(resolve=>{liberar=resolve;});
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='POST') return route.continue();
    await espera;
    await route.continue();
  });
  await page.getByRole('button',{name:'+ Nueva',exact:true}).click();
  const modal=page.getByRole('dialog');
  await modal.getByLabel('ID de sonda').fill(id);
  await modal.getByLabel('Cuadrante').fill('QA');
  await modal.getByLabel('Latitud').fill('27.35');
  await modal.getByLabel('Longitud').fill('-109.95');
  await guardar(page);
  try {
    await expect(modal.getByRole('button',{name:'Cerrar',exact:true})).toBeDisabled();
    await expect(modal.getByRole('button',{name:'Cancelar'})).toBeDisabled();
    await expect(modal.getByLabel('Cuadrante')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(modal).toBeVisible();
  } finally { liberar(); }
  await expect(modal).toHaveCount(0);
  await expect(fila(page,id)).toBeVisible();
  await page.unroute('**/api/sondas');

  // Reproducir cambio de año sin recargar la SPA y conservar el periodo seleccionado.
  await page.clock.setFixedTime(new Date('2025-12-31T12:00:00'));
  await page.getByRole('button',{name:'Reportes',exact:true}).click();
  const anio=page.getByLabel('Año',{exact:true}), mes=page.getByLabel('Mes',{exact:true});
  await expect(anio).toHaveValue('2025');
  await mes.selectOption('11');
  await page.clock.setFixedTime(new Date('2026-01-01T12:00:00'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(anio.locator('option[value="2026"]')).toHaveCount(1);
  await expect(anio).toHaveValue('2025');
  await expect(mes).toHaveValue('11');
  await anio.selectOption('2026');
  await expect(mes).toHaveValue('1');
  await expect(mes.locator('option[value="2"]')).toHaveAttribute('disabled', '');
  await expect(mes.locator('option[value="1"]')).not.toHaveAttribute('disabled', '');

  await page.setViewportSize({width:390,height:844});
  const menu=page.getByRole('button',{name:'Abrir navegación'});
  await menu.click();
  const nav=page.getByRole('dialog',{name:'Navegación principal'});
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(nav.getByRole('button',{name:'Cerrar sesión'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(nav).toHaveCount(0);
  await expect(menu).toBeFocused();
  await menu.click();
  await nav.getByRole('button',{name:'Mapa de pozos',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Mapa de pozos',exact:true})).toBeVisible();
  await expect(nav).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1)).toBeTruthy();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:/Activar modo/}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',/light|dark/);
});

test('histórico demasiado grande no permite exportar datos parciales', async ({page}) => {
  await login(page);
  await abrirMapa(page);
  await page.route('**/api/sondas/SN-YQ-012/historico?*',route=>route.fulfill({status:422,json:{message:'El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.'}}));
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const modal=page.getByRole('dialog');
  await expect(modal.getByText('El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.')).toBeVisible();
  await expect(modal.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await expect(modal.getByRole('button',{name:'Exportar PDF'})).toBeDisabled();
});

test('centro de alertas consulta criterios e historial autenticado', async ({page}) => {
  await login(page);
  await page.getByRole('button', {name:'Alertas', exact:true}).click();
  await expect(page.getByRole('region', {name:'Centro de alertas'})).toBeVisible();
  await expect(page.getByText('Límites habilitados', {exact:true})).toBeVisible();
  await page.getByLabel('Sonda del historial').selectOption('SN-YQ-012');
  await expect(page.getByText(/mediciones críticas o de advertencia/)).toBeVisible();
});

test('calidad de datos y salud del sistema con permisos y recuperación', async ({page}) => {
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await login(page);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByText('Sondas activas',{exact:true})).toBeVisible();
  await expect(calidad.getByText('Fechas ausentes',{exact:true}).or(calidad.getByText('Fecha ausente',{exact:true}))).toBeVisible();
  await page.getByRole('button',{name:'Salud del sistema',exact:true}).click();
  const salud=page.getByRole('region',{name:'Salud del sistema',exact:true});
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  await page.route('**/api/salud/lista',route=>route.fulfill({status:503,json:{estado:'NO_DISPONIBLE'}}));
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('No disponible',{exact:true})).toBeVisible();
  await page.unroute('**/api/salud/lista');
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  const usuario = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
  await login(page,usuario,claveQA);
  await expect(page.getByRole('button',{name:'Salud del sistema',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/salud/lista')).status()).toBe(403);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  await expect(page.getByRole('region',{name:'Calidad de datos',exact:true})).toBeVisible();
  expect(errores).toEqual([]);
});

test('sonda con coordenadas incorrectas permanece en lista y calidad', async ({page})=>{
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='GET') return route.continue();
    const res=await route.fetch();
    if(!res.ok()) return route.fulfill({response:res});
    const sondas=await res.json();
    const original=sondas.find(s=>s.idSonda==='SN-YQ-012');
    if(original) sondas.push({...original,idSonda:'QA-COORDENADAS',latitud:null,longitud:200});
    await route.fulfill({response:res,json:sondas});
  });
  await login(page);
  await abrirMapa(page);
  await expect(fila(page,'QA-COORDENADAS')).toBeVisible();
  await expect(page.getByText('1 sonda sin ubicación válida; no se muestra en el mapa.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByRole('row').filter({hasText:'QA-COORDENADAS'})).toContainText('Coordenadas inválidas');
});
));
  const pdfContenido = (await readFile(await pdf.path())).toString('latin1');
  expect(pdfContenido.startsWith('%PDF-')).toBeTruthy();
  expect(pdfContenido).toContain('QA-E2E-DECIMAL');
  expect(pdfContenido).toContain('-14.69 m');
  await page.getByRole('button', { name: 'Último año', exact: true }).click();
  await expect(page.locator('.recharts-line')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  page.once('dialog', d => d.accept());
  await fila(page, id).getByRole('button', { name: 'Retirar', exact: true }).click();
  await expect(fila(page, id)).toContainText('RETIRADA');
  await page.getByLabel('Condición (sondas activas)').selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await page.getByRole('combobox', { name: 'Estado', exact: true }).selectOption('RETIRADA');
  await expect(fila(page, id)).toBeVisible();
  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(page.locator('#s-prof')).toBeDisabled();
  await page.locator('#s-cuadrante').fill('QA2');
  await guardar(page);
  await expect(fila(page, id)).toContainText('QA2');
  await expect(fila(page, id)).toContainText('RETIRADA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);

  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('#s-estado').selectOption('ACTIVA');
  await guardar(page);
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(fila(page, id)).toContainText('ACTIVA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect(errores).toEqual([]);
});

test('una consulta retrasada no deshace una edición posterior', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'SN-YQ-012';
  const previo = await (await page.request.get('/api/sondas')).json();
  let liberar, interceptada;
  const espera = new Promise(resolve => { liberar = resolve; });
  const iniciada = new Promise(resolve => { interceptada = resolve; });
  let primera = true;
  let solicitudAntigua;
  let finalizarRuta;
  const rutaFinalizada = new Promise(resolve => { finalizarRuta = resolve; });
  await page.route('**/api/sondas', async route => {
    if (route.request().method() !== 'GET' || !primera) return route.continue();
    primera = false;
    solicitudAntigua = route.request();
    interceptada();
    try {
      await espera;
      await route.fulfill({ json: previo });
    } catch (error) {
      // La petición antigua puede estar cancelada por el navegador.
      if (!solicitudAntigua.failure()) throw error;
    } finally { finalizarRuta(); }
  });
  try {
    await page.getByRole('button', { name: /Actualizar datos/ }).click();
    await iniciada;
    const cancelada = page.waitForEvent('requestfailed', { predicate: r => r === solicitudAntigua, timeout: 15000 });
    await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
    await page.locator('#s-cuadrante').fill('QARACE');
    await guardar(page);
    await expect(fila(page, id)).toContainText('QARACE');
    liberar();
    await cancelada;
    await rutaFinalizada;
    expect(solicitudAntigua.failure()).not.toBeNull();
    await expect(fila(page, id)).toContainText('QARACE');
  } finally {
    liberar();
    if (!page.isClosed()) await page.unrouteAll({ behavior: 'wait' });
  }
});

test('analista no puede acceder a gestión de usuarios', async ({ page }) => {
  const analista = await crearCuentaQA('ANALISTA');
  await login(page, analista, claveQA);
  await expect(page.getByRole('button', { name: 'Usuarios', exact: true })).toHaveCount(0);
  expect((await page.request.get('/api/usuarios')).status()).toBe(403);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
});

test('sonda sin mediciones y filtro de vigencia independiente', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'QA-E2E-SIN-DATOS';
  await page.getByRole('button', { name: '+ Nueva', exact: true }).click();
  await page.locator('#s-id').fill(id);
  await page.locator('#s-cuadrante').fill('QA');
  await page.locator('#s-lat').fill('27.35');
  await page.locator('#s-lng').fill('-109.95');
  await guardar(page);
  await expect(fila(page, id)).toContainText('Sin mediciones');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('SIN_DATOS');
  await expect(fila(page, id)).toBeVisible();
  await page.getByRole('combobox', { name: 'Condición (sondas activas)', exact: true }).selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await fila(page, id).getByRole('button', { name: 'Ver tendencia' }).click();
  await expect(page.getByText('Sin lecturas válidas en el periodo seleccionado.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar PDF', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Exportar Excel', exact: true })).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Indicadores del periodo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  // Simula una lectura atrasada.
  const sondas = await (await page.request.get('/api/sondas')).json();
  const anterior = 'SN-YQ-012';
  const respuesta = sondas.map(s => s.idSonda === anterior
    ? { ...s, vigenciaLectura: 'ATRASADA', ultimaLecturaFechaHora: '2026-01-01T12:00:00' } : s);
  await page.route('**/api/sondas', route => route.fulfill({ json: respuesta }));
  await page.getByRole('button', { name: /Actualizar datos/ }).click();
  await expect(fila(page, anterior)).toContainText('Lectura atrasada');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('ATRASADA');
  await expect(fila(page, anterior)).toBeVisible();
  await expect(fila(page, id)).toHaveCount(0);
});

test('análisis avanzado e intervalo individual con exportación personalizada', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Estadísticas', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Análisis avanzado' });
  await expect(panel.getByRole('heading', { name: 'Estadísticas por cuadrante' })).toBeVisible();
  await panel.getByRole('checkbox', { name: /SN-YQ-012/ }).check();
  await panel.getByRole('checkbox', { name: /SN-YQ-045/ }).check();
  await panel.getByRole('button', { name: 'Aplicar análisis' }).click();
  const comparacion = panel.getByRole('region', { name: 'Comparación entre sondas' });
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-012'})).toBeVisible();
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-045'})).toBeVisible();
  await expect(comparacion.locator('.recharts-line')).toHaveCount(2);
  const respuesta = await page.request.get('/api/estadisticas/analisis?desde=2026-11-26&hasta=2100-01-01');
  expect(respuesta.status()).toBe(400);

  await abrirMapa(page);
  await fila(page, 'SN-YQ-012').getByRole('button', { name: 'Ver tendencia' }).click();
  const modal = page.getByRole('dialog');
  const desde = await modal.getByRole('textbox', {name:'Desde'}).count() ? modal.getByRole('textbox', {name:'Desde'}) : modal.getByLabel('Desde', {exact:true});
  const hasta = modal.getByLabel('Hasta', {exact:true});
  const fin = await hasta.inputValue();
  await desde.fill(fin);
  await modal.getByRole('button', {name:'Aplicar fechas'}).click();
  await expect(modal.getByText('Periodo aplicado: '+fin+' a '+fin)).toBeVisible();
  await expect(modal.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  const evento = page.waitForEvent('download');
  await modal.getByRole('button',{name:'Exportar Excel'}).click();
  const descarga = await evento;
  expect(descarga.suggestedFilename()).toContain('personalizado-'+fin+'_'+fin);
  const filas = await readSheet(await descarga.path(),'Lecturas');
  expect(filas.length).toBeGreaterThan(1);
  expect(filas.slice(1).every(r => r[0].startsWith(fin))).toBeTruthy();
});

test('auditoría solo para administrador y cambio de contraseña revoca sesión', async ({page})=>{
  await login(page);
  const idAuditoria = 'QA-AUD-' + randomUUID().slice(0,8);
  const altaSonda = await enviar(page.request, '/api/sondas', {idSonda:idAuditoria,cuadrante:'QA',latitud:27.35,longitud:-109.95,estado:'ACTIVA'});
  expect(altaSonda.status()).toBe(201);
  const analista = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Auditoría',exact:true}).click();
  const panel=page.getByRole('region',{name:'Registro de auditoría'});
  await expect(panel.getByText('Inicio de sesión',{exact:true}).last()).toBeVisible();
  await panel.getByLabel('Filtrar actividad').selectOption('SONDA_ALTA');
  await expect(panel.getByRole('row').filter({hasText:idAuditoria})).toBeVisible();
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  await login(page,analista,claveQA);
  await expect(page.getByRole('button',{name:'Auditoría',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/auditoria')).status()).toBe(403);
  await page.getByRole('button',{name:'Configuración',exact:true}).click();
  await page.getByLabel('Contraseña actual',{exact:true}).fill(claveQA);
  await page.getByLabel('Nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByLabel('Confirmar nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByRole('button',{name:'Cambiar contraseña',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  await login(page,analista,'Frase de pruebas 2026 segura');
});

test('QA 0.22: fuente confirmada, guardado protegido, calendario y navegación móvil', async ({page}) => {
  await page.route('**/api/configuracion/capacidades', route => route.fulfill({status:503,json:{message:'No disponible'}}));
  await login(page);
  await expect(page.getByText('Fuente sin confirmar',{exact:true}).first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Reintentar configuración'})).toBeVisible();
  await abrirMapa(page);
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toHaveCount(0);
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const detalle=page.getByRole('dialog');
  await expect(detalle.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  await expect(detalle.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await detalle.getByRole('button',{name:'Cerrar',exact:true}).click();
  await page.unroute('**/api/configuracion/capacidades');
  await page.getByRole('button',{name:'Reintentar configuración'}).click();
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toBeVisible();
  await expect(page.getByText('Datos de desarrollo',{exact:true}).first()).toBeVisible();

  const id='QA-E2E-PENDIENTE';
  let liberar;
  const espera=new Promise(resolve=>{liberar=resolve;});
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='POST') return route.continue();
    await espera;
    await route.continue();
  });
  await page.getByRole('button',{name:'+ Nueva',exact:true}).click();
  const modal=page.getByRole('dialog');
  await modal.getByLabel('ID de sonda').fill(id);
  await modal.getByLabel('Cuadrante').fill('QA');
  await modal.getByLabel('Latitud').fill('27.35');
  await modal.getByLabel('Longitud').fill('-109.95');
  await guardar(page);
  try {
    await expect(modal.getByRole('button',{name:'Cerrar',exact:true})).toBeDisabled();
    await expect(modal.getByRole('button',{name:'Cancelar'})).toBeDisabled();
    await expect(modal.getByLabel('Cuadrante')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(modal).toBeVisible();
  } finally { liberar(); }
  await expect(modal).toHaveCount(0);
  await expect(fila(page,id)).toBeVisible();
  await page.unroute('**/api/sondas');

  // Reproducir cambio de año sin recargar la SPA y conservar el periodo seleccionado.
  await page.clock.setFixedTime(new Date('2025-12-31T12:00:00'));
  await page.getByRole('button',{name:'Reportes',exact:true}).click();
  const anio=page.getByLabel('Año',{exact:true}), mes=page.getByLabel('Mes',{exact:true});
  await expect(anio).toHaveValue('2025');
  await mes.selectOption('11');
  await page.clock.setFixedTime(new Date('2026-01-01T12:00:00'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(anio.locator('option[value="2026"]')).toHaveCount(1);
  await expect(anio).toHaveValue('2025');
  await expect(mes).toHaveValue('11');
  await anio.selectOption('2026');
  await expect(mes).toHaveValue('1');
  await expect(mes.locator('option[value="2"]')).toHaveAttribute('disabled', '');
  await expect(mes.locator('option[value="1"]')).not.toHaveAttribute('disabled', '');

  await page.setViewportSize({width:390,height:844});
  const menu=page.getByRole('button',{name:'Abrir navegación'});
  await menu.click();
  const nav=page.getByRole('dialog',{name:'Navegación principal'});
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(nav.getByRole('button',{name:'Cerrar sesión'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(nav).toHaveCount(0);
  await expect(menu).toBeFocused();
  await menu.click();
  await nav.getByRole('button',{name:'Mapa de pozos',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Mapa de pozos',exact:true})).toBeVisible();
  await expect(nav).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1)).toBeTruthy();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:/Activar modo/}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',/light|dark/);
});

test('histórico demasiado grande no permite exportar datos parciales', async ({page}) => {
  await login(page);
  await abrirMapa(page);
  await page.route('**/api/sondas/SN-YQ-012/historico?*',route=>route.fulfill({status:422,json:{message:'El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.'}}));
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const modal=page.getByRole('dialog');
  await expect(modal.getByText('El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.')).toBeVisible();
  await expect(modal.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await expect(modal.getByRole('button',{name:'Exportar PDF'})).toBeDisabled();
});

test('centro de alertas consulta criterios e historial autenticado', async ({page}) => {
  await login(page);
  await page.getByRole('button', {name:'Alertas', exact:true}).click();
  await expect(page.getByRole('region', {name:'Centro de alertas'})).toBeVisible();
  await expect(page.getByText('Límites habilitados', {exact:true})).toBeVisible();
  await page.getByLabel('Sonda del historial').selectOption('SN-YQ-012');
  await expect(page.getByText(/mediciones críticas o de advertencia/)).toBeVisible();
});

test('calidad de datos y salud del sistema con permisos y recuperación', async ({page}) => {
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await login(page);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByText('Sondas activas',{exact:true})).toBeVisible();
  await expect(calidad.getByText('Fechas ausentes',{exact:true}).or(calidad.getByText('Fecha ausente',{exact:true}))).toBeVisible();
  await page.getByRole('button',{name:'Salud del sistema',exact:true}).click();
  const salud=page.getByRole('region',{name:'Salud del sistema',exact:true});
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  await page.route('**/api/salud/lista',route=>route.fulfill({status:503,json:{estado:'NO_DISPONIBLE'}}));
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('No disponible',{exact:true})).toBeVisible();
  await page.unroute('**/api/salud/lista');
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  const usuario = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
  await login(page,usuario,claveQA);
  await expect(page.getByRole('button',{name:'Salud del sistema',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/salud/lista')).status()).toBe(403);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  await expect(page.getByRole('region',{name:'Calidad de datos',exact:true})).toBeVisible();
  expect(errores).toEqual([]);
});

test('sonda con coordenadas incorrectas permanece en lista y calidad', async ({page})=>{
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='GET') return route.continue();
    const res=await route.fetch();
    if(!res.ok()) return route.fulfill({response:res});
    const sondas=await res.json();
    const original=sondas.find(s=>s.idSonda==='SN-YQ-012');
    if(original) sondas.push({...original,idSonda:'QA-COORDENADAS',latitud:null,longitud:200});
    await route.fulfill({response:res,json:sondas});
  });
  await login(page);
  await abrirMapa(page);
  await expect(fila(page,'QA-COORDENADAS')).toBeVisible();
  await expect(page.getByText('1 sonda sin ubicación válida; no se muestra en el mapa.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByRole('row').filter({hasText:'QA-COORDENADAS'})).toContainText('Coordenadas inválidas');
});
));
  const archivoExcel = await xlsx.path();
  const filas = await readSheet(archivoExcel, 'Lecturas');
  expect(filas.slice(1).map(f => f[1])).toEqual([12.34, -2.35]);
  const resumenExcel = Object.fromEntries((await readSheet(archivoExcel, 'Resumen')).slice(1));
  expect(resumenExcel['Periodo seleccionado']).toBe('Último mes');
  expect(resumenExcel['Lecturas válidas']).toBe(2);
  expect(resumenExcel['Variación última - primera (m)']).toBeCloseTo(-14.69);
  const pdfEvento = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar PDF', exact: true }).click();
  const pdf = await pdfEvento;
  expect(pdf.suggestedFilename()).toMatch(/^DeepTrack-QA-E2E-DECIMAL-mes-.*\.pdf$/);
  const pdfContenido = (await readFile(await pdf.path())).toString('latin1');
  expect(pdfContenido.startsWith('%PDF-')).toBeTruthy();
  expect(pdfContenido).toContain('QA-E2E-DECIMAL');
  expect(pdfContenido).toContain('-14.69 m');
  await page.getByRole('button', { name: 'Último año', exact: true }).click();
  await expect(page.locator('.recharts-line')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  page.once('dialog', d => d.accept());
  await fila(page, id).getByRole('button', { name: 'Retirar', exact: true }).click();
  await expect(fila(page, id)).toContainText('RETIRADA');
  await page.getByLabel('Condición (sondas activas)').selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await page.getByRole('combobox', { name: 'Estado', exact: true }).selectOption('RETIRADA');
  await expect(fila(page, id)).toBeVisible();
  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(page.locator('#s-prof')).toBeDisabled();
  await page.locator('#s-cuadrante').fill('QA2');
  await guardar(page);
  await expect(fila(page, id)).toContainText('QA2');
  await expect(fila(page, id)).toContainText('RETIRADA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);

  await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('#s-estado').selectOption('ACTIVA');
  await guardar(page);
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(fila(page, id)).toContainText('ACTIVA');
  expect(await leerHistorico(page, id)).toEqual([12.34, -2.35]);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect(errores).toEqual([]);
});

test('una consulta retrasada no deshace una edición posterior', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'SN-YQ-012';
  const previo = await (await page.request.get('/api/sondas')).json();
  let liberar, interceptada;
  const espera = new Promise(resolve => { liberar = resolve; });
  const iniciada = new Promise(resolve => { interceptada = resolve; });
  let primera = true;
  let solicitudAntigua;
  let finalizarRuta;
  const rutaFinalizada = new Promise(resolve => { finalizarRuta = resolve; });
  await page.route('**/api/sondas', async route => {
    if (route.request().method() !== 'GET' || !primera) return route.continue();
    primera = false;
    solicitudAntigua = route.request();
    interceptada();
    try {
      await espera;
      await route.fulfill({ json: previo });
    } catch (error) {
      // La petición antigua puede estar cancelada por el navegador.
      if (!solicitudAntigua.failure()) throw error;
    } finally { finalizarRuta(); }
  });
  try {
    await page.getByRole('button', { name: /Actualizar datos/ }).click();
    await iniciada;
    const cancelada = page.waitForEvent('requestfailed', { predicate: r => r === solicitudAntigua, timeout: 15000 });
    await fila(page, id).getByRole('button', { name: 'Editar', exact: true }).click();
    await page.locator('#s-cuadrante').fill('QARACE');
    await guardar(page);
    await expect(fila(page, id)).toContainText('QARACE');
    liberar();
    await cancelada;
    await rutaFinalizada;
    expect(solicitudAntigua.failure()).not.toBeNull();
    await expect(fila(page, id)).toContainText('QARACE');
  } finally {
    liberar();
    if (!page.isClosed()) await page.unrouteAll({ behavior: 'wait' });
  }
});

test('analista no puede acceder a gestión de usuarios', async ({ page }) => {
  const analista = await crearCuentaQA('ANALISTA');
  await login(page, analista, claveQA);
  await expect(page.getByRole('button', { name: 'Usuarios', exact: true })).toHaveCount(0);
  expect((await page.request.get('/api/usuarios')).status()).toBe(403);
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
});

test('sonda sin mediciones y filtro de vigencia independiente', async ({ page }) => {
  await login(page);
  await abrirMapa(page);
  const id = 'QA-E2E-SIN-DATOS';
  await page.getByRole('button', { name: '+ Nueva', exact: true }).click();
  await page.locator('#s-id').fill(id);
  await page.locator('#s-cuadrante').fill('QA');
  await page.locator('#s-lat').fill('27.35');
  await page.locator('#s-lng').fill('-109.95');
  await guardar(page);
  await expect(fila(page, id)).toContainText('Sin mediciones');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('SIN_DATOS');
  await expect(fila(page, id)).toBeVisible();
  await page.getByRole('combobox', { name: 'Condición (sondas activas)', exact: true }).selectOption('normal');
  await expect(fila(page, id)).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await fila(page, id).getByRole('button', { name: 'Ver tendencia' }).click();
  await expect(page.getByText('Sin lecturas válidas en el periodo seleccionado.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar PDF', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Exportar Excel', exact: true })).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Indicadores del periodo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  // Simula una lectura atrasada.
  const sondas = await (await page.request.get('/api/sondas')).json();
  const anterior = 'SN-YQ-012';
  const respuesta = sondas.map(s => s.idSonda === anterior
    ? { ...s, vigenciaLectura: 'ATRASADA', ultimaLecturaFechaHora: '2026-01-01T12:00:00' } : s);
  await page.route('**/api/sondas', route => route.fulfill({ json: respuesta }));
  await page.getByRole('button', { name: /Actualizar datos/ }).click();
  await expect(fila(page, anterior)).toContainText('Lectura atrasada');
  await page.getByRole('combobox', { name: 'Vigencia de la lectura', exact: true }).selectOption('ATRASADA');
  await expect(fila(page, anterior)).toBeVisible();
  await expect(fila(page, id)).toHaveCount(0);
});

test('análisis avanzado e intervalo individual con exportación personalizada', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Estadísticas', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Análisis avanzado' });
  await expect(panel.getByRole('heading', { name: 'Estadísticas por cuadrante' })).toBeVisible();
  await panel.getByRole('checkbox', { name: /SN-YQ-012/ }).check();
  await panel.getByRole('checkbox', { name: /SN-YQ-045/ }).check();
  await panel.getByRole('button', { name: 'Aplicar análisis' }).click();
  const comparacion = panel.getByRole('region', { name: 'Comparación entre sondas' });
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-012'})).toBeVisible();
  await expect(comparacion.getByRole('row').filter({hasText:'SN-YQ-045'})).toBeVisible();
  await expect(comparacion.locator('.recharts-line')).toHaveCount(2);
  const respuesta = await page.request.get('/api/estadisticas/analisis?desde=2026-11-26&hasta=2100-01-01');
  expect(respuesta.status()).toBe(400);

  await abrirMapa(page);
  await fila(page, 'SN-YQ-012').getByRole('button', { name: 'Ver tendencia' }).click();
  const modal = page.getByRole('dialog');
  const desde = await modal.getByRole('textbox', {name:'Desde'}).count() ? modal.getByRole('textbox', {name:'Desde'}) : modal.getByLabel('Desde', {exact:true});
  const hasta = modal.getByLabel('Hasta', {exact:true});
  const fin = await hasta.inputValue();
  await desde.fill(fin);
  await modal.getByRole('button', {name:'Aplicar fechas'}).click();
  await expect(modal.getByText('Periodo aplicado: '+fin+' a '+fin)).toBeVisible();
  await expect(modal.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  const evento = page.waitForEvent('download');
  await modal.getByRole('button',{name:'Exportar Excel'}).click();
  const descarga = await evento;
  expect(descarga.suggestedFilename()).toContain('personalizado-'+fin+'_'+fin);
  const filas = await readSheet(await descarga.path(),'Lecturas');
  expect(filas.length).toBeGreaterThan(1);
  expect(filas.slice(1).every(r => r[0].startsWith(fin))).toBeTruthy();
});

test('auditoría solo para administrador y cambio de contraseña revoca sesión', async ({page})=>{
  await login(page);
  const idAuditoria = 'QA-AUD-' + randomUUID().slice(0,8);
  const altaSonda = await enviar(page.request, '/api/sondas', {idSonda:idAuditoria,cuadrante:'QA',latitud:27.35,longitud:-109.95,estado:'ACTIVA'});
  expect(altaSonda.status()).toBe(201);
  const analista = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Auditoría',exact:true}).click();
  const panel=page.getByRole('region',{name:'Registro de auditoría'});
  await expect(panel.getByText('Inicio de sesión',{exact:true}).last()).toBeVisible();
  await panel.getByLabel('Filtrar actividad').selectOption('SONDA_ALTA');
  await expect(panel.getByRole('row').filter({hasText:idAuditoria})).toBeVisible();
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  await login(page,analista,claveQA);
  await expect(page.getByRole('button',{name:'Auditoría',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/auditoria')).status()).toBe(403);
  await page.getByRole('button',{name:'Configuración',exact:true}).click();
  await page.getByLabel('Contraseña actual',{exact:true}).fill(claveQA);
  await page.getByLabel('Nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByLabel('Confirmar nueva contraseña',{exact:true}).fill('Frase de pruebas 2026 segura');
  await page.getByRole('button',{name:'Cambiar contraseña',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  await login(page,analista,'Frase de pruebas 2026 segura');
});

test('QA 0.22: fuente confirmada, guardado protegido, calendario y navegación móvil', async ({page}) => {
  await page.route('**/api/configuracion/capacidades', route => route.fulfill({status:503,json:{message:'No disponible'}}));
  await login(page);
  await expect(page.getByText('Fuente sin confirmar',{exact:true}).first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Reintentar configuración'})).toBeVisible();
  await abrirMapa(page);
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toHaveCount(0);
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const detalle=page.getByRole('dialog');
  await expect(detalle.getByRole('region',{name:'Indicadores del periodo'})).toBeVisible();
  await expect(detalle.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await detalle.getByRole('button',{name:'Cerrar',exact:true}).click();
  await page.unroute('**/api/configuracion/capacidades');
  await page.getByRole('button',{name:'Reintentar configuración'}).click();
  await expect(page.getByRole('button',{name:'+ Nueva',exact:true})).toBeVisible();
  await expect(page.getByText('Datos de desarrollo',{exact:true}).first()).toBeVisible();

  const id='QA-E2E-PENDIENTE';
  let liberar;
  const espera=new Promise(resolve=>{liberar=resolve;});
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='POST') return route.continue();
    await espera;
    await route.continue();
  });
  await page.getByRole('button',{name:'+ Nueva',exact:true}).click();
  const modal=page.getByRole('dialog');
  await modal.getByLabel('ID de sonda').fill(id);
  await modal.getByLabel('Cuadrante').fill('QA');
  await modal.getByLabel('Latitud').fill('27.35');
  await modal.getByLabel('Longitud').fill('-109.95');
  await guardar(page);
  try {
    await expect(modal.getByRole('button',{name:'Cerrar',exact:true})).toBeDisabled();
    await expect(modal.getByRole('button',{name:'Cancelar'})).toBeDisabled();
    await expect(modal.getByLabel('Cuadrante')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(modal).toBeVisible();
  } finally { liberar(); }
  await expect(modal).toHaveCount(0);
  await expect(fila(page,id)).toBeVisible();
  await page.unroute('**/api/sondas');

  // Reproducir cambio de año sin recargar la SPA y conservar el periodo seleccionado.
  await page.clock.setFixedTime(new Date('2025-12-31T12:00:00'));
  await page.getByRole('button',{name:'Reportes',exact:true}).click();
  const anio=page.getByLabel('Año',{exact:true}), mes=page.getByLabel('Mes',{exact:true});
  await expect(anio).toHaveValue('2025');
  await mes.selectOption('11');
  await page.clock.setFixedTime(new Date('2026-01-01T12:00:00'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(anio.locator('option[value="2026"]')).toHaveCount(1);
  await expect(anio).toHaveValue('2025');
  await expect(mes).toHaveValue('11');
  await anio.selectOption('2026');
  await expect(mes).toHaveValue('1');
  await expect(mes.locator('option[value="2"]')).toHaveAttribute('disabled', '');
  await expect(mes.locator('option[value="1"]')).not.toHaveAttribute('disabled', '');

  await page.setViewportSize({width:390,height:844});
  const menu=page.getByRole('button',{name:'Abrir navegación'});
  await menu.click();
  const nav=page.getByRole('dialog',{name:'Navegación principal'});
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(nav.getByRole('button',{name:'Cerrar sesión'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('button',{name:'Cerrar navegación'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(nav).toHaveCount(0);
  await expect(menu).toBeFocused();
  await menu.click();
  await nav.getByRole('button',{name:'Mapa de pozos',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Mapa de pozos',exact:true})).toBeVisible();
  await expect(nav).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1)).toBeTruthy();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:/Activar modo/}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',/light|dark/);
});

test('histórico demasiado grande no permite exportar datos parciales', async ({page}) => {
  await login(page);
  await abrirMapa(page);
  await page.route('**/api/sondas/SN-YQ-012/historico?*',route=>route.fulfill({status:422,json:{message:'El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.'}}));
  await fila(page,'SN-YQ-012').getByRole('button',{name:'Ver tendencia'}).click();
  const modal=page.getByRole('dialog');
  await expect(modal.getByText('El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.')).toBeVisible();
  await expect(modal.getByRole('button',{name:'Exportar Excel'})).toBeDisabled();
  await expect(modal.getByRole('button',{name:'Exportar PDF'})).toBeDisabled();
});

test('centro de alertas consulta criterios e historial autenticado', async ({page}) => {
  await login(page);
  await page.getByRole('button', {name:'Alertas', exact:true}).click();
  await expect(page.getByRole('region', {name:'Centro de alertas'})).toBeVisible();
  await expect(page.getByText('Límites habilitados', {exact:true})).toBeVisible();
  await page.getByLabel('Sonda del historial').selectOption('SN-YQ-012');
  await expect(page.getByText(/mediciones críticas o de advertencia/)).toBeVisible();
});

test('calidad de datos y salud del sistema con permisos y recuperación', async ({page}) => {
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await login(page);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByText('Sondas activas',{exact:true})).toBeVisible();
  await expect(calidad.getByText('Fechas ausentes',{exact:true}).or(calidad.getByText('Fecha ausente',{exact:true}))).toBeVisible();
  await page.getByRole('button',{name:'Salud del sistema',exact:true}).click();
  const salud=page.getByRole('region',{name:'Salud del sistema',exact:true});
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  await page.route('**/api/salud/lista',route=>route.fulfill({status:503,json:{estado:'NO_DISPONIBLE'}}));
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('No disponible',{exact:true})).toBeVisible();
  await page.unroute('**/api/salud/lista');
  await salud.getByRole('button',{name:'Comprobar nuevamente'}).click();
  await expect(salud.getByText('Disponible',{exact:true})).toBeVisible();
  const usuario = await crearCuentaQA('ANALISTA');
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
  await expect(page.getByRole('button',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect((await page.request.get('/api/sondas')).status()).toBe(401);
  await login(page,usuario,claveQA);
  await expect(page.getByRole('button',{name:'Salud del sistema',exact:true})).toHaveCount(0);
  expect((await page.request.get('/api/salud/lista')).status()).toBe(403);
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  await expect(page.getByRole('region',{name:'Calidad de datos',exact:true})).toBeVisible();
  expect(errores).toEqual([]);
});

test('sonda con coordenadas incorrectas permanece en lista y calidad', async ({page})=>{
  await page.route('**/api/sondas',async route=>{
    if(route.request().method()!=='GET') return route.continue();
    const res=await route.fetch();
    if(!res.ok()) return route.fulfill({response:res});
    const sondas=await res.json();
    const original=sondas.find(s=>s.idSonda==='SN-YQ-012');
    if(original) sondas.push({...original,idSonda:'QA-COORDENADAS',latitud:null,longitud:200});
    await route.fulfill({response:res,json:sondas});
  });
  await login(page);
  await abrirMapa(page);
  await expect(fila(page,'QA-COORDENADAS')).toBeVisible();
  await expect(page.getByText('1 sonda sin ubicación válida; no se muestra en el mapa.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Calidad de datos',exact:true}).click();
  const calidad=page.getByRole('region',{name:'Calidad de datos',exact:true});
  await expect(calidad.getByRole('row').filter({hasText:'QA-COORDENADAS'})).toContainText('Coordenadas inválidas');
});
