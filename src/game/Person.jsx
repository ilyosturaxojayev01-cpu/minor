import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

/* Qahramon / piyoda modeli (World va Traffic uchun umumiy) */
function rimCompile(s) {
  s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
    float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)),0.0,1.0), 3.0);
    outgoingLight += rim * vec3(0.30,0.45,0.70) * 0.55;
    #include <opaque_fragment>`);
}
const Skin = ({ color }) => <meshStandardMaterial color={color} roughness={0.55} onBeforeCompile={rimCompile} customProgramCacheKey={() => "rim"} />;

export function Person({ shirt, pants, hat, skin = "#f1c27d", moving, stars = 0, big = false, stripe = 0, band, tie, badge, cuffs, sit, rifle }) {
  const lL = useRef(), lR = useRef(), aL = useRef(), aR = useRef(), body = useRef();
  useFrame((s) => {
    if (sit) { lL.current.rotation.x = lR.current.rotation.x = -1.45; aL.current.rotation.x = aR.current.rotation.x = -0.5; body.current.position.y = -0.45; return; }
    const m = moving?.current; const t = s.clock.elapsedTime * 9; const a = m ? Math.sin(t) * 0.7 : 0;
    lL.current.rotation.x = a; lR.current.rotation.x = -a; aL.current.rotation.x = cuffs ? -0.5 : -a * 0.8; aR.current.rotation.x = cuffs ? -0.5 : a * 0.8;
    body.current.position.y = m ? Math.abs(Math.sin(t)) * 0.06 : Math.sin(s.clock.elapsedTime * 1.6) * 0.012;
  });
  return (
    <group ref={body}>
      <group ref={lL} position={[-0.17, 0.82, 0]}><mesh position={[0, -0.4, 0]} castShadow><capsuleGeometry args={[0.13, 0.55, 4, 10]} /><Skin color={pants} /></mesh></group>
      <group ref={lR} position={[0.17, 0.82, 0]}><mesh position={[0, -0.4, 0]} castShadow><capsuleGeometry args={[0.13, 0.55, 4, 10]} /><Skin color={pants} /></mesh></group>
      <mesh position={[0, 1.27, 0]} scale={[1, 1, 0.68]} castShadow><capsuleGeometry args={[0.3, 0.42, 6, 14]} /><Skin color={shirt} /></mesh>
      <group ref={aL} position={[-0.43, 1.6, 0]}><mesh position={[0, -0.33, 0]} castShadow><capsuleGeometry args={[0.09, 0.45, 4, 8]} /><Skin color={shirt} /></mesh>{cuffs && <mesh position={[0, -0.66, 0]}><boxGeometry args={[0.2, 0.07, 0.2]} /><meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.25} /></mesh>}</group>
      <group ref={aR} position={[0.43, 1.6, 0]}><mesh position={[0, -0.33, 0]} castShadow><capsuleGeometry args={[0.09, 0.45, 4, 8]} /><Skin color={shirt} /></mesh>{cuffs && <mesh position={[0, -0.66, 0]}><boxGeometry args={[0.2, 0.07, 0.2]} /><meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.25} /></mesh>}</group>
      <mesh position={[0, 1.95, 0]} castShadow><sphereGeometry args={[0.27, 24, 18]} /><Skin color={skin} /></mesh>
      <mesh position={[-0.09, 1.99, 0.24]}><sphereGeometry args={[0.03, 8, 8]} /><meshBasicMaterial color="#111" /></mesh>
      <mesh position={[0.09, 1.99, 0.24]}><sphereGeometry args={[0.03, 8, 8]} /><meshBasicMaterial color="#111" /></mesh>
      <mesh position={[0, 2.03, -0.02]} castShadow><sphereGeometry args={[0.295, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.1]} /><Skin color={hat || "#2b1d0e"} /></mesh>
      {(stars > 0 || stripe > 0) && [-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.36, 1.62, 0]}>
          <mesh><boxGeometry args={[0.2, 0.04, 0.34]} /><meshStandardMaterial color={stars ? "#c9a227" : "#cbd5e1"} metalness={0.6} roughness={0.35} /></mesh>
          {Array.from({ length: stars }).map((_, i) => <mesh key={i} position={[0, 0.035, big ? 0 : -0.1 + i * 0.1]}><boxGeometry args={big ? [0.12 + i * 0.01, 0.03, 0.12 + i * 0.01] : [0.06, 0.03, 0.06]} /><meshStandardMaterial color="#fff6c8" emissive="#fff6c8" emissiveIntensity={0.4} /></mesh>).slice(0, big ? 1 : 3)}
          {Array.from({ length: stripe }).map((_, i) => <mesh key={"s" + i} position={[0, 0.03, -0.1 + i * 0.1]}><boxGeometry args={[0.2, 0.02, 0.04]} /><meshStandardMaterial color="#1e3a8a" /></mesh>)}
        </group>
      ))}
      {tie && <mesh position={[0, 1.4, 0.2]}><boxGeometry args={[0.08, 0.36, 0.03]} /><meshStandardMaterial color="#0b1226" /></mesh>}
      {badge && <mesh position={[0.15, 1.52, 0.21]}><boxGeometry args={[0.09, 0.11, 0.02]} /><meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.3} /></mesh>}
      {(tie || stars > 0) && <mesh position={[0, 0.98, 0]}><cylinderGeometry args={[0.31, 0.31, 0.07, 18]} /><meshStandardMaterial color="#111827" roughness={0.5} /></mesh>}
      {rifle && <group position={[0.2, 1.25, 0.32]} rotation={[0.1, 0, 0]}><mesh><boxGeometry args={[0.07, 0.1, 0.95]} /><meshStandardMaterial color="#111" metalness={0.7} roughness={0.4} /></mesh><mesh position={[0, -0.1, -0.2]}><boxGeometry args={[0.06, 0.22, 0.1]} /><meshStandardMaterial color="#3b2a1a" /></mesh><mesh position={[0, 0, -0.55]}><boxGeometry args={[0.07, 0.12, 0.3]} /><meshStandardMaterial color="#3b2a1a" /></mesh></group>}
      {band && <mesh position={[0, 2.075, 0]}><cylinderGeometry args={[0.3, 0.3, 0.05, 20]} /><meshStandardMaterial color={band} metalness={0.7} roughness={0.3} /></mesh>}
      {hat && <mesh position={[0, 2.03, 0.12]}><cylinderGeometry args={[0.3, 0.3, 0.025, 20]} /><Skin color={hat} /></mesh>}
    </group>
  );
}
