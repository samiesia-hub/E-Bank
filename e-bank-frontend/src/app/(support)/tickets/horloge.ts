"use client";

import { useEffect, useState } from "react";

export function useHorloge() {
  const [maintenant, setMaintenant] = useState(0);
  useEffect(() => {
    const actualiser = () => setMaintenant(Date.now());
    const initial = window.setTimeout(actualiser, 0);
    const intervalle = window.setInterval(actualiser, 30000);
    return () => { window.clearTimeout(initial); window.clearInterval(intervalle); };
  }, []);
  return maintenant;
}
