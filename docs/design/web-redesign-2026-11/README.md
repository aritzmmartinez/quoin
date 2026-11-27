# Rediseño de la web de Quoin (noviembre de 2026)

Diseño de referencia hecho en Claude Design. Cada `*.dc.html` es una pantalla o un modal; `Sidebar.dc.html` es el menú lateral (componente importado por las páginas). Las cifras y los nombres son inventados.

Principios:
- monocromo con los tokens de `app/app.css`; verde y rojo solo como señal;
- sin cajas: secciones abiertas con una línea fina encima y espacio entre bloques;
- todo en píldora (botones, segmentados, campos); diálogos con radio de 28 px;
- iconos de Hugeicons (trazo redondeado de 1,5), los mismos que quoin-mobile;
- marcas de activo con la lógica de `instrumentMark` del móvil;
- contraste WCAG AA: texto ≥ 4,5:1 y elementos de gráfico ≥ 3:1 (en claro se suben verde, rojo y grises).

Pantallas: Main (Resumen), MainClaro, ResumenVacio, Cartera, Instrumento, Asignacion, AsignacionRebalanceo, AsignacionDivisa, AsignacionSolapamiento, Movimientos, Realizado, Objetivo, Proyeccion, Instrumentos, CosteOportunidad, CosteTer, Ajustes.
Modales y paneles: ImportarFichero, ImportarSimbolos, ImportarPrecios, ImportarResumen, ImportarComposicion, VincularMovil, Glosario, ObjetivoNuevaVersion, Explicacion, Umbral, Confirmacion.
