import * as THREE from 'three'

export type Phase = 'idle' | 'search' | 'loading' | 'result'

/** Seconds for the plane to travel the full arc on the globe */
export const FLIGHT_DURATION = 9

/**
 * Convert latitude/longitude (degrees) to a point on a sphere of the given
 * radius. Uses the standard equirectangular-to-sphere mapping so the marker
 * aligns with the texture applied to a Three.js SphereGeometry.
 */
export function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lng + 180) * (Math.PI / 180)
  const x = -radius * Math.sin(phi) * Math.cos(theta)
  const z = radius * Math.sin(phi) * Math.sin(theta)
  const y = radius * Math.cos(phi)
  return new THREE.Vector3(x, y, z)
}
