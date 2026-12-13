package com.SecBank.pro.Repositories.Admin;

import com.SecBank.pro.Models.Admin.TicketSupport;
import com.SecBank.pro.Models.Enums.StatusTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TicketSupportRepo extends JpaRepository<TicketSupport, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select ticket from TicketSupport ticket where ticket.id = :id")
    Optional<TicketSupport> findByIdForUpdate(Long id);

    List<TicketSupport> findAllByOrderByDateOuvertureDesc();

    List<TicketSupport> findByReclamationClientEmailOrderByDateOuvertureDesc(String email);

    List<TicketSupport> findByAgentsuppEmailIgnoreCaseOrderByDateOuvertureDesc(String email);

    /** Nombre de tickets dans l'un des statuts donnes (usage : tickets encore ouverts). */
    long countByStatusIn(Collection<StatusTicket> statuts);
}
