import { Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { animate, useAnimate, useMotionValue, useSpring, type MotionValue } from 'motion/react'
import type { Group } from 'three'
import clsx from 'clsx'
import { useMotionMode } from '../motion/MotionModeContext'
import { reduceStep, type MotionSystem } from '../motion/config'
import { buildGeometries } from './geometry'
import { GlbHeadphones, ProceduralHeadphones } from './Headphones'
import { applyColours, colourTargets, createMaterials, snapshotColours } from './materials'
import type { Colorway } from './colorways'
import styles from './HeadphonesStage.module.css'

const TAU = Math.PI * 2
/** Resting 3/4 pose: shows one cup face and the depth of the band. */
const REST = { spin: 0.62, tilt: 0.16 }
/** Radians per pixel of drag. */
const DRAG_K = 0.009
const TILT_LIMIT = 0.44
const GLB_URL = '/models/headphones.glb'

/**
 * animation-performance: true when WebGL would run on the CPU (no GPU, blocklisted driver,
 * hardware acceleration turned off). Measured there, one frame of this scene at DPR 2 with
 * MSAA took ~250ms — the 2–4fps the page showed in another browser. `failIfMajorPerformanceCaveat`
 * is the browser's own answer; the renderer string catches the ones that don't report it.
 */
let softwareGL: boolean | undefined
function isSoftwareGL() {
  if (softwareGL !== undefined) return softwareGL
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true })
    if (!gl) return (softwareGL = true)
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    softwareGL = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(renderer)
  } catch {
    softwareGL = true
  }
  return softwareGL
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const wrapAngle = (a: number) => a - TAU * Math.round(a / TAU)

// gestures: rubber-band past the edge instead of a hard stop. Resistance grows with distance.
const RB_C = 0.55
const RB_D = 0.35
function rubberBand(x: number) {
  const over = Math.abs(x) - TILT_LIMIT
  if (over <= 0) return x
  return Math.sign(x) * (TILT_LIMIT + RB_D * (1 - 1 / ((over * RB_C) / RB_D + 1)))
}
function unRubberBand(y: number) {
  const q = (Math.abs(y) - TILT_LIMIT) / RB_D
  if (q <= 0) return y
  return Math.sign(y) * (TILT_LIMIT + (1 / (1 - Math.min(q, 0.99)) - 1) * (RB_D / RB_C))
}

interface SceneProps {
  colorway: Colorway
  system: MotionSystem
  spin: MotionValue<number>
  tilt: MotionValue<number>
  parX: MotionValue<number>
  parY: MotionValue<number>
  bob: boolean
  /** Software WebGL: every frame costs ~100ms of CPU. */
  lowPower: boolean
  useGlb: boolean
  onFirstFrame: () => void
}

function Scene({ colorway, system, spin, tilt, parX, parY, bob, lowPower, useGlb, onFirstFrame }: SceneProps) {
  const rendered = useRef(false)
  const invalidate = useThree((s) => s.invalidate)
  const geometries = useMemo(() => buildGeometries(), [])
  // Materials are created once from the first colourway; later changes crossfade in place.
  const [materials] = useState(() => createMaterials(colorway))
  const bobRef = useRef<Group>(null)
  const parRef = useRef<Group>(null)
  const tiltRef = useRef<Group>(null)
  const spinRef = useRef<Group>(null)

  // On-demand frameloop: any motion value change asks for a frame.
  // (While the hero is off screen the loop is 'never', and R3F ignores these requests.)
  useEffect(() => {
    const offs = [spin, tilt, parX, parY].map((v) => v.on('change', () => invalidate()))
    return () => offs.forEach((off) => off())
  }, [spin, tilt, parX, parY, invalidate])

  // Coming back on screen: draw once, in case the colourway changed while it was paused.
  const frameloop = useThree((s) => s.frameloop)
  useEffect(() => {
    invalidate()
  }, [frameloop, invalidate])

  // Colourway crossfade (≈250ms, `ease` — it's a colour change, not movement).
  const firstRun = useRef(true)
  useEffect(() => {
    const to = colourTargets(colorway)
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    const from = snapshotColours(materials)
    // review-animations: on software WebGL the 250ms fade drew in ~5 visible steps (measured).
    // A crossfade that stutters reads as broken; one clean swap doesn't.
    if (lowPower) {
      applyColours(materials, from, to, 1)
      invalidate()
      return
    }
    const controls = animate(0, 1, {
      duration: system.dur.colour,
      ease: system.ease.hover,
      onUpdate: (p) => {
        applyColours(materials, from, to, p)
        invalidate()
      },
    })
    return () => controls.stop()
  }, [colorway, materials, system, lowPower, invalidate])

  useFrame((state) => {
    if (!rendered.current) {
      rendered.current = true
      // This callback runs before the frame is drawn; report on the next tick, once it's on screen.
      requestAnimationFrame(onFirstFrame)
    }
    const t = state.clock.elapsedTime
    if (bobRef.current) {
      // Slow idle float: ~6s period, tiny amplitude. Constant motion → plain sine over time.
      bobRef.current.position.y = bob ? Math.sin((t * TAU) / 6) * 0.045 : 0
      bobRef.current.rotation.z = bob ? Math.sin((t * TAU) / 6 + 0.8) * 0.012 : 0
    }
    parRef.current?.rotation.set(parX.get(), parY.get(), 0)
    if (tiltRef.current) tiltRef.current.rotation.x = REST.tilt + tilt.get()
    if (spinRef.current) spinRef.current.rotation.y = REST.spin + spin.get()
  })

  return (
    <>
      <ambientLight intensity={0.12} />
      <directionalLight position={[3, 4, 5]} intensity={1.4} />
      {/* Teal rim lights from behind: they outline the silhouette against the black page. */}
      <directionalLight position={[-3.5, 2, -4]} intensity={4.5} color="#5fb8a8" />
      <directionalLight position={[3.5, 0.5, -3]} intensity={3} color="#5fb8a8" />

      {/* Procedural studio environment — no HDR download, so the demo works offline. */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 4, 3]} scale={[7, 2.5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} position={[-5, 0.5, 2]} scale={[2, 6, 1]} target={[0, 0, 0]} />
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#5fb8a8"
          position={[5, 1, -3]}
          scale={[1.5, 7, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#b9e3d6"
          position={[-4, -2, -4]}
          scale={[3, 3, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <group ref={bobRef}>
        <group ref={parRef}>
          <group ref={tiltRef}>
            <group ref={spinRef}>
              {useGlb ? (
                <Suspense fallback={<ProceduralHeadphones m={materials} g={geometries} />}>
                  <GlbHeadphones url={GLB_URL} m={materials} />
                </Suspense>
              ) : (
                <ProceduralHeadphones m={materials} g={geometries} />
              )}
            </group>
          </group>
        </group>
      </group>
    </>
  )
}

interface StageProps {
  colorway: Colorway
  className?: string
}

export function HeadphonesStage({ colorway, className }: StageProps) {
  const { system, reduced, replayKey } = useMotionMode()
  const [scope, animateScope] = useAnimate<HTMLDivElement>()
  // Real model if one was dropped in public/models/ (falls back to procedural while it loads).
  const hasGlb = __HAS_GLB__

  // Rotation offsets from the rest pose, driven directly by the pointer.
  const spin = useMotionValue(0)
  const tilt = useMotionValue(0)
  // Idle mouse parallax.
  const parTargetX = useMotionValue(0)
  const parTargetY = useMotionValue(0)
  const springCfg = system.product.parallaxSpring ?? { stiffness: 60, damping: 18, mass: 1 }
  const parSpringX = useSpring(parTargetX, springCfg)
  const parSpringY = useSpring(parTargetY, springCfg)
  // Without skill the parallax is the raw pointer mapping (feels artificial).
  const parX = system.product.parallaxSpring ? parSpringX : parTargetX
  const parY = system.product.parallaxSpring ? parSpringY : parTargetY

  const drag = useRef<{ id: number; x: number; y: number; spin: number; tiltRaw: number } | null>(null)
  const locked = useRef(false)
  const [grabbing, setGrabbing] = useState(false)
  const [inView, setInView] = useState(true)
  const inViewRef = useRef(true)
  // Software WebGL: render only on interaction (no idle float, no parallax), 1× pixels, no MSAA.
  const [lowPower] = useState(isSoftwareGL)
  // Slow GPU: drei's monitor drops to 1× pixels while the frame rate is below the display's.
  const [dpr, setDpr] = useState(1.5)

  // review-animations: never scale in an empty canvas. The entrance waits for the first
  // WebGL frame (shader compile can take a few hundred ms on first load), then starts on
  // its planned beat — or immediately, if that beat has already passed.
  const [firstFrame, setFirstFrame] = useState(false)
  const triggeredAt = useRef(0) // set on mount and on every replay by the effect below
  useEffect(() => {
    triggeredAt.current = performance.now()
  }, [replayKey])

  // Entrance (choreograph: product is the second beat, scales from 0.95 — never 0).
  useEffect(() => {
    const el = scope.current
    if (!el || !firstFrame) return
    const step = reduced ? reduceStep(system.hero.product) : system.hero.product
    const late = (performance.now() - triggeredAt.current) / 1000
    animateScope(
      el,
      { opacity: [step.from.opacity ?? 1, 1], scale: [step.from.scale ?? 1, 1] },
      { delay: Math.max(0, step.delay - late), duration: step.duration, ease: step.ease },
    )
  }, [replayKey, system, reduced, scope, animateScope, firstFrame])

  // Stop the render loop when the hero is off screen. animation-performance: this used to switch
  // to 'demand', but every pointer move still invalidated the canvas through the parallax, so it
  // kept drawing (~4,300 draw calls/s measured while parked on the collage). 'never' really stops it.
  useEffect(() => {
    const el = scope.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => {
      inViewRef.current = entry.isIntersecting
      setInView(entry.isIntersecting)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [scope])

  // Idle parallax: fine pointers only (touch has no hover to follow), off under reduced motion
  // and on software WebGL (each pointer move would cost a full CPU-rendered frame).
  useEffect(() => {
    parTargetX.set(0)
    parTargetY.set(0)
    if (reduced || lowPower || !window.matchMedia('(pointer: fine)').matches) return
    const onMove = (e: PointerEvent) => {
      if (drag.current) return // never fight the drag: rotation must stay 1:1 with the pointer
      if (!inViewRef.current) return // off screen: don't run the springs for a canvas nobody sees
      parTargetY.set((e.clientX / window.innerWidth - 0.5) * 0.2)
      parTargetX.set((e.clientY / window.innerHeight - 0.5) * 0.12)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [reduced, lowPower, parTargetX, parTargetY])

  function absoluteAngles(e: ReactPointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      spin: ((e.clientX - r.left) / r.width - 0.5) * TAU * 0.8,
      tilt: clamp(((e.clientY - r.top) / r.height - 0.5) * 1.2, -TILT_LIMIT, TILT_LIMIT),
    }
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    // emil: ignore extra touch points once a drag has started — switching fingers must not jump.
    if (drag.current) return
    if (locked.current) return // without skill: can't catch it while it returns

    if (system.product.absoluteGrab) {
      // Without skill: the model snaps to wherever you pressed.
      const a = absoluteAngles(e)
      spin.set(a.spin)
      tilt.set(a.tilt)
    } else {
      // gestures: catch it mid-flight — stop the spring and continue from where it is.
      spin.stop()
      tilt.stop()
      // emil: pointer capture keeps the drag alive outside the canvas.
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, spin: spin.get(), tiltRaw: unRubberBand(tilt.get()) }
    setGrabbing(true)
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    if (system.product.absoluteGrab) {
      const a = absoluteAngles(e)
      spin.set(a.spin)
      tilt.set(a.tilt)
      return
    }
    // gestures: track phase is 1:1 — no spring, no easing. The model *is* the pointer.
    spin.set(d.spin + (e.clientX - d.x) * DRAG_K)
    const raw = d.tiltRaw + (e.clientY - d.y) * DRAG_K * 0.6
    tilt.set(system.product.rubberBand ? rubberBand(raw) : clamp(raw, -TILT_LIMIT, TILT_LIMIT))
  }

  function onPointerEnd(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    setGrabbing(false)

    const release = system.product.release
    if (release.kind === 'spring') {
      // gestures: release phase — a spring seeded with the release velocity.
      const vSpin = clamp(spin.getVelocity(), -14, 14)
      const vTilt = clamp(tilt.getVelocity(), -8, 8)
      spin.jump(wrapAngle(spin.get())) // come home the short way; a full turn is invisible
      const spring = reduced
        ? { type: 'spring' as const, duration: 0.45, bounce: 0 } // reduced motion: settle, no bounce
        : { type: 'spring' as const, duration: release.duration, bounce: release.bounce }
      animate(spin, 0, { ...spring, velocity: reduced ? 0 : vSpin })
      animate(tilt, 0, { ...spring, velocity: reduced ? 0 : vTilt })
    } else {
      locked.current = release.blocksInput
      Promise.all([
        animate(spin, 0, { duration: release.duration, ease: release.ease }),
        animate(tilt, 0, { duration: release.duration, ease: release.ease }),
      ]).then(() => {
        locked.current = false
      })
    }
  }

  // The idle float is the only thing that needs a frame every tick; without it the canvas
  // draws only when something changes (drag, release spring, colourway, parallax).
  const bob = !reduced && !lowPower
  const frameloop = !inView ? 'never' : bob ? 'always' : 'demand'

  return (
    <div
      ref={scope}
      className={clsx(styles.stage, grabbing && styles.grabbing, className)}
      style={{ opacity: 0 }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onPointerLeave={system.product.absoluteGrab ? onPointerEnd : undefined}
      role="img"
      aria-label={`STATIC headphones in ${colorway.name}. Drag to rotate.`}
    >
      <Canvas
        // animation-performance: was [1, 2]. At 2× the 1040×792 stage is 3.3M pixels with MSAA;
        // 1.5× is 44% fewer and indistinguishable on this matte, anti-aliased model.
        dpr={[1, lowPower ? 1 : dpr]}
        frameloop={frameloop}
        // R3F re-measures the canvas on every scroll by default (for its pointer raycasting) and
        // redraws each time. The drag uses DOM handlers on the wrapper, so scroll offsets aren't needed.
        resize={{ scroll: false }}
        camera={{ position: [0, 0, 6.5], fov: 30 }}
        gl={{ antialias: !lowPower, alpha: true, powerPreference: 'high-performance' }}
        className={styles.canvas}
      >
        {/* After 3 up/down swings it settles on 1×, so the resolution never keeps flickering. */}
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setDpr(1)}
          onIncline={() => setDpr(1.5)}
          onFallback={() => setDpr(1)}
        />
        <Scene
          colorway={colorway}
          system={system}
          spin={spin}
          tilt={tilt}
          parX={parX}
          parY={parY}
          bob={bob}
          useGlb={hasGlb}
          lowPower={lowPower}
          onFirstFrame={() => setFirstFrame(true)}
        />
      </Canvas>
    </div>
  )
}
