ALTER TABLE history
    ADD COLUMN event_id UUID,
    ADD CONSTRAINT history_event_id_key UNIQUE (event_id);
