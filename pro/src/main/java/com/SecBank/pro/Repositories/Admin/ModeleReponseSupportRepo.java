package com.SecBank.pro.Repositories.Admin;

import com.SecBank.pro.Models.Admin.ModeleReponseSupport;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface ModeleReponseSupportRepo extends JpaRepository<ModeleReponseSupport, Long> {
    List<ModeleReponseSupport> findAllByOrderByNomAscIdAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select modele from ModeleReponseSupport modele where modele.id = :id")
    Optional<ModeleReponseSupport> findByIdForUpdate(Long id);
}
