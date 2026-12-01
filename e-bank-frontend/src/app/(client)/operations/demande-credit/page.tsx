"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle, HandCoins } from "lucide-react";
import { Carte } from "@/components/interface/Carte";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { useCreerDemandeCredit } from "@/features/client/hooks";

const CHAMP =
  "mt-space-sm w-full rounded-lg border border-divider bg-surface-container-lowest px-space-md py-2 font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary";

export default function PageDemandeCredit() {
  const router = useRouter();
  const demandeCredit = useCreerDemandeCredit();

  const [montant, setMontant] = useState("");
  const [dureeMois, setDureeMois] = useState("12");
  const [motif, setMotif] = useState("");
  const [succes, setSucces] = useState(false);

  function soumettre(e: React.FormEvent) {
    e.preventDefault();

    const montantNombre = Number(montant);

    if (
      !Number.isFinite(montantNombre) ||
      montantNombre <= 0 ||
      motif.trim().length < 10
    ) {
      return;
    }

    demandeCredit.mutate(
      {
        montant: montantNombre,
        dureeMois: Number(dureeMois),
        motif: motif.trim(),
      },
      {
        onSuccess: () => setSucces(true),
      }
    );
  }

  if (succes) {
    return (
      <main className="mx-auto max-w-[700px] px-margin py-space-xl">
        <Carte className="flex flex-col items-center py-space-xl text-center">
          <CheckCircle size={48} className="text-[#238b5c]" />

          <h1 className="mt-space-lg font-headline-md text-navy">
            Demande envoyée
          </h1>

          <p className="mt-space-sm font-body-md text-neutral-core">
            Votre demande de crédit a été envoyée au service support.
          </p>

          <button
            type="button"
            onClick={() => router.push("/operations/demandes-credit")}
            className="mt-space-lg rounded-lg bg-primary-container px-space-lg py-2 font-label-md text-white hover:bg-primary"
          >
            Voir mes demandes de crédit
          </button>

          <Link
            href="/operations"
            className="mt-space-md font-label-md text-primary hover:underline"
          >
            Retour aux opérations
          </Link>
        </Carte>
      </main>
    );
  }

  const formulaireIncomplet =
    !montant || Number(montant) <= 0 || motif.trim().length < 10;

  return (
    <main className="mx-auto max-w-[700px] px-margin py-space-xl">
      <p className="font-label-sm uppercase tracking-wider text-on-surface-variant">
        Orabank — Opérations
      </p>

      <h1 className="mt-space-sm font-headline-md text-navy">
        Demande de crédit
      </h1>

      <p className="mt-space-sm font-body-md text-neutral-core">
        Votre demande sera transmise au service support pour étude.
      </p>

      {demandeCredit.error && (
        <div className="mt-space-lg">
          <BanniereErreur
            erreur={demandeCredit.error}
            reessayer={() => demandeCredit.reset()}
          />
        </div>
      )}

      <Carte className="mt-space-xl">
        <form onSubmit={soumettre} className="space-y-space-lg">
          <div>
            <label
              htmlFor="montant"
              className="block font-label-md font-semibold text-on-surface"
            >
              Montant demandé (MAD)
            </label>

            <input
              id="montant"
              type="number"
              min="1"
              step="0.01"
              placeholder="Ex. 25000"
              value={montant}
              onChange={(e) => setMontant(e.target.value)}
              required
              className={CHAMP}
            />
          </div>

          <div>
            <label
              htmlFor="duree"
              className="block font-label-md font-semibold text-on-surface"
            >
              Durée souhaitée
            </label>

            <select
              id="duree"
              value={dureeMois}
              onChange={(e) => setDureeMois(e.target.value)}
              className={CHAMP}
            >
              <option value="6">6 mois</option>
              <option value="12">12 mois</option>
              <option value="24">24 mois</option>
              <option value="36">36 mois</option>
              <option value="48">48 mois</option>
              <option value="60">60 mois</option>
              <option value="84">84 mois</option>
              <option value="120">120 mois</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="motif"
              className="block font-label-md font-semibold text-on-surface"
            >
              Motif de la demande
            </label>

            <textarea
              id="motif"
              rows={5}
              minLength={10}
              maxLength={1000}
              placeholder="Décrivez brièvement votre besoin de financement."
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              required
              className={CHAMP}
            />

            <p className="mt-space-xs text-sm text-neutral-core">
              Minimum 10 caractères.
            </p>
          </div>

          <button
            type="submit"
            disabled={demandeCredit.isPending || formulaireIncomplet}
            className="inline-flex items-center gap-space-sm rounded-lg bg-primary-container px-space-lg py-3 font-label-md text-white hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <HandCoins size={18} />
            {demandeCredit.isPending
              ? "Envoi en cours…"
              : "Envoyer la demande"}
          </button>

          <Link
            href="/operations/demandes-credit"
            className="ml-4 font-label-md text-primary hover:underline"
          >
            Voir mes demandes de crédit
          </Link>
        </form>
      </Carte>
    </main>
  );
}