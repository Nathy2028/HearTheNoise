# STATIC — Hear the Noise

Landing page de **STATIC**, una marca **ficticia** de auriculares con estética punk/grunge de conciertos. Es la demo en vivo de una presentación universitaria sobre las [agent skills de Emil Kowalski](https://github.com/emilkowalski/skills): la misma página se puede ver con las animaciones hechas siguiendo sus reglas y con las que haría un agente sin criterio.

## Cómo verla

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

> En Windows, si PowerShell dice que "running scripts is disabled", usa `npm.cmd run dev`.

Para probarla en un móvil de la misma wifi: `npm run dev:phone` y abre la dirección `Network:` que aparece en la terminal.

## La demo

- **Interruptor abajo al centro, o tecla `S`:** cambia entre **With skill** y **Without skill**. Toda la página cambia de sistema de movimiento y la entrada del hero se repite.
- **Auriculares 3D:** se pueden arrastrar para rotarlos; los círculos cambian el color (Teal, Midnight, Bone).
- **Listen:** reproduce un loop sintetizado en el navegador; el ecualizador responde al sonido real.
- **Datos extremos (solo en desarrollo):** `?data=worst`, `?data=empty` o `?data=one` muestran la página con contenido de prueba y un interruptor para cambiarlo.

## Documentos

| Archivo | Qué es |
| --- | --- |
| [MOTION-PLAN.md](MOTION-PLAN.md) | Plan de movimiento: qué se anima, qué no y por qué |
| [REVIEW.md](REVIEW.md) | Revisión con `review-animations` (antes y después), más `break-ui` y `mobile-native` |

Las decisiones que vienen de una skill están comentadas en el código con `// emil:` (y `review-animations:`, `break-ui:`, `mobile-native:`).

## Stack

React + Vite + TypeScript · `three` / `@react-three/fiber` / `@react-three/drei` para el 3D (modelo procedural) · `motion` · `sonner` · `@base-ui/react` · CSS Modules · fuentes locales con `@fontsource`.

## Skills

Las skills no están en el repositorio: son de su autor. Para instalarlas en tu copia, ejecuta:

```bash
npx skills@latest add emilkowalski/skills
```

`skills-lock.json` registra las versiones usadas.

## Fotos

Las fotos originales están en `photos/` (la 04 sale de `SDADS.jpg`, porque `04.jpg` es una copia de `05.jpg`). Para regenerar las versiones en blanco y negro con halftone (`public/photos/*.webp`), ejecuta:

```bash
npm run photos
```

---

© STATIC Audio — a fictional brand for a class demo.
