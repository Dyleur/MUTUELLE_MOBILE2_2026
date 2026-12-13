import React from "react";
import PinScreen from "../screens/auth/PinScreen";

/**
 * Route « Pin » des piles admin et membre.
 * Composant stable (déclaré hors du rendu) pour éviter le remontage à chaque rendu.
 */
export default function PinSetupRoute(props: any) {
  return <PinScreen {...props} mode="setup" />;
}
