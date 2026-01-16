/**
 * API Client for TaskClarify Mobile
 * Handles all API communication with backend routes
 * Includes retry logic, error handling, and usage validation
 * 
 * SECURITY NOTE: Currently falls back to direct Groq API calls when API_BASE_URL is not set.
 * For full security, set EXPO_PUBLIC_API_URL to your backend domain and ensure backend
 * routes accept Authorization headers (Bearer tokens) from mobile clients.
 * Backend routes currently use cookie-based auth which doesn't work well for mobile.
 */

import { supabase } from './supabase';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL; // If set, will use backend routes
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface ApiError {
  type: 'network' | 'rate_limit' | 'api' | 'parsing' | 'auth' | 'validation' | 'unknown';
  message: string;
  statusCode?: number;
  retryable: boolean;
}

export class ApiClient {
  /**
   * Get auth headers for backend requests
   */
  private static async getAuthHeaders(): Promise<Record<string, string>> {
    if (!API_BASE_URL) return {};
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        return {
          'Authorization': `Bearer ${session.access_token}`,
        };
      }
    } catch (error) {
      console.warn('Failed to get auth session:', error);
    }
    
    return {};
  }

  /**
   * Make API request with retry logic and error handling
   */
  private static async request<T>(
    endpoint: string,
    options: RequestInit,
    retries = 3
  ): Promise<T> {
    // If no API_BASE_URL, throw error - should use direct calls instead
    if (!API_BASE_URL) {
      throw new Error('Backend API URL not configured. Using direct API calls.');
    }

    let lastError: Error | null = null;
    const authHeaders = await this.getAuthHeaders();

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
            ...options.headers,
          },
        });

        // Handle rate limiting
        if (response.status === 429) {
          const retryAfter = response.headers.get('Retry-After');
          const delay = retryAfter ? parseInt(retryAfter) * 1000 : Math.pow(2, attempt) * 1000;
          
          if (attempt < retries) {
            await this.delay(delay);
            continue;
          }
          
          throw this.createError('rate_limit', 'Rate limit exceeded. Please try again later.', 429);
        }

        // Handle auth errors
        if (response.status === 401 || response.status === 403) {
          throw this.createError('auth', 'Authentication required. Please log in.', response.status);
        }

        // Handle validation errors
        if (response.status === 400) {
          const data = await response.json().catch(() => ({}));
          throw this.createError('validation', data.error || 'Invalid request', 400);
        }

        // Handle server errors (retry these)
        if (response.status >= 500) {
          if (attempt < retries) {
            await this.delay(Math.pow(2, attempt) * 1000); // Exponential backoff
            continue;
          }
          throw this.createError('api', 'Server error. Please try again later.', response.status, true);
        }

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw this.createError('api', data.error || `Request failed: ${response.statusText}`, response.status);
        }

        return await response.json();
      } catch (error: any) {
        lastError = error;
        
        // Don't retry on validation/auth errors
        if (error.type === 'validation' || error.type === 'auth' || error.type === 'rate_limit') {
          throw error;
        }

        // Check if it's a network error
        if (!error.type && (error.message?.includes('Network') || error.message?.includes('fetch'))) {
          if (attempt < retries) {
            await this.delay(Math.pow(2, attempt) * 1000);
            continue;
          }
          throw this.createError('network', 'Network error. Please check your connection.', undefined, true);
        }

        // Last attempt
        if (attempt === retries) {
          throw error.type ? error : this.createError('unknown', error.message || 'Request failed', undefined, true);
        }
      }
    }

    throw lastError || this.createError('unknown', 'Request failed after retries', undefined, false);
  }

  private static createError(
    type: ApiError['type'],
    message: string,
    statusCode?: number,
    retryable = false
  ): ApiError {
    const error: ApiError = {
      type,
      message,
      statusCode,
      retryable,
    };
    return error;
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check usage before making API call
   */
  static async checkUsage(): Promise<{ allowed: boolean; used: number; limit: number; remaining: number }> {
    try {
      const response = await this.request<{ used: number; limit: number; remaining: number }>(
        '/usage',
        { method: 'GET' },
        0 // Don't retry usage checks
      );
      
      return {
        allowed: response.remaining > 0,
        used: response.used,
        limit: response.limit,
        remaining: response.remaining,
      };
    } catch (error: any) {
      // If usage check fails, allow the request but log the error
      console.warn('Usage check failed:', error);
      return { allowed: true, used: 0, limit: 5, remaining: 5 }; // Default fallback
    }
  }

  /**
   * Increment usage after successful generation
   */
  static async incrementUsage(): Promise<void> {
    try {
      await this.request('/usage', { method: 'POST' }, 1); // Single retry for usage increment
    } catch (error) {
      // Non-critical error - log but don't block user
      console.warn('Failed to increment usage:', error);
    }
  }

  /**
   * Format notes (Clarify Tasks)
   * NOTE: Currently uses direct API calls if API_BASE_URL not set
   */
  static async formatNotes(notes: string, taskType?: string): Promise<any> {
    if (!API_BASE_URL) {
      // Fallback to direct calls - this is a security issue but works for now
      throw new Error('Backend API not configured. Please set EXPO_PUBLIC_API_URL.');
    }
    return this.request('/format', {
      method: 'POST',
      body: JSON.stringify({ notes, taskType }),
    });
  }

  /**
   * Generate SOP
   */
  static async generateSOP(notes: string): Promise<any> {
    if (!API_BASE_URL) {
      throw new Error('Backend API not configured. Please set EXPO_PUBLIC_API_URL.');
    }
    return this.request('/generate-sop', {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  }

  /**
   * Generate Blame-Proof Docs
   */
  static async generateBlameProofDocs(input: string): Promise<any> {
    if (!API_BASE_URL) {
      throw new Error('Backend API not configured. Please set EXPO_PUBLIC_API_URL.');
    }
    return this.request('/generate-blameproof-docs', {
      method: 'POST',
      body: JSON.stringify({ input }),
    });
  }

  /**
   * Generate Meeting Minutes
   */
  static async generateMeetingMinutes(transcript: string): Promise<any> {
    if (!API_BASE_URL) {
      throw new Error('Backend API not configured. Please set EXPO_PUBLIC_API_URL.');
    }
    return this.request('/process-minutes', {
      method: 'POST',
      body: JSON.stringify({ transcript }),
    });
  }

  /**
   * Transcribe audio
   */
  static async transcribeAudio(audioUri: string): Promise<string> {
    if (!API_BASE_URL) {
      throw new Error('Backend API not configured. Please set EXPO_PUBLIC_API_URL.');
    }
    return this.request('/transcribe', {
      method: 'POST',
      body: JSON.stringify({ audioUri }),
    });
  }
}
