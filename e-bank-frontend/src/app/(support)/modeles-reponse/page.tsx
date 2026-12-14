import { ModelesReponse } from "../tickets/[id]/modeles-reponse";

export default function PageModelesReponse() {
  return (
    <main className="mx-auto max-w-[1000px] px-margin py-space-xl">
      <h1 className="font-headline-md text-headline-md text-navy">Modèles de réponse partagés</h1>
      <p className="mt-space-sm text-neutral-core">Gérez les modèles disponibles pour toute l’équipe support.</p>
      <div className="mt-space-lg"><ModelesReponse /></div>
    </main>
  );
}
