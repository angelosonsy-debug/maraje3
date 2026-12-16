import React, { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { I18nManager } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, useFonts } from "@expo-google-fonts/cairo";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider } from "@/state/auth-context";
import { LibraryProvider } from "@/state/library-context";
import { initializeAds } from "@/lib/ads";
import { setBaseUrl } from "@workspace/api-client-react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Sentry from "@sentry/react-native";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

// Crash reporting (see docs/crash-reporting.md). No-op with no DSN set — the
// app behaves exactly as it did before Sentry was added. Initialized here,
// at module scope, so it's armed before anything else in this file runs —
// including a crash that happens during the very first render, which is
// exactly the kind of crash this was added to catch (see docs/crash-reporting.md
// for why: the app currently force-closes on open for an unknown reason, and
// no device/adb access has been available to read a logcat crash trace).
const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    // This app has no performance-monitoring need yet; tracing/profiling
    // cost quota for no benefit here, so both are off.
    tracesSampleRate: 0,
  });
}

I18nManager.allowRTL(true);
if (!I18nManager.isRTL) I18nManager.forceRTL(true);

const domain = process.env.EXPO_PUBLIC_DOMAIN;
if (domain) setBaseUrl(`https://${domain}`);

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false, headerBackTitle: "رجوع" }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="search" />
      <Stack.Screen name="subject/[id]" />
      <Stack.Screen name="material/[id]" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="upload" />
      <Stack.Screen name="contributor/[id]" />
      <Stack.Screen name="leaderboard" />
      <Stack.Screen name="requests" />
      <Stack.Screen name="new-request" />
      <Stack.Screen name="exams" />
      <Stack.Screen name="flashcards/[subjectId]" />
      <Stack.Screen name="flashcards/deck/[id]" />
      <Stack.Screen name="flashcards/new" />
      <Stack.Screen name="premium" />
      <Stack.Screen name="about" />
      <Stack.Screen name="admin" />
    </Stack>
  );
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    void initializeAds();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <LibraryProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardProvider>
                  <RootLayoutNav />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </LibraryProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

// Sentry.wrap adds automatic native-crash/JS-error capture and attaches a
// root-level error boundary of its own. It's a no-op passthrough when Sentry
// was never initialized (no DSN), so this is safe either way.
export default sentryDsn ? Sentry.wrap(RootLayout) : RootLayout;
