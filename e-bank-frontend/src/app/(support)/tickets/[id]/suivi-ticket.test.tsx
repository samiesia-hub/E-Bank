import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SuiviTicket } from "./suivi-ticket";
import { ajouterNote, modifierSuivi, obtenirNotes, type TicketSupportApi } from "@/services/supportService";

vi.mock("@/services/supportService", () => ({ obtenirNotes: vi.fn(), ajouterNote: vi.fn(), modifierSuivi: vi.fn() }));
const ticket: TicketSupportApi = { id: 1, objet: "Objet", description: "", statut: "OUVERT", priorite: "MOYENNE", dateOuverture: null, dateFermeture: null, dateSuivi: null, categorie: null, clientEmail: "client@example.test", agentEmail: null, reponses: [] };
beforeEach(() => { vi.resetAllMocks(); localStorage.clear(); vi.mocked(obtenirNotes).mockResolvedValue([]); });

describe("Suivi support", () => {
  it("enregistre le suivi et une note puis recharge les notes", async () => {
    vi.mocked(modifierSuivi).mockResolvedValue(ticket);
    vi.mocked(ajouterNote).mockResolvedValue({ id: 1, contenu: "Note privee", auteur: "agent@test", dateCreation: "2025-01-01T00:00:00Z" });
    const user = userEvent.setup();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    render(<QueryClientProvider client={client}><SuiviTicket ticket={ticket} /></QueryClientProvider>);
    await user.type(screen.getByLabelText(/Cat/), "Virement");
    await user.type(screen.getByLabelText("Date et heure de suivi"), "2025-02-03T10:30");
    await user.click(screen.getByRole("button", { name: "Enregistrer le suivi" }));
    await waitFor(() => expect(modifierSuivi).toHaveBeenCalledWith(1, new Date("2025-02-03T10:30").toISOString(), "Virement"));
    await user.type(screen.getByLabelText("Ajouter une note interne"), "Note privee");
    await user.click(screen.getByRole("button", { name: "Ajouter la note" }));
    await waitFor(() => expect(ajouterNote).toHaveBeenCalledWith(1, "Note privee"));
    await waitFor(() => expect(obtenirNotes).toHaveBeenCalledTimes(2));
  });
});
