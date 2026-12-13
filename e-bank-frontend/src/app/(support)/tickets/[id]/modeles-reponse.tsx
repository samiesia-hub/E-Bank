"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { creerModele, modifierModele, obtenirModeles, supprimerModele, type ModeleReponse } from "@/services/supportService";

type ModeleLocal = { nom: string; texte: string };
const cle = "orabank-modeles-reponse";

export function ModelesReponse({ appliquer }: { appliquer?: (texte: string) => void }) {
  const client = useQueryClient();
  const modeles = useQuery({ queryKey: ["support", "modeles-reponse"], queryFn: obtenirModeles });
  const [selection, setSelection] = useState<ModeleReponse | null>(null);
  const [nom, setNom] = useState("");
  const [texte, setTexte] = useState("");
  const [anciens, setAnciens] = useState<ModeleLocal[]>([]);
  const [erreurLocale, setErreurLocale] = useState("");
  useEffect(() => {
    const chargement = window.setTimeout(() => {
      try {
        const donnees: unknown = JSON.parse(localStorage.getItem(cle) || "[]");
        if (Array.isArray(donnees)) setAnciens(donnees.filter((m): m is ModeleLocal => typeof m?.nom === "string" && typeof m?.texte === "string"));
      } catch { setErreurLocale("Impossible de lire les anciens modèles de ce navigateur."); }
    }, 0);
    return () => window.clearTimeout(chargement);
  }, []);
  const enregistrer = useMutation({
    mutationFn: () => selection
      ? modifierModele({ ...selection, nom: nom.trim(), texte: texte.trim() })
      : creerModele(nom.trim(), texte.trim()),
    onSuccess: async (modele) => {
      setSelection(modele); setNom(modele.nom); setTexte(modele.texte);
      await client.invalidateQueries({ queryKey: ["support", "modeles-reponse"] });
    },
  });
  const supprimer = useMutation({
    mutationFn: (modele: ModeleReponse) => supprimerModele(modele),
    onSuccess: async () => {
      setSelection(null); setNom(""); setTexte("");
      await client.invalidateQueries({ queryKey: ["support", "modeles-reponse"] });
    },
  });
  const occupe = enregistrer.isPending || supprimer.isPending;
  return <div className="mb-space-md rounded-lg border border-divider p-space-md">
    <h3 className="font-semibold">Modèles de réponse partagés</h3>
    {modeles.isPending && <p role="status">Chargement des modèles…</p>}
    {modeles.isError && <BanniereErreur erreur={modeles.error} reessayer={() => void modeles.refetch()} />}
    <label className="mt-space-sm block">Modèle partagé <select className="rounded-lg border border-divider p-space-sm" disabled={occupe || !modeles.isSuccess} value={selection?.id ?? ""} onChange={(e) => {
      const modele = modeles.data?.find((m) => m.id === Number(e.target.value));
      setSelection(modele ?? null); setNom(modele?.nom ?? ""); setTexte(modele?.texte ?? "");
      enregistrer.reset(); supprimer.reset();
    }}><option value="">Nouveau modèle</option>{modeles.data?.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</select></label>
    {anciens.length > 0 && <label className="mt-space-sm block">Copier un ancien modèle local <select className="rounded-lg border border-divider p-space-sm" value="" disabled={occupe} onChange={(e) => {
      const index = Number(e.target.value); const ancien = anciens[index];
      if (e.target.value !== "" && ancien) { setSelection(null); setNom(ancien.nom); setTexte(ancien.texte); enregistrer.reset(); supprimer.reset(); }
    }}><option value="">Choisir un ancien modèle</option>{anciens.map((m, index) => <option key={index} value={index}>{m.nom}</option>)}</select></label>}
    {anciens.length > 0 && <p className="text-sm">Choisissez un ancien modèle puis enregistrez-le pour le partager. La copie locale est conservée.</p>}
    {erreurLocale && <p role="alert">{erreurLocale}</p>}
    <label className="mt-space-sm block">Nom du modèle <input disabled={occupe} maxLength={80} value={nom} onChange={(e) => setNom(e.target.value)} className="rounded-lg border border-divider p-space-sm" /></label>
    <label className="mt-space-sm block">Texte du modèle <textarea disabled={occupe} maxLength={4000} value={texte} onChange={(e) => setTexte(e.target.value)} className="block w-full rounded-lg border border-divider p-space-sm" /></label>
    {enregistrer.isError && <BanniereErreur erreur={enregistrer.error} />}
    {supprimer.isError && <BanniereErreur erreur={supprimer.error} />}
    {(enregistrer.isError || supprimer.isError) && <div><p>Si le modèle a été modifié par un autre agent, rechargez la liste et sélectionnez-le à nouveau.</p><button type="button" onClick={() => void modeles.refetch()} className="underline">Recharger les modèles</button></div>}
    <div className="flex flex-wrap gap-space-sm">
      <button type="button" disabled={occupe || !modeles.isSuccess || !nom.trim() || !texte.trim()} onClick={() => enregistrer.mutate()} className="rounded-lg border border-divider px-space-md py-2 disabled:opacity-50">Enregistrer le modèle</button>
      {appliquer && <button type="button" disabled={!texte.trim()} onClick={() => appliquer(texte)} className="rounded-lg border border-divider px-space-md py-2 disabled:opacity-50">Utiliser dans la réponse</button>}
      <button type="button" disabled={occupe || !selection} onClick={() => { if (selection && window.confirm("Supprimer ce modèle partagé ?")) supprimer.mutate(selection); }} className="rounded-lg border border-divider px-space-md py-2 disabled:opacity-50">Supprimer le modèle</button>
    </div>
    {enregistrer.isSuccess && <p role="status">Modèle partagé enregistré.</p>}
    {supprimer.isSuccess && <p role="status">Modèle partagé supprimé.</p>}
  </div>;
}
