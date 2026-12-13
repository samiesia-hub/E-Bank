package com.SecBank.pro.Models.Enums;

public enum StatutKYC {
    EN_ATTENTE,
    VALIDE,
    REJETE;

    public String statutClient() {
        return switch (this) {
            case EN_ATTENTE -> "PENDING";
            case VALIDE -> "VERIFIED";
            case REJETE -> "REJECTED";
        };
    }
}
