import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import TabNavigator from "./TabNavigator";
import PinSetupRoute from "./PinSetupRoute";

// Écrans partagés
import ProfileScreen from "../screens/shared/ProfileScreen";
import NotificationsScreen from "../screens/shared/NotificationsScreen";
import ChatbotScreen from "../screens/shared/ChatbotScreen";
import SessionsScreen from "../screens/shared/SessionsScreen";

const Stack = createStackNavigator();

const card = { presentation: "card" as const, headerShown: false };
const modal = { presentation: "modal" as const, headerShown: false };

/** Pile de l'espace membre. Carte complète : docs/NAVIGATION_MAP.md. */
export default function MemberNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, presentation: "modal" }}>
      <Stack.Screen name="MainTabs" component={TabNavigator} options={{ presentation: "card" }} />
      <Stack.Screen name="Sessions" component={SessionsScreen} options={{ ...card, title: "Sessions" }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ ...modal, title: "Mon Profil" }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ ...modal, title: "Notifications" }} />
      <Stack.Screen name="Chatbot" component={ChatbotScreen} options={{ ...modal, title: "Assistant" }} />
      {/* En-tête natif conservé : PinScreen n'a pas de bouton retour propre. */}
      <Stack.Screen name="Pin" component={PinSetupRoute} options={{ presentation: "modal", headerShown: true, title: "Code PIN", headerBackTitle: "Retour" }} />
    </Stack.Navigator>
  );
}
