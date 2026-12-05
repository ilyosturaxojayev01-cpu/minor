import { useEffect, useState } from "react";
// Qurilma turini aniqlash: sensorli (telefon/planshet) yoki kompyuter
const calc = () => {
  if (typeof window === "undefined") return { touch: false, small: false, portrait: false };
  const touch = matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && matchMedia("(hover: none)").matches);
  const w = innerWidth, h = innerHeight;
  return { touch, small: touch || w < 900 || h < 560, portrait: h > w };
};
export function useDevice() {
  const [d, setD] = useState(calc);
  useEffect(() => {
    const f = () => setD(calc());
    addEventListener("resize", f); addEventListener("orientationchange", f);
    return () => { removeEventListener("resize", f); removeEventListener("orientationchange", f); };
  }, []);
  return d;
}
