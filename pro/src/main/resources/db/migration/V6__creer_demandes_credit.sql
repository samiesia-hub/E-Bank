CREATE SEQUENCE IF NOT EXISTS demande_credit_seq
    START WITH 1
    INCREMENT BY 50;

CREATE TABLE IF NOT EXISTS demande_credit (
    id bigint NOT NULL,
    montant numeric(19,2) NOT NULL,
    duree_mois integer NOT NULL,
    motif character varying(1000) NOT NULL,
    statut character varying(30) NOT NULL,
    date_demande timestamp(6) without time zone NOT NULL,
    client_id bigint NOT NULL,

    CONSTRAINT demande_credit_pkey PRIMARY KEY (id),
    CONSTRAINT ck_demande_credit_montant CHECK (montant > 0),
    CONSTRAINT ck_demande_credit_duree CHECK (duree_mois >= 6 AND duree_mois <= 360),
    CONSTRAINT fk_demande_credit_client
        FOREIGN KEY (client_id)
        REFERENCES client (user_id)
);

CREATE INDEX IF NOT EXISTS idx_demande_credit_client_date
    ON demande_credit (client_id, date_demande DESC);