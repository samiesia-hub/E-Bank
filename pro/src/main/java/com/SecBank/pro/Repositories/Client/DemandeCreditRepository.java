package com.SecBank.pro.Repositories.Client;

import com.SecBank.pro.Models.Cliens.DemandeCredit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DemandeCreditRepository extends JpaRepository<DemandeCredit, Long> {

    List<DemandeCredit> findByClientEmailOrderByDateDemandeDesc(String email);
}