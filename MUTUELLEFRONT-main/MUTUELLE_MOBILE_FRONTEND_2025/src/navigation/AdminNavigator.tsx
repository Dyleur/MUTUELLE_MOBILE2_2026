import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import TabNavigator from "./TabNavigator";
import PinSetupRoute from "./PinSetupRoute";

// Écrans partagés
import ProfileScreen from "../screens/shared/ProfileScreen";
import ChatbotScreen from "../screens/shared/ChatbotScreen";
import SessionsScreen from "../screens/shared/SessionsScreen";
import MemberSettingsScreen from "../screens/member/MemberSettingsScreen";

// Modules d'administration
import InscriptionsScreen from "../screens/admin/InscriptionsScreen";
import SavingsScreen from "../screens/admin/SavingsScreen";
import AssistanceScreen from "../screens/admin/AssistanceScreen";
import SolidarityScreen from "../screens/admin/SolidarityScreen";
import LoansScreen from "../screens/admin/LoansScreen";
import RepaymentsScreen from "../screens/admin/RepaymentsScreen";
import MembersManagementScreen from "../screens/admin/MembersManagementScreen";
import MemberAccountsScreen from "../screens/admin/MemberAccountsScreen";
import RenflouementScreen from "../screens/admin/RenflouementScreen";
import BilansScreen from "../screens/admin/BilansScreen";
import AdminHistoryScreen from "../screens/admin/AdminHistoryScreen";

const Stack = createStackNavigator();

const card = { presentation: "card" as const, headerShown: false };
const modal = { presentation: "modal" as const, headerShown: false };

/**
 * Pile des responsables (Secrétaire Générale en écriture ; Président,
 * Trésorier, Commissaire en lecture seule — le mode est appliqué par chaque
 * écran via utils/roles). Carte complète : docs/NAVIGATION_MAP.md.
 */
export default function AdminNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, presentation: "modal" }}>
      <Stack.Screen name="MainTabs" component={TabNavigator} options={{ presentation: "card" }} />

      {/* Modules de gestion */}
      <Stack.Screen name="InscriptionsScreen" component={InscriptionsScreen} options={{ ...card, title: "Gestion des Inscriptions" }} />
      <Stack.Screen name="SavingsScreen" component={SavingsScreen} options={{ ...card, title: "Gestion des Épargnes" }} />
      <Stack.Screen name="AssistanceScreen" component={AssistanceScreen} options={{ ...card, title: "Gestion des Assistances" }} />
      <Stack.Screen name="SolidarityScreen" component={SolidarityScreen} options={{ ...card, title: "Fonds Social & Solidarité" }} />
      <Stack.Screen name="LoansScreen" component={LoansScreen} options={{ ...card, title: "Gestion des Emprunts" }} />
      <Stack.Screen name="RepaymentsScreen" component={RepaymentsScreen} options={{ ...card, title: "Gestion des Remboursements" }} />
      <Stack.Screen name="MembersManagement" component={MembersManagementScreen} options={{ ...card, title: "Gestion des Membres" }} />
      <Stack.Screen name="MemberAccounts" component={MemberAccountsScreen} options={{ ...card, title: "Comptes membres" }} />

      {/* Fonctions transverses */}
      <Stack.Screen name="Sessions" component={SessionsScreen} options={{ ...card, title: "Sessions" }} />
      <Stack.Screen name="Renflouement" component={RenflouementScreen} options={{ ...card, title: "Renflouement" }} />
      <Stack.Screen name="Bilans" component={BilansScreen} options={{ ...card, title: "Bilans" }} />
      <Stack.Screen name="HistoriqueAdmin" component={AdminHistoryScreen} options={{ ...card, title: "Historique" }} />

      {/* Profil, assistant, sécurité */}
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ ...modal, title: "Mon Profil" }} />
      <Stack.Screen name="EditProfile" component={MemberSettingsScreen} initialParams={{ fromStack: true }} options={{ ...card, title: "Modifier mon profil" }} />
      <Stack.Screen name="Chatbot" component={ChatbotScreen} options={{ ...modal, title: "Assistant" }} />
      {/* En-tête natif conservé : PinScreen n'a pas de bouton retour propre. */}
      <Stack.Screen name="Pin" component={PinSetupRoute} options={{ presentation: "modal", headerShown: true, title: "Code PIN", headerBackTitle: "Retour" }} />
    </Stack.Navigator>
  );
}
