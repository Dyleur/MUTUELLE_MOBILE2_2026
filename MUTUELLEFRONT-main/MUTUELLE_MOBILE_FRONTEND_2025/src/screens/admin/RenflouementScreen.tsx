import React from "react";
import FeatureScreenShell from "../../components/FeatureScreenShell";

/**
 * Renflouement — écriture réservée à la Secrétaire Générale, consultation pour
 * les autres responsables.
 * Route au contrat requise : `renflouements` (absente du backend canonique à ce jour).
 */
export default function RenflouementScreen() {
  return (
    <FeatureScreenShell
      featureKey="renflouement"
      pendingSections={[
        { title: "Appels de renflouement", icon: "megaphone-outline" },
        { title: "Paiements reçus", icon: "cash-outline" },
        { title: "Membres redevables", icon: "people-outline" },
      ]}
    />
  );
}
