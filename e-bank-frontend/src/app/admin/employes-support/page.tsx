"use client";

// Équipe support (admin) — liste des employés du support, création et
// activation/suspension via /api/admin/users.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/interface/Badge";
import { Bouton } from "@/components/interface/Bouton";
import { ChampSaisie } from "@/components/interface/ChampSaisie";
import { Carte } from "@/components/interface/Carte";
import { TableauDonnees, type DataTableColumn } from "@/components/interface/TableauDonnees";
import { formaterDate } from "@/lib/formatage";
import {
  changerStatutUtilisateur,
  creerEmployeSupport,
  listerUtilisateurs,
  messageErreur,
} from "@/services/adminUserService";
import type { UtilisateurAdmin } from "@/services/adminUserService";

const TAILLE_PAGE = 20;

type FiltreActif = "tous" | "actifs" | "suspendus";

const CLES_ACTIF: Record<FiltreActif, boolean | undefined> = {
  tous: undefined,
  actifs: true,
  suspendus: false,
};

const FORMULAIRE_VIDE = { nom: "", email: "", motDePasse: "" };

export default function PageEmployesSupport() {
  const queryClient = useQueryClient();
  const [filtreActif, setFiltreActif] = useState<FiltreActif>("tous");
  const [recherche, setRecherche] = useState("");
  const [page, setPage] = useState(0);
  const [formulaireOuvert, setFormulaireOuvert] = useState(false);
  const [nouvelEmploye, setNouvelEmploye] = useState(FORMULAIRE_VIDE);
  const [erreurAction, setErreurAction] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  const employes = useQuery({
    queryKey: ["admin", "employes-support", filtreActif, page],
    queryFn: () =>
      listerUtilisateurs({
        role: "SUPPORT",
        actif: CLES_ACTIF[filtreActif],
        page,
        size: TAILLE_PAGE,
      }),
  });

  const invalider = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "employes-support"] });
  };

  const creation = useMutation({
    mutationFn: () => creerEmployeSupport(nouvelEmploye),
    onSuccess: (employe) => {
      setErreurAction(null);
      setSucces(`Employé ${employe.email} créé. Il peut se connecter avec son mot de passe.`);
      setNouvelEmploye(FORMULAIRE_VIDE);
      setFormulaireOuvert(false);
      invalider();
    },
    onError: (erreur) => {
      setSucces(null);
      setErreurAction(messageErreur(erreur));
    },
  });

  const statut = useMutation({
    mutationFn: (variables: { utilisateur: UtilisateurAdmin; actif: boolean }) =>
      changerStatutUtilisateur(variables.utilisateur.id, variables.actif),
    onSuccess: (utilisateur) => {
      setErreurAction(null);
      setSucces(
        utilisateur.actif
          ? `Compte ${utilisateur.email} réactivé.`
          : `Compte ${utilisateur.email} suspendu : ses sessions sont fermées.`
      );
      invalider();
    },
    onError: (erreur) => {
      setSucces(null);
      setErreurAction(messageErreur(erreur));
    },
  });

  // Recherche côté client : porte uniquement sur la page courante
  const lignes = (employes.data?.content ?? []).filter((employe) => {
    if (recherche.trim() === "") return true;
    const cible = `${employe.email} ${employe.nom ?? ""}`.toLowerCase();
    return cible.includes(recherche.trim().toLowerCase());
  });

  const colonnes: DataTableColumn<UtilisateurAdmin>[] = [
    { key: "nom", entete: "Nom", rendu: (employe) => employe.nom ?? "—" },
    { key: "email", entete: "Email", rendu: (employe) => employe.email },
    {
      key: "actif",
      entete: "Statut",
      rendu: (employe) => (
        <Badge tone={employe.actif ? "success" : "error"}>
          {employe.actif ? "Actif" : "Suspendu"}
        </Badge>
      ),
    },
    {
      key: "dateCreation",
      entete: "Créé le",
      rendu: (employe) => (employe.dateCreation ? formaterDate(employe.dateCreation) : "—"),
    },
    {
      key: "actions",
      entete: "Action",
      rendu: (employe) => (
        <Bouton
          variant={employe.actif ? "danger" : "outline"}
          disabled={statut.isPending && statut.variables?.utilisateur.id === employe.id}
          onClick={() => statut.mutate({ utilisateur: employe, actif: !employe.actif })}
        >
          {employe.actif ? "Suspendre" : "Réactiver"}
        </Bouton>
      ),
    },
  ];

  const total = employes.data?.totalElements ?? 0;
  const pages = employes.data?.totalPages ?? 1;

  return (
    <main className="mx-auto max-w-[1200px] px-margin py-space-xl">
      <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        Orabank — Équipe support
      </p>
      <div className="mt-space-sm flex flex-wrap items-end justify-between gap-space-md">
        <div>
          <h1 className="font-headline-md text-headline-md text-navy">Équipe support</h1>
          <p className="mt-space-sm max-w-2xl font-body-md text-body-md text-neutral-core">
            {total} employé{total > 1 ? "s" : ""} du support — créez un compte ou suspendez-le.
          </p>
        </div>
        <Bouton
          onClick={() => {
            setSucces(null);
            setErreurAction(null);
            setFormulaireOuvert((ouvert) => !ouvert);
          }}
        >
          {formulaireOuvert ? "Annuler" : "Nouvel employé"}
        </Bouton>
      </div>

      {formulaireOuvert && (
        <Carte className="mt-space-lg">
          <form
            className="flex flex-col gap-space-md"
            onSubmit={(evenement) => {
              evenement.preventDefault();
              creation.mutate();
            }}
          >
            <h2 className="font-headline-sm text-headline-sm text-navy">Créer un employé du support</h2>
            <div className="grid gap-space-md md:grid-cols-3">
              <ChampSaisie
                label="Nom"
                name="nom"
                required
                value={nouvelEmploye.nom}
                onChange={(evenement) =>
                  setNouvelEmploye((actuel) => ({ ...actuel, nom: evenement.target.value }))
                }
              />
              <ChampSaisie
                label="Email"
                name="email"
                type="email"
                required
                value={nouvelEmploye.email}
                onChange={(evenement) =>
                  setNouvelEmploye((actuel) => ({ ...actuel, email: evenement.target.value }))
                }
              />
              <ChampSaisie
                label="Mot de passe"
                name="motDePasse"
                type="password"
                required
                minLength={12}
                hint="12 caractères au moins, avec majuscule, minuscule et chiffre."
                value={nouvelEmploye.motDePasse}
                onChange={(evenement) =>
                  setNouvelEmploye((actuel) => ({ ...actuel, motDePasse: evenement.target.value }))
                }
              />
            </div>
            <div>
              <Bouton type="submit" disabled={creation.isPending}>
                {creation.isPending ? "Création…" : "Créer l'employé"}
              </Bouton>
            </div>
          </form>
        </Carte>
      )}

      <section className="mt-space-lg flex flex-wrap items-end gap-space-md">
        <ChampSaisie
          label="Rechercher"
          name="recherche"
          placeholder="Email ou nom"
          value={recherche}
          onChange={(evenement) => setRecherche(evenement.target.value)}
        />
        <label className="flex flex-col gap-space-xs">
          <span className="font-label-md text-label-md text-on-surface">Statut</span>
          <select
            value={filtreActif}
            onChange={(evenement) => {
              setPage(0);
              setFiltreActif(evenement.target.value as FiltreActif);
            }}
            className="h-10 rounded-lg border border-divider bg-surface-container-lowest px-3 font-body-md text-body-md text-navy"
          >
            <option value="tous">Tous</option>
            <option value="actifs">Actifs</option>
            <option value="suspendus">Suspendus</option>
          </select>
        </label>
      </section>

      {succes && (
        <p role="status" className="mt-space-md font-body-md text-body-md text-access-teal">
          {succes}
        </p>
      )}
      {erreurAction && (
        <p role="alert" className="mt-space-md font-body-md text-body-md text-error">
          {erreurAction}
        </p>
      )}
      {employes.isError && (
        <p role="alert" className="mt-space-md font-body-md text-body-md text-error">
          {messageErreur(employes.error)}
        </p>
      )}

      <div className="mt-space-lg">
        {employes.isLoading ? (
          <p className="font-body-md text-body-md text-neutral-core">Chargement de l&apos;équipe…</p>
        ) : (
          <TableauDonnees
            colonnes={colonnes}
            lignes={lignes}
            legende="Liste des employés du support"
            messageVide="Aucun employé du support pour l'instant."
          />
        )}
      </div>

      <nav className="mt-space-md flex items-center justify-between" aria-label="Pagination">
        <Bouton
          variant="ghost"
          disabled={page === 0}
          onClick={() => setPage((valeur) => Math.max(0, valeur - 1))}
        >
          ← Précédent
        </Bouton>
        <span className="font-body-sm text-body-sm text-neutral-core">
          Page {page + 1} sur {Math.max(pages, 1)}
        </span>
        <Bouton
          variant="ghost"
          disabled={page + 1 >= pages}
          onClick={() => setPage((valeur) => valeur + 1)}
        >
          Suivant →
        </Bouton>
      </nav>
    </main>
  );
}
