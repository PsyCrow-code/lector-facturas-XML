# Visor ASCI de facturas XML — 5.0.1

Actualización de la versión 5.0.0 con jQuery 4.1.0; la reconstrucción original del visor se realizó a partir de la versión 4.3.5. Conserva los iconos de ASCI y las funciones centrales del visor, con un nuevo motor de lectura y una interfaz HTML dedicada. No es un validador fiscal ni se comunica con el SAT.

## Instalación (Brave / Chromium / Chrome)

1. Descomprime el ZIP en una carpeta permanente.
2. Abre `brave://extensions` (Brave) o `chrome://extensions` (Chrome/Chromium).
3. Activa **Modo desarrollador** y pulsa **Cargar descomprimida**.
4. Selecciona la carpeta **lector-facturas-5.0.1** (contiene `manifest.json`).
5. Para apertura automática de XML locales, entra a **Detalles** de la extensión y habilita **Permitir acceso a URL de archivo**.
6. Si tenías la versión anterior instalada, desactívala para evitar abrir dos visores.

## Uso

- Pulsa el icono de la extensión para abrir el visor. Arrastra un XML o pulsa **Abrir XML**.
- Al navegar directamente a un CFDI cuyo nombre de ruta termina en .xml (en cualquier combinación de mayúsculas), el content script intenta leer la representación XML de Chromium y abrir una pestaña de visualización. Funciona también con URL HTTPS que coincidan con esas rutas si el navegador permite la inyección de la extensión.
- Si el navegador descarga el XML en vez de mostrarlo, o si una URL no termina en .xml, abre el archivo descargado desde el botón de la extensión. El modo manual también funciona sin conceder acceso a URL de archivo.
- Usa **Imprimir** para la impresión habitual del navegador. No se incluye un exportador a PDF ni un servicio de verificación de vigencia.
- Para comprobantes en moneda extranjera con TipoCambio válido, la casilla de conversión muestra el equivalente informativo en MXN de los importes del comprobante. Los importes de documentos relacionados en pagos conservan su moneda.

## Alcance

- CFDI 3.2, 3.3 y 4.0: emisor, receptor, folio, UUID, conceptos, impuestos por concepto y globales, información global, relaciones, sellos y timbre.
- Pagos 1.0 y 2.0: todos los nodos Pago y DoctoRelacionado, retenciones y traslados separados por pago y documento, totales.
- Nómina 1.1/1.2 y comercio exterior 1.0/1.1/2.0: visualización jerárquica de atributos, nodos y tablas de elementos repetidos. No se recalculan percepciones, deducciones ni valores aduaneros.
- Carta Porte y otros complementos: lectura genérica de atributos y nodos, con aviso de que no hay interpretación fiscal específica.
- Catálogos principales heredados de 4.3.5 y ampliados con claves de CFDI 4.0. No son una copia exhaustiva de todos los catálogos SAT. Una clave no reconocida se muestra tal como aparece en el XML.
- QR generado localmente; cadena original del timbre reconstruida a partir de sus atributos (no se valida el sello). No se realiza ninguna consulta de vigencia, XSD, validación fiscal o criptográfica.
- Se admite XML de hasta 8 MiB. No se admiten DTD ni entidades declaradas. Los comprobantes sin timbre pueden visualizarse con una advertencia.
- Se conservan los importes declarados; se usa aritmética decimal exacta para la presentación redondeada y la conversión de moneda. El visor no sustituye los importes originales del XML.

## Seguridad y privacidad

Manifest V3; no solicita permisos de almacenamiento, notificaciones, cookies, historial, descargas ni acceso a Google APIs. El acceso automático se limita a archivos cuya URL coincide con la extensión XML por HTTPS o file. El XML se transmite internamente al visor a través de un token aleatorio de un solo uso (máximo 30 s) en memoria del service worker, sin añadir datos fiscales a la URL. Si el worker se detiene antes de la transferencia, usa el modo manual. No se conserva el XML tras cerrar o recargar el visor. Las facturas manuales únicamente se procesan en la memoria de la pestaña.

Los valores XML se insertan como texto usando jQuery. Los scripts y bibliotecas son locales. La CSP bloquea conexiones externas desde las páginas de la extensión y no permite scripts remotos ni eventos inline. Esta protección no cambia las solicitudes normales del navegador al navegar a una URL HTTPS.

## Validación de esta entrega

- Pruebas del modelo: 9 casos automatizados, incluidos CFDI 3.2/3.3/4.0, Pagos 1.0/2.0, timbre, complementos, monedas y rechazo de XML inválidos.
- Pruebas simuladas de comunicación de fondo y detección del documento XML.
- Comprobación estática de referencias de Manifest V3, seguridad básica del visor, sintaxis JavaScript y dependencias.
- **Pendiente:** instalación y renderizado en Chrome/Brave real. No estuvo disponible el binario Chromium del entorno donde se creó este paquete. Los XML de pruebas son sintéticos y no representan CFDI válidos fiscalmente.

Prueba manual recomendada: abre el icono de la extensión y carga cada XML de `tests/fixtures`. Comprueba visualización, impresión, QR, conversión de USD a MXN, dos pagos del ejemplo 2.0 y que una descripción con etiquetas HTML aparezca como texto literal. Prueba también la apertura automática de un archivo local y de un CFDI HTTPS, y confirma que un XML que no sea CFDI no abra otra pestaña.

Pruebas del modelo (requiere Node.js y Python 3 con lxml):

```sh
node tests/test-model.js
node tests/test-background.js
node tests/test-content.js
python3 tests/test-static.py
```

## Bibliotecas

- jQuery 4.1.0, versión completa minificada, descargada de https://code.jquery.com/jquery-4.1.0.min.js. Su SHA-256 coincide con la suma SRI publicada en https://releases.jquery.com/jquery/. Se incluye como biblioteca local; no requiere acceso a Internet.
- QRCode para JavaScript, biblioteca original de 4.3.5 con sus avisos de licencia conservados.

Véase `THIRD-PARTY-NOTICES.txt`.
