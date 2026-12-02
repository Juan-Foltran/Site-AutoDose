ALTER TABLE slots
    ADD COLUMN slot_status VARCHAR(7) NOT NULL DEFAULT 'ATIVO',
    ALTER COLUMN slot_name DROP NOT NULL,
    ADD CONSTRAINT check_slot_configuration CHECK (
        (slot_status = 'ATIVO' AND slot_name IS NOT NULL)
        OR (slot_status = 'INATIVO' AND slot_name IS NULL AND quantity = 0)
    );
