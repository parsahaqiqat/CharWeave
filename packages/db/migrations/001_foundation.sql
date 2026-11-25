CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
    email text NOT NULL,
    display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 80),
    is_admin boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE credentials (
    user_id uuid PRIMARY KEY REFERENCES users (id),
    password_hash text NOT NULL,
    temporary_until timestamptz
);

CREATE TABLE sessions (
    token_digest text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users (id),
    csrf_token text NOT NULL,
    expires_at timestamptz NOT NULL,
    last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expiry ON sessions (expires_at);

CREATE TABLE workspaces (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 180),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 48),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE workspace_members (
    workspace_id uuid REFERENCES workspaces (id) ON DELETE CASCADE,
    user_id uuid REFERENCES users (id),
    role text NOT NULL CHECK (role IN ('admin', 'member')),
    PRIMARY KEY (workspace_id, user_id)
);
CREATE INDEX workspace_members_user ON workspace_members (user_id, workspace_id);

CREATE TABLE projects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces (id),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 180),
    key text NOT NULL UNIQUE CHECK (key ~ '^[A-Z][A-Z0-9]{1,9}$'),
    description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, id)
);

CREATE TABLE project_members (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role text NOT NULL CHECK (role IN ('admin', 'contributor', 'viewer')),
    PRIMARY KEY (project_id, user_id),
    FOREIGN KEY (workspace_id, project_id) REFERENCES projects (workspace_id, id) ON DELETE CASCADE,
    FOREIGN KEY (workspace_id, user_id) REFERENCES workspace_members (workspace_id, user_id) ON DELETE CASCADE
);
CREATE INDEX project_members_user ON project_members (user_id, project_id);

CREATE TABLE collections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects (id),
    name text NOT NULL,
    UNIQUE (project_id, id)
);

CREATE TABLE project_counters (
    project_id uuid PRIMARY KEY REFERENCES projects (id),
    next_number int NOT NULL DEFAULT 1 CHECK (next_number >= 1)
);

CREATE TABLE issues (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    collection_id uuid NOT NULL,
    number int NOT NULL CHECK (number > 0),
    title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 180),
    description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 12000),
    type text NOT NULL CHECK (type IN ('task', 'bug', 'story')),
    status text NOT NULL CHECK (status IN ('todo', 'in_progress', 'done')),
    priority text NOT NULL CHECK (priority IN ('urgent', 'high', 'normal', 'low')),
    due_date date,
    reporter_id uuid NOT NULL REFERENCES users (id),
    version int NOT NULL DEFAULT 1 CHECK (version > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (workspace_id, project_id) REFERENCES projects (workspace_id, id),
    FOREIGN KEY (project_id, collection_id) REFERENCES collections (project_id, id),
    UNIQUE (project_id, number)
);
CREATE INDEX issues_project_status_number ON issues (project_id, status, number);

CREATE TABLE issue_creations (
    user_id uuid REFERENCES users (id),
    project_id uuid REFERENCES projects (id),
    idempotency_key text,
    request_digest text NOT NULL,
    issue_id uuid NOT NULL REFERENCES issues (id),
    expires_at timestamptz NOT NULL DEFAULT now() + interval '1 day',
    PRIMARY KEY (user_id, project_id, idempotency_key)
);
CREATE INDEX issue_creations_expiry ON issue_creations (expires_at);

CREATE TABLE domain_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    issue_id uuid NOT NULL REFERENCES issues (id),
    user_id uuid NOT NULL REFERENCES users (id),
    type text NOT NULL,
    version int NOT NULL,
    payload jsonb NOT NULL DEFAULT '{}',
    occurred_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (issue_id, version)
);

CREATE TABLE audit_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id uuid REFERENCES users (id),
    source text NOT NULL CHECK (source IN ('cli', 'api')),
    action text NOT NULL,
    target_id uuid,
    request_id text,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_created ON audit_events (created_at DESC, id);

GRANT SELECT ON users, credentials, sessions, workspaces, workspace_members, projects,
    project_members, collections, project_counters, issues, issue_creations, audit_events TO cw_app;
GRANT INSERT ON users, credentials, sessions, workspaces, workspace_members, projects,
    project_members, collections, project_counters, issues, issue_creations, domain_events, audit_events TO cw_app;
GRANT UPDATE ON credentials, sessions, project_members, project_counters, issues TO cw_app;
GRANT DELETE ON sessions, workspace_members, project_members, issue_creations TO cw_app;
