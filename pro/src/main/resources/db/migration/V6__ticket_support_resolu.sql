ALTER TABLE ticket_support DROP CONSTRAINT ticket_support_status_check;
ALTER TABLE ticket_support ADD CONSTRAINT ticket_support_status_check
    CHECK (status IN ('OUVERT', 'EN_TRAITEMENT', 'EN_ATTENTE_CLIENT', 'RESOLU', 'FERME'));
