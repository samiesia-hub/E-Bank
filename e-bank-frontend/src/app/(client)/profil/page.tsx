"use client";

import {
  Camera,
  Hash,
  Mail,
  MapPin,
  Phone,
  Upload,
  User,
} from "lucide-react";
import {
  ChangeEvent,
  ElementType,
  useEffect,
  useRef,
  useState,
} from "react";

import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { Carte } from "@/components/interface/Carte";
import { SqueletteLigne } from "@/components/interface/Squelettes";
import {
  useProfilClient,
  useTeleverserPhotoProfil,
} from "@/features/client/hooks";
import { obtenirPhotoProfil } from "@/services/api";
import { messageErreurApi } from "@/lib/client-api";

const TAILLE_MAX = 2 * 1024 * 1024;

function InfoLigne({
  icone: Icone,
  libelle,
  valeur,
}: {
  icone: ElementType;
  libelle: string;
  valeur: string | null | undefined;
}) {
  return (
    <div className="flex items-start gap-space-md py-space-md">
      <span className="mt-0.5 shrink-0 text-on-surface-variant">
        <Icone size={18} aria-hidden="true" />
      </span>

      <div>
        <p className="font-label-sm uppercase tracking-wider text-on-surface-variant">
          {libelle}
        </p>

        <p className="mt-space-xs font-body-md text-on-surface">
          {valeur ?? (
            <span className="italic text-neutral-core">Non renseigné</span>
          )}
        </p>
      </div>
    </div>
  );
}

export default function PageProfil() {
  const { data: profil, isLoading, isError, error, refetch } =
    useProfilClient();

  const televerserPhoto = useTeleverserPhotoProfil();
  const inputPhoto = useRef<HTMLInputElement>(null);

  const [photoServeur, setPhotoServeur] = useState<string | null>(null);
  const [apercu, setApercu] = useState<string | null>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [erreurPhoto, setErreurPhoto] = useState<string | null>(null);
  const [succesPhoto, setSuccesPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (!profil?.photoDisponible) {
      return;
    }

    let url: string | null = null;
    let actif = true;

    obtenirPhotoProfil()
      .then((blob) => {
        url = URL.createObjectURL(blob);

        if (actif) {
          setPhotoServeur(url);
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

  useEffect(() => {
    return () => {
      if (apercu) {
        URL.revokeObjectURL(apercu);
      }
    };
  }, [apercu]);

  function choisirPhoto(event: ChangeEvent<HTMLInputElement>) {
    const nouveauFichier = event.target.files?.[0];

    setErreurPhoto(null);
    setSuccesPhoto(null);

    if (!nouveauFichier) {
      return;
    }

    const typesAcceptes = ["image/jpeg", "image/png", "image/webp"];

    if (!typesAcceptes.includes(nouveauFichier.type)) {
      setErreurPhoto("Choisissez une image JPG, PNG ou WebP.");
      event.target.value = "";
      return;
    }

    if (nouveauFichier.size > TAILLE_MAX) {
      setErreurPhoto("La photo ne doit pas dépasser 2 Mo.");
      event.target.value = "";
      return;
    }

    setFichier(nouveauFichier);
    setApercu(URL.createObjectURL(nouveauFichier));
  }

  function envoyerPhoto() {
    if (!fichier) {
      setErreurPhoto("Choisissez d’abord une photo.");
      return;
    }

    setErreurPhoto(null);
    setSuccesPhoto(null);

    televerserPhoto.mutate(fichier, {
      onSuccess: () => {
        setFichier(null);
        setApercu(null);
        setSuccesPhoto("Votre photo de profil a été enregistrée.");

        if (inputPhoto.current) {
          inputPhoto.current.value = "";
        }
      },

      onError: (erreur) => {
        setErreurPhoto(messageErreurApi(erreur));
      },
    });
  }

  const imageAffichee = apercu ?? (profil?.photoDisponible ? photoServeur : null);

  return (
    <main className="mx-auto max-w-[800px] px-margin py-space-xl">
      <p className="font-label-sm uppercase tracking-wider text-on-surface-variant">
        Orabank — Mon profil
      </p>

      <h1 className="mt-space-sm font-headline-md text-navy">
        Mon profil
      </h1>

      <p className="mt-space-sm font-body-md text-neutral-core">
        Vos informations personnelles enregistrées auprès de la banque.
      </p>

      {isError && (
        <div className="mt-space-lg">
          <BanniereErreur erreur={error} reessayer={refetch} />
        </div>
      )}

      <Carte className="mt-space-xl">
        {isLoading && (
          <div className="space-y-space-lg py-space-md">
            {[1, 2, 3, 4, 5].map((index) => (
              <div key={index} className="flex items-start gap-space-md">
                <SqueletteLigne className="mt-0.5 h-5 w-5 shrink-0 rounded" />

                <div className="flex-1 space-y-space-xs">
                  <SqueletteLigne className="h-3 w-24" />
                  <SqueletteLigne className="h-5 w-48" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && !isError && profil && (
          <>
            <div className="flex flex-wrap items-center gap-space-lg border-b border-divider pb-space-lg">
              <div className="relative">
                {imageAffichee ? (
                  <img
                    src={imageAffichee}
                    alt={`Photo de profil de ${profil.nom}`}
                    className="h-20 w-20 rounded-full border-2 border-primary object-cover"
                  />
                ) : (
                  <span className="grid h-20 w-20 place-items-center rounded-full bg-primary-fixed/30 text-primary">
                    <User size={38} aria-hidden="true" />
                  </span>
                )}

                <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-primary text-white">
                  <Camera size={16} aria-hidden="true" />
                </span>
              </div>

              <div className="flex-1">
                <p className="font-headline-sm font-semibold text-navy">
                  {profil.nom}
                </p>

                <p className="mt-space-xs font-body-sm text-neutral-core">
                  Client Orabank
                </p>
              </div>
            </div>

            <section className="mt-space-lg rounded-lg bg-surface-container p-space-md">
              <p className="font-label-md font-semibold text-navy">
                Photo de profil
              </p>

              <p className="mt-space-xs text-sm text-neutral-core">
                Formats acceptés : JPG, PNG ou WebP. Taille maximale : 2 Mo.
              </p>

              <input
                ref={inputPhoto}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={choisirPhoto}
                className="mt-space-md block w-full text-sm text-neutral-core file:mr-4 file:rounded-lg file:border-0 file:bg-primary-fixed file:px-4 file:py-2 file:font-semibold file:text-primary hover:file:bg-primary-fixed/70"
              />

              {erreurPhoto && (
                <p className="mt-space-sm text-sm font-medium text-error">
                  {erreurPhoto}
                </p>
              )}

              {succesPhoto && (
                <p className="mt-space-sm text-sm font-medium text-success">
                  {succesPhoto}
                </p>
              )}

              <button
                type="button"
                onClick={envoyerPhoto}
                disabled={!fichier || televerserPhoto.isPending}
                className="mt-space-md inline-flex items-center gap-space-sm rounded-lg bg-primary px-space-lg py-2 font-label-md text-white hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload size={17} aria-hidden="true" />
                {televerserPhoto.isPending
                  ? "Enregistrement…"
                  : "Enregistrer la photo"}
              </button>
            </section>

            <div className="mt-space-lg divide-y divide-divider">
              <InfoLigne
                icone={Hash}
                libelle="Numéro client"
                valeur={profil.numeroClient}
              />

              <InfoLigne
                icone={Mail}
                libelle="Adresse e-mail"
                valeur={profil.email}
              />

              <InfoLigne
                icone={Phone}
                libelle="Téléphone"
                valeur={profil.telephone}
              />

              <InfoLigne
                icone={MapPin}
                libelle="Adresse postale"
                valeur={profil.adresse}
              />
            </div>

            <p className="mt-space-lg rounded-lg bg-surface-container p-space-md font-body-sm text-neutral-core">
              Pour modifier vos informations personnelles, veuillez contacter
              votre conseiller bancaire.
            </p>
          </>
        )}
      </Carte>
    </main>
  );
}
