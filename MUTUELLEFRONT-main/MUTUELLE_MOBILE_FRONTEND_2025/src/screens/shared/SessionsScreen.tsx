import React from "react";
import FeatureScreenShell from "../../components/FeatureScreenShell";

/**
 * Sessions — espace administration (écriture SG), tableau de bord (lecture)
 * et espace membre (consultation).
 * Route au contrat requise : `sessions` (absente du backend canonique à ce jour,
 * cf. docs/SIGNALEMENT_CHEF_DE_GROUPE.md).
 */
export default function SessionsScreen() {
  return (
    <FeatureScreenShell
      featureKey="sessions"
      pendingSections={[
        { title: "Session en cours", icon: "play-circle-outline" },
        { title: "Calendrier des sessions", icon: "calendar-outline" },
        { title: "Sessions clôturées", icon: "checkmark-done-outline" },
      ]}
    />
  );
}
