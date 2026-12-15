import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "./src/session/SessionContext";
import RootNavigator from "./src/navigation/RootNavigator";
import { useAppFonts } from "./src/theme/fonts";
import { Loader } from "./src/components/ui";

const queryClient = new QueryClient({
  // Une panne est affichée tout de suite avec « Réessayer » ; les données sont relues après chaque écriture.
  defaultOptions: { queries: { retry: 0, refetchOnWindowFocus: false, staleTime: 15_000 } },
});

export default function App() {
  const ready = useAppFonts();
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {!ready ? <Loader full label="Chargement…" /> : (
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <RootNavigator />
          </SessionProvider>
        </QueryClientProvider>
      )}
    </SafeAreaProvider>
  );
}
