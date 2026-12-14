import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PageDetailTicket from "./page";
import { obtenirTickets } from "@/services/supportService";
import type { TicketSupportApi } from "@/services/supportService";

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "1" }) }));
vi.mock("@/services/supportService", () => ({ obtenirTickets: vi.fn(), repondreTicket: vi.fn(), obtenirNotes: vi.fn().mockResolvedValue([]), ajouterNote: vi.fn(), modifierSuivi: vi.fn(), obtenirModeles: vi.fn().mockResolvedValue([]), creerModele: vi.fn(), modifierModele: vi.fn(), supprimerModele: vi.fn() }));

const ticket = (id: number, clientEmail: string | null): TicketSupportApi => ({
  id, clientEmail, objet: `Demande ${id}`, description: "", statut: "OUVERT", priorite: "MOYENNE",
  dateOuverture: null, dateFermeture: null, agentEmail: null, reponses: [],
});

describe("Historique client", () => {
  it("montre uniquement les autres tickets du meme client", async () => {
    vi.mocked(obtenirTickets).mockResolvedValue([ticket(1, "client@example.test"), ticket(2, "CLIENT@example.test"), ticket(3, "autre@example.test")]);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><PageDetailTicket /></QueryClientProvider>);
    expect(await screen.findByRole("link", { name: /Demande 2/ })).toHaveAttribute("href", "/tickets/2");
    expect(screen.queryByRole("link", { name: /Demande 3/ })).not.toBeInTheDocument();
  });
});
