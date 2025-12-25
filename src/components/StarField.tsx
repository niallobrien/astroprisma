import { HexGrid } from "@/components/hex-grid/hex-grid";
import Particles from "./Particles";
export function StarField() {
  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        position: "relative",
        backgroundColor: "#1d181d",
      }}
    >
      <Particles
        particleColors={["#ffffff", "#ffffff"]}
        particleCount={1000}
        particleSpread={10}
        speed={0.02}
        particleBaseSize={100}
        moveParticlesOnHover={true}
        alphaParticles
        disableRotation={false}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1,
          pointerEvents: "auto",
        }}
      >
        <HexGrid />
      </div>
    </div>
  );
}

export default StarField;
