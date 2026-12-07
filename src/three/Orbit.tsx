import { useEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export type { OrbitControls }

export const UP_AXIS = new Vector3(0, 1, 0)

type OrbitProps = {
  controlsRef: RefObject<OrbitControls | null>
  target: [number, number, number]
  damping: boolean
  azimuth: [number, number]
  polar: [number, number]
  onStart: () => void
  onEnd: () => void
}

/** Drag to turn the view about the lamp: no pan, no zoom, limits in both directions, and a soft stop. */
export function Orbit({ controlsRef, target, damping, azimuth, polar, onStart, onEnd }: OrbitProps) {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const handlers = useRef({ onStart, onEnd })
  handlers.current = { onStart, onEnd }

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.target.set(...target)
    c.enablePan = false
    c.enableZoom = false
    c.enableDamping = damping
    c.dampingFactor = 0.075
    c.rotateSpeed = 0.55
    c.minAzimuthAngle = azimuth[0]
    c.maxAzimuthAngle = azimuth[1]
    c.minPolarAngle = polar[0]
    c.maxPolarAngle = polar[1]
    const change = () => invalidate()
    const start = () => handlers.current.onStart()
    const end = () => handlers.current.onEnd()
    c.addEventListener('change', change)
    c.addEventListener('start', start)
    c.addEventListener('end', end)
    c.update()
    controlsRef.current = c
    return () => {
      c.removeEventListener('change', change)
      c.removeEventListener('start', start)
      c.removeEventListener('end', end)
      c.dispose()
      controlsRef.current = null
    }
  }, [camera, gl, invalidate, target, damping, azimuth, polar, controlsRef])

  // With damping the view keeps gliding after the pointer lets go; each step asks for the next frame until it has stopped.
  useFrame(() => {
    const c = controlsRef.current
    if (c?.enableDamping) c.update()
  }, -1)
  return null
}
