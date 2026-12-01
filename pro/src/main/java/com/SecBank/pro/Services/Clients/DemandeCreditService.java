package com.SecBank.pro.Services.Clients;

import com.SecBank.pro.Models.Cliens.DemandeCredit;

import java.math.BigDecimal;
import java.util.List;

public interface DemandeCreditService {

    DemandeCredit creerDemande(
            String emailClient,
            BigDecimal montant,
            Integer dureeMois,
            String motif
    );

    List<DemandeCredit> listerMesDemandes(String emailClient);
}