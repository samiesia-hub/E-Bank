"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/interface/Badge";
import { Bouton } from "@/components/interface/Bouton";
import { ChampSaisie } from "@/components/interface/ChampSaisie";
import {
  TableauDonnees,
  type DataTableColumn,
} from "@/components/interface/TableauDonnees";

import {
  formaterDate,
  formaterIban,
  formaterMontant,
} from "@/lib/formatage";

import {
  changerStatutCompte,
  creerCompte,
  listerComptesAdmin,
  obtenirDetailCompte,
  messageErreur,
} from "@/services/compteService";
import {
  creerClient,
  listerClientsAdmin,
  messageErreurClient,
} from "@/services/gestionClientService";

import type { CompteAdmin } from "@/services/compteService";
import type { StatutCompte, TypeCompte } from "@/types/banque";
import type {
  CreationClientPayload,
  ClientAdmin,
} from "@/services/gestionClientService";

const TYPES_COMPTE: TypeCompte[] = ["COURANT", "EPARGNE", "PROFESSIONNEL"];

const CLE_LISTE = ["admin", "comptes"] as const;
const CLE_CLIENTS = ["admin", "clients"] as const;

type TypeFormulaire = "compte" | "client" | null;

export default function PageComptesBancaires() {
  const queryClient = useQueryClient();

  // Compte sélectionné pour consulter ses détails
  const [compteSelectionneId, setCompteSelectionneId] = useState<
    number | null
  >(null);

  // Formulaire affiché
  const [formulaireActif, setFormulaireActif] =
    useState<TypeFormulaire>(null);

  // Champs du formulaire d'ouverture de compte
  const [clientId, setClientId] = useState("");
  const [typeCompte, setTypeCompte] = useState<TypeCompte>("COURANT");
  const [soldeInitial, setSoldeInitial] = useState("0");
  const [rib, setRib] = useState("");

  // Champs du formulaire d'ajout de client
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [cin, setCin] = useState("");
  const [telephone, setTelephone] = useState("");
  const [adresse, setAdresse] = useState("");
  const [dateNaissance, setDateNaissance] = useState("");

  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(
    null
  );
  const [succes, setSucces] = useState<string | null>(null);

  // Fermer la fenêtre de détails avec la touche Échap
  useEffect(() => {
    if (compteSelectionneId === null) return;

    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCompteSelectionneId(null);
    };

    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [compteSelectionneId]);

  // Récupération des comptes
  const comptes = useQuery({
    queryKey: CLE_LISTE,
    queryFn: listerComptesAdmin,
  });

  // Récupération des détails du compte sélectionné
  const detailCompte = useQuery({
    queryKey: ["admin", "compte-detail", compteSelectionneId],
    queryFn: () => obtenirDetailCompte(compteSelectionneId!),
    enabled: compteSelectionneId !== null,
  });

  // Récupération des clients existants
  const clients = useQuery({
    queryKey: CLE_CLIENTS,
    queryFn: listerClientsAdmin,
  });

  const listeClients: ClientAdmin[] =
    clients.data?.content.filter((client) => client.actif) ?? [];

  // Mutation : ouverture d'un compte
  const ouverture = useMutation({
    mutationFn: creerCompte,

    onSuccess: (compte) => {
      setSucces(
        `Compte ${compte.numeroCompte} ouvert avec succès. RIB : ${compte.rib}.`
      );

      setErreurFormulaire(null);
      setRib("");
      setClientId("");
      setSoldeInitial("0");
      setTypeCompte("COURANT");

      setFormulaireActif(null);

      void queryClient.invalidateQueries({
        queryKey: CLE_LISTE,
      });
    },

    onError: (erreur) => {
      setSucces(null);
      setErreurFormulaire(messageErreur(erreur));
    },
  });

  // Mutation : création d'un client
  const ajoutClient = useMutation({
    mutationFn: creerClient,

    onSuccess: (client) => {
      setSucces(`Le client ${client.nom} a été créé avec succès.`);

      setErreurFormulaire(null);

      // Réinitialiser le formulaire client
      setNom("");
      setEmail("");
      setMotDePasse("");
      setCin("");
      setTelephone("");
      setAdresse("");
      setDateNaissance("");

      void queryClient.invalidateQueries({
        queryKey: CLE_CLIENTS,
      });

      setFormulaireActif(null);
    },

    onError: (erreur) => {
      setSucces(null);
      setErreurFormulaire(messageErreurClient(erreur));
    },
  });

  // Mutation : gel ou réactivation d'un compte
  const changementStatut = useMutation({
    mutationFn: ({ id, statut }: { id: number; statut: StatutCompte }) =>
      changerStatutCompte(id, statut),

    onSuccess: (compte) => {
      setSucces(
        compte.statutCompte === "BLOQUE"
          ? `Compte ${compte.numeroCompte} gelé.`
          : `Compte ${compte.numeroCompte} réactivé.`
      );

      setErreurFormulaire(null);

      void queryClient.invalidateQueries({
        queryKey: CLE_LISTE,
      });
    },

    onError: (erreur) => {
      setSucces(null);
      setErreurFormulaire(messageErreur(erreur));
    },
  });

  // Afficher un formulaire
  function afficherFormulaire(type: TypeFormulaire) {
    setFormulaireActif(type);
    setErreurFormulaire(null);
    setSucces(null);
  }

  // Soumission du formulaire d'ouverture de compte
  function soumettreCompte(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();

    setSucces(null);
    setErreurFormulaire(null);

    if (!clientId) {
      setErreurFormulaire("Veuillez sélectionner un client.");
      return;
    }

    const client = Number(clientId);

    const clientExiste = listeClients.some((c) => c.id === client);

    if (!clientExiste) {
      setErreurFormulaire("Le client sélectionné est introuvable ou inactif.");
      return;
    }

    const valeurSolde = soldeInitial === "" ? "0" : soldeInitial;
    const solde = Number(valeurSolde);

    if (!Number.isFinite(solde) || solde < 0) {
      setErreurFormulaire(
        "Le solde initial doit être un montant positif ou nul."
      );
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(valeurSolde)) {
      setErreurFormulaire("Le solde initial accepte au maximum deux décimales.");
      return;
    }

    ouverture.mutate({
      clientId: client,
      typeCompte,
      soldeInitial: solde,
      rib: rib.trim() === "" ? undefined : rib.trim(),
    });
  }

  // Soumission du formulaire de création client
  function soumettreClient(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();

    setSucces(null);
    setErreurFormulaire(null);

    const numeroTelephone = Number(telephone);

    if (!Number.isInteger(numeroTelephone) || numeroTelephone <= 0) {
      setErreurFormulaire("Veuillez saisir un numéro de téléphone valide.");
      return;
    }

    const payload: CreationClientPayload = {
      nom: nom.trim(),
      email: email.trim(),
      motDePasse,
      cin: cin.trim(),
      telephone: numeroTelephone,
      adresse: adresse.trim(),
      dateNaissance,
    };

    ajoutClient.mutate(payload);
  }

  // Colonnes du tableau des comptes
  const colonnes: DataTableColumn<CompteAdmin>[] = [
    {
      key: "client",
      entete: "Titulaire",
      rendu: (compte) => (
        <div className="flex flex-col">
          <span>{compte.clientNom ?? compte.clientEmail ?? "—"}</span>

          <span className="font-body-sm text-body-sm text-neutral-core">
            {compte.clientEmail ?? `client #${compte.clientId ?? "—"}`}
          </span>
        </div>
      ),
    },
    {
      key: "compte",
      entete: "Compte",
      rendu: (compte) => (
        <div className="flex flex-col">
          <span className="tabular-nums">{compte.numeroCompte}</span>

          <span className="font-body-sm text-body-sm text-neutral-core">
            {formaterIban(compte.rib)}
          </span>
        </div>
      ),
    },
    {
      key: "type",
      entete: "Type",
      rendu: (compte) => compte.typeCompte,
    },
    {
      key: "solde",
      entete: "Solde",
      numerique: true,
      rendu: (compte) =>
        formaterMontant({
          montant: String(compte.solde),
          devise: compte.devise,
        }),
    },
    {
      key: "creation",
      entete: "Ouverture",
      rendu: (compte) =>
        compte.dateCreation ? formaterDate(compte.dateCreation) : "—",
    },
    {
      key: "statut",
      entete: "Statut",
      rendu: (compte) => (
        <Badge
          tone={
            compte.statutCompte === "ACTIF"
              ? "success"
              : compte.statutCompte === "BLOQUE"
                ? "pending"
                : "neutral"
          }
        >
          {compte.statutCompte}
        </Badge>
      ),
    },
    {
      key: "actions",
      entete: "Actions",
      rendu: (compte) => {
        const geler = compte.statutCompte === "ACTIF";

        return (
          <div className="flex flex-wrap gap-2">
            <Bouton
              type="button"
              variant="outline"
              onClick={() => {
                setCompteSelectionneId(compte.id);
                setErreurFormulaire(null);
                setSucces(null);
              }}
            >
              Détails
            </Bouton>

            {compte.statutCompte !== "CLOTURE" && (
              <Bouton
                type="button"
                variant={geler ? "danger" : "outline"}
                disabled={changementStatut.isPending}
                onClick={() =>
                  changementStatut.mutate({
                    id: compte.id,
                    statut: geler ? "BLOQUE" : "ACTIF",
                  })
                }
              >
                {geler ? "Geler" : "Réactiver"}
              </Bouton>
            )}

            {compte.statutCompte === "CLOTURE" && (
              <span className="font-body-sm text-body-sm text-neutral-core">
                Clôturé
              </span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <main className="flex flex-col gap-space-xl px-margin py-space-xl">
      {/* En-tête */}
      <div>
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
          Orabank — Gestion bancaire
        </p>

        <h1 className="mt-space-sm font-headline-md text-headline-md text-navy">
          Gestion des clients et des comptes
        </h1>

        <p className="mt-space-sm max-w-2xl font-body-md text-body-md text-neutral-core">
          Créer un client, ouvrir un compte bancaire et gérer les comptes
          existants.
        </p>
      </div>

      {/* Choix de l'action */}
      <section className="rounded-lg border border-divider bg-surface-container-lowest p-space-lg">
        <h2 className="font-headline-sm text-headline-sm text-navy">
          Que souhaitez-vous faire ?
        </h2>

        <div className="mt-space-md flex flex-wrap gap-space-md">
          <Bouton
            type="button"
            variant={formulaireActif === "client" ? "primary" : "outline"}
            onClick={() => afficherFormulaire("client")}
          >
            + Ajouter un client
          </Bouton>

          <Bouton
            type="button"
            variant={formulaireActif === "compte" ? "primary" : "outline"}
            onClick={() => afficherFormulaire("compte")}
          >
            + Ouvrir un compte
          </Bouton>

          {formulaireActif !== null && (
            <Bouton
              type="button"
              variant="outline"
              onClick={() => {
                setFormulaireActif(null);
                setErreurFormulaire(null);
                setSucces(null);
              }}
            >
              Fermer
            </Bouton>
          )}
        </div>
      </section>

      {/* Messages globaux */}
      {erreurFormulaire && (
        <p
          role="alert"
          className="rounded-lg border border-error p-space-md font-body-sm text-body-sm text-error"
        >
          {erreurFormulaire}
        </p>
      )}

      {succes && (
        <p
          role="status"
          className="rounded-lg border border-divider p-space-md font-body-sm text-body-sm text-access-teal"
        >
          {succes}
        </p>
      )}

      {/* Formulaire : ajouter un client */}
      {formulaireActif === "client" && (
        <section
          aria-label="Ajouter un client"
          className="rounded-lg border border-divider bg-surface-container-lowest p-space-lg"
        >
          <h2 className="font-headline-sm text-headline-sm text-navy">
            Ajouter un nouveau client
          </h2>

          <p className="mt-space-sm font-body-sm text-body-sm text-neutral-core">
            Remplissez les informations personnelles du nouveau client.
          </p>

          <form
            onSubmit={soumettreClient}
            className="mt-space-lg grid gap-space-md md:grid-cols-2"
          >
            <ChampSaisie
              label="Nom complet"
              name="nom"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Exemple : Ahmed Alami"
              required
            />

            <ChampSaisie
              label="Adresse e-mail"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@example.com"
              required
            />

            <ChampSaisie
              label="Mot de passe provisoire"
              name="motDePasse"
              type="password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              hint="12 caractères minimum, avec majuscule, minuscule et chiffre."
              minLength={12}
              maxLength={72}
              required
            />

            <ChampSaisie
              label="CIN"
              name="cin"
              value={cin}
              onChange={(e) => setCin(e.target.value)}
              placeholder="Exemple : AB123456"
              required
            />

            <ChampSaisie
              label="Téléphone"
              name="telephone"
              type="tel"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              placeholder="Exemple : 0612345678"
              required
            />

            <ChampSaisie
              label="Adresse"
              name="adresse"
              value={adresse}
              onChange={(e) => setAdresse(e.target.value)}
              placeholder="Ville, quartier, rue..."
              required
            />

            <ChampSaisie
              label="Date de naissance"
              name="dateNaissance"
              type="date"
              value={dateNaissance}
              onChange={(e) => setDateNaissance(e.target.value)}
              required
            />

            <div className="flex items-end md:col-span-2">
              <Bouton type="submit" disabled={ajoutClient.isPending}>
                {ajoutClient.isPending
                  ? "Création en cours..."
                  : "Créer le client"}
              </Bouton>
            </div>
          </form>
        </section>
      )}

      {/* Formulaire : ouvrir un compte */}
      {formulaireActif === "compte" && (
        <section
          aria-label="Ouvrir un compte"
          className="rounded-lg border border-divider bg-surface-container-lowest p-space-lg"
        >
          <h2 className="font-headline-sm text-headline-sm text-navy">
            Ouvrir un compte bancaire
          </h2>

          <p className="mt-space-sm font-body-sm text-body-sm text-neutral-core">
            Le client doit déjà exister dans la banque.
          </p>

          <form
            onSubmit={soumettreCompte}
            className="mt-space-lg grid gap-space-md md:grid-cols-2 xl:grid-cols-4"
          >
            <div className="flex flex-col gap-space-xs">
              <label
                htmlFor="clientId"
                className="font-label-md text-label-md text-on-surface"
              >
                Sélectionner un client
              </label>

              <select
                id="clientId"
                name="clientId"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                required
                disabled={clients.isLoading || listeClients.length === 0}
                className="h-10 rounded-lg border border-divider bg-surface-container-lowest px-3 font-body-md text-body-md text-navy focus:border-primary-container focus:outline-2 focus:outline-[rgba(55,111,178,0.2)]"
              >
                <option value="">
                  {clients.isLoading
                    ? "Chargement des clients..."
                    : listeClients.length === 0
                      ? "Aucun client disponible"
                      : "Choisir un client"}
                </option>

                {listeClients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.nom} — {client.email} — {client.numeroClient}
                  </option>
                ))}
              </select>

              {clients.isError && (
                <p className="text-sm text-error">
                  Impossible de récupérer la liste des clients.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-space-xs">
              <label
                htmlFor="typeCompte"
                className="font-label-md text-label-md text-on-surface"
              >
                Type de compte
              </label>

              <select
                id="typeCompte"
                value={typeCompte}
                onChange={(e) => setTypeCompte(e.target.value as TypeCompte)}
                className="h-10 rounded-lg border border-divider bg-surface-container-lowest px-3 font-body-md text-body-md text-navy focus:border-primary-container focus:outline-2 focus:outline-[rgba(55,111,178,0.2)]"
              >
                {TYPES_COMPTE.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <ChampSaisie
              label="Solde initial (MAD)"
              name="soldeInitial"
              type="number"
              min={0}
              step="0.01"
              value={soldeInitial}
              onChange={(e) => setSoldeInitial(e.target.value)}
              hint="0 par défaut, deux décimales maximum."
            />

            <ChampSaisie
              label="RIB (optionnel)"
              name="rib"
              value={rib}
              onChange={(e) => setRib(e.target.value)}
              hint="Généré automatiquement si vide."
              inputMode="numeric"
            />

            <div className="flex items-end md:col-span-2 xl:col-span-4">
              <Bouton type="submit" disabled={ouverture.isPending}>
                {ouverture.isPending
                  ? "Ouverture en cours..."
                  : "Ouvrir le compte"}
              </Bouton>
            </div>
          </form>
        </section>
      )}

      {/* Fenêtre : détails du compte */}
      {compteSelectionneId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Fond cliquable : bouton natif, accessible (Échap géré par useEffect) */}
          <button
            type="button"
            aria-label="Fermer la fenêtre"
            tabIndex={-1}
            className="absolute inset-0 cursor-default bg-black/50"
            onClick={() => setCompteSelectionneId(null)}
          />

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-details-compte"
            className="relative w-full max-w-2xl rounded-xl bg-surface-container-lowest p-space-lg shadow-xl"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-label-sm text-label-sm uppercase text-neutral-core">
                  Orabank — Gestion bancaire
                </p>

                <h2
                  id="titre-details-compte"
                  className="mt-1 font-headline-sm text-headline-sm text-navy"
                >
                  Détails du compte bancaire
                </h2>
              </div>

              <Bouton
                type="button"
                variant="outline"
                onClick={() => setCompteSelectionneId(null)}
              >
                Fermer
              </Bouton>
            </div>

            {detailCompte.isLoading && (
              <p className="mt-space-lg text-neutral-core">
                Chargement des détails du compte...
              </p>
            )}

            {detailCompte.isError && (
              <p role="alert" className="mt-space-lg text-error">
                {messageErreur(detailCompte.error)}
              </p>
            )}

            {detailCompte.data && (
              <div className="mt-space-lg grid gap-4 sm:grid-cols-2">
                {/* Informations du titulaire */}
                <div className="rounded-lg border border-divider p-4 sm:col-span-2">
                  <h3 className="font-label-md text-label-md text-navy">
                    Informations du titulaire
                  </h3>

                  <div className="mt-3 space-y-2">
                    <p>
                      <strong>Nom :</strong>{" "}
                      {detailCompte.data.clientNom ?? "—"}
                    </p>

                    <p>
                      <strong>Email :</strong>{" "}
                      {detailCompte.data.clientEmail ?? "—"}
                    </p>

                    <p>
                      <strong>ID client :</strong>{" "}
                      {detailCompte.data.clientId ?? "—"}
                    </p>
                  </div>
                </div>

                {/* Informations bancaires */}
                <div className="rounded-lg border border-divider p-4">
                  <h3 className="font-label-md text-label-md text-navy">
                    Informations bancaires
                  </h3>

                  <div className="mt-3 space-y-2">
                    <p>
                      <strong>Numéro de compte :</strong>
                      <br />
                      {detailCompte.data.numeroCompte}
                    </p>

                    <p>
                      <strong>RIB :</strong>
                      <br />
                      {formaterIban(detailCompte.data.rib)}
                    </p>

                    <p>
                      <strong>Type :</strong> {detailCompte.data.typeCompte}
                    </p>
                  </div>
                </div>

                {/* Solde et statut */}
                <div className="rounded-lg border border-divider p-4">
                  <h3 className="font-label-md text-label-md text-navy">
                    Situation du compte
                  </h3>

                  <div className="mt-3 space-y-3">
                    <p>
                      <strong>Solde :</strong>
                      <br />
                      <span className="text-lg font-semibold text-navy">
                        {formaterMontant({
                          montant: String(detailCompte.data.solde),
                          devise: detailCompte.data.devise,
                        })}
                      </span>
                    </p>

                    <p>
                      <strong>Devise :</strong> {detailCompte.data.devise}
                    </p>

                    <div className="flex items-center gap-2">
                      <strong>Statut :</strong>

                      <Badge
                        tone={
                          detailCompte.data.statutCompte === "ACTIF"
                            ? "success"
                            : detailCompte.data.statutCompte === "BLOQUE"
                              ? "pending"
                              : "neutral"
                        }
                      >
                        {detailCompte.data.statutCompte}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Date de création */}
                <div className="rounded-lg border border-divider p-4 sm:col-span-2">
                  <h3 className="font-label-md text-label-md text-navy">
                    Historique
                  </h3>

                  <p className="mt-3">
                    <strong>Date d&apos;ouverture :</strong>{" "}
                    {detailCompte.data.dateCreation
                      ? formaterDate(detailCompte.data.dateCreation)
                      : "—"}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Liste des comptes */}
      <section
        aria-label="Liste des comptes"
        className="flex flex-col gap-space-md"
      >
        <h2 className="font-headline-sm text-headline-sm text-navy">
          Tous les comptes bancaires
        </h2>

        {comptes.isLoading && (
          <p className="font-body-md text-body-md text-neutral-core">
            Chargement des comptes...
          </p>
        )}

        {comptes.isError && (
          <p role="alert" className="font-body-md text-body-md text-error">
            {messageErreur(comptes.error)}
          </p>
        )}

        {comptes.data && (
          <TableauDonnees
            colonnes={colonnes}
            lignes={comptes.data}
            legende="Comptes bancaires de la banque"
            messageVide="Aucun compte bancaire pour le moment."
          />
        )}
      </section>
    </main>
  );
}
