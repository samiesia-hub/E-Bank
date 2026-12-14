package com.SecBank.pro.Conrollers.Admin;

import com.SecBank.pro.Dtos.Admin.AuditEntryDTO;
import com.SecBank.pro.Services.Admin.AuditService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * Journal d'audit en lecture seule. Aucune route ne modifie une entree :
 * le journal reste une preuve. Acces restreint au role ADMIN par SecurityConfig.
 */
@RestController
@RequestMapping("/api/admin/audit")
@Tag(name = "Journal d'audit",
        description = "Consultation des actions sensibles. Réservé au rôle ADMIN.")
public class AdminAuditController {

    private final AuditService auditService;

    public AdminAuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    @Operation(summary = "Lister le journal d'audit",
            description = "Les entrées les plus récentes d'abord. Filtres optionnels : `action` "
                    + "(exacte), `auteur` (partie de l'email), `du` et `au` (dates ISO, bornes incluses).")
    @GetMapping
    public Page<AuditEntryDTO> lister(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String auteur,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate du,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate au,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {

        return auditService.lister(action, auteur, du, au, page, size);
    }

    @Operation(summary = "Actions présentes dans le journal",
            description = "Liste triée : alimente le filtre d'action de la page.")
    @GetMapping("/actions")
    public List<String> actions() {
        return auditService.actions();
    }
}
