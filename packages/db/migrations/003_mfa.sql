ALTER TABLE sessions ADD COLUMN mfa_verified boolean NOT NULL DEFAULT false;

CREATE TABLE mfa_keys (
    id boolean PRIMARY KEY CHECK (id),
    fingerprint text NOT NULL
);

CREATE TABLE mfa_factors (
    user_id uuid PRIMARY KEY REFERENCES users (id),
    sealed_secret text NOT NULL,
    enrolled_at timestamptz,
    pending_until timestamptz NOT NULL,
    last_step bigint NOT NULL DEFAULT -1
);

CREATE TABLE mfa_recovery_codes (
    user_id uuid NOT NULL REFERENCES mfa_factors (user_id) ON DELETE CASCADE,
    digest text NOT NULL,
    PRIMARY KEY (user_id, digest)
);

GRANT SELECT, INSERT ON mfa_keys TO cw_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON mfa_factors TO cw_app;
GRANT SELECT, INSERT, DELETE ON mfa_recovery_codes TO cw_app;
