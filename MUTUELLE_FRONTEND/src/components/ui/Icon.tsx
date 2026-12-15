import React from "react";
import { Feather } from "@expo/vector-icons";

/** Icônes au trait (Feather), proches des icônes lucide du design d'origine. */
export type IconName = keyof typeof Feather.glyphMap;
export const Icon: React.FC<{ name: IconName; size?: number; color?: string }> = ({ name, size = 18, color }) => (
  <Feather name={name} size={size} color={color} />
);
