package com.SecBank.pro.Repositories.Admin;

import com.SecBank.pro.Models.Admin.TicketNoteInterne;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TicketNoteInterneRepo extends JpaRepository<TicketNoteInterne, Long> {
    List<TicketNoteInterne> findByTicketIdOrderByDateCreationAscIdAsc(Long ticketId);
}
