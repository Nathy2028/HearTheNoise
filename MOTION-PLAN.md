# MOTION-PLAN — STATIC landing

Plan de movimiento antes de escribir código. Sale de las skills `emil-design-eng`, `find-animation-opportunities`, `choreograph`, `gestures` y `pick-ui-library`.

La idea que lo ordena todo: **animar poco, y lo que se anima tiene un motivo con nombre** (feedback, consistencia espacial, indicar un estado, evitar un cambio brusco, explicar, o deleite en momentos raros). "Se ve cool" no es un motivo.

---

## 1. Tokens: un solo sistema de movimiento, dos modos

Todo sale de `src/motion/config.ts`. Ningún componente escribe duraciones ni curvas a mano; las lee del modo activo (`MotionContext`). Así el interruptor **With skill / Without skill** cambia la página entera de un golpe.

| Token | With skill | Without skill |
|---|---|---|
| `ease.out` (entrar/salir) | `cubic-bezier(0.23, 1, 0.32, 1)` | `ease-in` |
| `ease.inOut` (moverse en pantalla) | `cubic-bezier(0.77, 0, 0.175, 1)` | `linear` |
| `ease.hover` (color) | `ease` | `linear` |
| `dur.press` | 140 ms | — (sin feedback) |
| `dur.micro` (tooltip, ícono) | 150 ms | 700 ms |
| `dur.ui` (nav, selector, tarjetas) | 220 ms | 800 ms |
| `dur.reveal` (contenido al entrar en pantalla) | 350–500 ms | 900 ms |
| Salidas | entrada × 0.8 | igual que la entrada |
| Escala inicial | 0.95 + opacidad 0 | 0 |
| Stagger | 40–120 ms, no uniforme | 200 ms fijo |
| Propiedades | `transform`, `opacity` (+ `clip-path`, `stroke-dashoffset`) | `width`, `height`, `top`, `padding` |
| Hover | solo `@media (hover: hover) and (pointer: fine)` | siempre (se queda pegado en táctil) |
| `prefers-reduced-motion` | se respeta | se ignora |

El modo "Without skill" es **lo que haría un agente sin criterio**: lento, lineal, todo igual. Se ve peor, pero nada se rompe ni queda inutilizable.

---

## 2. Hero: la entrada coreografiada (`choreograph`)

Se ve una vez por visita (y cada vez que se cambia de modo), así que es un momento de marketing: puede durar algo más que la UI de producto, pero **termina antes de 700 ms**. Todo es clicable desde el primer frame; la coreografía nunca bloquea.

### Timeline (With skill)

| Elemento | Rol | Empieza | Duración | Movimiento | Relación |
|---|---|---|---|---|---|
| Titular gigante | **Lead** | 0 ms | 500 ms | sube desde 40 % de su altura dentro de una máscara + opacidad, `ease.out` | — |
| Estrella ✶ turquesa | Decoración | 80 ms | 300 ms | solo opacidad | Junto con el titular |
| Auriculares 3D | Support (producto) | 120 ms | 550 ms | escala 0.95 → 1 + opacidad, `ease.out` | Se solapa con el titular: llegan mientras el titular se asienta |
| Selector de color | Support | 300 ms | 320 ms | 8 px desde la derecha + opacidad | Se solapa con el 3D |
| Subtítulo + botones | Support (un solo bloque) | 340 ms | 320 ms | 8 px hacia arriba + opacidad | Un solo beat; no se escalonan entre sí |
| "STATIC Audio / 2026" | Decoración | 340 ms | 300 ms | solo opacidad | Junto con el subtítulo |

Fin: ~670 ms. Los saltos se acortan (120 → 180 → 40 ms): se lee como una ola, no como una cola.

**Without skill:** cada elemento entra con 800 ms `ease-in`, `scale(0)` y 200 ms fijos entre uno y otro, en orden del DOM. Total ≈ 1.8 s, con el producto "apareciendo de la nada".

**Cambio de modo:** el hero se vuelve a montar (`key={mode + replayCount}`) para repetir la entrada. Antes de empezar se cancelan las animaciones que estén en curso, así que pulsar `S` dos veces seguidas no apila nada.

### Lo que no se mueve en el hero, y por qué
- **Nav:** es chrome, ya está ahí. Una entrada por contenedor.
- **Borde de papel rasgado:** estructura. Si se moviera, la página parecería inestable.
- **Grano de papel:** textura estática. Un grano animado es ruido que cuesta GPU.
- **Botones dentro del bloque de CTAs:** el bloque es la unidad. Escalonar dos botones es un stagger sin significado.

---

## 3. Auriculares 3D

### Arrastrar para rotar (`gestures`)
- **Fase de seguimiento (dedo abajo):** la rotación es `rotación inicial + delta del puntero × k`, escrita directamente en el objeto 3D. **Sin spring ni easing mientras se arrastra**: el objeto *es* el dedo.
- Eje Y libre. Eje X limitado a ±25°, con **rubber-band** pasado el límite (resistencia que crece, nunca un tope seco).
- `setPointerCapture`: el arrastre sigue aunque el puntero salga del canvas. Se ignoran los dedos extra después del primero.
- `touch-action: pan-y` en el canvas: en móvil el arrastre horizontal rota y el vertical hace scroll. No se secuestra la página.
- **Fase de suelta:** un spring de vuelta a la pose de reposo, **sembrado con la velocidad de la suelta** (un lanzamiento rápido gira más antes de volver). `bounce` 0.2: hubo fuerza, así que un rebote leve es físico.
- **Interrumpible:** si se agarra a mitad de la vuelta, sigue desde donde está, sin saltos.

**Without skill:** la rotación pasa por estado de React en cada `pointermove` (va un frame tarde), salta al inicio del arrastre y, al soltar, vuelve con un tween fijo de 800 ms `ease-in` durante el que **no se puede agarrar**.

### Reposo y mouse
- **Bob:** flotación senoidal, periodo ~6 s, amplitud mínima. Es decoración constante, así que es lineal en el tiempo. Se pausa cuando el hero sale de la pantalla.
- **Parallax con el mouse:** máximo ±6°, suavizado con spring (`useSpring`, mucho damping, para que se sienta pesado y no nervioso). Solo con puntero fino; en táctil no hay hover que seguir.

### Cambio de color
- El material interpola su color en **250 ms** con `ease`. Es un cambio de color, no un movimiento.
- El indicador del selector se desliza con `layoutId`, 220 ms `ease.inOut` (movimiento en pantalla).
- Las miniaturas bajan a 0.95 al presionarlas.

---

## 4. El resto de la página

| # | Dónde | Motivo | Frecuencia | Movimiento (With skill) |
|---|---|---|---|---|
| 1 | **Nav al hacer scroll** | Indicar estado | Una o dos veces por visita | La capa de fondo (`--ink` + blur) aparece con opacidad y el contenido se compacta con `scale`/`translateY`, 220 ms `ease.out`. No se anima `height` ni `padding`. |
| 2 | **Botones** | Feedback | Muchas | `:active` → `scale(0.97)`, 140 ms `ease.out`. Hover de color, 150 ms `ease`, solo con hover real. |
| 3 | **Tooltips** (nombres de color en las miniaturas) | Evitar un cambio brusco | Pocas | Base UI Tooltip: el primero con delay de 400 ms, los siguientes **instantáneos y sin animación** mientras el grupo está "caliente". Entrada de 125 ms, `scale(0.97)` + opacidad, desde el trigger. |
| 4 | **Collage: fotos que se "pegan"** | Deleite (una vez por visita) | Rara | Al entrar en pantalla (`once: true`): cada foto pasa de `scale(1.04)` + opacidad 0 a su inclinación final, como si se presionara contra la pared. 350 ms `ease.out`, delays 0 / 90 / 160 / 210 ms. La cinta va con su foto (carry, no tiene animación propia). |
| 5 | **Garabatos de lápiz** | Explicación/deleite | Rara | `stroke-dashoffset` de largo → 0, 600 ms `ease.inOut`, una sola vez, empezando cuando la última foto se está asentando. |
| 6 | **Tarjetas de specs** | Evitar un cambio brusco | Rara | Una entrada para el grupo: fade + 12 px, 300 ms, stagger 0 / 50 / 90 / 120 ms. Hover `translateY(-4px)` solo con hover real. |
| 7 | **Play ↔ pause** | Indicar estado | Pocas | Crossfade de íconos: escala 0.6 → 1 + opacidad + `blur(2px)` → 0, 150 ms `ease.out`, `AnimatePresence mode="popLayout"`. |
| 8 | **Ecualizador** | Feedback (del sonido real) | Mientras suena | Barras con `scaleY` y `transform-origin: bottom`, alimentadas por un `AnalyserNode` de Web Audio con escritura directa del estilo, sin re-renders. Al pausar caen a reposo con una transición de 200 ms. |
| 9 | **Toast "You're on the list. 🎧"** | Feedback | Una vez | Sonner con sus defaults (400 ms `ease`, la excepción documentada para toasts). Solo se adapta el tema. |
| 10 | **"Turn it up."** | Evitar un cambio brusco | Rara | Fade + 16 px al entrar en pantalla, 450 ms `ease.out`, una vez. |

**Without skill**, en las mismas filas: el nav anima `height` + `padding` en 700 ms lineales; los botones no tienen `:active` y usan `transition: all 600ms`; el hover también funciona en táctil; todos los tooltips tienen delay; las fotos escalan desde 0 en 800 ms lineales con 300 ms fijos entre ellas y **se repiten cada vez que entran en pantalla**; el ecualizador anima `height`.

---

## 5. Rechazados: lo que **no** se anima

- **Grano de papel animado.** Rechazado por *propósito*: es decoración constante que ensucia la lectura y gasta GPU en cada frame.
- **Números de las specs contando desde 0** ("0h → 40h"). Rechazado por *función*: es un dato que la persona quiere leer, y el conteo retrasa la lectura. Por eso tampoco se instala NumberFlow.
- **Parallax con el scroll en la foto del CTA final.** Rechazado por *propósito*: no explica ni orienta nada, y el scroll es la interacción más frecuente de la página.
- **El interruptor cuando se acciona con la tecla `S`.** Rechazado por *frecuencia/teclado*: las acciones de teclado no se animan. Con `S`, el indicador del interruptor salta al instante; con clic, se desliza 200 ms. (Lo que sí se anima con `S` es la repetición del hero, porque esa es la demostración.)
- **Stagger de los links del nav y de los botones del hero.** Rechazado por *coreografía*: una entrada por contenedor, y el orden de dos botones no significa nada.

---

## 6. Accesibilidad y reduced motion (en modo With skill)

`prefers-reduced-motion: reduce` significa **menos y más suave, no cero**:
- La entrada del hero colapsa: todo junto, solo opacidad, 200 ms, sin desplazamientos.
- Sin bob y sin parallax. El 3D queda quieto **pero se puede rotar**: arrastrar es manipulación directa y la produce la persona. Al soltar vuelve sin rebote.
- Collage y specs: solo opacidad. Los garabatos aparecen ya dibujados.
- El ecualizador baja la amplitud a la mitad.
- Foco visible en todo, `aria-pressed` en el interruptor y en las miniaturas de color, botones reales y `alt` descriptivos.

---

## 7. Rendimiento (`animation-performance`)

- Solo `transform` y `opacity` (más `clip-path` y `stroke-dashoffset` en los casos indicados).
- Canvas con `dpr={[1, 2]}`. El render loop se detiene cuando el hero no está a la vista (o con reduced motion) y se reactiva con el arrastre o el cambio de color.
- Arrastre, parallax y ecualizador escriben con motion values o directamente en el estilo/objeto: **nunca estado de React por frame** (salvo en el modo Without skill, a propósito).
- Las fotos se convierten a `.webp` sin pérdida, cada una al doble del ancho máximo con que se muestra (ver `PHOTOS` en `scripts/optimize-photos.mjs`), y llevan `width`/`height`, así que no hay saltos de layout al cargarlas.

---

## 8. Librerías (`pick-ui-library`)

| Necesidad | Elección | Nota |
|---|---|---|
| Animación de UI, springs, `layoutId`, enter/exit | `motion` | De la lista |
| Toasts | `sonner` | De la lista |
| Tooltips accesibles con delay compartido | `@base-ui/react` | De la lista |
| Clases condicionales | `clsx` | De la lista |
| Auriculares 3D | `three` + `@react-three/fiber` + `@react-three/drei` | **Fuera de la lista**: la lista solo cubre globos 3D (Cobe), que no sirve para un producto |
| Optimizar fotos | `sharp` (solo dev, script de build) | Fuera de la lista; no llega al navegador |
| Descartados | Tailwind, zustand, NumberFlow, Leva | CSS Modules alcanza; un contexto alcanza; ver rechazados |

---

## 9. Decisiones de estética

Aprobadas:
- **Titular del hero:** `HEAR THE ✶ NOISE`, con la estrella turquesa entre las dos líneas.
- **Fotos:** blanco y negro con halftone (puntos visibles, alto contraste, negros profundos), como un póster fotocopiado. Sin duotono: el turquesa lo pone el papel rasgado que va detrás. La trama se genera dentro del `.webp` (`npm run photos`), así que el navegador no aplica filtros.

- **Uso de las fotos** (las descripciones de `04` y `05` del handout estaban intercambiadas):
  - Collage: `04` (bailarines, foto principal), `03` (dos guitarristas, tira vertical), `01` (fan en el sofá) y `02` (guitarrista con los brazos abiertos, pequeña).
  - `05` (detalle de ropa): copia grande pegada con cinta junto a "Loud on paper" (specs).
  - `06` (doble exposición): copia grande pegada con cinta junto a "Turn it up." (CTA final).
  - Las dos usan la misma entrada que el collage ("se pegan" una vez, desde escala 1.04) y esperan a que la imagen esté decodificada.

Tomadas por mí (aprobadas):

- **Display:** *Instrument Serif* en mayúsculas. Es la más condensada de las tres opciones y aguanta tamaño póster sin perder carácter.
- **Mano:** *Rock Salt*. Parece lápiz; *Permanent Marker* parece rotulador.
- **Texto:** *Space Grotesk*.
- **Audio del reproductor:** un loop corto sintetizado con Web Audio (bajo + hi-hat), a volumen bajo y solo al pulsar play.
