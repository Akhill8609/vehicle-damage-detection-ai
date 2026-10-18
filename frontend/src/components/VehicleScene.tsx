import React, { useRef, useMemo, Component, ErrorInfo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

const isReducedMotion = () => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/* ── Procedural automotive body shell ── */
function CarBody() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current || isReducedMotion()) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 0.15) * 0.12 - 0.3;
    groupRef.current.rotation.x = Math.sin(t * 0.1) * 0.02 - 0.05;
  });

  return (
    <group ref={groupRef} position={[0, -0.3, 0]}>
      {/* Main body - sleek sedan silhouette */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[3.2, 0.5, 1.4]} />
        <meshStandardMaterial color="#1a2332" metalness={0.9} roughness={0.15} />
      </mesh>

      {/* Cabin / greenhouse */}
      <mesh position={[0.15, 0.78, 0]} castShadow>
        <boxGeometry args={[1.8, 0.45, 1.25]} />
        <meshStandardMaterial color="#0d1520" metalness={0.95} roughness={0.05} transparent opacity={0.85} />
      </mesh>

      {/* Hood slope */}
      <mesh position={[-0.95, 0.52, 0]} rotation={[0, 0, -0.15]} castShadow>
        <boxGeometry args={[1.2, 0.12, 1.3]} />
        <meshStandardMaterial color="#1e2d40" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Trunk slope */}
      <mesh position={[1.1, 0.52, 0]} rotation={[0, 0, 0.12]} castShadow>
        <boxGeometry args={[0.8, 0.1, 1.3]} />
        <meshStandardMaterial color="#1e2d40" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Wheels */}
      {[[-1.0, 0.05, 0.75], [-1.0, 0.05, -0.75], [0.9, 0.05, 0.75], [0.9, 0.05, -0.75]].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.15, 24]} />
          <meshStandardMaterial color="#111111" metalness={0.3} roughness={0.6} />
        </mesh>
      ))}

      {/* Wheel rims */}
      {[[-1.0, 0.05, 0.83], [-1.0, 0.05, -0.83], [0.9, 0.05, 0.83], [0.9, 0.05, -0.83]].map((pos, i) => (
        <mesh key={`rim-${i}`} position={pos as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.03, 12]} />
          <meshStandardMaterial color="#3a4a5e" metalness={0.95} roughness={0.1} />
        </mesh>
      ))}

      {/* Headlights */}
      {[0.62, -0.62].map((z, i) => (
        <mesh key={`hl-${i}`} position={[-1.6, 0.38, z]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#ffffff" emissive="#88bbff" emissiveIntensity={0.5} />
        </mesh>
      ))}

      {/* Taillights */}
      {[0.62, -0.62].map((z, i) => (
        <mesh key={`tl-${i}`} position={[1.55, 0.38, z]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color="#ff2222" emissive="#ff1111" emissiveIntensity={0.4} />
        </mesh>
      ))}

      {/* Diagnostic scanning annotation points */}
      {[
        [-0.5, 0.62, 0.72],
        [0.4, 0.62, 0.72],
        [-1.2, 0.38, 0.72],
        [0.0, 0.98, 0.0],
      ].map((pos, i) => (
        <Float key={`point-${i}`} speed={2} floatIntensity={0.3} rotationIntensity={0}>
          <mesh position={pos as [number, number, number]}>
            <octahedronGeometry args={[0.035, 0]} />
            <meshStandardMaterial color="#2457D6" emissive="#2457D6" emissiveIntensity={1.5} />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

/* ── Ambient grid floor ── */
function GridFloor() {
  const gridRef = useRef<THREE.GridHelper>(null);

  useFrame((state) => {
    if (!gridRef.current) return;
    const t = state.clock.getElapsedTime();
    (gridRef.current.material as THREE.Material).opacity = 0.06 + Math.sin(t * 0.5) * 0.02;
  });

  return (
    <gridHelper
      ref={gridRef}
      args={[20, 40, '#2457D6', '#1a2332']}
      position={[0, -0.18, 0]}
      rotation={[0, 0, 0]}
    />
  );
}

/* ── Floating particles ── */
function Particles() {
  const count = 80;
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 1] = Math.random() * 4 - 0.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = state.clock.getElapsedTime() * 0.01;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.015} color="#2457D6" transparent opacity={0.4} sizeAttenuation />
    </points>
  );
}

/* ── Orb glow for ambiance ── */
function AmbientOrb() {
  return (
    <Float speed={1.5} floatIntensity={0.5}>
      <mesh position={[2.5, 1.5, -2]}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <MeshDistortMaterial
          color="#2457D6"
          transparent
          opacity={0.08}
          distort={0.3}
          speed={2}
        />
      </mesh>
    </Float>
  );
}

/* ── Graceful Fallback if WebGL is unavailable ── */
function AutomotiveDepthFallback() {
  return (
    <div className="absolute inset-0 bg-[#0d1219] flex items-center justify-center overflow-hidden pointer-events-none select-none">
      {/* Background blueprint grid */}
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(rgba(36, 87, 214, 0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(36, 87, 214, 0.4) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      {/* Radial glow */}
      <div className="absolute w-[600px] h-[350px] bg-cobalt-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Automotive silhouette blueprint SVG */}
      <svg
        viewBox="0 0 800 320"
        className="w-full max-w-3xl px-8 opacity-40 drop-shadow-[0_0_25px_rgba(36,87,214,0.4)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Chassis outline */}
        <path
          d="M 60 220 L 140 220 C 150 180 210 180 220 220 L 520 220 C 530 180 590 180 600 220 L 730 220 C 745 220 755 205 750 190 L 720 145 C 710 135 690 130 670 130 L 540 130 L 440 60 C 430 50 410 45 380 45 L 260 45 C 230 45 200 65 170 115 L 90 145 C 70 150 50 170 50 190 Z"
          stroke="#2457D6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Window greenhouse */}
        <path
          d="M 270 55 L 390 55 C 410 55 425 60 435 70 L 525 130 L 265 130 L 200 130 C 220 90 245 55 270 55 Z"
          stroke="#4488ff"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        {/* Wheels */}
        <circle cx="180" cy="220" r="38" stroke="#3a4a5e" strokeWidth="3" />
        <circle cx="180" cy="220" r="22" stroke="#2457D6" strokeWidth="1.5" />
        <circle cx="560" cy="220" r="38" stroke="#3a4a5e" strokeWidth="3" />
        <circle cx="560" cy="220" r="22" stroke="#2457D6" strokeWidth="1.5" />
        {/* Inspection nodes */}
        <circle cx="90" cy="170" r="5" fill="#2457D6" className="animate-ping" />
        <circle cx="90" cy="170" r="4" fill="#60a5fa" />
        <circle cx="340" cy="130" r="4" fill="#60a5fa" />
        <circle cx="680" cy="155" r="4" fill="#60a5fa" />
        <circle cx="480" cy="85" r="4" fill="#60a5fa" />
      </svg>
    </div>
  );
}

class SceneErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn('VehicleScene WebGL fallback activated:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <AutomotiveDepthFallback />;
    }
    return this.props.children;
  }
}

/* ── Main scene export ── */
const VehicleScene: React.FC = () => {
  return (
    <SceneErrorBoundary>
      <Canvas
        camera={{ position: [3, 1.5, 3], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <color attach="background" args={['#0d1219']} />
        <fog attach="fog" args={['#0d1219', 6, 14]} />

        {/* Lighting rig */}
        <ambientLight intensity={0.15} />
        <directionalLight position={[5, 5, 5]} intensity={0.4} color="#ffffff" />
        <directionalLight position={[-3, 3, -2]} intensity={0.2} color="#4488ff" />
        <pointLight position={[0, 3, 0]} intensity={0.3} color="#2457D6" distance={8} />
        <spotLight
          position={[-4, 4, 0]}
          angle={0.3}
          penumbra={0.8}
          intensity={0.4}
          color="#ffffff"
        />

        <CarBody />
        <GridFloor />
        <Particles />
        <AmbientOrb />
      </Canvas>
    </SceneErrorBoundary>
  );
};

export default VehicleScene;
