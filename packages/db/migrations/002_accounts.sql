ALTER TABLE users
  ADD COLUMN state text NOT NULL DEFAULT 'active'
    CHECK (state IN ('provisioned', 'active', 'suspended', 'archived')),
  ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK (revision > 0);

ALTER TABLE audit_events ADD COLUMN reason text CHECK (char_length(reason) <= 500);

GRANT UPDATE (username, display_name, email, state, revision) ON users TO cw_app;
