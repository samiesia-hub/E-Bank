package com.SecBank.pro.Dtos;

import com.SecBank.pro.Models.Cliens.DemandeCredit;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record DemandeCreditResponse(
        Long id,
        BigDecimal montant,
        Integer dureeMois,
        String motif,
        String statut,
        LocalDateTime dateDemande
) {
    public static DemandeCreditResponse depuis(DemandeCredit demande) {
        return new DemandeCreditResponse(
                demande.getId(),
                demande.getMontant(),
                demande.getDureeMois(),
                demande.getMotif(),
                demande.getStatut().name(),
                demande.getDateDemande()
        );
    }
}