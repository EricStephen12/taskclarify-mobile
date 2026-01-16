import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Validate Supabase config - use placeholder values if missing to prevent crashes
const isValidConfig = supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http');

if (!isValidConfig) {
  if (!supabaseUrl) console.warn('🚨 EXPO_PUBLIC_SUPABASE_URL is missing!');
  if (!supabaseAnonKey) console.warn('🚨 EXPO_PUBLIC_SUPABASE_ANON_KEY is missing!');
  console.warn('Config is missing. If this is a standalone build, ensure EAS Secrets are set.');
}

const ExpoSecureStoreAdapter = {
  getItem: async (key: string) => {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          return localStorage.getItem(key);
        }
        return null;
      }
      if (SecureStore) {
        return await SecureStore.getItemAsync(key);
      }
      return null;
    } catch (error) {
      console.warn('SecureStore getItem error:', error);
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, value);
        }
        return;
      }
      if (SecureStore) {
        await SecureStore.setItemAsync(key, value);
      }
    } catch (error) {
      console.warn('SecureStore setItem error:', error);
      // Don't throw - fail gracefully
    }
  },
  removeItem: async (key: string) => {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(key);
        }
        return;
      }
      if (SecureStore) {
        await SecureStore.deleteItemAsync(key);
      }
    } catch (error) {
      console.warn('SecureStore removeItem error:', error);
      // Don't throw - fail gracefully
    }
  },
};

// Create client with safe fallback values to prevent crashes
// Using placeholder values that won't crash but will fail gracefully on API calls
let supabaseClient;
try {
  supabaseClient = createClient(
    isValidConfig ? supabaseUrl : 'https://placeholder.supabase.co',
    isValidConfig ? supabaseAnonKey : 'placeholder-key',
    {
      auth: {
        storage: ExpoSecureStoreAdapter,
        autoRefreshToken: isValidConfig || undefined,
        persistSession: isValidConfig || undefined,
        detectSessionInUrl: false,
      },
    }
  );
} catch (error) {
  console.error('Failed to create Supabase client:', error);
  // Create a minimal mock client to prevent crashes
  supabaseClient = {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => { } } } }),
      getUser: async () => ({ data: { user: null }, error: null }),
    },
  } as any;
}

export const supabase = supabaseClient;
