package com.SecBank.pro.Services.Admin;

import com.SecBank.pro.Dtos.Admin.AuditEntryDTO;
import com.SecBank.pro.Models.Admin.JournalAudit;
import com.SecBank.pro.Models.Utilisateur;
import com.SecBank.pro.Repositories.Admin.JournalAuditRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@AllArgsConstructor
public class AuditServiceImpl implements AuditService {

    /** Les entrees les plus recentes d'abord. */
    private static final Sort PLUS_RECENTES_D_ABORD = Sort.by(Sort.Direction.DESC, "dateAction");

    /** Taille de page maximale : protege la base d'une requete trop large. */
    private static final int TAILLE_MAX = 100;

    private final JournalAuditRepository journalAuditRepository;

    @Override
    public List<JournalAudit> consulterJournauxAudit() {
        return journalAuditRepository.findAll(PLUS_RECENTES_D_ABORD);
    }

    @Override
    public Page<AuditEntryDTO> lister(String action, String auteur, LocalDate du, LocalDate au,
                                      int page, int taille) {
        Specification<JournalAudit> filtre = (root, query, cb) -> {
            List<Predicate> predicats = new ArrayList<>();

            if (action != null && !action.isBlank()) {
                predicats.add(cb.equal(root.get("action"), action));
            }
            if (auteur != null && !auteur.isBlank()) {
                Join<JournalAudit, Utilisateur> auteurJoint = root.join("utilisateur", JoinType.LEFT);
                predicats.add(cb.like(cb.lower(auteurJoint.get("email")),
                        "%" + auteur.trim().toLowerCase() + "%"));
            }
            if (du != null) {
                predicats.add(cb.greaterThanOrEqualTo(root.get("dateAction"), du.atStartOfDay()));
            }
            if (au != null) {
                // Fin de journee incluse : l'utilisateur saisit une date, pas une heure.
                LocalDateTime finDeJournee = au.atTime(23, 59, 59);
                predicats.add(cb.lessThanOrEqualTo(root.get("dateAction"), finDeJournee));
            }

            return cb.and(predicats.toArray(new Predicate[0]));
        };

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(taille, 1), TAILLE_MAX),
                PLUS_RECENTES_D_ABORD);

        return journalAuditRepository.findAll(filtre, pageable).map(AuditEntryDTO::depuis);
    }

    @Override
    public List<String> actions() {
        return journalAuditRepository.findActionsDistinctes();
    }

    @Override
    public JournalAudit journaliser(String action, Utilisateur utilisateur, String details) {
        return journaliser(action, utilisateur, details, null);
    }

    @Override
    public JournalAudit journaliser(String action, Utilisateur utilisateur, String details, String adresseIp) {
        JournalAudit entree = new JournalAudit();
        entree.setAction(action);
        entree.setDetails(adresseIp == null || adresseIp.isBlank()
                ? details
                : details + " | ip : " + adresseIp);
        entree.setUtilisateur(utilisateur);
        // Horodatage de l'action, genere cote serveur.
        entree.setDateAction(LocalDateTime.now());

        return journalAuditRepository.save(entree);
    }
}
