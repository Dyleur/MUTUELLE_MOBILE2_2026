import React from "react";
import { TouchableOpacity, StyleSheet, Animated, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING } from "../constants/config";
import { useNavigation } from "@react-navigation/native";
import { getAssistantStatus } from "../utils/assistantStatus";

export default function ChatbotFAB() {
  const navigation = useNavigation();
  // Disponibilité affichée honnêtement (sans déclencher l'initialisation du chat).
  const status = getAssistantStatus({ isInitialized: true });
  const configured = status.state !== "non_configure";
  const scaleValue = React.useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    // Animation de clic
    Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    (navigation as any).navigate("Chatbot");
  };

  return (
    <Animated.View style={[styles.fab, { transform: [{ scale: scaleValue }] }]}>
      <TouchableOpacity
        style={[styles.fabButton, !configured && { backgroundColor: COLORS.greyDark }]}
        onPress={handlePress}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Assistant — ${status.label}`}
      >
        <Ionicons name="chatbubbles" size={24} color="white" />
        {/* Pastille d'état : vert = service configuré, gris = clé absente */}
        <View style={[styles.statusDot, { backgroundColor: configured ? COLORS.success : COLORS.grey }]} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    bottom: 110, // Au-dessus de la tab bar avec marge
    left: SPACING.lg, // Déplacé à gauche pour ne pas gêner les boutons de droite
    zIndex: 999, // Légèrement en dessous des modales mais au-dessus de l'UI
  },
  statusDot: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "white",
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.shadowDark,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
});