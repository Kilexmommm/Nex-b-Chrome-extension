export const DEFAULT_DATA = {
    workspaces: [{ id: "general", name: "General", type: "principal" }],
    activeWorkspaceId: "general",
    categories: [{ id: "ypf", name: "General", workspaceId: "general", parentId: "", accesses: [] }],
    settings: { themeId: "gris-nex", accentColor: "#4d8dff", backgroundColor: "#212121", backgroundImageUrl: "", backgroundPattern: "", thumbnailSize: "small", thumbnailHeight: 101, fontFamily: "system", cardStyle: "flat", cardBorder: "none", cardBorderColor: "#4a4a4a", cardSpacing: "normal", iconStyle: "minimal", titlePosition: "below", tagsPosition: "overlay", imageShade: true, thumbnailShadow: true, showWorkspaceTabs: true, workspaceTabStyle: "pills" },
    autoTagRules: { "google.com": "Google", "mail.google.com": "Gmail", "drive.google.com": "Drive", "docs.google.com": "Docs", "sheets.google.com": "Sheets", "slides.google.com": "Slides", "figma.com": "Figma", "miro.com": "Miro", "notion.so": "Notion", "github.com": "GitHub", "github.io": "GitHub" }
};
export const THEME_PRESETS = {
    "gris-nex": { name: "Gris Nex", accentColor: "#4d8dff", backgroundColor: "#212121", backgroundPattern: "linear-gradient(180deg,#252525 0%,#212121 100%)", light: false },
    papel: { name: "Papel", accentColor: "#c46746", backgroundColor: "#f4efe5", backgroundPattern: "repeating-linear-gradient(7deg,#75604706 0 1px,transparent 1px 4px),repeating-linear-gradient(97deg,#ffffff40 0 1px,transparent 1px 5px),radial-gradient(ellipse at 15% 0%,#fffdf6,transparent 70%),linear-gradient(135deg,#f4efe5,#e9dfce)", light: true },
    minimalista: { name: "Minimalista", accentColor: "#2f3437", backgroundColor: "#f4f1eb", backgroundPattern: "linear-gradient(135deg,#f8f6f1,#e8e2d8)", light: true },
    alegre: { name: "Alegre", accentColor: "#c65442", backgroundColor: "#fff5ed", backgroundPattern: "linear-gradient(135deg,#fff8ef 0%,#fce7df 52%,#e9f3ed 100%)", light: true },
    bosque: { name: "Bosque", accentColor: "#78b59c", backgroundColor: "#142621", backgroundPattern: "linear-gradient(145deg,#142621,#233b32 60%,#1b302c)", light: false },
    aurora: { name: "Aurora", accentColor: "#97d8cb", backgroundColor: "#091727", backgroundAsset: "assets/backgrounds/aurora.png", backgroundPattern: 'linear-gradient(rgba(4,12,26,.35),rgba(4,12,26,.55)),url("assets/backgrounds/aurora.png")', light: false },
    dunas: { name: "Dunas", accentColor: "#a85436", backgroundColor: "#f3e5d1", backgroundAsset: "assets/backgrounds/dunas.png", backgroundPattern: 'linear-gradient(rgba(255,248,234,.58),rgba(255,248,234,.65)),url("assets/backgrounds/dunas.png")', light: true },
    espacio: { name: "Espacio", accentColor: "#9ea8ff", backgroundColor: "#080b27", backgroundPattern: "radial-gradient(circle at 20% 20%,#6373d7 0 1px,transparent 2px),radial-gradient(circle at 70% 35%,#fff 0 1px,transparent 2px),radial-gradient(circle at 50% 80%,#7382ee 0 1px,transparent 2px),radial-gradient(ellipse at bottom,#18255d,#080b27 70%)", light: false },
    oscuro: { name: "Oscuro", accentColor: "#a9c7ff", backgroundColor: "#10131c", backgroundPattern: "radial-gradient(circle at 15% 0,#28375b 0,transparent 38%)", light: false },
    claro: { name: "Claro", accentColor: "#436dba", backgroundColor: "#eaf1ff", backgroundPattern: "linear-gradient(135deg,#f8fbff,#dfeaff)", light: true }
};
export const LIMITS = Object.freeze({ image: 8 * 1024 * 1024, archive: 64 * 1024 * 1024, data: 80 * 1024 * 1024, accesses: 2000 });
export const THUMBNAIL_HEIGHTS = Object.freeze({ small: 101, medium: 144, large: 187 });
export function retainAccessMetadata(access, original) {
    const result = { ...access };
    for (const key of ['bookmarkId', 'bookmarkFolderId', 'bookmarkMissing', 'driveImageId', 'driveImageHash', 'pinned']) {
        if (original && original[key] !== undefined) result[key] = original[key];
    }
    return result;
}
export function thumbnailHeightForSize(size, fallback) {
    return THUMBNAIL_HEIGHTS[size] ?? fallback;
}
// El color de borde predeterminado no cuenta como elección: los temas pueden
// conservar su propio color mientras el usuario no elija uno distinto.
export function borderColorOverride(cardBorderColor, defaultColor = DEFAULT_DATA.settings.cardBorderColor) {
    return typeof cardBorderColor === "string" && cardBorderColor.toLowerCase() !== defaultColor.toLowerCase() ? cardBorderColor : "";
}
const fail = (message) => { throw new Error(message); };
function record(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value))
        fail(label + ": formato inválido.");
    return value;
}
function text(value, label, max = 200, empty = false) {
    if (typeof value !== "string" || value.length > max || (!empty && !value.trim()))
        fail(label + ": texto inválido.");
    return value.trim();
}
function list(value, label, max) {
    if (!Array.isArray(value) || value.length > max)
        fail(label + ": lista inválida o demasiado grande.");
    return value;
}
function enumValue(value, allowed, label) {
    if (!allowed.includes(value))
        fail(label + ": valor no permitido.");
    return value;
}
// Para ajustes de solo presentación: un valor desconocido (p. ej. de una versión
// más nueva o de una copia editada a mano) vuelve al valor por defecto sin fallar.
function optionValue(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
}
export function webUrl(value) {
    const raw = text(value, "URL", 8192);
    let parsed;
    try {
        parsed = new URL(raw);
    }
    catch {
        fail("URL inválida.");
    }
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password)
        fail("Usa una URL HTTP/HTTPS sin credenciales.");
    return parsed.href;
}
export function accessUrl(value) {
    try {
        return webUrl(value);
    }
    catch {
        const raw = text(value, "URL", 8192);
        let parsed;
        try { parsed = new URL(raw); }
        catch { fail("URL inválida."); }
        if (parsed.protocol !== "file:" || (parsed.hostname && parsed.hostname !== "localhost") || parsed.username || parsed.password || parsed.search || parsed.hash || !parsed.pathname.startsWith("/"))
            fail("Usa una URL HTTP/HTTPS o file:// local sin parámetros.");
        return parsed.href;
    }
}
export function imageUrl(value = "", allowLocal = false) {
    if (allowLocal && /^nexb-image:[a-f0-9]{64}:\d{1,8}$/.test(value) && Number(value.split(":")[2]) <= LIMITS.image) return value;
    if (value === "")
        return "";
    if (typeof value !== "string")
        fail("Imagen inválida.");
    if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) {
        if (value.length > LIMITS.image * 4 / 3 + 100 || value.split(",")[1].length % 4)
            fail("Imagen inválida o mayor de 8 MB.");
        return value;
    }
    const url = webUrl(value);
    if (!url.startsWith("https:"))
        fail("Las imágenes remotas deben usar HTTPS.");
    return url;
}
export function normalizeNarrowColumns(value) {
    return value === 2 ? 2 : 1;
}
// Para file://: la última carpeta y el nombre del archivo, p. ej.
// file:///Users/x/proyecto/newtab.html → "/proyecto/newtab.html"; una carpeta acaba en "/".
export function filePathLabel(value) {
    let path;
    try {
        const url = new URL(value);
        if (url.protocol !== "file:")
            return "";
        path = decodeURIComponent(url.pathname);
    }
    catch {
        return "";
    }
    const folder = path.endsWith("/") && path.length > 1;
    const parts = path.split("/").filter(Boolean);
    if (!parts.length)
        return "/";
    return "/" + parts.slice(-2).join("/") + (folder ? "/" : "");
}
export function domainOf(value) {
    try {
        return new URL(value).hostname.replace(/^www\./, "");
    }
    catch {
        return "";
    }
}
export function validateRules(value) {
    record(value, "Reglas");
    if (Object.keys(value).length > 300)
        fail("Máximo 300 reglas.");
    const rules = {};
    for (const [domain, tag] of Object.entries(value)) {
        const host = domain.toLowerCase();
        if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9-]{2,63}$/.test(host) || host.length > 253)
            fail("Dominio inválido en reglas: " + domain);
        rules[host] = text(tag, "Tag", 80);
    }
    return rules;
}
// Mide el tamaño aproximado en JSON sin construir la cadena completa: con
// miniaturas en base64, JSON.stringify duplicaba decenas de MB en cada guardado.
function exceedsSize(value, limit) {
    let size = 0;
    const stack = [value];
    while (stack.length) {
        const item = stack.pop();
        if (typeof item === "string")
            size += item.length + 2;
        else if (Array.isArray(item)) {
            size += 2 + item.length;
            stack.push(...item);
        }
        else if (item && typeof item === "object") {
            for (const [key, child] of Object.entries(item)) {
                size += key.length + 4;
                stack.push(child);
            }
        }
        else
            size += 8;
        if (size > limit)
            return true;
    }
    return false;
}
export function normalizeData(stored = DEFAULT_DATA) {
    record(stored, "Configuración");
    if (!Array.isArray(stored.categories))
        fail('La configuración no contiene categorías válidas.');
    if (exceedsSize(stored, LIMITS.data))
        fail("Configuración demasiado grande.");
    if (stored.schemaVersion !== undefined && stored.schemaVersion !== 1)
        fail("Versión de configuración no compatible.");
    const workspaceIds = new Set(), categoryIds = new Set(), accessIds = new Set();
    const uniqueId = (value, set) => {
        const id = text(value, "Identificador", 120);
        if (set.has(id))
            fail("Identificador duplicado: " + id);
        set.add(id);
        return id;
    };
    const workspaces = list(stored.workspaces ?? DEFAULT_DATA.workspaces, "Workspaces", 100).map((w) => {
        record(w, "Workspace");
        return { id: uniqueId(w.id, workspaceIds), name: text(w.name, "Workspace", 120), type: enumValue(w.type ?? "standard", ["principal", "standard"], "Tipo") };
    });
    if (!workspaces.length)
        fail("Debe existir al menos un Workspace.");
    const categories = list(stored.categories, "Categorías", 500).map((c) => {
        record(c, "Categoría");
        const workspaceId = c.workspaceId ?? workspaces[0].id;
        if (!workspaceIds.has(workspaceId))
            fail("Categoría con Workspace inexistente.");
        const bookmarkFolderId = text(c.bookmarkFolderId ?? "", "Carpeta de favoritos", 120, true);
        const bookmarkFolderTitle = text(c.bookmarkFolderTitle ?? "", "Nombre de carpeta de favoritos", 120, true);
        const isEmptyLegacyDefault = c.id === "ypf" && c.name === "YPF" && workspaceId === "general" && !c.parentId && (!c.accesses || c.accesses.length === 0);
        return {
            id: uniqueId(c.id, categoryIds), name: isEmptyLegacyDefault ? "General" : text(c.name, "Categoría", 120), workspaceId,
            parentId: text(c.parentId ?? "", "Categoría padre", 120, true),
            ...(bookmarkFolderId ? { bookmarkFolderId, bookmarkFolderTitle } : {}),
            accesses: list(c.accesses ?? [], "Accesos", LIMITS.accesses).map((a) => {
                record(a, "Acceso");
                const bookmarkId = text(a.bookmarkId ?? "", "Favorito de Chrome", 120, true);
                const accessBookmarkFolderId = text(a.bookmarkFolderId ?? "", "Carpeta de favorito", 120, true);
                const driveImageId = text(a.driveImageId ?? "", "Imagen de Google Drive", 200, true);
                // Un hash corrupto no debe impedir cargar la biblioteca: se omite.
                const rawHash = typeof a.driveImageHash === "string" ? a.driveImageHash.trim() : "";
                const driveImageHash = /^[0-9a-f]{1,128}$/.test(rawHash) ? rawHash : "";
                return { id: uniqueId(a.id, accessIds), title: text(a.title, "Nombre de acceso", 300),
                    url: accessUrl(a.url), matchType: enumValue(a.matchType ?? "document", ["document", "exact", "domain"], "Detección"),
                    tags: [...new Set(list(a.tags ?? [], "Tags", 50).map(t => text(t, "Tag", 80)))],
                    thumbnail: imageUrl(a.thumbnail ?? "", true),
                    ...(a.pinned === true ? { pinned: true } : {}),
                    ...(a.localOnly === true ? { localOnly: true } : {}),
                    ...(bookmarkId && accessBookmarkFolderId ? { bookmarkId, bookmarkFolderId: accessBookmarkFolderId, bookmarkMissing: Boolean(a.bookmarkMissing) } : {}),
                    ...(driveImageId ? { driveImageId } : {}),
                    ...(driveImageHash ? { driveImageHash } : {}) };
            })
        };
    });
    if (accessIds.size > LIMITS.accesses)
        fail("Máximo 2000 accesos.");
    for (const c of categories) {
        if (!c.parentId)
            continue;
        const parent = categories.find(p => p.id === c.parentId);
        if (!parent || parent.id === c.id || parent.workspaceId !== c.workspaceId || parent.parentId)
            fail("Subcategoría inválida (solo un nivel).");
    }
    const s = { ...DEFAULT_DATA.settings, ...record(stored.settings ?? {}, "Estilos") };
    const themeId = enumValue(s.themeId, [...Object.keys(THEME_PRESETS), "custom"], "Estilo");
    for (const color of [s.accentColor, s.backgroundColor])
        if (!/^#[0-9a-f]{6}$/i.test(color))
            fail("Color inválido.");
    // Never accept arbitrary CSS from an imported backup.
    const backgroundPattern = Object.values(THEME_PRESETS).some(p => p.backgroundPattern === s.backgroundPattern) ? s.backgroundPattern : "";
    const thumbnailSize = enumValue(s.thumbnailSize, ["small", "medium", "large", "custom"], "Miniaturas");
    const fallbackHeight = THUMBNAIL_HEIGHTS[thumbnailSize] ?? 144;
    const thumbnailHeight = Number.isInteger(s.thumbnailHeight) && s.thumbnailHeight >= 80 && s.thumbnailHeight <= 480 ? s.thumbnailHeight : fallbackHeight;
    return { schemaVersion: 1, workspaces, categories,
        activeWorkspaceId: workspaceIds.has(stored.activeWorkspaceId) ? stored.activeWorkspaceId : workspaces[0].id,
        settings: { themeId, accentColor: s.accentColor, backgroundColor: s.backgroundColor,
            backgroundImageUrl: imageUrl(s.backgroundImageUrl, true),
            remoteImagesEnabled: s.remoteImagesEnabled === true, backgroundPattern,
            captureEnabled: typeof s.captureEnabled === 'boolean' ? s.captureEnabled : true,
            showWorkspaceTabs: typeof s.showWorkspaceTabs === 'boolean' ? s.showWorkspaceTabs : true,
            workspaceTabStyle: enumValue(s.workspaceTabStyle, ["pills", "underline"], "Estilo de pestañas"),
            imageShade: typeof s.imageShade === 'boolean' ? s.imageShade : true,
            thumbnailShadow: typeof s.thumbnailShadow === 'boolean' ? s.thumbnailShadow : true,
            thumbnailSize, thumbnailHeight,
            fontFamily: enumValue(s.fontFamily, ["system", "rounded", "serif", "mono"], "Fuente"),
            cardStyle: enumValue(s.cardStyle, ["flat", "soft", "glass"], "Estilo de tarjeta"),
            cardBorder: enumValue(s.cardBorder, ["none", "soft", "strong"], "Borde de tarjeta"),
            cardBorderColor: /^#[0-9a-f]{6}$/i.test(s.cardBorderColor) ? s.cardBorderColor : fail("Color de borde inválido."),
            cardSpacing: enumValue(s.cardSpacing, ["compact", "normal", "wide"], "Separación de tarjetas"),
            iconStyle: enumValue(s.iconStyle, ["minimal", "filled", "round"], "Estilo de icono"),
            titlePosition: optionValue(s.titlePosition, ["below", "above"], "below"),
            tagsPosition: optionValue(s.tagsPosition, ["overlay", "above"], "overlay") },
        autoTagRules: validateRules(stored.autoTagRules ?? DEFAULT_DATA.autoTagRules) };
}
function appDocumentId(url) {
    // Document IDs are case sensitive.
    if (url.hostname === "docs.google.com") {
        const match = url.pathname.match(/^\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([^/]+)/);
        if (match)
            return url.origin + "/" + match[1] + "/d/" + match[2];
    }
    if (url.hostname === "drive.google.com") {
        const match = url.pathname.match(/^\/file\/d\/([^/]+)/);
        const id = match?.[1] || (url.pathname === "/open" ? url.searchParams.get("id") : null);
        if (id)
            return url.origin + "/file/d/" + id;
    }
    if (["www.figma.com", "figma.com"].includes(url.hostname)) {
        const match = url.pathname.match(/^\/(?:file|design|proto|board)\/([^/]+)/);
        if (match)
            return "https://figma.com/doc/" + match[1];
    }
    if (url.hostname === "miro.com") {
        const match = url.pathname.match(/^\/app\/board\/([^/]+)/);
        if (match)
            return url.origin + "/app/board/" + match[1];
    }
    return null;
}
// Identidad de documento usada por el inventario: para sitios desconocidos
// conserva la mayor precision posible (URL completa con query y fragmento).
export function documentKey(value) {
    const url = new URL(webUrl(value));
    return appDocumentId(url) ?? url.href;
}
// Origen comparable: mismo protocolo, host y puerto, tratando www. como alias.
// Evita duplicados cuando el sitio redirige entre example.com y www.example.com.
export function matchOrigin(value) {
    const url = new URL(webUrl(value));
    return url.protocol + "//" + url.hostname.replace(/^www\./, "") + (url.port ? ":" + url.port : "");
}
// Identidad de documento usada para abrir/enfocar accesos. El fragmento nunca
// cambia el recurso y la query suele ser efimera (seguimiento, sesion), por lo
// que para sitios desconocidos el documento queda definido por origen + ruta.
// Es la misma clave que construye el indicador "abierto" en app.js, de modo que
// un punto verde garantiza que el clic enfoca en vez de duplicar.
export function documentMatchKey(value) {
    const url = new URL(webUrl(value));
    return appDocumentId(url) ?? (matchOrigin(value) + url.pathname);
}
export function matches(access, tabUrl) {
    try {
        const url = accessUrl(access.url);
        // Los archivos no comparten un dominio: cada ruta identifica un acceso.
        if (url.startsWith("file:"))
            return url === accessUrl(tabUrl);
        if (access.matchType === "domain")
            return matchOrigin(access.url) === matchOrigin(tabUrl);
        if (access.matchType === "exact")
            return webUrl(access.url) === webUrl(tabUrl);
        return documentMatchKey(access.url) === documentMatchKey(tabUrl);
    }
    catch {
        return false;
    }
}
// Clave para inventariar una pestaña: agrupa las que apuntan al mismo documento
// (misma normalización que la reutilización de accesos). Devuelve "" para las
// páginas internas del navegador, que no se inventarían.
export function tabKey(url) {
    try {
        const protocol = new URL(url).protocol;
        if (protocol === "http:" || protocol === "https:")
            return documentKey(url);
        if (protocol === "file:")
            return accessUrl(url);
        return "";
    }
    catch {
        return "";
    }
}
// Agrupa pestañas abiertas que apuntan al mismo documento y conserva una (la
// activa si existe), marcando el resto como cerrables.
export function duplicateTabGroups(tabs = []) {
    const groups = new Map();
    for (const tab of tabs) {
        if (!tab || !Number.isInteger(tab.id) || tab.pendingUrl)
            continue;
        const key = tabKey(tab.url || tab.pendingUrl || "");
        if (!key)
            continue;
        if (!groups.has(key))
            groups.set(key, []);
        groups.get(key).push(tab);
    }
    const result = [];
    for (const [key, group] of groups) {
        if (group.length < 2)
            continue;
        const keeperIndex = Math.max(0, group.findIndex(tab => tab.active));
        result.push({
            key,
            keep: group[keeperIndex],
            duplicates: group.filter((_, index) => index !== keeperIndex),
        });
    }
    return result;
}
