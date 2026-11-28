CREATE TABLE mcp_connections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    project_id uuid NOT NULL,
    label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 64),
    token_digest text NOT NULL UNIQUE,
    scopes text[] NOT NULL CHECK (cardinality(scopes) BETWEEN 1 AND 9),
    account_revision integer NOT NULL,
    expires_at timestamptz NOT NULL,
    FOREIGN KEY (project_id, user_id) REFERENCES project_members (project_id, user_id) ON DELETE CASCADE
);
CREATE INDEX mcp_connections_user ON mcp_connections (user_id, expires_at);
CREATE INDEX mcp_connections_membership ON mcp_connections (project_id, user_id);
GRANT SELECT, INSERT, DELETE ON mcp_connections TO cw_app;
