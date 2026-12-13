package com.SecBank.pro.Models.Admin;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.Date;

@Entity
@Table(name = "ticket_note_interne")
@Getter
@Setter
public class TicketNoteInterne {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "ticket_id", nullable = false)
    private TicketSupport ticket;
    @Column(nullable = false)
    private String auteur;
    @Column(nullable = false, length = 4000)
    private String contenu;
    @Column(nullable = false)
    private Date dateCreation;
}
