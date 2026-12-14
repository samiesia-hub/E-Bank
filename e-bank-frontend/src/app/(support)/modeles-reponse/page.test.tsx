import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PageModelesReponse from "./page";

vi.mock("@/services/supportService", () => ({
  obtenirModeles: vi.fn().mockResolvedValue([{ id: 1, nom: "Accueil", texte: "Bonjour", version: 0 }]),
  creerModele: vi.fn(), modifierModele: vi.fn(), supprimerModele: vi.fn(),
}));

describe("Page des modèles partagés", () => {
  it("affiche les modèles et les commandes de gestion", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><PageModelesReponse /></QueryClientProvider>);
    expect(await screen.findByRole("option", { name: "Accueil" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enregistrer le modèle" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Supprimer le modèle" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Utiliser dans la réponse" })).not.toBeInTheDocument();
  });
});
