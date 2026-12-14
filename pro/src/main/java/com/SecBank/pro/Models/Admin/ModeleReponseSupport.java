package com.SecBank.pro.Models.Admin;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "modele_reponse_support")
@Getter
@Setter
public class ModeleReponseSupport {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 80)
    private String nom;
    @Column(nullable = false, length = 4000)
    private String texte;
    @Version
    private Long version;
}
