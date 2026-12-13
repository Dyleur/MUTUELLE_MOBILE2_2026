import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View } from "react-native";
import { useAuthContext } from "../context/AuthContext";
import { useAppContext } from "../context/AppContext";
import { canAdminWrite, getAdminRole } from "../utils/roles";

// Screens
import AdminDashboardScreen from "../screens/admin/AdminDashboardScreen";
import SettingsScreen from "../screens/admin/SettingsScreen";
import RenflouementScreen from "../screens/admin/RenflouementScreen";
import ManagementHubScreen from "../screens/admin/ManagementHubScreen";
import BilansScreen from "../screens/admin/BilansScreen";
import MemberDashboardScreen from "../screens/member/MemberDashboardScreen";
import MemberHistoryScreen from "../screens/member/MemberHistoryScreen";
import MemberSettingsScreen from "../screens/member/MemberSettingsScreen";
import ChatbotFAB from "../components/ChatbotFAB";
import { TabBar } from "../components/ui";

const Tab = createBottomTabNavigator();

/** Onglet qui ouvre un écran de la pile (modal) au lieu de s'afficher lui-même. */
const EmptyTab = () => null;

/**
 * Trois espaces distincts (cf. docs/NAVIGATION_MAP.md) :
 *  - Espace d'administration  : Secrétaire Générale (écriture)
 *  - Tableau de bord          : Président, Trésorier, Commissaire (lecture seule)
 *  - Espace membre            : Membre
 */
export default function TabNavigator() {
  const { user } = useAuthContext();
  const appContext: any = useAppContext();
  const isAdmin = !!user?.is_administrateur;
  const writer = isAdmin && canAdminWrite(getAdminRole(user, appContext?.adminProfile));

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        initialRouteName="Accueil"
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <TabBar {...props} />}
      >
        {isAdmin && writer && (
          // 👑 ESPACE D'ADMINISTRATION — Secrétaire Générale
          <>
            <Tab.Screen name="Accueil" component={AdminDashboardScreen} options={{ title: "Accueil" }} />
            <Tab.Screen name="Gestion" component={ManagementHubScreen} options={{ title: "Gestion" }} />
            <Tab.Screen name="RenflouementTab" component={RenflouementScreen} initialParams={{ asTab: true }} options={{ title: "Renflouement" }} />
            <Tab.Screen name="ParamètresAdmin" component={SettingsScreen} options={{ title: "Paramètres" }} />
          </>
        )}
        {isAdmin && !writer && (
          // 📊 TABLEAU DE BORD — lecture seule (Président, Trésorier, Commissaire)
          <>
            <Tab.Screen name="Accueil" component={AdminDashboardScreen} options={{ title: "Tableau de bord" }} />
            <Tab.Screen name="Modules" component={ManagementHubScreen} options={{ title: "Modules" }} />
            <Tab.Screen name="BilansTab" component={BilansScreen} initialParams={{ asTab: true }} options={{ title: "Bilans" }} />
            <Tab.Screen name="ParamètresAdmin" component={SettingsScreen} options={{ title: "Paramètres" }} />
          </>
        )}
        {!isAdmin && (
          // 👤 ESPACE MEMBRE
          <>
            <Tab.Screen name="Accueil" component={MemberDashboardScreen} options={{ title: "Accueil" }} />
            <Tab.Screen name="Historique" component={MemberHistoryScreen} options={{ title: "Historique" }} />
            <Tab.Screen
              name="Assistant"
              component={EmptyTab}
              options={{ title: "Assistant" }}
              listeners={({ navigation }) => ({
                tabPress: (e) => {
                  e.preventDefault();
                  navigation.navigate("Chatbot");
                },
              })}
            />
            <Tab.Screen name="Paramètres" component={MemberSettingsScreen} options={{ title: "Profil" }} />
          </>
        )}
      </Tab.Navigator>
      <ChatbotFAB />
    </View>
  );
}
