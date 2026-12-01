package com.SecBank.pro.Models.Cliens;

import com.SecBank.pro.Models.Enums.StatutDemandeCredit;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "demande_credit")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DemandeCredit {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal montant;

    @Column(nullable = false)
    private Integer dureeMois;

    @Column(nullable = false, length = 1000)
    private String motif;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutDemandeCredit statut;

    @Column(nullable = false)
    private LocalDateTime dateDemande;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private Client client;
}