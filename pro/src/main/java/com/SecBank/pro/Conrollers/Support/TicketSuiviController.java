package com.SecBank.pro.Conrollers.Support;

import com.SecBank.pro.Dtos.TicketResponse;
import com.SecBank.pro.Exceptions.DonneeInvalideException;
import com.SecBank.pro.Exceptions.ResourceNotFoundException;
import com.SecBank.pro.Models.Admin.TicketNoteInterne;
import com.SecBank.pro.Models.Admin.TicketSupport;
import com.SecBank.pro.Repositories.Admin.TicketNoteInterneRepo;
import com.SecBank.pro.Repositories.Admin.TicketSupportRepo;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/api/support/tickets/{id}")
public class TicketSuiviController {
    private final TicketSupportRepo tickets;
    private final TicketNoteInterneRepo notes;

    public TicketSuiviController(TicketSupportRepo tickets, TicketNoteInterneRepo notes) {
        this.tickets = tickets;
        this.notes = notes;
    }

    public record SuiviRequest(Date dateSuivi, String categorie) {}
    public record NoteRequest(String contenu) {}
    public record NoteResponse(Long id, String contenu, String auteur, Date dateCreation) {
        static NoteResponse depuis(TicketNoteInterne note) {
            return new NoteResponse(note.getId(), note.getContenu(), note.getAuteur(), note.getDateCreation());
        }
    }

    @PatchMapping("/suivi")
    @Transactional
    public TicketResponse suivi(@PathVariable Long id, @RequestBody SuiviRequest requete) {
        String categorie = requete.categorie() == null ? null : requete.categorie().trim();
        if (categorie != null && categorie.length() > 80) {
            throw new DonneeInvalideException("La categorie ne peut pas depasser 80 caracteres");
        }
        TicketSupport ticket = trouverTicket(id);
        ticket.setCategorie(categorie == null || categorie.isEmpty() ? null : categorie);
        ticket.setDateSuivi(requete.dateSuivi());
        return TicketResponse.depuis(tickets.save(ticket));
    }

    @GetMapping("/notes")
    @Transactional(readOnly = true)
    public List<NoteResponse> notes(@PathVariable Long id) {
        trouverTicket(id);
        return notes.findByTicketIdOrderByDateCreationAscIdAsc(id).stream().map(NoteResponse::depuis).toList();
    }

    @PostMapping("/notes")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public NoteResponse ajouterNote(@PathVariable Long id, @RequestBody NoteRequest requete, Authentication authentication) {
        String contenu = requete.contenu() == null ? "" : requete.contenu().trim();
        if (contenu.isEmpty() || contenu.length() > 4000) {
            throw new DonneeInvalideException("La note doit contenir entre 1 et 4000 caracteres");
        }
        TicketNoteInterne note = new TicketNoteInterne();
        note.setTicket(trouverTicket(id));
        note.setAuteur(authentication.getName());
        note.setContenu(contenu);
        note.setDateCreation(new Date());
        return NoteResponse.depuis(notes.save(note));
    }

    private TicketSupport trouverTicket(Long id) {
        return tickets.findById(id).orElseThrow(() -> new ResourceNotFoundException("Ticket introuvable avec id :" + id));
    }
}
