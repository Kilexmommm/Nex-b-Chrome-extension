import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { THEME_PRESETS, normalizeData } from '../src/model.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test('configuración separa los ajustes generales del diseño visual', () => {
  const html = read('newtab.html'), app = read('src/app.js'), css = read('src/overrides.css'), baseCss = read('src/styles.css');
  const form = html.split('id="settingsForm"')[1].split('</form>')[0];
  for (const id of ['settingsGeneralTab', 'settingsDesignTab', 'settingsSyncTab', 'settingsDataTab', 'settingsGeneralPanel', 'settingsDesignPanel', 'settingsSyncPanel', 'settingsDataPanel']) assert.match(form, new RegExp('id="' + id + '"'));
  assert.equal((form.match(/role="tab"/g) || []).length, 4);
  assert.equal((form.match(/role="tabpanel"/g) || []).length, 4);
  assert.ok(form.indexOf('id="settingsGeneralPanel"') < form.indexOf('id="settingsDesignPanel"'));
  const dataPanel = form.split('id="settingsDataPanel"')[1].split('</section>')[0];
  for (const id of ['downloadData', 'importData', 'restorePrevious', 'dataJson']) assert.match(dataPanel, new RegExp('id="' + id + '"'));
  assert.match(form, /id="settingsClose"[^>]*aria-label="Cerrar configuración"/);
  for (const id of ['fontFamily', 'cardStyle', 'cardBorder', 'cardBorderColor', 'cardSpacing', 'iconStyle']) assert.match(form, new RegExp('id="' + id + '"'));
  assert.match(app, /function selectSettingsTab\(tab\)/);
  assert.match(app, /settingsDataPanel/);
  assert.match(app, /dataset\.cardStyle = s\.cardStyle/);
  assert.match(app, /dataset\.iconStyle = s\.iconStyle/);
  assert.match(css, /--card-border-width/);
  assert.match(baseCss, /--card-gap/);
  assert.match(css, /#settingsDialog \.settings-layout \{[^}]*grid-template-columns: 172px minmax\(0, 1fr\)/);
});
test('las miniaturas nuevas no tienen borde por defecto', () => {
  assert.equal(normalizeData().settings.cardBorder, 'none');
});
test('Gris Nex es el estilo predeterminado con un azul de prioridad sutil', () => {
  const defaults = normalizeData().settings;
  assert.equal(defaults.themeId, 'gris-nex');
  assert.equal(THEME_PRESETS['gris-nex'].name, 'Gris Nex');
  assert.equal(defaults.accentColor, '#4d8dff');
  assert.match(read('src/overrides.css'), /\.dialog-form \{[^}]*background: #212121/);
});
test('editar y capturar usan la misma regla Gris Nex de los ajustes', () => {
  const css = read('src/overrides.css');
  assert.match(css, /\.dialog-form \{[^}]*border-color: #454545/);
  assert.match(css, /\.dialog-form input, \.dialog-form select, \.dialog-form textarea \{[^}]*background: #2a2a2a/);
  assert.match(css, /\.dialog-form \.button:not\(\.secondary\) \{[^}]*background: #4d8dff/);
  assert.match(css, /\.dialog-form \.paste-box \{[^}]*background: #262626/);
});
test('los formularios ordenan contexto y controles en dos columnas, con estilos en cuatro columnas', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /function arrangeDialogFields\(\)/);
  assert.match(app, /field-copy/);
  assert.match(css, /\.dialog-form \.field-row \{[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(220px, 290px\)/);
  assert.match(css, /\.style-presets \{[^}]*repeat\(4, minmax\(0, 1fr\)\)/);
});
test('las acciones de los diálogos usan peso normal y capturar se alinea a la derecha', () => {
  const css = read('src/overrides.css');
  assert.match(css, /\.dialog-form \.button \{ font-weight: 500; \}/);
  assert.match(css, /\.dialog-form #recaptureStart \{ margin-left: auto; text-align: right; \}/);
});
test('la apertura local usa pestañas y ofrece la configuración de archivos', () => {
  const app = read('src/app.js'), worker = read('src/background.js');
  assert.doesNotMatch(app + worker, /sendNativeMessage|connectNative|nex-b-open-local/);
  assert.match(app, /openOrFocusTab\(access, chrome, navigator\.locks\)/);
  assert.match(read('newtab.html'), /id="openLocalSettings"/);
  assert.doesNotMatch(read('newtab.html'), /Instalar asistente macOS/);
});
test('el indicador abierto y la reutilización comparten la misma identidad de documento', () => {
  const app = read('src/app.js'), model = read('src/model.js'), tabs = read('src/tabs.js');
  // app.js construye la clave del indicador con documentMatchKey/matchOrigin...
  assert.match(app, /openIndex\.document\.add\(documentMatchKey\(url\)\)/);
  assert.match(app, /openIndex\.domain\.add\(matchOrigin\(url\)\)/);
  assert.match(app, /: documentMatchKey\(access\.url\)/);
  // ...y model.js usa exactamente las mismas claves para decidir el foco.
  assert.match(model, /return documentMatchKey\(access\.url\) === documentMatchKey\(tabUrl\)/);
  assert.match(model, /return matchOrigin\(access\.url\) === matchOrigin\(tabUrl\)/);
  assert.match(tabs, /matches\(access, tab\.pendingUrl \|\| tab\.url\)/);
});
test('cada sección ofrece abrir todas sus ventanas sin duplicar', () => {
  const app = read('src/app.js'), tabs = read('src/tabs.js');
  assert.match(app, /openOrFocusMany\(category\.accesses, chrome, navigator\.locks\)/);
  assert.match(app, /button\('icon:external', 'Abrir todas las ventanas de esta sección'/);
  assert.match(app, /openCategoryAccesses/);
  assert.match(tabs, /export async function openOrFocusMany/);
});
test('captura por lote usa acceso de host y conserva miniaturas existentes', () => {
  const app = read('src/app.js'), html = read('newtab.html');
  assert.match(html, /id="captureAllImages"/);
  assert.doesNotMatch(app, /permissions\.request\(\{ origins: \['http:\/\/\*\/\*'/);
  assert.match(app, /!access\.thumbnail && \/\^https\?:\//);
  assert.match(app, /captureStableTab\(chrome\.tabs, tab\)/);
  assert.match(app, /chrome\.tabs\.remove\(temporary\.id\)/);
});
test('la captura masiva ofrece cancelar y respeta el límite de Chrome', () => {
  const html = read('newtab.html'), app = read('src/app.js'), capture = read('src/capture.js');
  assert.match(html, /id="cancelCapture"/);
  assert.match(app, /captureBusy/);
  assert.match(capture, /MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND/);
  assert.match(capture, /CAPTURE_BATCH_SIZE = 5/);
});
test('la sincronización global recorre todas las secciones vinculadas y muestra errores', () => {
  const app = read('src/app.js'), html = read('newtab.html');
  assert.match(app, /const linkedCategories = data\.categories\.filter\(item => item\.bookmarkFolderId\)/);
  assert.match(app, /unavailable\.push\(category\.name/);
  assert.match(html, /id="syncWorkspaceBookmarks"[^>]*>↻ Sincronizar favoritos importados/);
});
test('la actualización asistida abre las versiones publicadas y muestra la versión instalada', () => {
  const app = read('src/app.js'), html = read('newtab.html');
  assert.match(html, /id="openUpdate"[^>]*>Actualizar desde GitHub/);
  assert.match(html, /id="extensionVersion"/);
  assert.match(app, /const GITHUB_ARCHIVE_URL = UPDATE_COMMAND/);
  assert.match(app, /chrome\.runtime\.getManifest\(\)\.version/);
  assert.match(app, /chrome\.tabs\.create\(\{ url: GITHUB_ARCHIVE_URL \}\)/);
  assert.match(html, /id="updateBanner"[^>]*hidden/);
  assert.match(html, /id="copyUpdateCommand"/);
  assert.match(app, /const reloadExtension = \(\) => chrome\.runtime\.reload\(\)/);
});
test('la configuración incluye una pestaña de sincronización sin imágenes en Chrome Sync', () => {
  const app = read('src/app.js'), html = read('newtab.html'), sync = read('src/sync.js');
  assert.match(html, /id="settingsSyncTab"/);
  assert.match(html, /id="settingsSyncPanel"/);
  assert.match(html, /id="syncEnabled"/);
  assert.match(html, /id="syncNow"/);
  assert.match(app, /createSyncStore\(chrome\.storage\.sync\)/);
  assert.match(app, /chrome\.storage\.sync\.setAccessLevel/);
  assert.match(sync, /const \{ backgroundImageUrl, \.\.\.settings \}/);
  assert.match(sync, /const \{ thumbnail, bookmarkMissing, \.\.\.metadata \}/);
});
test('el tamaño de miniaturas se conserva en una preferencia local independiente', () => {
  const app = read('src/app.js');
  assert.match(app, /nexbThumbnailPreference/);
  assert.match(app, /restoreLocalThumbnailPreference/);
  assert.match(app, /persistLocalThumbnailPreference\(data\.settings\)/);
});
test('Drive usa OAuth privado y la pestaña ofrece subida y descarga de imágenes', () => {
  const manifest = JSON.parse(read('manifest.json')), app = read('src/app.js'), drive = read('src/drive.js'), html = read('newtab.html');
  assert.deepEqual(manifest.oauth2.scopes, ['https://www.googleapis.com/auth/drive.appdata']);
  assert.ok(manifest.oauth2.client_id.endsWith('.apps.googleusercontent.com'));
  assert.ok(manifest.permissions.includes('identity'));
  assert.deepEqual(manifest.host_permissions, ['https://www.googleapis.com/*', 'https://api.github.com/*']);
  assert.match(app, /syncDriveImages\(snapshot\.data, imageStore\)/);
  assert.match(drive, /appDataFolder/);
  assert.match(html, /id="syncDriveNow"/);
});
test('el inventario prioriza grupos repetidos con miniatura, contador y cierre pasivo', () => {
  const app = read('src/app.js'), css = read('src/styles.css');
  assert.match(app, /const groups = duplicateTabGroups\(tabs\)/);
  assert.match(app, /for \(const group of groups\)/);
  assert.match(app, /title \+ ' \(' \+ total \+ '\)'/);
  assert.match(app, /inventoryThumbnail\(access\)/);
  assert.match(app, /await refreshDuplicates\(group\.key\)/);
  assert.match(app, /checkbox\.dataset\.tabIds = JSON\.stringify\(group\.duplicates/);
  assert.match(css, /\.inventory-group-row \{/);
  assert.match(css, /\.inventory-thumbnail-image \{/);
});
test('el menú contextual de accesos está en español, agrupado con iconos y permite subir imágenes', () => {
  const app = read('src/app.js'), html = read('newtab.html'), css = read('src/styles.css');
  assert.match(html, /data-card-action="upload"[^>]*><span class="menu-icon"/);
  assert.match(html, /Subir imagen desde el computador/);
  assert.match(html, /class="menu-separator"/);
  assert.match(html, /id="thumbnailFileInput"/);
  assert.match(app, /data-card-action="upload/);
  assert.match(css, /\.card-menu \.menu-separator/);
  assert.match(css, /background:#2b2b2b/);
});
test('tamaño usa bajo por defecto, tarjetas 20% más angostas y proporción 5:3', () => {
  const app = read('src/app.js'), css = read('src/styles.css');
  assert.match(app, /thumbnailHeight/);
  assert.match(app, /thumbnailHeight = height/);
  assert.equal(normalizeData().settings.thumbnailSize, 'small');
  assert.match(css, /--card-min-width:168px/);
  assert.match(css, /minmax\(min\(var\(--card-min-width\),100%\),1fr\)/);
  assert.match(css, /\.thumb \{[\s\S]*?aspect-ratio:5 \/ 3/);
  // El «+» es un botón pequeño junto a la última miniatura, no una tarjeta del tamaño de una miniatura.
  assert.match(read('src/overrides.css'), /\.cards > \.add-card \{ aspect-ratio: auto; width: 40px; height: 40px; justify-self: start;/);
  assert.match(read('newtab.html'), /title="Alto de miniaturas"/);
  assert.match(read('newtab.html'), /id="thumbnailCustomHeight"/);
});
test('el encabezado ocupa el ancho disponible y ordena sus acciones con un icono de inventario propio', () => {
  const html = read('newtab.html'), css = read('src/styles.css');
  const start = html.indexOf('<div class="top-actions">');
  const end = html.indexOf('</div>\n       </header>', start);
  const actions = html.slice(start, end);
  const actionIds = ['thumbnailSizeToggle', 'openInventory', 'newWorkspace', 'editWorkspace', 'openSettings'];
  const positions = actionIds.map(id => actions.indexOf(`id="${id}"`));
  assert.ok(positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1])));
  assert.ok(actions.indexOf('id="thumbnailSizeMenu"') > actions.indexOf('id="thumbnailSizeToggle"'));
  assert.doesNotMatch(actions, /id="openInventory"[^>]*>☰/);
  assert.match(actions, /id="openInventory"[^>]*>[\s\S]*class="ui-icon"/);
  assert.match(css, /\.shell \{[^}]*width:100%/);
  assert.match(readFileSync(new URL('../src/overrides.css', import.meta.url), 'utf8'), /\.ui-icon \{[^}]*width: 16px/);
});
test('miniaturas se pueden ordenar al arrastrar dentro de su sección', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /thumb\.draggable = viewMode === 'workspace'/);
  assert.match(app, /thumb\.ondragstart/);
  assert.match(app, /card\.ondrop/);
  assert.match(app, /moveAccessToPosition\(categoryId, draggedAccess\.accessId, access\.id, after\)/);
  assert.match(css, /\.thumb, \.thumb\[draggable=true\] \{ cursor: default/);
  assert.match(css, /\.card\.holding-thumbnail \.thumb, \.card\.dragging \.thumb \{ cursor: grabbing/);
  assert.doesNotMatch(app, /Mover miniatura a la izquierda|Mover miniatura a la derecha/);
});
test('la URL aparece al posar el cursor sobre una miniatura y se limita a dos líneas', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /thumb\.title = access\.url/);
  assert.match(app, /img\.title = access\.url/);
  assert.match(app, /thumb\.onpointerdown/);
  assert.doesNotMatch(css, /\.card-url/);
});
test('los accesos locales muestran un identificador visual diferente', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /access\.url\.startsWith\('file:'\)/);
  assert.match(app, /'tag link-type local-link', '⌂ Archivo local'/);
  assert.match(css, /\.tag\.link-type\.local-link \{[^}]*background: #4b3a25/);
});
test('la captura vive solo en el menú contextual y ya no se crea en la tarjeta', () => {
  const app = read('src/app.js'), html = read('newtab.html');
  assert.doesNotMatch(app, /card-recapture/);
  assert.match(app, /data-card-action="capture"\]'\)\.onclick = \(\) => run\(\(\) => \{ hideCardMenu\(\); openRecaptureDialog\(access\)/);
  assert.match(html, /data-card-action="capture"/);
});
test('los Workspaces se ordenan al arrastrar sus etiquetas, sin flechas de orden', () => {
  const app = read('src/app.js'), html = read('newtab.html'), css = read('src/overrides.css');
  assert.match(app, /b\.draggable = true/);
  assert.match(app, /b\.ondrop = event/);
  assert.match(app, /moveWorkspaceToPosition\(sourceId, workspace\.id/);
  assert.match(app, /candidate\.workspaces\.splice\(destinationIndex/);
  assert.match(css, /\.workspace-tab\[draggable=true\] \{ cursor: grab/);
  assert.doesNotMatch(html, /moveWorkspaceLeft|moveWorkspaceRight/);
});
test('vinculación y sincronización manual de Favoritos no exponen bajas en tarjetas', () => {
  const app = read('src/app.js'), html = read('newtab.html');
  assert.match(app, /syncCategoryBookmarks\(category\)/);
  assert.match(app, /syncWorkspaceBookmarks/);
  assert.match(app, /bookmarkState.hidden = !access\?\.bookmarkMissing/);
  assert.match(html, /id="bookmarkLink"/);
  assert.match(html, /id="syncWorkspaceBookmarks"/);
  assert.match(html, /id="bookmarkState"/);
  assert.doesNotMatch(app, /card-title[^\n]*bookmarkMissing/);
});
test('tarjetas sin imagen usan un fondo sólido sin cambiar capturas', () => {
  const css = read('src/overrides.css');
  assert.match(css, /\.card \.thumb:not\(\.has-thumbnail\) \{ background: var\(--empty-tile\); color: var\(--empty-ink\); \}/);
  assert.match(css, /\.thumb:not\(\.has-thumbnail\) \.card-overlay \{ background: none/);
  for (const theme of ['minimalista', 'papel', 'bosque', 'alegre', 'dunas', 'aurora', 'espacio']) {
    assert.ok(css.includes('[data-theme="' + theme + '"] { --empty-tile: #'));
  }
});
test('Papel conserva su textura local y selección al normalizar', () => {
  const preset = THEME_PRESETS.papel;
  assert.equal(preset.light, true);
  assert.match(preset.backgroundPattern, /repeating-linear-gradient/);
  assert.doesNotMatch(preset.backgroundPattern, /url\(/);
  const data = normalizeData();
  data.settings = { ...data.settings, ...preset, themeId: 'papel' };
  const saved = normalizeData(data);
  assert.equal(saved.settings.themeId, 'papel');
  assert.equal(saved.settings.backgroundPattern, preset.backgroundPattern);
  assert.equal(saved.settings.accentColor, '#c46746');
});
test('secciones sin contadores numéricos, iconos sin borde y firma al final', () => {
  const app = read('src/app.js'), html = read('newtab.html');
  assert.doesNotMatch(app, /accessCount\(/);
  assert.match(read('src/styles.css'), /\.category-icon \{[^}]*border:0;/);
  assert.match(html, /<footer class="signature">[\s\S]*By\.kilex[\s\S]*<\/footer>\s*<\/main>/);
});
test('preferencia de Workspaces ofrece pestañas de texto con subrayado y acciones por hover de sección', () => {
  const app = read('src/app.js'), html = read('newtab.html'), model = read('src/model.js'), css = read('src/overrides.css');
  assert.match(html, /id="workspaceTabStyle"[\s\S]*value="pills"[\s\S]*value="underline"/);
  assert.match(app, /workspaceTabs'\)\.dataset\.style = data\.settings\.workspaceTabStyle/);
  assert.match(app, /workspaceTabStyle: \$\('workspaceTabStyle'\)\.value/);
  assert.match(model, /workspaceTabStyle: enumValue\(s\.workspaceTabStyle, \["pills", "underline"\]/);
  assert.match(css, /\.category:hover > \.category-heading > \.category-actions/);
  assert.match(css, /\.category-heading:focus-within > \.category-actions/);
  assert.match(css, /\.workspace-tabs\[data-style="underline"\] \.workspace-tab\.active::after/);
});
test('el pie muestra la versión real del manifest y un Feedback accesible a issues', () => {
  const html = read('newtab.html'), app = read('src/app.js');
  const manifest = JSON.parse(read('manifest.json')), pkg = JSON.parse(read('package.json'));
  assert.equal(manifest.version, pkg.version);
  assert.match(html, /id="footerVersion"/);
  assert.match(app, /\$\('footerVersion'\)\.textContent = 'v' \+ installedVersion/);
  assert.equal('2.0.0'.replace(/^(\d+\.\d+)\.0$/, '$1'), '2.0');
  assert.match(app, /const installedVersion = chrome\.runtime\.getManifest\(\)\.version/);
  const footer = html.match(/<footer class="signature">([\s\S]*?)<\/footer>/)[1];
  assert.match(footer, /By\.kilex/);
  assert.match(footer, /<a[^>]*href="https:\/\/github\.com\/Kilexmommm\/Nex-b-Chrome-extension\/issues"[^>]*target="_blank"[^>]*rel="noopener noreferrer"[^>]*>Feedback<\/a>/);
  assert.match(read('src/overrides.css'), /\.footer-feedback:focus-visible \{ outline: 2px solid #769bff/);
});
test('paletas de miniaturas y bordes coordinadas; editar discreto y accesible', () => {
  const css = read('src/overrides.css'), app = read('src/app.js');
  assert.match(app, /documentElement.dataset.theme = s.themeId/);
  for (const theme of ['minimalista', 'bosque']) {
    const palette = [...css.matchAll(new RegExp('\\[data-theme="' + theme + '"\\] \\{([^}]+)\\}', 'g'))].map(match => match[1]).join(' ');
    assert.match(palette, /--tile-gradient: radial-gradient/);
    assert.match(palette, /--tile-border:/);
    assert.match(palette, /--tile-ink:/);
  }
  assert.match(css, /\.card-edit \{[^}]*opacity: 0/);
  assert.match(css, /\.card-edit \{[^}]*pointer-events: none/);
  assert.match(css, /\.card:focus-within \.card-edit \{ opacity: 1/);
  assert.match(css, /\.card:hover \.card-edit[^{]*\{[^}]*pointer-events: auto/);
  assert.match(css, /@media \(hover: none\) \{ \.card-edit \{ opacity: \.9; pointer-events: auto; \} \}/);
  assert.match(css, /@media \(hover: none\)/);
  assert.match(css, /\.thumb:not\(\.has-thumbnail\) \.card-overlay \{ background: none/);
  assert.match(app, /thumb.classList.add\('has-thumbnail'\)/);
  assert.match(app, /img.onerror[^\n]*thumb.classList.remove\('has-thumbnail'\)/);
});
test('Estilos y datos permanecen en sus paneles antes de Guardar configuración', () => {
  const form = read('newtab.html').split('id="settingsForm"')[1].split('</form>')[0];
  const designStart = form.indexOf('id="settingsDesignPanel"'), dataStart = form.indexOf('id="settingsDataPanel"');
  assert.ok(designStart < dataStart);
  assert.match(form.slice(designStart, dataStart), /id="stylePresets"/);
  assert.match(form.slice(dataStart), /id="restorePrevious"/);
  assert.match(form, /Guardar configuración/);
});
test('Alegre es claro y Bosque se valida y conserva como estilo', () => {
  assert.equal(THEME_PRESETS.alegre.light, true);
  const data = normalizeData();
  data.settings = { ...data.settings, ...THEME_PRESETS.bosque, themeId: 'bosque' };
  assert.equal(normalizeData(data).settings.themeId, 'bosque');
  assert.equal(normalizeData(data).settings.backgroundPattern, THEME_PRESETS.bosque.backgroundPattern);
});
test('Aurora y Dunas usan fondos locales incluidos y válidos', () => {
  for (const themeId of ['aurora', 'dunas']) {
    const preset = THEME_PRESETS[themeId];
    assert.ok(existsSync(new URL('../' + preset.backgroundAsset, import.meta.url)));
    assert.match(preset.backgroundPattern, /assets\/backgrounds\//);
    const data = normalizeData();
    data.settings = { ...data.settings, themeId, accentColor: preset.accentColor, backgroundColor: preset.backgroundColor, backgroundPattern: preset.backgroundPattern };
    assert.equal(normalizeData(data).settings.backgroundPattern, preset.backgroundPattern);
  }
});
test('nombre a 11px con color tenue, dos líneas, pie transparente y botón importar destacado', () => {
  const css = read('src/overrides.css');
  const title = css.match(/\.card-footer \.card-title \{([^}]+)\}/)[1];
  assert.match(title, /font-size: 11px/);
  assert.match(title, /color: #b6b3b3/);
  assert.match(title, /font-weight: 400/);
  assert.match(title, /-webkit-line-clamp: 2/);
  assert.match(title, /overflow: hidden/);
  assert.match(title, /text-overflow: ellipsis/);
  assert.match(title, /overflow-wrap: anywhere/);
  assert.match(title, /line-height: 1\.4/);
  assert.match(title, /max-height: 2\.8em/);
  assert.match(css, /\.card, \.light-theme \.card \{ border: 0; background: transparent/);
  assert.match(css, /\.card-footer \{[^}]*background: transparent/);
  assert.match(css, /#openBookmarks \{ background: #ffb15c; color: #2a180c/);
});
test('manifest MV3: sin scripts remotos, recursos públicos ni evaluación dinámica', () => {
  const manifest = JSON.parse(read('manifest.json'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.background.type, 'module');
  assert.deepEqual(manifest.permissions, ['tabs', 'tabGroups', 'storage', 'contextMenus', 'activeTab', 'unlimitedStorage', 'identity', 'sidePanel']);
  assert.deepEqual(manifest.optional_host_permissions, ['<all_urls>']);
  assert.deepEqual(manifest.optional_permissions, ['bookmarks', 'clipboardRead', 'identity.email']);
  assert.deepEqual(manifest.host_permissions, ['https://www.googleapis.com/*', 'https://api.github.com/*']);
  assert.deepEqual(manifest.side_panel, { default_path: 'newtab.html' });
  for (const key of ['content_scripts', 'web_accessible_resources', 'externally_connectable']) assert.equal(manifest[key], undefined);
  assert.match(manifest.content_security_policy.extension_pages, /script-src 'self'; object-src 'none'/);
  assert.doesNotMatch(manifest.content_security_policy.extension_pages, /unsafe-eval/);
  for (const path of Object.values(manifest.icons)) assert.ok(existsSync(new URL('../' + path, import.meta.url)));
});
test('el panel lateral reutiliza newtab, ofrece menú de acción y conserva el clic normal', () => {
  const manifest = JSON.parse(read('manifest.json'));
  const worker = read('src/background.js');
  const app = read('src/app.js');
  const html = read('newtab.html');
  const css = read('src/overrides.css');
  assert.ok(manifest.permissions.includes('sidePanel'));
  assert.match(worker, /chrome\.sidePanel\.setOptions\(\{ path: 'newtab\.html', enabled: true \}\)/);
  assert.match(worker, /chrome\.sidePanel\.open\(\{ windowId \}\)/);
  assert.match(worker, /title: 'Abrir Side panel', contexts: \['action'\]/);
  assert.match(worker, /chrome\.action\.onClicked\.addListener\(tab => \{[\s\S]*?openHome\(\)\.catch/);
  assert.match(html, /id="openSidePanel"[^>]*>Abrir Side panel/);
  assert.match(app, /chrome\.sidePanel\.open\(\{ windowId: sidePanelWindowId \}\)/);
  assert.match(css, /@media \(max-width: 480px\)/);
  assert.match(css, /overflow-x: hidden/);
});
test('interfaz: todos los IDs usados existen y son únicos; módulo local sin innerHTML', () => {
  const html = read('newtab.html'), app = read('src/app.js');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const match of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(match[1]), 'Falta ' + match[1]);
  assert.match(html, /<script type="module" src="src\/app.js"><\/script>/);
  assert.doesNotMatch(app, /innerHTML|document\.write|eval\(/);
  assert.doesNotMatch(html, /id="rulesDialog"/);
  assert.match(app, /footer\.append\(status, title\)/);
  assert.match(app, /open\.append\(thumb\)/);
  assert.match(app, /card\.append\(open, footer, edit\)/);
  assert.doesNotMatch(app, /overlay\.append\(node\('div', 'card-title'/);
});
test('regresión de CSS: una base, hidden respetado y tag activo claro con contraste', () => {
  const css = read('src/styles.css'), overrides = read('src/overrides.css');
  assert.equal((css.match(/:root/g) || []).length, 1);
  assert.match(overrides, /\[hidden\] \{ display: none !important/);
  assert.match(overrides, /\.light-theme \.workspace-tab\.active:hover \{ background: #2f3437; border-color: #2f3437; color: #fff/);
  assert.match(overrides, /\.card \{ min-height: 0/);
});
test('las tarjetas sin miniatura ocultan el texto pero conservan una señal accesible', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /node\('span', 'image-error visually-hidden', 'Sin miniatura'\)/);
  assert.doesNotMatch(app, /node\('span', 'image-error', 'Sin miniatura'\)/);
  assert.match(css, /\.visually-hidden \{[^}]*clip: rect\(0 0 0 0\)/);
});
test('la zona de miniaturas ocupa el 90% en escritorio y vuelve al 100% en móvil', () => {
  const css = read('src/overrides.css');
  assert.match(css, /#workspace \{ width: 90%; margin-inline: auto; \}/);
  assert.match(css, /@media \(max-width: 600px\) \{ #workspace \{ width: 100%; \} \}/);
  assert.match(read('src/styles.css'), /\.shell \{[^}]*width:100%/);
});
test('showWorkspaceTabs existe, persiste y se aplica sin romper Tags', () => {
  const app = read('src/app.js'), html = read('newtab.html'), model = read('src/model.js');
  assert.match(html, /<input id="showWorkspaceTabs" type="checkbox"/);
  assert.match(model, /showWorkspaceTabs: true/);
  assert.match(model, /showWorkspaceTabs: typeof s\.showWorkspaceTabs === 'boolean' \? s\.showWorkspaceTabs : true/);
  assert.match(app, /\$\('showWorkspaceTabs'\)\.checked = s\.showWorkspaceTabs/);
  assert.match(app, /showWorkspaceTabs: \$\('showWorkspaceTabs'\)\.checked/);
  assert.match(app, /\$\('workspaceTabs'\)\.hidden = workspaceTabsHidden/);
  assert.match(html, /id="workspacePicker"/);
  assert.match(app, /\$\('workspacePicker'\)\.hidden = !workspaceTabsHidden/);
  assert.match(html, /id="tagRules"/);
});
test('el tamaño de miniaturas del panel Diseño deriva su alto y se aplica al guardar', () => {
  const app = read('src/app.js'), model = read('src/model.js');
  assert.match(model, /export function thumbnailHeightForSize\(size, fallback\)/);
  assert.match(app, /const thumbnailSize = \$\('thumbnailSize'\)\.value/);
  assert.match(app, /thumbnailSize, thumbnailHeight: thumbnailHeightForSize\(thumbnailSize, data\.settings\.thumbnailHeight\)/);
  assert.match(app, /thumbnailHeightForSize\(control\.dataset\.thumbnailSize/);
});
test('el color de borde elegido gana en los temas y el color de tema queda como reserva', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /borderColorOverride\(s\.cardBorderColor\)/);
  assert.match(app, /removeProperty\('--card-border-color'\)/);
  assert.match(css, /:root \{[^}]*--card-border-color: #4a4a4a/);
  for (const theme of ['papel', 'minimalista', 'bosque']) {
    const palette = [...css.matchAll(new RegExp('\\[data-theme="' + theme + '"\\] \\{([^}]+)\\}', 'g'))].map(match => match[1]).join(' ');
    assert.match(palette, /--card-border-color:/, 'Falta el color de borde reserva en ' + theme);
  }
  assert.match(css, /\[data-theme="papel"\] \.card \.thumb \{[^}]*border-color: var\(--card-border-color\)/);
  assert.match(css, /:is\(\[data-theme="minimalista"\], \[data-theme="bosque"\]\) \.card \.thumb \{[^}]*border-color: var\(--card-border-color\)/);
  assert.doesNotMatch(css, /\[data-theme="papel"\] \.card \.thumb \{[^}]*border-color: #b9a28680/);
  assert.doesNotMatch(css, /:is\(\[data-theme="minimalista"\], \[data-theme="bosque"\]\) \.card \.thumb \{[^}]*border-color: var\(--tile-border\)/);
});
test('cardBorder permite tarjetas sin borde y conserva las variantes de estilo', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /\{ none: '0px', soft: '1px', strong: '2px' \}\[s\.cardBorder\]/);
  assert.match(css, /\.card \.thumb \{ border: var\(--card-border-width/);
  assert.match(css, /\[data-card-style="soft"\] \.card \.thumb/);
  assert.match(css, /\[data-card-style="glass"\]/);
  assert.match(app, /dataset\.cardStyle = s\.cardStyle/);
});
test('el ancho reducido simplifica la cabecera con marca oculta y menú de tres puntos', () => {
  const html = read('newtab.html'), css = read('src/overrides.css');
  assert.match(html, /id="mainMenuToggle"[^>]*aria-haspopup="menu"/);
  assert.match(html, /id="mainMenuToggle"[^>]*aria-expanded="false"/);
  assert.match(html, /id="mainMenuToggle"[^>]*aria-label="M[aá]s acciones"/);
  const start = html.indexOf('<div class="top-actions">');
  const actions = html.slice(start, html.indexOf('</div>\n       </header>', start));
  for (const id of ['thumbnailSizeToggle', 'openInventory', 'newWorkspace', 'editWorkspace', 'openSettings']) {
    assert.ok(actions.indexOf(`id="${id}"`) < actions.indexOf('id="mainMenuToggle"'));
  }
  const menu = html.split('id="mainMenu"')[1].split('</menu>')[0];
  for (const action of ['edit', 'new', 'thumbnail', 'inventory', 'sync', 'settings', 'tags']) {
    assert.match(menu, new RegExp('data-main-action="' + action + '"'));
  }
  assert.match(menu, /data-narrow-columns="1"/);
  assert.match(menu, /data-narrow-columns="2"/);
  assert.match(css, /\[data-narrow="true"\] \.topbar > h1 \{ display: none/);
  assert.match(css, /\[data-narrow="true"\] #mainMenuToggle \{ display: inline-flex/);
  assert.match(css, /\[data-narrow="true"\] \.top-actions > :is\(#thumbnailSizeToggle, #openInventory, #newWorkspace, #editWorkspace, #openSettings\) \{ display: none/);
});
test('app.js detecta el ancho reducido y alterna picker, pestañas y botón de tres puntos', () => {
  const app = read('src/app.js');
  assert.match(app, /matchMedia\('\(max-width: 600px\)'\)/);
  assert.match(app, /documentElement\.dataset\.narrow = String\(matches\)/);
  assert.match(app, /addEventListener\('change'/);
  assert.match(app, /const narrow = document\.documentElement\.dataset\.narrow === 'true'/);
  assert.match(app, /const workspaceTabsHidden = narrow \|\| data\.settings\.showWorkspaceTabs === false/);
  assert.match(app, /\$\('workspaceTabs'\)\.hidden = workspaceTabsHidden/);
  assert.match(app, /\$\('workspacePicker'\)\.hidden = !workspaceTabsHidden/);
  assert.match(app, /toggle\.hidden = !matches/);
  assert.match(app, /setAttribute\('aria-expanded', 'false'\)/);
});
test('la preferencia narrowColumns se guarda por dispositivo en chrome.storage.local', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /chrome\.storage\.local\.set\(\{ 'nexb\.narrowColumns': narrowColumns \}\)/);
  assert.match(app, /chrome\.storage\.local\.get\('nexb\.narrowColumns'\)/);
  assert.match(app, /restoreNarrowColumns/);
  assert.match(app, /applyNarrowColumns/);
  assert.match(app, /data-narrow-columns/);
  assert.match(css, /html\[data-narrow="true"\] \.cards \{ grid-template-columns: repeat\(var\(--narrow-columns, 1\), minmax\(0, 1fr\)\)/);
});
test('la lupa tras Tags filtra por nombre en Workspace y en Tags', () => {
  const app = read('src/app.js'), html = read('newtab.html');
  assert.match(html, /id="tagRules"[^>]*>Tags<\/button><button id="searchToggle"[^>]*aria-controls="accessSearch"/);
  assert.match(html, /<input id="accessSearch" type="search"[^>]*hidden \/>/);
  assert.match(app, /const matchesSearch = access => !searchQuery \|\| searchText\(access\.title\)\.includes\(searchQuery\)/);
  assert.match(app, /renderCategory\(category, false, own\)/);
  assert.match(app, /items\.filter\(\(\{ access \}\) => matchesSearch\(access\)\)/);
  assert.match(app, /if \(!searchQuery\) cards\.append\(button\('\+'/);
});
test('la vista Tags agrupa los accesos file:// en «Archivos locales»', () => {
  const app = read('src/app.js');
  assert.match(app, /if \(access\.url\.startsWith\('file:'\)\) localFiles\.push\(\{ access, category \}\)/);
  assert.match(app, /if \(localFiles\.length\) entries\.unshift\(\['', localFiles, true\]\)/);
  assert.match(app, /local \? '⌂ Archivos locales' : '# ' \+ tag/);
  assert.match(app, /localFiles = localFiles\.filter\(\(\{ access \}\) => matchesSearch\(access\)\)/);
});
test('Diseño permite poner el título y las etiquetas encima de la miniatura (issue #37)', () => {
  const html = read('newtab.html'), app = read('src/app.js'), css = read('src/overrides.css');
  const design = html.split('id="settingsDesignPanel"')[1].split('id="settingsDataPanel"')[0];
  assert.match(design, /<select id="titlePosition"><option value="below">Debajo de la imagen<\/option><option value="above">Arriba de la imagen<\/option><\/select>/);
  assert.match(design, /<select id="tagsPosition"><option value="overlay">Abajo, sobre la imagen<\/option><option value="above">Arriba a la izquierda, sobre la imagen<\/option><\/select>/);
  // Se rellenan al abrir Configuración y se guardan con el formulario.
  assert.match(app, /'iconStyle', 'titlePosition', 'tagsPosition'\]\) \$\(key\)\.value = s\[key\]/);
  assert.match(app, /titlePosition: \$\('titlePosition'\)\.value, tagsPosition: \$\('tagsPosition'\)\.value/);
  // Se aplican como atributos del documento y, para las etiquetas, en una franja antes de la imagen.
  assert.match(app, /dataset\.titlePosition = s\.titlePosition/);
  assert.match(app, /dataset\.tagsPosition = s\.tagsPosition/);
  // Las etiquetas siempre van dentro de la imagen; «arriba» las ancla a la esquina superior izquierda.
  assert.match(app, /overlay\.append\(tags\);\s*\/\/[^\n]*\n\s*thumb\.append\(overlay\);/);
  assert.match(css, /html\[data-tags-position="above"\] \.thumb \.card-overlay \{ inset: 0 0 auto;/);
  assert.match(css, /html\[data-title-position="above"\] \.card \{ display: flex; flex-direction: column; \}/);
  assert.match(css, /html\[data-title-position="above"\] \.card > \.card-footer \{ order: -1;/);
  // Con el título arriba va en una sola línea: sin hueco sobre la imagen y filas alineadas.
  assert.match(css, /html\[data-title-position="above"\] \.card-footer \.card-title \{ -webkit-line-clamp: 1; max-height: 1\.4em; \}/);
  assert.doesNotMatch(css, /\.card-footer \.card-title \{ min-height/);
  // Con el título arriba, el ✎ mide una línea de título y no invade la imagen.
  assert.match(css, /html\[data-title-position="above"\] \.card-edit \{ top: 1px; padding: 0 6px; font-size: 11px; line-height: calc\(11px \* 1\.4\); \}/);
  assert.match(css, /\.card-footer \.status \{[^}]*margin-top: calc\(\(11px \* 1\.4 - 9px\) \/ 2\)/);
  // El título sigue siendo el botón que abre o enfoca el acceso.
  assert.match(app, /button\(access\.title, 'Abrir o enfocar: ' \+ access\.title, \(\) => openAccess\(access\), 'card-title card-title-link'\)/);
});
test('el inventario es ancho y ofrece la pestaña «Agrupar» con grupos nativos de Chrome', () => {
  const app = read('src/app.js'), html = read('newtab.html'), css = read('src/overrides.css');
  assert.match(html, /id="inventoryGroupTab" type="button" role="tab" aria-controls="inventoryGroupPanel" aria-selected="false"/);
  assert.match(html, /id="inventoryGroupPanel" role="tabpanel" aria-labelledby="inventoryGroupTab" hidden/);
  assert.match(html, /id="inventoryGroupGather" type="checkbox"/);
  assert.match(html, /id="inventoryGroupAll"[^>]*>Agrupar todas/);
  assert.match(html, /id="inventoryGroupSelected"[^>]*>Agrupar seleccionados/);
  assert.match(app, /chrome\.tabGroups\.query\(\{\}\)/);
  assert.match(app, /chrome\.tabs\.group\(\{ groupId: action\.groupId, tabIds: action\.tabIds \}\)/);
  assert.match(app, /createProperties: \{ windowId: action\.windowId \}/);
  assert.match(app, /chrome\.tabGroups\.update\(groupId, \{ title: action\.title, color: action\.color \}\)/);
  assert.match(css, /\.inventory-form \{ width: min\(1480px/);
  assert.match(css, /calc\(\(100% - 32px\) \/ 5\)/);
  assert.match(css, /\[data-narrow="true"\] #inventoryDialog \.inventory-list \{ grid-template-columns: minmax\(0, 1fr\)/);
});
test('Diseño permite quitar el degradado de la imagen y los diálogos grandes quedan anclados arriba', () => {
  const html = read('newtab.html'), app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(html, /<input id="imageShade" type="checkbox" checked \/> Degradado oscuro sobre la imagen/);
  assert.match(app, /dataset\.imageShade = String\(s\.imageShade !== false\)/);
  assert.match(app, /imageShade: \$\('imageShade'\)\.checked/);
  assert.match(css, /html\[data-image-shade="false"\] \.thumb \.card-overlay \{ background: none !important; \}/);
  assert.match(css, /:is\(#settingsDialog, #inventoryDialog\)\[open\] \{ margin-top: 32px; margin-bottom: auto;/);
});
test('los accesos file:// muestran su carpeta y archivo abajo a la izquierda de la miniatura', () => {
  const app = read('src/app.js'), css = read('src/overrides.css');
  assert.match(app, /thumb\.append\(node\('span', 'file-path', filePathLabel\(access\.url\)\)\)/);
  assert.match(app, /thumb\.classList\.add\('has-file-path'\)/);
  assert.match(css, /\.thumb \.file-path \{ position: absolute; left: 8px; bottom: 8px;/);
  assert.match(css, /html:not\(\[data-tags-position="above"\]\) \.thumb\.has-file-path \.card-overlay \{ padding-bottom: 32px; \}/);
});
test('el estado de pestañas no se recalcula en segundo plano y las repetidas usan un índice', () => {
  const app = read('src/app.js');
  assert.match(app, /if \(document\.hidden\) \{ tabRefreshPending = true; return; \}/);
  assert.match(app, /document\.addEventListener\('visibilitychange'/);
  assert.match(app, /const saved = groups\.length \? savedAccessIndex\(\) : new Map\(\);/);
  assert.doesNotMatch(app, /savedAccessForTabKey/);
});
test('el inventario se cierra con una × arriba y las casillas quedan junto al título', () => {
  const html = read('newtab.html'), css = read('src/overrides.css');
  const inventory = html.split('<dialog id="inventoryDialog"')[1].split('</dialog>')[0];
  assert.match(inventory, /^[^]*?<button type="button" data-cancel class="dialog-close" aria-label="Cerrar inventario"/);
  assert.doesNotMatch(inventory, /class="button secondary">Cerrar<\/button>/);
  assert.match(css, /#inventoryDialog :is\(label\.inventory-row, \.dup-group-head\) \{ display: flex; align-items: flex-start;/);
  assert.match(css, /#inventoryDialog \.inventory-row-title \{ display: -webkit-box;[^}]*-webkit-line-clamp: 2;/);
});
