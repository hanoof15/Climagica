'use client'

import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars, useTexture, Line,useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { latLngToVector3, type Phase, FLIGHT_DURATION } from '@/lib/geo'

const EARTH_RADIUS = 1

type SceneProps = {
  phase: Phase
  target: { lat: number; lng: number } | null
  onEarthClick: () => void
}

function MilkyWaySky() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorldPos = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vWorldPos;
        uniform float uTime;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float starField(vec3 dir, float density, float size) {
          vec2 uv = dir.xy / (dir.z + 1.5);
          vec2 grid = floor(uv * density);
          float h = hash(grid);
          vec2 cell = fract(uv * density) - 0.5;
          float d = length(cell);
          float star = smoothstep(size, 0.0, d) * step(0.992, h);
          return star * (0.6 + 0.4 * sin(h * 40.0 + uTime * 0.3));
        }

        void main() {
          vec3 dir = normalize(vWorldPos);

          // deep space base
          vec3 col = vec3(0.004, 0.006, 0.018);

          // milky way band — diagonal glow across the sky
          float band = abs(dot(dir, normalize(vec3(0.3, 0.15, 0.9))));
          band = pow(1.0 - band, 3.5);
          vec3 milky = mix(
            vec3(0.08, 0.06, 0.22),
            vec3(0.35, 0.32, 0.55),
            smoothstep(0.0, 0.6, band)
          );
          milky += vec3(0.15, 0.12, 0.25) * pow(band, 2.0);
          col += milky * band * 0.85;

          // nebula wisps
          float nebula = sin(dir.x * 8.0 + dir.y * 5.0) * sin(dir.z * 6.0 + 2.0);
          nebula = smoothstep(0.3, 0.9, nebula * 0.5 + 0.5);
          col += vec3(0.04, 0.02, 0.12) * nebula * band;

          // procedural bright stars
          col += vec3(1.0) * starField(dir, 180.0, 0.08) * 0.9;
          col += vec3(0.9, 0.95, 1.0) * starField(dir + 0.1, 120.0, 0.06) * 0.7;
          col += vec3(1.0, 0.85, 0.7) * starField(dir - 0.05, 90.0, 0.05) * 0.5;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  }, [])

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime
  })

  return (
    <mesh scale={180}>
      <sphereGeometry args={[1, 32, 32]} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}

function StarField() {
  return (
    <>
      <Stars radius={250} depth={120} count={14000} factor={5.5} saturation={0.15} fade speed={0.3} />
      <Stars radius={120} depth={60} count={8000} factor={3.5} saturation={0.08} fade speed={0.5} />
      <Stars radius={60} depth={30} count={3000} factor={2} saturation={0} fade speed={0.8} />
    </>
  )
}

function Atmosphere() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color('#1e40af') },
        uGlow: { value: new THREE.Color('#38bdf8') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vPos = mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vPos;
        uniform vec3 uColor;
        uniform vec3 uGlow;
        void main() {
          vec3 viewDir = normalize(-vPos);
          float intensity = pow(0.58 - dot(vNormal, viewDir), 3.5);
          intensity = clamp(intensity, 0.0, 1.0);
          vec3 col = mix(uColor, uGlow, intensity);
          gl_FragColor = vec4(col, intensity * 1.1);
        }
      `,
    })
  }, [])

  return (
    <mesh scale={1.06}>
      <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}

function createEarthMaterial(dayMap: THREE.Texture, nightMap: THREE.Texture) {
  nightMap.colorSpace = THREE.SRGBColorSpace
  dayMap.colorSpace = THREE.SRGBColorSpace

  return new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uSunDirection: { value: new THREE.Vector3(0.8, 0.15, 0.55).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDayMap;
      uniform sampler2D uNightMap;
      uniform vec3 uSunDirection;
      varying vec2 vUv;
      varying vec3 vNormalW;

      void main() {
        vec3 dayColor = texture2D(uDayMap, vUv).rgb;
        vec3 nightLights = texture2D(uNightMap, vUv).rgb;

        float NdotL = dot(normalize(vNormalW), uSunDirection);
        float dayMix = smoothstep(-0.12, 0.28, NdotL);

        // night side: boost city lights with warm glow
        vec3 nightSide = nightLights * 3.2;
        nightSide += nightLights * nightLights * 2.0;
        nightSide += vec3(0.015, 0.02, 0.04);

        // day side: slightly dimmed for space-view realism
        vec3 daySide = dayColor * (0.25 + 0.75 * max(NdotL, 0.0));

        // twilight band
        float twilight = smoothstep(-0.05, 0.15, NdotL) * (1.0 - smoothstep(0.15, 0.35, NdotL));
        vec3 twilightColor = mix(nightSide, daySide, 0.4) + vec3(0.08, 0.04, 0.02) * twilight;

        vec3 color = mix(nightSide, daySide, dayMix);
        color = mix(color, twilightColor, twilight * 0.6);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  })
}

function Marker({ position, visible }: { position: THREE.Vector3; visible: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null)
  const scale = useRef(0)

  useFrame((_, delta) => {
    const target = visible ? 1 : 0
    scale.current = THREE.MathUtils.damp(scale.current, target, 6, delta)
    if (ringRef.current) {
      const t = performance.now() * 0.003
      const pulse = 1 + Math.sin(t) * 0.15
      ringRef.current.scale.setScalar(scale.current * pulse)
    }
  })

  const up = position.clone().normalize()
  const quaternion = useMemo(() => {
    const q = new THREE.Quaternion()
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up)
    return q
  }, [up.x, up.y, up.z])

  return (
    <group position={position} quaternion={quaternion}>
      <mesh>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial color="#67e8f9" toneMapped={false} />
      </mesh>
      <pointLight color="#22d3ee" intensity={0.8} distance={0.3} decay={2} />
      <mesh ref={ringRef}>
        <ringGeometry args={[0.035, 0.055, 32]} />
        <meshBasicMaterial
          color="#67e8f9"
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}
function PlaneModel() {
  const { scene } = useGLTF('/models/plane.glb')

  return (
    <primitive
      object={scene.clone()}
      scale={0.3}
      rotation={[0, 0, 0]}
    />
  )
}
function FlightPath({
  target,
  active,
}: {
  target: { lat: number; lng: number }
  active: boolean
}) {
  const planeRef = useRef<THREE.Group>(null)
  const progress = useRef(0)

  const { points, curve } = useMemo(() => {
    // Exact destination on the Earth's surface
    const end = latLngToVector3(
      target.lat,
      target.lng,
      EARTH_RADIUS + 0.015
    )

    // Starting point for the flight
    const start = latLngToVector3(
      target.lat + 18,
      target.lng - 42,
      EARTH_RADIUS + 0.08
    )

    // High points create the cinematic flight arc
    const lift = 2.1

    const p1 = start
      .clone()
      .normalize()
      .multiplyScalar(EARTH_RADIUS * lift)

    const p2 = end
      .clone()
      .normalize()
      .multiplyScalar(EARTH_RADIUS * lift)

    const c = new THREE.CatmullRomCurve3([
      start,
      p1,
      p2,
      end,
    ])

    return {
      points: c.getPoints(200),
      curve: c,
    }
  }, [target.lat, target.lng])

  useEffect(() => {
    if (active) {
      progress.current = 0
    }
  }, [active, target.lat, target.lng])

  useFrame((_, delta) => {
    if (!planeRef.current) return

    // Keep progressing while flight is active
    if (active) {
      progress.current = Math.min(
        1,
        progress.current + delta / FLIGHT_DURATION
      )
    }

    // Once the flight finishes, KEEP the plane at the destination
    const t = Math.min(1, progress.current)

    const p = curve.getPointAt(t)

    planeRef.current.position.copy(p)

    // Orient the airplane along the flight direction
    const tangent = curve.getTangentAt(Math.min(0.999, t))

    planeRef.current.lookAt(
      p.clone().add(tangent)
    )

    // Smoothly appear at the beginning
    const fadeIn = Math.min(
      1,
      progress.current * 8
    )

    // IMPORTANT:
    // No fade-out at the destination.
    planeRef.current.scale.setScalar(fadeIn)
  })

  const trailProgress = Math.min(
    1,
    progress.current
  )

  return (
    <group>
      {/* Full flight route */}
      <Line
        points={points}
        color="#7dd3fc"
        lineWidth={2.5}
        transparent
        opacity={0.85}
        toneMapped={false}
      />

      {/* Glowing route behind the airplane */}
      {trailProgress > 0.02 && (
        <Line
          points={points.slice(
            0,
            Math.floor(
              trailProgress * points.length
            )
          )}
          color="#e0f2fe"
          lineWidth={7}
          transparent
          opacity={0.95}
          toneMapped={false}
        />
      )}

      {/* REAL 3D AIRPLANE */}
      <group ref={planeRef}>
        <PlaneModel />
      </group>
    </group>
  )
}
function PlaceholderGlobe() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.06
  })
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
      <meshStandardMaterial
        color="#0a1628"
        roughness={0.8}
        metalness={0.1}
        emissive="#1a3a5c"
        emissiveIntensity={0.6}
      />
    </mesh>
  )
}

function Earth({ phase, target, onEarthClick }: SceneProps) {
  const groupRef = useRef<THREE.Group>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)
  const [dayMap, nightMap, cloudMap] = useTexture([
    '/textures/earth-day.png',
    '/textures/earth-night.jpg',
    '/textures/earth-clouds.png',
  ])

  const earthMaterial = useMemo(
    () => createEarthMaterial(dayMap, nightMap),
    [dayMap, nightMap],
  )

  const markerPos = useMemo(
    () => (target ? latLngToVector3(target.lat, target.lng, EARTH_RADIUS + 0.001) : null),
    [target],
  )

  const focusToTarget = phase === 'loading' || phase === 'result'

  useFrame((_, delta) => {
    if (!groupRef.current) return
    if (focusToTarget && markerPos) {
      // Rotate the globe so the searched destination faces the camera.
      const targetY = -Math.atan2(markerPos.x, markerPos.z)
    
      const horizontalDistance = Math.sqrt(
        markerPos.x * markerPos.x +
        markerPos.z * markerPos.z
      )
    
      const targetX = Math.atan2(
        markerPos.y,
        horizontalDistance
      )
    
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        targetY,
        3,
        delta,
      )
    
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        targetX,
        3,
        delta,
      )
    
    } else {
      groupRef.current.rotation.y += delta * 0.06
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        0,
        3,
        delta,
      )
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.015
    }
  })

  return (
    <group ref={groupRef}>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          onEarthClick()
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'default')}
      >
        <sphereGeometry args={[EARTH_RADIUS, 96, 96]} />
        <primitive object={earthMaterial} attach="material" />
      </mesh>

      <mesh ref={cloudsRef} scale={1.012}>
        <sphereGeometry args={[EARTH_RADIUS, 96, 96]} />
        <meshStandardMaterial
          map={cloudMap}
          alphaMap={cloudMap}
          transparent
          opacity={0.35}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {markerPos && <Marker position={markerPos} visible={focusToTarget} />}
      {target && focusToTarget && <FlightPath target={target} active={phase === 'loading'} />}
    </group>
  )
}

function CameraRig({ phase }: { phase: Phase }) {
  const { camera } = useThree()
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0))
  useFrame((_, delta) => {
    let z = 4.4
    let y = 0.25
    let lookY = 0.55
    if (phase === 'search') {
      z = 3.9
      y = 0.15
      lookY = 0.35
    } else if (phase === 'loading') {
      z = 3.4
      y = 0.1
      lookY = 0.1
    } else if (phase === 'result') {
      z = 3.6
      y = 0.15
      lookY = 0.05
    }
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 2.5, delta)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, y, 2.5, delta)
    lookTarget.current.y = THREE.MathUtils.damp(lookTarget.current.y, lookY, 2.5, delta)
    camera.lookAt(lookTarget.current)
  })
  return null
}

export default function EarthScene({ phase, target, onEarthClick }: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 3.5], fov: 45 }}
      gl={{ antialias: true, alpha: false }}
      dpr={[1, 2]}
      style={{ background: '#020208' }}
    >
      <color attach="background" args={['#020208']} />

      <ambientLight intensity={0.12} color="#1e293b" />
      <directionalLight position={[5, 2, 4]} intensity={1.4} color="#cbd5e1" />
      <directionalLight position={[-4, -1, -3]} intensity={0.25} color="#38bdf8" />
      <pointLight position={[0, 0, 6]} intensity={0.15} color="#6366f1" />

      <MilkyWaySky />
      <StarField />

      <Suspense fallback={<PlaceholderGlobe />}>
        <Earth phase={phase} target={target} onEarthClick={onEarthClick} />
      </Suspense>
      <Atmosphere />
      <CameraRig phase={phase} />
    </Canvas>
  )
}