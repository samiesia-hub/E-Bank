import { afterEach, describe, expect, it, vi } from "vitest";
import { BASE_API } from "@/lib/client-api";
import { changerStatutTicket, obtenirTickets, prendreTicket, repondreTicket } from "./supportService";

afterEach(() => vi.unstubAllGlobals());

describe("API tickets support", () => {
  it("utilise les routes et transmet les cookies et le statut", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    await obtenirTickets();
    await prendreTicket(7);
    await changerStatutTicket(7, "RESOLU");
    await changerStatutTicket(7, "FERME");
    await repondreTicket(7, "Nous analysons votre demande.");

    expect(fetchMock).toHaveBeenNthCalledWith(1, `${BASE_API}/support/tickets`, expect.objectContaining({ credentials: "include" }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${BASE_API}/support/tickets/7/take`, expect.objectContaining({ method: "PATCH", credentials: "include" }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, `${BASE_API}/support/tickets/7/status`, expect.objectContaining({ method: "PATCH", body: JSON.stringify({ statut: "RESOLU" }) }));
    expect(fetchMock).toHaveBeenNthCalledWith(4, `${BASE_API}/support/tickets/7/status`, expect.objectContaining({ method: "PATCH", body: JSON.stringify({ statut: "FERME" }) }));
    expect(fetchMock).toHaveBeenNthCalledWith(5, `${BASE_API}/support/tickets/7/replies`, expect.objectContaining({ method: "POST", body: JSON.stringify({ contenu: "Nous analysons votre demande." }) }));
  });
});
