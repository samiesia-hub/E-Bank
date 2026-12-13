package com.SecBank.pro.Repositories.Client;

import com.SecBank.pro.Models.Cliens.DossierKYC;
import com.SecBank.pro.Models.Enums.StatutKYC;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

public interface DossierKYCRepository extends JpaRepository<DossierKYC, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select dossier from DossierKYC dossier where dossier.id = :id")
    Optional<DossierKYC> findByIdForUpdate(Long id);

    List<DossierKYC> findByStatutKYCOrderByDateSoumissionAsc(StatutKYC statut);

    /** Nombre de dossiers dans un statut donne (usage : file d'attente KYC). */
    long countByStatutKYC(StatutKYC statut);
}
