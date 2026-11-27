CREATE TABLE teams (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
    UNIQUE (workspace_id, id)
);
CREATE UNIQUE INDEX teams_workspace_name ON teams (workspace_id, lower(name));

CREATE TABLE team_members (
    workspace_id uuid NOT NULL,
    team_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role text NOT NULL CHECK (role IN ('lead', 'member')),
    PRIMARY KEY (team_id, user_id),
    FOREIGN KEY (workspace_id, team_id) REFERENCES teams (workspace_id, id) ON DELETE CASCADE,
    FOREIGN KEY (workspace_id, user_id) REFERENCES workspace_members (workspace_id, user_id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX team_members_lead ON team_members (team_id) WHERE role = 'lead';
CREATE INDEX team_members_workspace_user ON team_members (workspace_id, user_id);

GRANT SELECT, INSERT ON teams TO cw_app;
GRANT UPDATE (name) ON teams TO cw_app;
GRANT SELECT, INSERT, DELETE ON team_members TO cw_app;
GRANT UPDATE (role) ON team_members TO cw_app;
