package com.SecBank.pro.Dtos;

import java.math.BigDecimal;

public record CreerDemandeCreditRequest(
        BigDecimal montant,
        Integer dureeMois,
        String motif
) {
}