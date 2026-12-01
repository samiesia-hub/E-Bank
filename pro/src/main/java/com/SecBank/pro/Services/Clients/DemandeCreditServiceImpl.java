package com.SecBank.pro.Services.Clients;

import com.SecBank.pro.Exceptions.DonneeInvalideException;
import com.SecBank.pro.Exceptions.ResourceNotFoundException;
import com.SecBank.pro.Models.Cliens.Client;
import com.SecBank.pro.Models.Cliens.DemandeCredit;
import com.SecBank.pro.Models.Enums.StatutDemandeCredit;
import com.SecBank.pro.Repositories.Client.ClientRepo;
import com.SecBank.pro.Repositories.Client.DemandeCreditRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
@AllArgsConstructor
public class DemandeCreditServiceImpl implements DemandeCreditService {

    private final ClientRepo clientRepo;
    private final DemandeCreditRepository demandeCreditRepository;

    @Override
    @Transactional
    public DemandeCredit creerDemande(
            String emailClient,
            BigDecimal montant,
            Integer dureeMois,
            String motif
    ) {
        if (montant == null || montant.compareTo(BigDecimal.ZERO) <= 0) {
            throw new DonneeInvalideException(
                    "Le montant demandé doit être strictement positif"
            );
        }

        if (dureeMois == null || dureeMois < 6 || dureeMois > 360) {
            throw new DonneeInvalideException(
                    "La durée doit être comprise entre 6 et 360 mois"
            );
        }

        if (motif == null || motif.trim().length() < 10) {
            throw new DonneeInvalideException(
                    "Le motif doit contenir au moins 10 caractères"
            );
        }

        Client client = clientRepo.findByEmail(emailClient)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Client introuvable"
                ));

        DemandeCredit demande = new DemandeCredit();
        demande.setMontant(montant.setScale(2, RoundingMode.HALF_UP));
        demande.setDureeMois(dureeMois);
        demande.setMotif(motif.trim());
        demande.setStatut(StatutDemandeCredit.EN_ATTENTE);
        demande.setDateDemande(LocalDateTime.now());
        demande.setClient(client);

        return demandeCreditRepository.save(demande);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DemandeCredit> listerMesDemandes(String emailClient) {
        return demandeCreditRepository
                .findByClientEmailOrderByDateDemandeDesc(emailClient);
    }
}