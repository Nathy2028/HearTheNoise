# REVIEW — `review-animations` sobre STATIC

Revisión estricta de todo el movimiento de la landing con la skill `review-animations` de Emil Kowalski. La skill parte de **marcar por defecto: la aprobación hay que ganársela**. Mide cada animación contra 10 estándares: motivo, frecuencia, easing, menos de 300 ms, origen, interrumpibilidad, solo GPU, accesibilidad, asimetría y cohesión.

Se revisó el modo **With skill**, que es el que se entrega. El modo **Without skill** es malo a propósito y se revisa aparte al final, como el "antes" de la comparación.

---

## Parte 1 — Hallazgos y correcciones

La revisión encontró 6 problemas reales en el modo With skill. Todos están corregidos y verificados con capturas en el navegador.

| Antes | Después | Por qué |
| --- | --- | --- |
| Anillo del selector de color con `layoutId` de Motion | Un solo anillo movido con `transform` y una transición CSS de 220 ms `ease-in-out` ([ColorPicker.tsx:36](src/components/Hero/ColorPicker.tsx#L36)) | Las animaciones de layout de Motion corren en el hilo principal, y el 3D lo tiene ocupado en cada frame. `transform` corre en el compositor y no pierde frames |
| Indicador del interruptor con `layoutId` | Copia "activa" de las opciones recortada con `clip-path: inset(...)` y transición de 200 ms ([ModeSwitch.tsx:71](src/components/ModeSwitch/ModeSwitch.tsx#L71)) | Mismo problema de hilo principal. Además, la técnica de recorte de Emil cambia el color del texto en el mismo movimiento, sin dos animaciones de color que sincronizar |
| Las fotos del collage se "pegaban" al entrar en pantalla aunque la imagen no hubiera cargado | Cada foto espera a `load` + `decode()`, y los garabatos esperan a todas las fotos ([Collage.tsx:52](src/components/Collage/Collage.tsx#L52), [Collage.tsx:84](src/components/Collage/Collage.tsx#L84)) | Con `loading="lazy"` y una red lenta se veía un marco vacío entrar y la foto aparecer de golpe después: justo el cambio brusco que la animación debía evitar |
| La entrada de los auriculares empezaba a los 120 ms aunque WebGL aún no hubiera dibujado nada | La entrada espera al primer frame renderizado. Si llega tarde, el retraso se acorta para no descuadrar la coreografía ([HeadphonesStage.tsx:187](src/three/HeadphonesStage.tsx#L187), [HeadphonesStage.tsx:202](src/three/HeadphonesStage.tsx#L202)) | En la primera carga, compilar los shaders puede tardar cientos de ms. La escala 0.95 → 1 se hacía sobre un canvas vacío y luego el modelo aparecía de golpe |
| Grano de papel con `mix-blend-mode: overlay` sobre toda la pantalla | Opacidad simple al 4,5 %, sin modo de mezcla ([index.css:63](src/index.css#L63)) | Una capa fija mezclada sobre un canvas que se redibuja cada frame obliga a recalcular la mezcla en cada frame, en toda la pantalla |
| `backdrop-filter: blur(14px)` del nav siempre activo, con la capa invisible | El blur solo existe en el estado compacto ([Nav.module.css:42](src/components/Nav/Nav.module.css#L42)) | Una capa con `opacity: 0` y `backdrop-filter` sigue desenfocando el 3D que tiene debajo en cada frame |

Además, al probar la demo apareció un problema de presentación:

| Antes | Después | Por qué |
| --- | --- | --- |
| Clic en el interruptor y después tecla `S`: aparecía el anillo de foco en el botón ya inactivo | El clic con mouse no deja el foco en el botón; con Tab sigue siendo accesible ([ModeSwitch.tsx:60](src/components/ModeSwitch/ModeSwitch.tsx#L60)) | El navegador activa `:focus-visible` al pulsar una tecla, y parecía que había dos opciones activas a la vez |

---

## Parte 2 — Veredicto

### 1. Regresiones que rompen la sensación
Ninguna después de las correcciones. No hay `ease-in`, no hay `scale(0)` y ninguna acción de teclado anima el interruptor: con `S` salta sin animación. Lo único que se anima con `S` es la repetición del hero, porque esa repetición *es* la demostración.

### 2. Simplificaciones
Ninguna animación sobra. El plan ya había rechazado cinco: el grano animado, el conteo de números de las specs, el parallax con el scroll, la animación del interruptor con teclado y el stagger del nav.

### 3. Rendimiento
Cuatro hallazgos corregidos (filas 1, 2, 5 y 6). Lo que queda es correcto:
- El arrastre, el parallax y el ecualizador escriben directamente en el objeto o el estilo, nunca en el estado de React por frame.
- El render 3D se pausa fuera de pantalla.
- Se usa `motion` 14.14, así que los atajos `x`/`y`/`scale` van por GPU.

### 4. Interrumpibilidad y tiempos
- El arrastre del 3D usa springs sembrados con la velocidad de la suelta y se puede agarrar a mitad de camino.
- Los botones y tooltips usan transiciones CSS, no keyframes.
- Las salidas son un 20 % más rápidas que las entradas: tooltips 150/120 ms, nav 220/176 ms.

### 5. Origen, física y cohesión
- Los tooltips escalan desde su trigger (`var(--transform-origin)`).
- Nada aparece desde `scale(0)`: los auriculares empiezan en 0.95 y las fotos en 1.04, como si se presionaran contra la pared.
- El cambio de ícono play/pausa usa `blur(2px)` para leerse como una sola forma.
- El color del 3D (250 ms) y el anillo del selector (220 ms) comparten familia de tiempos.

### 6. Accesibilidad
- Con `prefers-reduced-motion`: entrada del hero solo con opacidad, sin flotación ni parallax, fotos con fundido simple, garabatos ya dibujados y ecualizador a media amplitud.
- El 3D se sigue pudiendo rotar con reduced motion, porque el movimiento lo produce la propia persona.
- Todos los hovers con movimiento están bajo `@media (hover: hover) and (pointer: fine)`.

### Excepciones aceptadas (con motivo)
- **Entradas solo con opacidad** (estrella, etiqueta "STATIC Audio / 2026", notas a mano): son decoración, y `choreograph` pide que la decoración solo aparezca, sin desplazarse.
- **Duraciones de más de 300 ms** (titular 500 ms, auriculares 550 ms, garabatos 600 ms): son momentos de marketing que se ven una vez por visita. La regla de 300 ms es para la UI de uso frecuente.
- **Toast a 400 ms con `ease`**: los defaults de Sonner, la excepción documentada.

**Decisión: Approve ✅**

---

## El "antes": el modo Without skill revisado con los mismos estándares

Esto es lo que la misma revisión bloquearía en el modo Without skill (tecla `S`), que imita lo que hace un agente sin criterio:

| Estándar | Without skill | With skill |
| --- | --- | --- |
| Easing | `ease-in` y `linear` en todo | `cubic-bezier(0.23, 1, 0.32, 1)` para entrar y salir, `cubic-bezier(0.77, 0, 0.175, 1)` para moverse |
| Duraciones | 600–900 ms en todo, incluida la UI | 140 ms al presionar, 150 ms en tooltips, 220 ms en UI |
| Entradas | `scale(0)`: los auriculares "aparecen de la nada" | escala 0.95 + opacidad |
| Coreografía | 200 ms fijos entre elementos, en orden del DOM (≈1,8 s) | Ola no uniforme 0 / 120 / 300 / 340 ms (≈670 ms) |
| Salidas | igual de lentas que las entradas | 20 % más rápidas |
| Botones | sin `:active`, `transition: all 600ms linear` | `scale(0.97)` en 140 ms, propiedades concretas |
| Hover | también en táctil (se queda pegado) | solo con hover real |
| Tooltips | 600 ms de delay en todos, desde `scale(0)` | el primero con delay, los siguientes al instante |
| Arrastre 3D | salta a donde haces clic y no se puede agarrar al volver | sigue al puntero 1:1, rubber-band y spring interrumpible |
| Parallax | mapeo directo del mouse (artificial) | suavizado con spring |
| Rendimiento | anima `height`, `padding`, `top` y `left` | solo `transform`, `opacity` y `clip-path` |
| Scroll | el collage y las specs se repiten cada vez que entran en pantalla | una vez por visita |
| Reduced motion | se ignora | se respeta |

**Decisión para Without skill: Block ❌.** Tiene `ease-in` en la UI, `scale(0)`, duraciones de más de 300 ms sin motivo, propiedades de layout animadas y hover sin restringir.

---

## Anexo A — `break-ui`: datos extremos

La página se diseñó con textos "amables". `break-ui` la alimenta con el peor caso **realista**: lo que un equipo de marketing podría publicar, no texto basura. Ese caso extremo está en [src/content/content.ts](src/content/content.ts), junto con los estados *Empty* y *One*.

Para verlo, abre `http://localhost:5173/?data=worst` con el servidor de desarrollo; abajo aparece un interruptor **Demo data / Worst case / Empty / One**. Sin `?data=` el interruptor no aparece, y nunca llega a producción.

| # | Gravedad | Campo | Valor extremo | Qué pasaba | Arreglo |
| --- | --- | --- | --- | --- | --- |
| 1 | Broken | colores (5) | 2 acabados nuevos tras el lanzamiento | A 320 px el quinto color quedaba cortado y la página se movía de lado | Colores de 2.75rem en móvil, sin bajar del área táctil de 44 px ([ColorPicker.module.css](src/components/Hero/ColorPicker.module.css)) |
| 2 | Broken | valor de una spec | `LDAC · AAC · SBC` | A 320 px se cortaba ("SB…") por `nowrap` | Puede partirse; número y unidad van unidos con espacio duro y el "·" se pega a la palabra anterior ([Specs.tsx](src/components/Specs/Specs.tsx)) |
| 3 | Ugly | titular del hero | `Hear every` / `last scream` | El selector quedaba encima de "SCREAM" y a 320 px el titular ocupaba 4 líneas | Tamaño calculado según la línea más larga (`--chars`) y columna propia para el selector ([Hero.module.css](src/components/Hero/Hero.module.css)) |
| 4 | Ugly | etiqueta del hero | `STATIC Audio / Spring–Summer 2026 / Limited run` | A 1024 px chocaba con los auriculares | Ancho máximo de 24ch, alineada a la derecha y con líneas equilibradas |
| 5 | Ugly | valor de una spec | valor largo | Ensanchaba su propia columna y las tarjetas quedaban de anchos distintos | Columnas con `minmax(0, 1fr)` |
| 6 | Ugly | título de la pista | `Feedback Loop (Live from Night 03, Extended Version)` | 5 líneas a 320 px | Máximo 2 líneas, con el título completo en `title` |
| 7 | Fragile | cinta de la foto 06 | — | Añadía 11 px de scroll lateral a 320 px | `overflow-x: clip` en el CTA |
| 8 | Fragile | listas vacías / un solo color | Empty / One | Lista de specs vacía; selector con una sola opción | Se ocultan; una descripción opcional que falta se omite, sin línea vacía |

**Decisiones tomadas** (`LIMITS` en [content.ts](src/content/content.ts)):
- **Máximo 4 specs.** Es una hoja de "lo más destacado": cuatro llenan una fila en escritorio y quedan 2×2 en tablet, sin tarjetas sueltas. Si hay más, se muestran las 4 primeras y la consola de desarrollo avisa.
- **Titular con un máximo de unos 12 caracteres por línea y subtítulo de unos 90.** Solo avisan en la consola de desarrollo y no recortan el texto, porque el diseño ya aguanta textos más largos.

**Lo que aguantó sin cambios:** 7 enlaces largos en el footer, nombres con diacríticos (Wiśniewska-Kowalczyk), colores nuevos en el 3D, tooltips con nombres largos ("Midnight Graphite Limited Edition") y una descripción de spec ausente.

---

## Anexo B — `mobile-native`: que se sienta nativa en el móvil

| Problema | Arreglo |
| --- | --- |
| Destello gris al tocar | `-webkit-tap-highlight-color: transparent` global; cada control tiene su propio `:active` |
| Toques con retraso (doble toque para zoom) | `touch-action: manipulation` en botones y enlaces |
| Pulsación larga seleccionaba el texto de los botones | `user-select: none` + `-webkit-touch-callout: none` solo en controles; el contenido se sigue pudiendo copiar |
| Muesca y barra de inicio | `viewport-fit=cover`; el nav se separa con `env(safe-area-inset-top)`, los márgenes laterales evitan la muesca en horizontal y el footer reserva la barra de inicio |
| El toast tapaba el interruptor en móvil | `mobileOffset` de Sonner por encima del interruptor y de la zona segura |
| Teclado en Android | `interactive-widget=resizes-content` |
| Barra de estado | `theme-color` y `color-scheme: dark`; la página solo tiene modo oscuro, así que un solo valor coincide siempre con el nav |
| Zoom | **Sigue activado**: no se usa `user-scalable=no` |

Ya estaban bien desde el principio: el hero con `100svh`, todos los hover con movimiento detrás de `(hover: hover) and (pointer: fine)` y el 3D con `touch-action: pan-y` (arrastrar en horizontal rota, en vertical hace scroll).

**Necesita un teléfono real:** la emulación del navegador no reproduce el destello al tocar, el retraso del toque, las zonas seguras ni la sensación del arrastre. Para probarlo, ejecuta `npm run dev:phone` y abre en el móvil la dirección `Network:` que muestra la terminal, con el teléfono en la misma red wifi.
