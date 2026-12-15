-- =====================================================================
-- V30 — Index de restitution (lots L12 et L16, besoins BF-14, BF-20 à BF-22)
-- Responsable : FOSSO STEPHANE
-- Référence   : Cadrage général DG-02 §8 — « Index destinés aux bilans et
--               à l'historique ; aucune donnée métier ajoutée. »
--
-- Objet : accélérer les trois lectures du lot
--           1. journal filtré (type, période, exercice, session) ;
--           2. historique d'un membre, trié du plus récent au plus ancien ;
--           3. agrégats de bilan par exercice et par session.
--
-- Précaution : migration de STRUCTURE uniquement, aucune écriture de données.
--
-- Retour arrière :
--   DROP INDEX idx_operations_membre_date ON operations;
--   DROP INDEX idx_operations_exercice_type ON operations;
--   DROP INDEX idx_operations_session_type ON operations;
--   DROP INDEX idx_operations_date ON operations;
--   DROP INDEX idx_operations_type_sens ON operations;
--   DROP INDEX idx_operations_parente ON operations;
--   DELETE FROM flyway_schema_history WHERE version = '30';
-- =====================================================================

-- 1. Historique d'un membre (BF-20, BF-22) : GET /api/operations/membre/{id}
CREATE INDEX idx_operations_membre_date
    ON operations (membre_id, date_operation);

-- 2. Bilan d'exercice (BF-14) : agrégats par nature sur un exercice
CREATE INDEX idx_operations_exercice_type
    ON operations (exercice_id, type_operation);

-- 3. Bilan de session (BF-14) : agapè, aides, intérêts d'une session
CREATE INDEX idx_operations_session_type
    ON operations (session_id, type_operation);

-- 4. Journal global ordonné par période
CREATE INDEX idx_operations_date
    ON operations (date_operation);

-- 5. Filtre « type + sens » du journal
CREATE INDEX idx_operations_type_sens
    ON operations (type_operation, sens);

-- 6. Remontée des écritures filles vers leur écriture parente (règle 4.3.2)
CREATE INDEX idx_operations_parente
    ON operations (operation_parente_id);
