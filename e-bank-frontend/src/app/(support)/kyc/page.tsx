"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import {
  type DossierKyc,
  listerDocumentsKyc,
  listerDossiersKyc,
  rejeterDossierKyc,
  validerDossierKyc,
} from "@/services/kycSupportService";

const cleDossiers = ["support", "kyc"];

function urlDocument(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

export default function PageKyc() {
  const queryClient = useQueryClient();
  const [selection, setSelection] = useState<DossierKyc | null>(null);
  const [motif, setMotif] = useState("");
  const [refus, setRefus] = useState(false);

  const dossiers = useQuery({ queryKey: cleDossiers, queryFn: listerDossiersKyc });
  const documents = useQuery({
    queryKey: [...cleDossiers, selection?.id, "documents"],
    queryFn: () => listerDocumentsKyc(selection!.id),
    enabled: selection !== null,
  });
  const decision = useMutation({
    mutationFn: ({ id, motifRefus }: { id: number; motifRefus?: string }) =>
      motifRefus === undefined ? validerDossierKyc(id) : rejeterDossierKyc(id, motifRefus),
    onSuccess: (_, variables) => {
      queryClient.setQueryData<DossierKyc[]>(cleDossiers, (actuels) =>
        actuels?.filter((dossier) => dossier.id !== variables.id)
      );
      void queryClient.invalidateQueries({ queryKey: cleDossiers });
      setSelection(null);
      setMotif("");
      setRefus(false);
    },
  });

  function choisir(dossier: DossierKyc) {
    setSelection(dossier);
    setMotif("");
    setRefus(false);
    decision.reset();
  }

  return (
    <main className="mx-auto max-w-[1200px] px-margin py-space-xl">
      <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Orabank — Support</p>
      <h1 className="mt-space-sm font-headline-md text-headline-md text-navy">Dossiers KYC</h1>
      <p className="mt-space-sm font-body-md text-body-md text-neutral-core">Consultez les dossiers en attente et leurs pièces avant de prendre une décision.</p>

      {dossiers.isLoading && <p className="mt-space-lg" role="status">Chargement des dossiers…</p>}
      {dossiers.isError && <div className="mt-space-lg"><BanniereErreur erreur={dossiers.error} reessayer={() => void dossiers.refetch()} /></div>}
      {dossiers.data?.length === 0 && <p className="mt-space-lg" role="status">Aucun dossier KYC en attente.</p>}

      {dossiers.data && dossiers.data.length > 0 && (
        <div className="mt-space-lg grid gap-space-lg lg:grid-cols-2">
          <section aria-label="Dossiers en attente" className="rounded-lg border border-divider bg-surface-container-lowest p-space-lg">
            <h2 className="font-label-md text-label-md font-semibold text-navy">En attente ({dossiers.data.length})</h2>
            <ul className="mt-space-md space-y-2">
              {dossiers.data.map((dossier) => (
                <li key={dossier.id}>
                  <button type="button" onClick={() => choisir(dossier)} disabled={decision.isPending}
                    aria-pressed={selection?.id === dossier.id}
                    className="w-full rounded-lg border border-divider p-space-md text-left hover:bg-surface-tint disabled:opacity-50">
                    <span className="block font-semibold text-navy">{dossier.clientNom || "Client"} — dossier #{dossier.id}</span>
                    <span className="block text-sm text-neutral-core">{dossier.clientEmail || "E-mail indisponible"}</span>
                    {dossier.dateSoumission && <span className="block text-sm text-neutral-core">Soumis le {new Date(dossier.dateSoumission).toLocaleDateString("fr-FR")}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Détail du dossier" className="rounded-lg border border-divider bg-surface-container-lowest p-space-lg">
            {!selection ? <p>Sélectionnez un dossier pour consulter ses pièces.</p> : (
              <>
                <h2 className="font-label-md text-label-md font-semibold text-navy">Dossier #{selection.id} — {selection.clientNom || "Client"}</h2>
                <h3 className="mt-space-lg font-semibold">Pièces justificatives</h3>
                {documents.isLoading && <p role="status">Chargement des pièces…</p>}
                {documents.isError && <BanniereErreur erreur={documents.error} reessayer={() => void documents.refetch()} />}
                {documents.data?.length === 0 && <p className="mt-space-sm text-neutral-core">Aucune pièce disponible pour ce dossier. Vérifiez les justificatifs par un autre moyen avant de décider.</p>}
                {documents.data && documents.data.length > 0 && (
                  <ul className="mt-space-sm space-y-2">
                    {documents.data.map((document) => {
                      const url = urlDocument(document.url);
                      return <li key={document.id}>{url ? (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary-container underline">{document.typeDocument || "Pièce justificative"} (nouvel onglet)</a>
                      ) : <span>{document.typeDocument || "Pièce justificative"} — lien indisponible</span>}</li>;
                    })}
                  </ul>
                )}
                {decision.isError && <div className="mt-space-md"><BanniereErreur erreur={decision.error} /></div>}
                {!refus ? (
                  <div className="mt-space-lg flex flex-wrap gap-3">
                    <button type="button" disabled={decision.isPending} onClick={() => decision.mutate({ id: selection.id })} className="rounded-lg bg-primary-container px-space-lg py-2 text-white disabled:opacity-50">Valider</button>
                    <button type="button" disabled={decision.isPending} onClick={() => setRefus(true)} className="rounded-lg border border-divider px-space-lg py-2 disabled:opacity-50">Rejeter</button>
                  </div>
                ) : (
                  <form className="mt-space-lg" onSubmit={(event) => { event.preventDefault(); if (motif.trim()) decision.mutate({ id: selection.id, motifRefus: motif.trim() }); }}>
                    <label htmlFor="motif-refus" className="block font-semibold">Motif du refus (obligatoire)</label>
                    <textarea id="motif-refus" required value={motif} onChange={(event) => setMotif(event.target.value)} className="mt-space-sm w-full rounded-lg border border-divider p-space-sm" />
                    <div className="mt-space-sm flex flex-wrap gap-3">
                      <button type="submit" disabled={decision.isPending || !motif.trim()} className="rounded-lg bg-primary-container px-space-lg py-2 text-white disabled:opacity-50">Confirmer le refus</button>
                      <button type="button" disabled={decision.isPending} onClick={() => { setRefus(false); setMotif(""); decision.reset(); }} className="rounded-lg border border-divider px-space-lg py-2 disabled:opacity-50">Annuler</button>
                    </div>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
