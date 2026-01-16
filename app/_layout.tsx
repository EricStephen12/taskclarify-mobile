import { ErrorBoundary } from '@/components/ErrorBoundary';
import { RevenueCatProvider } from '@/contexts/RevenueCatContext';
import { supabase } from '@/lib/supabase';
import { Session } from '@supabase/supabase-js';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

// Export expo-router's ErrorBoundary as fallback
export { ErrorBoundary as ExpoErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore errors from preventAutoHideAsync
});

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // Set up auth state listener first
    let subscription: { unsubscribe: () => void } | null = null;
    let splashTimeout: number | null = null;

    const init = async () => {
      try {
        // Check auth session with error handling - only if supabase is configured
        try {
          if (supabase && typeof supabase.auth?.getSession === 'function') {
            const { data: { session }, error } = await supabase.auth.getSession();
            if (error) {
              console.warn('Supabase session error:', error.message);
              setSession(null);
            } else {
              setSession(session);
            }
          } else {
            setSession(null);
          }
        } catch (sessionError) {
          console.warn('Supabase session fetch error:', sessionError);
          setSession(null);
          // Don't crash - auth is optional
        }
      } catch (error) {
        console.warn('Init error:', error);
      } finally {
        // Always hide splash screen after initialization
        splashTimeout = setTimeout(() => {
          SplashScreen.hideAsync().catch((err) => {
            console.warn('Error hiding splash screen:', err);
          });
        }, 500); // Small delay to ensure UI is ready
        setLoading(false);
      }
    };

    // Initialize - don't await to avoid blocking
    init().catch((err) => {
      console.warn('Init function error:', err);
    });

    try {
      // Safely set up auth state listener - only if supabase is properly configured
      if (supabase && typeof supabase.auth?.onAuthStateChange === 'function') {
        const { data } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
          try {
            setSession(session);
          } catch (stateError) {
            console.warn('Error updating session state:', stateError);
          }
        });
        subscription = data?.subscription || null;
      }
    } catch (error) {
      console.warn('Auth state change listener error:', error);
      // Don't crash - auth is optional
    }

    return () => {
      // Cleanup subscription
      try {
        if (subscription) {
          subscription.unsubscribe();
        }
      } catch (subscriptionError) {
        console.warn('Error cleaning up auth subscription:', subscriptionError);
      }
      // Cleanup timeout
      if (splashTimeout !== null) {
        clearTimeout(splashTimeout);
      }
    };
  }, []);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const isLanding = (segments as string[]).length === 0;
    const isPersonaSelection = segments[0] === 'persona-selection';

    // check if persona is set
    const checkPersona = async () => {
      const { getUserPreferences } = require('@/lib/persona');
      const prefs = await getUserPreferences();

      // If logged in but persona not set, go to persona selection
      if (session && !prefs?.isSet && !isPersonaSelection) {
        router.replace('/persona-selection');
        return;
      }

      // Not logged in - go directly to login (skip landing)
      if (!session && !inAuthGroup && !isPersonaSelection) {
        router.replace('/(auth)/login');
      }
      // Logged in and persona set - go to chat
      else if (session && prefs?.isSet && (inAuthGroup || isLanding || isPersonaSelection)) {
        router.replace('/(tabs)');
      }
    };

    checkPersona();
  }, [session, segments, loading]);

  if (loading) return null;

  return (
    <ErrorBoundary>
      <RevenueCatProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="persona-selection" options={{ gestureEnabled: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </RevenueCatProvider>
    </ErrorBoundary>
  );
}
