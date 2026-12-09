import React, { useEffect } from "react";
import { useAuthContext } from "../context/AuthContext";
import { usePinContext } from "../context/PinContext";
import AuthNavigator from "./AuthNavigator";
import MemberNavigator from "./MemberNavigator";
import AdminNavigator from "./AdminNavigator";
import PinScreen from "../screens/auth/PinScreen";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { COLORS } from "../constants/config";
import { USE_REAL_WEB_BACKEND } from "../constants/api";
import { registerForPushNotificationsAsync } from "../services/pushNotifications.service";

/**
 * AppNavigator centralise la logique de navigation selon l'état d'authentification et du PIN.
 */
export default function AppNavigator() {
  const { user, isLoading } = useAuthContext();
  const pinContext = usePinContext();
  // Le backend web réel n'a ni PIN ni endpoint de push : ces gardes sont désactivées.
  const requirePinSetup = USE_REAL_WEB_BACKEND ? false : pinContext.requirePinSetup;
  const requirePinEntry = USE_REAL_WEB_BACKEND ? false : pinContext.requirePinEntry;

  useEffect(() => {
    if (user && !USE_REAL_WEB_BACKEND) {
      registerForPushNotificationsAsync("");
    }
  }, [user]);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: COLORS.background,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Pas d'utilisateur = écrans d'auth
  if (!user) {
    return <AuthNavigator />;
  }

  // Utilisateur connecté : vérifier d'abord les exigences PIN
  // Si PIN requis (setup ou entry), afficher directement sans navigateur
  if (requirePinSetup || requirePinEntry) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <PinScreen mode={requirePinSetup ? "setup" : "enter"} />
      </View>
    );
  }

  // PIN validé → afficher le navigateur principal
  return (
    <View style={{ flex: 1 }}>
      {user.is_administrateur ? <AdminNavigator /> : <MemberNavigator />}
    </View>
  );
}
