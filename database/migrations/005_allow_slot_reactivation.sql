ALTER TABLE slots
    DROP CONSTRAINT check_slot_configuration,
    ADD CONSTRAINT check_slot_configuration CHECK (
        slot_status IN ('ATIVO', 'INATIVO')
        AND (slot_name IS NOT NULL OR (slot_status = 'INATIVO' AND quantity = 0))
    );
