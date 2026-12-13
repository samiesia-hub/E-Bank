package com.SecBank.pro.Dtos.Admin;

import com.SecBank.pro.Models.Admin.JournalAudit;

import java.time.LocalDateTime;

/** Une entree du journal d'audit, sans exposer l'entite ni le mot de passe. */
public record AuditEntryDTO(
        Long id,
        String action,
        String auteur,
        String details,
        LocalDateTime dateAction) {

    public static AuditEntryDTO depuis(JournalAudit entree) {
        return new AuditEntryDTO(
                entree.getId(),
                entree.getAction(),
                entree.getUtilisateur() == null ? null : entree.getUtilisateur().getEmail(),
                entree.getDetails(),
                entree.getDateAction());
    }
}
