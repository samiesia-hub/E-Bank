"use client";

// Paramètres (admin) — informations du compte connecté et changement de mot de passe.
// API : GET /api/admin/profil et POST /api/admin/profil/mot-de-passe
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/interface/Badge";
import { Bouton } from "@/components/interface/Bouton";
import { Carte } from "@/components/interface/Carte";
import { ChampSaisie } from "@/components/interface/ChampSaisie";
import { formaterDateHeure } from "@/lib/formatage";
import { messageErreurApi } from "@/lib/client-api";
import { REGLE_MOT_DE_PASSE, motDePasseValide } from "@/lib/reinitialisation";
import { changerMonMotDePasse, recupererMonProfil } from "@/services/adminProfilService";

const LIBELLES_ROLE: Record<string, string> = {
  ADMIN: "Administrateur",
  SUPPORT: "Agent support",
  CLIENT: "Client",
};

function LigneInfo({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <div className="flex flex-col gap-space-xs py-space-md sm:flex-row sm:items-baseline sm:gap-space-lg">
      <p className="w-48 shrink-0 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        {libelle}
      </p>
      <p className="font-body-md text-body-md text-on-surface">{valeur}</p>
    </div>
  );
}

export default function PageParametres() {
  const [motDePasseActuel, setMotDePasseActuel] = useState("");
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  const profil = useQuery({
    queryKey: ["admin", "profil"],
    queryFn: recupererMonProfil,
  });

  const changement = useMutation({
    mutationFn: () => changerMonMotDePasse(motDePasseActuel, nouveauMotDePasse),
    onSuccess: () => {
      setErreur(null);
      setSucces("Mot de passe modifié. Utilisez-le à la prochaine connexion.");
      setMotDePasseActuel("");
      setNouveauMotDePasse("");
      setConfirmation("");
    },
    onError: (erreurApi) => {
      setSucces(null);
      setErreur(messageErreurApi(erreurApi));
    },
  });

  function envoyer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    setSucces(null);

    if (!motDePasseActuel || !nouveauMotDePasse || !confirmation) {
      setErreur("Remplissez les trois champs.");
      return;
    }
    if (!motDePasseValide(nouveauMotDePasse)) {
      setErreur(`Le nouveau mot de passe doit respecter la règle : ${REGLE_MOT_DE_PASSE}.`);
      return;
    }
    if (nouveauMotDePasse !== confirmation) {
      setErreur("La confirmation ne correspond pas au nouveau mot de passe.");
      return;
    }
    if (nouveauMotDePasse === motDePasseActuel) {
      setErreur("Le nouveau mot de passe doit être différent de l'actuel.");
      return;
    }

    setErreur(null);
    changement.mutate();
  }

  return (
    <main className="mx-auto max-w-[900px] px-margin py-space-xl">
      <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        Orabank — Administration
      </p>
      <h1 className="mt-space-sm font-headline-md text-headline-md text-navy">Paramètres</h1>
      <p className="mt-space-sm max-w-2xl font-body-md text-body-md text-neutral-core">
        Informations de votre compte administrateur et changement de mot de passe.
      </p>

      {profil.isError && (
        <p role="alert" className="mt-space-md font-body-md text-body-md text-error">
          {messageErreurApi(profil.error)}
        </p>
      )}

      <Carte className="mt-space-lg">
        <h2 className="font-headline-sm text-headline-sm text-navy">Mon compte</h2>

        {profil.isLoading && (
          <p className="mt-space-md font-body-md text-body-md text-neutral-core">Chargement…</p>
        )}

        {!profil.isLoading && profil.data && (
          <div className="mt-space-sm divide-y divide-divider">
            <LigneInfo libelle="Nom" valeur={profil.data.nom ?? "Non renseigné"} />
            <LigneInfo libelle="Adresse e-mail" valeur={profil.data.email} />
            <LigneInfo
              libelle="Rôle"
              valeur={LIBELLES_ROLE[profil.data.role] ?? profil.data.role}
            />
            <div className="flex flex-col gap-space-xs py-space-md sm:flex-row sm:items-center sm:gap-space-lg">
              <p className="w-48 shrink-0 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                Statut
              </p>
              <Badge tone={profil.data.actif ? "success" : "error"}>
                {profil.data.actif ? "Actif" : "Suspendu"}
              </Badge>
            </div>
            <LigneInfo
              libelle="Compte créé le"
              valeur={
                profil.data.dateCreation
                  ? formaterDateHeure(profil.data.dateCreation)
                  : "Non renseigné"
              }
            />
          </div>
        )}
      </Carte>

      <Carte className="mt-space-lg">
        <h2 className="font-headline-sm text-headline-sm text-navy">Changer mon mot de passe</h2>
        <p className="mt-space-xs font-body-sm text-body-sm text-neutral-core">
          Règle : {REGLE_MOT_DE_PASSE}.
        </p>

        <form className="mt-space-md flex max-w-md flex-col gap-space-md" onSubmit={envoyer}>
          <ChampSaisie
            label="Mot de passe actuel"
            name="motDePasseActuel"
            type="password"
            autoComplete="current-password"
            value={motDePasseActuel}
            onChange={(evenement) => setMotDePasseActuel(evenement.target.value)}
          />
          <ChampSaisie
            label="Nouveau mot de passe"
            name="nouveauMotDePasse"
            type="password"
            autoComplete="new-password"
            value={nouveauMotDePasse}
            onChange={(evenement) => setNouveauMotDePasse(evenement.target.value)}
            hint={REGLE_MOT_DE_PASSE}
          />
          <ChampSaisie
            label="Confirmer le nouveau mot de passe"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(evenement) => setConfirmation(evenement.target.value)}
          />

          {erreur && (
            <p role="alert" className="font-body-md text-body-md text-error">
              {erreur}
            </p>
          )}
          {succes && (
            <p role="status" className="font-body-md text-body-md text-access-teal">
              {succes}
            </p>
          )}

          <div>
            <Bouton type="submit" disabled={changement.isPending}>
              {changement.isPending ? "Enregistrement…" : "Enregistrer"}
            </Bouton>
          </div>
        </form>
      </Carte>
    </main>
  );
}
