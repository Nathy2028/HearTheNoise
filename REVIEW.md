# REVIEW — `review-animations` sobre STATIC

Revisión estricta de todo el movimiento de la landing con la skill `review-animations` de Emil Kowalski. La skill parte de **marcar por defecto: la aprobación hay que ganársela**. Mide cada animación contra 10 estándares: motivo, frecuencia, easing, menos de 300 ms, origen, interrumpibilidad, solo GPU, accesibilidad, asimetría y cohesión.

Se revisó el modo **With skill**, que es el que se entrega. El modo **Without skill** es malo a propósito y se revisa aparte al final, como el "antes" de la comparación.

Hubo dos pasadas. La **segunda** (5 de diciembre de 2026) va primero: se hizo después de revisar la página publicada, donde otro navegador iba a 2–3 fps y se congelaba en el collage. La primera pasada empieza en la Parte 1.

---

## Segunda pasada — rendimiento medido (`animation-performance` + `review-animations`)

### Cómo se midió

- **Qué se midió:** build de producción (`vite build` + `vite preview`) en Edge 158, controlado por Playwright, a 1440×900 y DPR 2.
- **Cómo:** un contador de `requestAnimationFrame` da los fps, y un contador de llamadas `drawElements` de WebGL muestra si el canvas 3D está dibujando.
- **Tres fases de 3 s:**
  1. hero con el mouse en movimiento;
  2. scroll continuo con la rueda;
  3. parado en el collage con el mouse en movimiento.
- **Dos configuraciones:**
  - **GPU:** Intel UHD integrada.
  - **Sin GPU:** `--disable-gpu`, con WebGL por software (SwiftShader). Simula un navegador sin aceleración por hardware y reproduce el problema reportado: 3–4 fps y frames de más de 1 s en el collage.
- **Techo:** el monitor es de 144 Hz, así que 144 fps es el máximo posible.

Lo que falta: una grabación en un teléfono real de gama media. Esta medición es de escritorio.

### Diagnóstico: qué cuesta cada cosa

Antes de cambiar código, se apagó cada efecto por separado en el modo sin GPU:

| Qué se apagó | Hero | Scroll | Collage |
| --- | --- | --- | --- |
| Nada (estado publicado) | 4,3 fps | 4,0 fps | 3,3 fps, frames de 1,2 s |
| **Solo el canvas 3D** | **143 fps** | **69 fps** | **143 fps** |
| Solo el grano de papel | 4,4 fps | 4,3 fps | 3,7 fps |
| Solo los `backdrop-filter` (nav e interruptor) | 4,1 fps | 4,3 fps | 3,7 fps |
| Solo las sombras de las fotos | 4,2 fps | 4,2 fps | 3,5 fps |

**Todo el costo viene del 3D.** El grano, los blur y el halftone no se recalculan al hacer scroll:
- El grano es una imagen fija con opacidad simple.
- El halftone viene ya hecho dentro del `.webp`.
- El blur solo existe en el nav compacto y en el interruptor.

Las causas concretas:

1. **El canvas no se detenía fuera de pantalla.** Al salir el hero pasaba a `frameloop="demand"`, pero el parallax llamaba a `invalidate()` con cada movimiento del mouse. Resultado: unas 4.300 llamadas de dibujo por segundo parado en el collage, con un canvas que nadie veía.
2. **Cada frame era caro.** A DPR 2, el escenario de 1040×792 son 3,3 millones de píxeles con MSAA. Sin GPU, eso es unos 250 ms por frame.
3. **R3F vuelve a medir el canvas en cada scroll** (`resize.scroll`, que trae activado por defecto para sus eventos de puntero) y redibuja cada vez.
4. **Las fotos pesaban el doble de lo necesario.** Ejemplo: la 03 medía 1179×2270 px y se muestra a ~250 px de ancho. No causaba la caída de fps, pero sí descarga y decodificación de sobra.

### Parte 1 — Hallazgos y correcciones

| Antes | Después | Por qué |
| --- | --- | --- |
| Fuera de pantalla: `frameloop="demand"`, y el parallax lo invalidaba con cada `pointermove` | `frameloop="never"` cuando el hero no se ve ([HeadphonesStage.tsx:356](src/three/HeadphonesStage.tsx#L356)): R3F ignora cualquier `invalidate()`. Además, el parallax no actualiza sus springs fuera de pantalla ([HeadphonesStage.tsx:272](src/three/HeadphonesStage.tsx#L272)) | `demand` no es lo mismo que "pausado". Parado en el collage, el canvas pasó de 4.300 llamadas de dibujo por segundo a **0** |
| `dpr={[1, 2]}` | `dpr={[1, 1.5]}`, y el `PerformanceMonitor` de drei baja a 1× si el frame rate cae; después de 3 cambios de ida y vuelta se queda en 1× ([HeadphonesStage.tsx:375](src/three/HeadphonesStage.tsx#L375), [HeadphonesStage.tsx:385](src/three/HeadphonesStage.tsx#L385)) | 44 % menos píxeles por frame. En este modelo mate y con antialias, la diferencia no se ve |
| El mismo render en cualquier equipo, incluso con WebGL por software | Se detecta WebGL por software (`failIfMajorPerformanceCaveat` + nombre del renderer, [HeadphonesStage.tsx:30](src/three/HeadphonesStage.tsx#L30)). En ese caso: 1×, sin MSAA, sin flotación ni parallax, y se dibuja solo al arrastrar o cambiar de color | Sin GPU, cada frame cuesta ~100 ms de CPU. Una flotación constante significa 100 ms bloqueados en cada frame, para siempre |
| Crossfade de color de 250 ms también sin GPU | Cambio instantáneo de un solo paso en ese modo ([HeadphonesStage.tsx:112](src/three/HeadphonesStage.tsx#L112)) | Medido: el fade se veía en ~5 saltos. Un crossfade que tartamudea parece roto; un cambio limpio, no. Es la primera opción de la jerarquía: quitar la animación |
| `resize.scroll` de R3F activado (por defecto) | `resize={{ scroll: false }}` ([HeadphonesStage.tsx:379](src/three/HeadphonesStage.tsx#L379)) | El arrastre usa eventos del DOM en el contenedor, así que R3F no necesita la posición de scroll. Sin GPU, esto quitó un frame de 1 s que aparecía durante el scroll |
| Fotos a 1600 px fijos, WebP con pérdida q82: **1.642 KB** en total (collage: 880 KB) | Cada foto al doble del ancho máximo con que se muestra, en WebP sin pérdida ([optimize-photos.mjs:25](scripts/optimize-photos.mjs#L25)): **885 KB** (−46 %); collage: **381 KB** (−57 %) | El halftone es casi binario, así que sin pérdida pesa menos que q82 y no deja halos alrededor de los puntos. La trama se genera al tamaño final, así que el aspecto no cambia. Se mantienen las proporciones y no hay saltos de layout |

Al regenerar las fotos apareció un problema de origen: `photos/04.jpg` es una copia exacta (byte a byte) de `05.jpg`. El original de los bailarines es `photos/SDADS.jpg`: regenerado con el script anterior, da una diferencia de píxeles de 0,00 frente al `04.webp` publicado. Ahora el script lo usa explícitamente.

### Resultado medido

fps promedio; entre paréntesis, el frame más lento.

| | Hero | Scroll | Collage | Dibujo del canvas en el collage |
| --- | --- | --- | --- | --- |
| **Sin GPU, antes** | 4,1–4,3 (257 ms) | 4,0–4,1 (271 ms) | 3,3–3,4 (**1.208 ms**) | 102–106 llamadas/s |
| **Sin GPU, después** | **144** (7 ms) | **80–91** (35 ms) | **144** (7 ms) | **0** |
| GPU, antes | 85–103 (42 ms) | 76–103 (160 ms) | 118–144 (63 ms) | 3.517–4.316 llamadas/s |
| GPU, después | **143–144** (21 ms) | **107–129** (90 ms) | **144** (14 ms) | **0** |

**Límite conocido.** Sin GPU, la página va fluida, pero el modelo 3D se actualiza unas 4–9 veces por segundo mientras se arrastra: cada frame sigue costando ~100 ms de CPU. Para mejorarlo, se podría renderizar a 0,75× en ese modo, a cambio de un modelo más borroso.

### Otras correcciones de la revisión

| Antes | Después |
| --- | --- |
| El link "Tour" del nav apuntaba a `#tour`: en la página no hay gira; el id era del collage | Links a secciones reales y en el orden de la página: Colors (`#top`), Specs (`#specs`), Sound (`#listen`) ([Nav.tsx:8](src/components/Nav/Nav.tsx#L8)). El collage pasó a `id="pit"` |
| La miniatura Midnight (`#171b1f`) casi desaparecía sobre el negro `#070a0a` | Contorno en reposo de 1,5 px, papel al 40 % ([ColorPicker.module.css:35](src/components/Hero/ColorPicker.module.css#L35)): ≈3,8:1 contra el fondo (WCAG pide 3:1 para el borde de un control). Es estático, no se anima |
| Nombre accesible del h1: "Hear theNoise" (las dos líneas son bloques de un grid, y un espacio entre ellos no se renderiza) | `aria-label` con las líneas unidas por un espacio ([Hero.tsx:46](src/components/Hero/Hero.tsx#L46)). Verificado en el árbol de accesibilidad: `heading "Hear the Noise" [level=1]` |

### Parte 2 — Veredicto de la segunda pasada

**Regresiones que rompen la sensación.** Ninguna. Ningún cambio añade movimiento, cambia un easing o toca una acción de teclado.

**Simplificaciones.** Sin GPU se quitan la flotación, el parallax y el crossfade de color. A ese costo por frame, su único efecto era robar tiempo al resto de la página.

**Rendimiento.** Era el problema real, y era uno solo: el canvas. Después de las correcciones, el canvas no dibuja nada fuera de pantalla y la página se mantiene a 144 fps incluso sin GPU. Todo está verificado con medición, no por intuición. Falta una grabación en un teléfono real.

**Interrumpibilidad y tiempos.** No cambian:
- El arrastre sigue 1:1 y se puede agarrar a mitad del regreso.
- El spring de suelta funciona igual en modo `demand`, porque cada cambio de valor pide su frame.
- Al volver al hero, el canvas redibuja una vez, por si el color cambió mientras estaba pausado.

**Accesibilidad.** `prefers-reduced-motion` sigue igual. El h1 ya tiene un nombre correcto, y la miniatura Midnight cumple el contraste de un control.

**Nota sobre la demo.** Estas correcciones de rendimiento valen para los dos modos, With skill y Without skill. Son infraestructura de la página, no parte del sistema de movimiento que se compara.

**Decisión: Approve ✅**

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
- ~~El render 3D se pausa fuera de pantalla.~~ No era cierto: con `frameloop="demand"`, el parallax lo seguía redibujando. Se corrigió en la segunda pasada (arriba).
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
