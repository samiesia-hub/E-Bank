"use client";

// Journal d'audit (admin) — lecture seule : filtres, tableau paginé.
// API : GET /api/admin/audit et GET /api/admin/audit/actions
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bouton } from "@/components/interface/Bouton";
import { ChampSaisie } from "@/components/interface/ChampSaisie";
import { TableauDonnees, type DataTableColumn } from "@/components/interface/TableauDonnees";
import { messageErreurApi } from "@/lib/client-api";
import { formaterDateHeure } from "@/lib/formatage";
import { listerActionsAudit, listerJournalAudit } from "@/services/adminAuditService";
import type { EntreeAudit } from "@/services/adminAuditService";

const TAILLE_PAGE = 25;

/** Nom lisible d'une action : UTILISATEUR_SUSPENDU -> Utilisateur suspendu. */
function libelleAction(action: string): string {
  const texte = action.toLowerCase().replaceAll("_", " ");

  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

const colonnes: DataTableColumn<EntreeAudit>[] = [
  {
    key: "date",
    entete: "Date",
    rendu: (entree) => (
      <span className="whitespace-nowrap tabular-nums">{formaterDateHeure(entree.dateAction)}</span>
    ),
  },
  {
    key: "action",
    entete: "Action",
    rendu: (entree) => (
      <span className="whitespace-nowrap font-medium text-navy" title={entree.action}>
        {libelleAction(entree.action)}
      </span>
    ),
  },
  {
    key: "auteur",
    entete: "Auteur",
    rendu: (entree) =>
      entree.auteur ?? <span className="italic text-neutral-core">Système</span>,
  },
  {
    key: "details",
    entete: "Détails",
    rendu: (entree) => (
      <span className="text-neutral-core">{entree.details ?? "—"}</span>
    ),
  },
];

export default function PageJournalAudit() {
  const [action, setAction] = useState("");
  const [auteur, setAuteur] = useState("");
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  const [page, setPage] = useState(0);

  const actions = useQuery({
    queryKey: ["admin", "audit", "actions"],
    queryFn: listerActionsAudit,
  });

  const journal = useQuery({
    queryKey: ["admin", "audit", "liste", action, auteur, du, au, page],
    queryFn: () =>
      listerJournalAudit({
        action: action || undefined,
        auteur: auteur || undefined,
        du: du || undefined,
        au: au || undefined,
        page,
        taille: TAILLE_PAGE,
      }),
  });

  const total = journal.data?.totalElements ?? 0;
  const pages = journal.data?.totalPages ?? 1;

  return (
    <main className="mx-auto max-w-[1200px] px-margin py-space-xl">
      <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        Orabank — Administration
      </p>
      <h1 className="mt-space-sm font-headline-md text-headline-md text-navy">Journal d&apos;audit</h1>
      <p className="mt-space-sm max-w-2xl font-body-md text-body-md text-neutral-core">
        {total} action{total > 1 ? "s" : ""} enregistrée{total > 1 ? "s" : ""}. Lecture seule :
        les entrées ne peuvent pas être modifiées ni supprimées.
      </p>

      <section className="mt-space-lg flex flex-wrap items-end gap-space-md">
        <label className="flex flex-col gap-space-xs">
          <span className="font-label-md text-label-md text-on-surface">Action</span>
          <select
            value={action}
            onChange={(evenement) => {
              setPage(0);
              setAction(evenement.target.value);
            }}
            className="h-10 rounded-lg border border-divider bg-surface-container-lowest px-3 font-body-md text-body-md text-navy"
          >
            <option value="">Toutes</option>
            {(actions.data ?? []).map((valeur) => (
              <option key={valeur} value={valeur}>
                {libelleAction(valeur)}
              </option>
            ))}
          </select>
        </label>

        <ChampSaisie
          label="Auteur"
          name="auteur"
          placeholder="email ou partie de l'email"
          value={auteur}
          onChange={(evenement) => {
            setPage(0);
            setAuteur(evenement.target.value);
          }}
        />

        <ChampSaisie
          label="Du"
          name="du"
          type="date"
          value={du}
          onChange={(evenement) => {
            setPage(0);
            setDu(evenement.target.value);
          }}
        />

        <ChampSaisie
          label="Au"
          name="au"
          type="date"
          value={au}
          onChange={(evenement) => {
            setPage(0);
            setAu(evenement.target.value);
          }}
        />

        <Bouton
          variant="ghost"
          onClick={() => {
            setPage(0);
            setAction("");
            setAuteur("");
            setDu("");
            setAu("");
          }}
        >
          Réinitialiser
        </Bouton>
      </section>

      {journal.isError && (
        <p role="alert" className="mt-space-md font-body-md text-body-md text-error">
          {messageErreurApi(journal.error)}
        </p>
      )}

      <div className="mt-space-lg">
        {journal.isLoading ? (
          <p className="font-body-md text-body-md text-neutral-core">Chargement du journal…</p>
        ) : (
          <TableauDonnees
            colonnes={colonnes}
            lignes={journal.data?.content ?? []}
            legende="Journal d'audit des actions sensibles"
            messageVide="Aucune entrée ne correspond à ces filtres."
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
