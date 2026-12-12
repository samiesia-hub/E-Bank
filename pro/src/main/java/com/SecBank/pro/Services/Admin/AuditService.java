package com.SecBank.pro.Services.Admin;

import com.SecBank.pro.Dtos.Admin.AuditEntryDTO;
import com.SecBank.pro.Models.Admin.JournalAudit;
import com.SecBank.pro.Models.Utilisateur;
import org.springframework.data.domain.Page;

import java.time.LocalDate;
import java.util.List;

public interface AuditService {

    List<JournalAudit> consulterJournauxAudit();

    /**
     * Page du journal, de la plus recente a la plus ancienne.
     * Filtres optionnels : action exacte, auteur (partie de l'email), dates.
     */
    Page<AuditEntryDTO> lister(String action, String auteur, LocalDate du, LocalDate au,
                               int page, int taille);

    /** Actions connues, triees : alimente le filtre de la page. */
    List<String> actions();

    /**
     * Enregistre une action sensible (operation de guichet, etc.).
     * L'horodatage est genere cote serveur.
     *
     * @return l'entree d'audit persistee
     */
    JournalAudit journaliser(String action, Utilisateur utilisateur, String details);

    /**
     * Variante utilisee par les actions exposees sur HTTP : l'adresse IP de
     * l'appelant est ajoutee aux details. L'entite JournalAudit n'a pas encore
     * de colonne dediee (a ajouter avec l'accord de l'equipe, cf. SCRUM-105).
     */
    JournalAudit journaliser(String action, Utilisateur utilisateur, String details, String adresseIp);
}
