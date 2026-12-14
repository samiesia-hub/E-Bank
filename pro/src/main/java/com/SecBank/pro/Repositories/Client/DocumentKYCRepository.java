package com.SecBank.pro.Repositories.Client;

import com.SecBank.pro.Models.Cliens.DocumentKYC;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentKYCRepository extends JpaRepository<DocumentKYC, Long> {
    List<DocumentKYC> findByDossierId(Long dossierId);
}
