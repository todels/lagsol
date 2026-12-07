import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, CubeCamera, HalfFloatType, SRGBColorSpace, WebGLCubeRenderTarget, type Object3D } from 'three'
import { useStageLight } from './bake'
import { DUSK } from './dusk'
import { CEILING_Y } from './shapes/index.ts'

/**
 * Reflections. The room is captured into a cube map from where the lamp stands, with the lamp itself
 * out of the picture, each time the light changes. Brass, glass and lacquer then reflect the actual
 * room: the window with its bars, the wall the lamp lights, the bench under it.
 */
export function Reflections({ probe }: { probe: [number, number, number] }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  const { lamps, stale } = useStageLight()
  const rig = useMemo(() => {
    const target = new WebGLCubeRenderTarget(128, { type: HalfFloatType })
    const camera = new CubeCamera(0.05, 30, target)
    // Layer 1 holds what only the reflections see: the window and the far walls.
    camera.layers.enable(1)
    return { target, camera }
  }, [])
  const run = useRef({ last: 0, owed: true })

  useEffect(() => {
    scene.environment = rig.target.texture
    return () => {
      scene.environment = null
      rig.target.dispose()
    }
  }, [scene, rig])

  const capture = () => {
    const hidden: Object3D[] = []
    lamps.forEach((lamp) => {
      if (lamp.visible) {
        lamp.visible = false
        hidden.push(lamp)
      }
    })
    rig.camera.position.set(...probe)
    rig.camera.update(gl, scene)
    hidden.forEach((lamp) => (lamp.visible = true))
    rig.target.texture.needsPMREMUpdate = true
  }

  useFrame(() => {
    const r = run.current
    if (stale.current) {
      // While a lamp is fading or the hero is being scrolled, a few captures a second are enough.
      const now = performance.now()
      if (now - r.last > 220) {
        capture()
        r.last = now
      }
      r.owed = true
      stale.current = false
      invalidate()
    } else if (r.owed) {
      capture()
      r.owed = false
      r.last = performance.now()
    }
  })

  const pane = DUSK
  const dim = useMemo(() => DUSK.clone().multiplyScalar(0.02), [])
  // The lit rest of the home behind the camera, as a photographer's soft card: it is what gives lacquer and brass their sheen.
  const card = useMemo(() => new Color().setRGB(1, 0.93, 0.84, SRGBColorSpace).multiplyScalar(0.6), [])
  const x = 4.5
  return (
    <group>
      {/* Four panes of dusk sky in the left wall. */}
      {[
        [1.27, 0.97],
        [1.27, 2.03],
        [1.93, 0.97],
        [1.93, 2.03],
      ].map(([y, z]) => (
        <mesh key={`${y}${z}`} layers={1} position={[-x + 0.02, y, z]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[0.92, 0.56]} />
          <meshBasicMaterial color={pane} toneMapped={false} />
        </mesh>
      ))}
      <mesh layers={1} position={[-x, CEILING_Y / 2, 1.9]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[6.2, CEILING_Y]} />
        <meshBasicMaterial color={dim} toneMapped={false} />
      </mesh>
      <mesh layers={1} position={[x, CEILING_Y / 2, 1.9]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[6.2, CEILING_Y]} />
        <meshBasicMaterial color={dim} toneMapped={false} />
      </mesh>
      <mesh layers={1} position={[0.6, 1.5, 4.9]} rotation-y={Math.PI}>
        <planeGeometry args={[3.4, 1.7]} />
        <meshBasicMaterial color={card} toneMapped={false} />
      </mesh>
      <mesh layers={1} position={[0, CEILING_Y / 2, 5]} rotation-y={Math.PI}>
        <planeGeometry args={[2 * x, CEILING_Y]} />
        <meshBasicMaterial color={dim} toneMapped={false} />
      </mesh>
    </group>
  )
}
