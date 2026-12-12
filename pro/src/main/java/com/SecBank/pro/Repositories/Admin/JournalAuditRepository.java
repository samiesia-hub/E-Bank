package com.SecBank.pro.Repositories.Admin;

import com.SecBank.pro.Models.Admin.JournalAudit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface JournalAuditRepository extends JpaRepository<JournalAudit, Long>,
        JpaSpecificationExecutor<JournalAudit> {

    /** Dernieres entrees du journal, les plus recentes d'abord. */
    List<JournalAudit> findTop5ByOrderByDateActionDesc();

    /** Liste des actions presentes, pour le filtre de la page Journal d'audit. */
    @Query("SELECT DISTINCT j.action FROM JournalAudit j ORDER BY j.action")
    List<String> findActionsDistinctes();
}
