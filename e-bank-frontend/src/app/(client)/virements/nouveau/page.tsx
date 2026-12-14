"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Send, CheckCircle, AlertCircle } from "lucide-react";
import { Carte } from "@/components/interface/Carte";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { SqueletteCarteCompte } from "@/components/interface/Squelettes";
import { useComptes, useEffectuerVirement } from "@/features/client/hooks";
import { messageErreurApi } from "@/lib/client-api";
import type { VirementEffectue } from "@/services/api";

type Etape = "formulaire" | "succes";

const CLE_COMPTE_SELECTIONNE = "compte-selectionne-id";

const CHAMP =
  "mt-space-sm w-full rounded-lg border border-divider bg-surface-container-lowest px-space-md py-2 font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary";

export default function PageNouveauVirement() {
  const { data: comptes, isLoading, isError, error } = useComptes();
  const virement = useEffectuerVirement();

  const [etape, setEtape] = useState<Etape>("formulaire");
  const [recu, setRecu] = useState<VirementEffectue | null>(null);

  const [compteIdSelectionne, setCompteIdSelectionne] = useState("");
  const [numeroBeneficiaire, setNumeroBeneficiaire] = useState("");
  const [montant, setMontant] = useState("");
  const [motif, setMotif] = useState("");

  const comptesActifs = useMemo(
    () => (comptes ?? []).filter((compte) => compte.statutCompte === "ACTIF"),
    [comptes]
  );

  const compteParDefaut = useMemo(() => {
    if (typeof window === "undefined") {
      return comptesActifs[0];
    }

    const idSauvegarde = window.localStorage.getItem(CLE_COMPTE_SELECTIONNE);

    return (
      comptesActifs.find((compte) => String(compte.id) === idSauvegarde) ??
      comptesActifs[0]
    );
  }, [comptesActifs]);

  const compteId = comptesActifs.some(
    (compte) => String(compte.id) === compteIdSelectionne
  )
    ? compteIdSelectionne
    : (compteParDefaut ? String(compteParDefaut.id) : "");

  useEffect(() => {
    if (compteId) {
      window.localStorage.setItem(CLE_COMPTE_SELECTIONNE, compteId);
    }
  }, [compteId]);

  function changerCompte(compteIdSelectionne: string) {
    setCompteIdSelectionne(compteIdSelectionne);

    if (compteIdSelectionne) {
      window.localStorage.setItem(
        CLE_COMPTE_SELECTIONNE,
        compteIdSelectionne
      );
    }
  }

  function soumettre(e: React.FormEvent) {
    e.preventDefault();

    if (!compteId || !numeroBeneficiaire || !montant) {
      return;
    }

    virement.mutate(
      {
        compteSourceId: Number(compteId),
        numeroCompteBeneficiaire: numeroBeneficiaire,
        montant: Number(montant),
        motif: motif.trim(),
      },
      {
        onSuccess: (resultat) => {
          setRecu(resultat);
          setEtape("succes");
        },
      }
    );
  }

  function reinitialiser() {
    setEtape("formulaire");
    setRecu(null);
    setCompteIdSelectionne("");
    setNumeroBeneficiaire("");
    setMontant("");
    setMotif("");
  }

  if (etape === "succes") {
    return (
      <main className="mx-auto max-w-[600px] px-margin py-space-xl">
        <Carte className="flex flex-col items-center py-space-xl text-center">
          <CheckCircle className="text-[#238b5c]" size={48} />

          <h1 className="mt-space-lg font-headline-md text-headline-md text-navy">
            Virement envoyé
          </h1>

          <p className="mt-space-sm font-body-md text-body-md text-neutral-core">
            {recu
              ? `${new Intl.NumberFormat("fr-FR", {
                  style: "currency",
                  currency: "MAD",
                }).format(recu.montant)} envoyés à ${recu.beneficiaire}.`
              : "Votre virement est en cours de traitement."}
          </p>

          {recu && (
            <p className="mt-space-sm font-body-sm text-body-sm text-neutral-core">
              Référence {recu.reference} · statut {recu.statut}
            </p>
          )}

          <button
            type="button"
            onClick={reinitialiser}
            className="mt-space-lg rounded-lg bg-primary-container px-space-lg py-2 font-label-md text-label-md text-white hover:bg-primary"
          >
            Nouveau virement
          </button>

          <Link
            href="/tableau-de-bord"
            className="mt-space-sm font-label-md text-label-md text-primary hover:underline"
          >
            Retour au tableau de bord
          </Link>
        </Carte>
      </main>
    );
  }

  const formulaireIncomplet = !compteId || !numeroBeneficiaire || !montant;

  return (
    <main className="mx-auto max-w-[700px] px-margin py-space-xl">
      <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        Opérations — Virement
      </p>

      <h1 className="mt-space-sm font-headline-md text-headline-md text-navy">
        Effectuer un virement
      </h1>

      <p className="mt-space-sm font-body-md text-body-md text-neutral-core">
        Le compte choisi sur votre tableau de bord est utilisé par défaut.
      </p>

      {isError && (
        <div className="mt-space-lg">
          <BanniereErreur erreur={error} />
        </div>
      )}

      <Carte className="mt-space-xl">
        <form onSubmit={soumettre} className="space-y-space-lg" noValidate>
          <div>
            <label
              htmlFor="compte"
              className="block font-label-md text-label-md font-semibold text-on-surface"
            >
              Compte à débiter
            </label>

            {isLoading && <SqueletteCarteCompte />}

            {!isLoading && !isError && (
              <select
                id="compte"
                value={compteId}
                onChange={(e) => changerCompte(e.target.value)}
                required
                className={CHAMP}
              >
                <option value="">— Choisir un compte —</option>

                {(comptes ?? [])
                  .filter((compte) => compte.statutCompte === "ACTIF")
                  .map((compte) => (
                    <option key={compte.id} value={compte.id}>
                      {compte.typeCompte} —{" "}
                      {new Intl.NumberFormat("fr-FR", {
                        style: "currency",
                        currency: compte.devise ?? "MAD",
                      }).format(compte.solde)}{" "}
                      (RIB : {compte.rib?.slice(-6)})
                    </option>
                  ))}
              </select>
            )}
          </div>

          <div>
            <label
              htmlFor="beneficiaire"
              className="block font-label-md text-label-md font-semibold text-on-surface"
            >
              RIB ou numéro de compte du destinataire
            </label>

            <input
              id="beneficiaire"
              type="text"
              inputMode="numeric"
              maxLength={28}
              placeholder="24 chiffres (RIB), 13 chiffres (compte) ou IBAN"
              value={numeroBeneficiaire}
              onChange={(e) =>
                setNumeroBeneficiaire(
                  e.target.value.replace(/[^0-9A-Za-z]/g, "").toUpperCase()
                )
              }
              required
              className={`${CHAMP} tracking-widest`}
            />

            <p className="mt-space-sm font-body-sm text-body-sm text-neutral-core">
              {numeroBeneficiaire.length === 0
                ? "Saisissez le RIB, le numéro de compte ou l’IBAN du destinataire."
                : `${numeroBeneficiaire.length} caractères saisis.`}
            </p>
          </div>

          <div>
            <label
              htmlFor="montant"
              className="block font-label-md text-label-md font-semibold text-on-surface"
            >
              Montant (MAD)
            </label>

            <input
              id="montant"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={montant}
              onChange={(e) => setMontant(e.target.value)}
              required
              className={CHAMP}
            />
          </div>

          <div>
            <label
              htmlFor="motif"
              className="block font-label-md text-label-md font-semibold text-on-surface"
            >
              Motif{" "}
              <span className="font-body-sm text-neutral-core">(optionnel)</span>
            </label>

            <input
              id="motif"
              type="text"
              maxLength={120}
              placeholder="Ex. Loyer octobre"
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              className={CHAMP}
            />
          </div>

          {virement.error && (
            <div className="flex items-start gap-space-sm rounded-lg border border-[#f5c6c6] bg-[#fff5f5] p-space-md">
              <AlertCircle
                className="mt-0.5 shrink-0 text-[#c0392b]"
                size={18}
              />

              <p className="font-body-sm text-body-sm text-[#c0392b]">
                {messageErreurApi(virement.error)}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={virement.isPending || isLoading || formulaireIncomplet}
            className="inline-flex w-full items-center justify-center gap-space-sm rounded-lg bg-primary-container px-space-lg py-3 font-label-md text-label-md text-white hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {virement.isPending ? (
              <span className="animate-pulse">Envoi en cours…</span>
            ) : (
              <>
                <Send size={16} />
                Confirmer le virement
              </>
            )}
          </button>
        </form>
      </Carte>
    </main>
  );
}
