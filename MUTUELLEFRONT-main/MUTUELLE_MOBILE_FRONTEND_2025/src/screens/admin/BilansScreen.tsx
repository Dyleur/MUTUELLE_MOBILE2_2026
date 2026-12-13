import React from "react";
import FeatureScreenShell from "../../components/FeatureScreenShell";

/**
 * Bilans — consultation (tous les responsables).
 * Route au contrat requise : `bilans` (absente du backend canonique à ce jour).
 * Aucun calcul n'est fait ici : les bilans seront lus tels que fournis par le service.
 */
export default function BilansScreen() {
  return (
    <FeatureScreenShell
      featureKey="bilans"
      pendingSections={[
        { title: "Bilan de la session", icon: "document-text-outline" },
        { title: "Bilan de l'exercice", icon: "folder-open-outline" },
        { title: "Bilans par membre", icon: "people-outline" },
        { title: "Export PDF", icon: "download-outline" },
      ]}
    />
  );
}
