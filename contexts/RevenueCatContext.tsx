import { supabase } from '@/lib/supabase';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface RevenueCatContextType {
  isInitialized: boolean;
  isPro: boolean;
  customerInfo: null;
  offerings: null;
  isLoading: boolean;
  error: string | null;
  purchase: (pkg: any) => Promise<{ success: boolean; error?: string }>;
  restore: () => Promise<{ success: boolean; isPro: boolean; error?: string }>;
  refreshStatus: () => Promise<void>;
}

const RevenueCatContext = createContext<RevenueCatContextType | undefined>(undefined);

export function RevenueCatProvider({ children }: { children: React.ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check Supabase profiles.is_pro (for web Paddle subscriptions)
  const checkSupabaseProStatus = async (): Promise<boolean> => {
    try {
      if (!supabase || typeof supabase.auth?.getUser !== 'function') {
        return false;
      }

      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) return false;

      if (!supabase.from || typeof supabase.from !== 'function') {
        return false;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('is_pro')
        .eq('id', user.id)
        .maybeSingle(); // Use maybeSingle instead of single to prevent crashes

      if (profileError) {
        console.warn('Error fetching profile:', profileError);
        return false;
      }

      return profile?.is_pro || false;
    } catch (error) {
      console.warn('Error checking Pro status:', error);
      return false; // Fail gracefully - user is not Pro
    }
  };

  // Initialize - only check Supabase
  useEffect(() => {
    let subscription: any = null;
    
    const init = async () => {
      try {
        setIsLoading(true);
        setError(null);
        setIsInitialized(true);

        // Check Pro status from Supabase only
        const supabasePro = await checkSupabaseProStatus();
        setIsPro(supabasePro);
        console.log('Pro status - Supabase:', supabasePro);
      } catch (err: any) {
        console.error('Init error:', err);
        setError(err.message || 'Failed to initialize');
        setIsPro(false);
      } finally {
        setIsLoading(false);
      }
    };

    init();

    // Listen for auth changes
    try {
      if (supabase && typeof supabase.auth?.onAuthStateChange === 'function') {
        const { data } = supabase.auth.onAuthStateChange(async (event: string, session: any) => {
          try {
            if (event === 'SIGNED_IN' && session?.user) {
              const supabasePro = await checkSupabaseProStatus();
              setIsPro(supabasePro);
            } else if (event === 'SIGNED_OUT') {
              setIsPro(false);
            }
          } catch (err) {
            console.warn('Failed on auth state change:', err);
            // Don't crash - just set to false
            setIsPro(false);
          }
        });
        subscription = data?.subscription || null;
      }
    } catch (err) {
      console.warn('Failed to set up auth state listener:', err);
      // Don't crash - auth listener is optional
    }

    return () => {
      if (subscription && typeof subscription.unsubscribe === 'function') {
        subscription.unsubscribe();
      }
    };
  }, []);

  const purchase = useCallback(async (pkg: any) => {
    return { success: false, error: 'In-app purchases not available' };
  }, []);

  const restore = useCallback(async () => {
    return { success: false, isPro: false, error: 'In-app purchases not available' };
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const supabasePro = await checkSupabaseProStatus();
      setIsPro(supabasePro);
      console.log('Refreshed Pro status - Supabase:', supabasePro);
    } catch (err) {
      console.error('Failed to refresh status:', err);
    }
  }, []);

  return (
    <RevenueCatContext.Provider
      value={{
        isInitialized,
        isPro,
        customerInfo: null,
        offerings: null,
        isLoading,
        error,
        purchase,
        restore,
        refreshStatus,
      }}
    >
      {children}
    </RevenueCatContext.Provider>
  );
}

export function useRevenueCat() {
  const context = useContext(RevenueCatContext);
  if (context === undefined) {
    // Return safe defaults instead of throwing to prevent crashes
    console.warn('useRevenueCat must be used within a RevenueCatProvider');
    return {
      isInitialized: true,
      isPro: false,
      customerInfo: null,
      offerings: null,
      isLoading: false,
      error: null,
      purchase: async () => ({ success: false, error: 'Not initialized' }),
      restore: async () => ({ success: false, isPro: false, error: 'Not initialized' }),
      refreshStatus: async () => {},
    };
  }
  return context;
}
