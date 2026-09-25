import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { ToastProvider } from '@/components/ui/toast';
import { QueryProvider, useOnboardingStatus } from '@/lib/query';
import { useAuth } from '@/lib/auth-store';
import { colors } from '@/constants/tokens';

void SplashScreen.preventAutoHideAsync();

function Gate({ children }: { children: React.ReactNode }) {
  const segments = useSegments();
  const router = useRouter();
  const { token, initialized, initialize } = useAuth();
  const inAuth = segments[0] === '(auth)';
  const inOnboarding = segments[0] === '(onboarding)';
  const status = useOnboardingStatus(initialized && !!token && !inAuth);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (!initialized) return;
    if (!token && !inAuth) {
      router.replace('/(auth)/login');
    } else if (token && inAuth) {
      router.replace('/(tabs)');
    } else if (token && status.data && !status.data.completed && !inOnboarding && !inAuth) {
      router.replace('/(onboarding)/onboarding');
    }
  }, [initialized, token, status.data, inAuth, inOnboarding, router]);

  useEffect(() => {
    if (initialized) void SplashScreen.hideAsync();
  }, [initialized]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryProvider>
          <ToastProvider>
            <Gate>
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.bg },
                  animation: 'slide_from_right',
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="(auth)/login" options={{ animation: 'fade' }} />
                <Stack.Screen name="(auth)/register" options={{ animation: 'fade' }} />
                <Stack.Screen name="(onboarding)/onboarding" options={{ animation: 'fade' }} />
                <Stack.Screen name="opportunities" />
                <Stack.Screen name="notifications" />
                <Stack.Screen name="profile" />
                <Stack.Screen name="settings" />
              </Stack>
            </Gate>
          </ToastProvider>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
