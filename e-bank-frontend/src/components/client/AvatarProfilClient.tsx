"use client";

import Link from "next/link";
import { User } from "lucide-react";
import { useEffect, useState } from "react";

import { useProfilClient } from "@/features/client/hooks";
import { obtenirPhotoProfil } from "@/services/api";

export function AvatarProfilClient() {
  const { data: profil } = useProfilClient();
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!profil?.photoDisponible) {
      return;
    }

    let actif = true;
    let url: string | null = null;

    obtenirPhotoProfil()
      .then((blob) => {
        url = URL.createObjectURL(blob);

        if (actif) {
          setPhotoUrl(url);
        }
      })
      .catch(() => {
        // L'avatar par défaut reste affiché si la photo est indisponible.
      });

    return () => {
      actif = false;

      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [profil]);

  return (
    <Link
      href="/profil"
      className="flex items-center gap-2 rounded-full py-1 pr-1 transition hover:bg-white/10 sm:pl-2"
      aria-label="Accéder à mon profil"
    >
      <span className="hidden text-right sm:block">
        <span className="block text-xs text-white/65">Particulier</span>
      </span>

      {profil?.photoDisponible && photoUrl ? (
        <img
          src={photoUrl}
          alt="Photo de profil"
          className="h-11 w-11 rounded-full border-2 border-white/30 object-cover"
        />
      ) : (
        <span className="grid h-11 w-11 place-items-center rounded-full bg-access-teal text-white">
          <User size={22} aria-hidden="true" />
        </span>
      )}
    </Link>
  );
}
