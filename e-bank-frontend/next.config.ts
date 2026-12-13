import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: { root: __dirname },
  // Masque l'indicateur de développement Next.js (le rond "N" en bas à gauche).
  devIndicators: false,

  /* cacheComponents (Next 16 PPR) disabled: classic App Router behaviour.
     Our portal pages use client-side TanStack Query + httpOnly session cookie,
     and dynamic [id] routes — simpler and compatible with `export const dynamic`. */

  /* Tailwind v4 passe par PostCSS (postcss.config.mjs).
     Ne pas ajouter ici de règle turbopack pour "*.css" : elle remplace le
     traitement CSS interne de Next et casse next/font en mode développement. */
};

export default nextConfig;
