# Landing de nex.b 2.2.1

- `index.html`: página autocontenida (CSS y JS inline, sin dependencias externas), en español, responsive, con modo claro/oscuro (sigue al sistema y tiene botón). Se abre directamente en el navegador.
- `img/`: capturas y `icon-128.png` (copia del icono de la extensión).
- `VIDEO-GUION.md`: guion de 30-45 s.

Los tours `web/nexb-tour-en.mp4` y `web/nexb-tour-es.mp4` se sirven desde el hosting de la landing (o desde GitHub Releases); no se incluyen en Git por su tamaño.

## Qué es real
- Las capturas `01`-`07` son capturas reales de la extensión 2.2.1 cargada desde esta carpeta en Chromium (Chrome for Testing) con un perfil temporal, vía Playwright. Los datos son de un Workspace de demostración (Lanzamiento, Estudio, Personal) sin datos personales.
- Los textos de funciones salen de README.md, manifest.json y docs/NOVEDADES-*.md. No hay cifras inventadas.

## Qué es placeholder o ajuste
- Los botones «Añadir a Chrome» enlazan a `#`: no hay ficha publicada en Chrome Web Store.
- Las miniaturas de los accesos son imágenes sintéticas generadas para la demo, y los accesos usan URLs de ejemplo.
- Las capturas usan el color de acento naranja (ajuste de Diseño) para ir acorde con la landing; el acento por defecto de la app es azul.
- El inventario de las capturas muestra pestañas de un servidor local de demostración (grupo «localhost»).
- No se grabó GIF; hay guion de video en su lugar.
- Pie: enlaces a Feedback y Ko-fi tomados de la propia app.
- Sincronización con Drive: la landing indica que requiere configurar OAuth, como indica la propia pantalla de Sincronizar.
