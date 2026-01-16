/**
 * Improved AI Client with all fixes applied
 * - Usage validation before calls
 * - Retry logic with exponential backoff
 * - Better error handling and categorization
 * - Input validation
 * - Improved JSON parsing with fallbacks
 */

import { checkUsage, incrementUsage } from './usage';

export interface AIError {
  type: 'network' | 'rate_limit' | 'api' | 'parsing' | 'auth' | 'validation' | 'usage_limit' | 'unknown';
  message: string;
  retryable: boolean;
  originalError?: any;
}

// SECURITY NOTE: API key should ideally come from backend, not client
// For now using env var, but this should be moved to backend routes
function getApiKey(): string | null {
  const key = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (!key || key.trim() === '') {
    console.warn('GROQ API key not configured');
    return null;
  }
  return key;
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const REQUEST_TIMEOUT = 30000; // 30 seconds
const MAX_RETRIES = 3;
const MIN_INPUT_LENGTH = 2;
const MAX_INPUT_LENGTH = 10000;

/**
 * Validate input before processing
 */
export function validateInput(input: string, minLength = MIN_INPUT_LENGTH, maxLength = MAX_INPUT_LENGTH): { valid: boolean; error?: string } {
  const trimmed = input.trim();

  if (!trimmed) {
    return { valid: false, error: 'Input cannot be empty' };
  }

  if (trimmed.length < minLength) {
    return { valid: false, error: `Input must be at least ${minLength} characters. Please provide more details.` };
  }

  if (trimmed.length > maxLength) {
    return { valid: false, error: `Input is too long (${trimmed.length} characters). Maximum is ${maxLength} characters.` };
  }

  return { valid: true };
}

/**
 * Check usage limit before making API call
 */
export async function checkUsageBeforeCall(): Promise<{ allowed: boolean; error?: string; used?: number; remaining?: number }> {
  try {
    const usage = await checkUsage();

    if (usage.isPro) {
      return { allowed: true }; // Pro users have unlimited
    }

    if (usage.remaining <= 0) {
      return {
        allowed: false,
        error: `Monthly limit reached (${usage.used}/${usage.limit}). Upgrade to Pro for unlimited access.`,
        used: usage.used,
        remaining: usage.remaining,
      };
    }

    return {
      allowed: true,
      used: usage.used,
      remaining: usage.remaining,
    };
  } catch (error) {
    console.warn('Usage check failed:', error);
    // Allow request if usage check fails (graceful degradation)
    return { allowed: true };
  }
}

/**
 * Make API request with retry logic and optional conversation history
 */
async function makeRequest(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 8000,
  retries = MAX_RETRIES,
  conversationHistory: Array<{ role: string; content: string }> = []
): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Request timeout')), REQUEST_TIMEOUT)
      );

      // Get API key - fail early if not configured
      const apiKey = getApiKey();
      if (!apiKey) {
        throw createError('api', 'API configuration error. Please contact support.', false);
      }

      // Create fetch promise
      // Build messages array with history
      const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: userPrompt },
      ];

      const fetchPromise = fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages,
          temperature: 0.7,
          max_tokens: maxTokens,
        }),
      });

      // Race between fetch and timeout
      const response = await Promise.race([fetchPromise, timeoutPromise]);

      // Handle rate limiting
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After');
        const delay = retryAfter ? parseInt(retryAfter) * 1000 : Math.pow(2, attempt) * 2000;

        if (attempt < retries) {
          await delayMs(delay);
          continue;
        }

        throw createError('rate_limit', 'Rate limit exceeded. Please try again in a few moments.', false);
      }

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');

        // Don't retry 4xx errors (except 429)
        if (response.status >= 400 && response.status < 500) {
          throw createError('api', `Request failed: ${response.status} ${errorText}`, false);
        }

        // Retry 5xx errors
        if (attempt < retries) {
          await delayMs(Math.pow(2, attempt) * 1000);
          continue;
        }

        throw createError('api', `Server error (${response.status}). Please try again later.`, true);
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        throw createError('parsing', 'Invalid response format from server. Please try again.', true);
      }

      if (!data || typeof data !== 'object') {
        throw createError('api', 'Invalid response data. Please try again.', true);
      }

      const content = data?.choices?.[0]?.message?.content;

      if (!content || typeof content !== 'string') {
        throw createError('api', 'Empty or invalid response from AI. Please try again.', true);
      }

      return content;
    } catch (error: any) {
      lastError = error;

      // Don't retry validation/auth errors
      if (error.type && (error.type === 'validation' || error.type === 'auth' || error.type === 'rate_limit')) {
        throw error;
      }

      // Check for network errors
      if (error.message?.includes('timeout') || error.message?.includes('Network') || error.message?.includes('fetch')) {
        if (attempt < retries) {
          await delayMs(Math.pow(2, attempt) * 1000);
          continue;
        }
        throw createError('network', 'Network error. Please check your connection and try again.', true);
      }

      // Last attempt
      if (attempt === retries) {
        throw error.type ? error : createError('unknown', error.message || 'Request failed. Please try again.', true);
      }
    }
  }

  throw lastError || createError('unknown', 'Request failed after retries', false);
}

/**
 * Parse JSON with multiple fallback strategies
 */
function parseJSON(content: string): any {
  // Strategy 1: Try direct parsing
  try {
    return JSON.parse(content.trim());
  } catch { }

  // Strategy 2: Remove markdown code blocks
  try {
    let cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch { }

  // Strategy 3: extract JSON from text even if truncated
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      let jsonStr = jsonMatch[0];
      // Basic repair for truncated JSON: try adding closing braces
      try {
        return JSON.parse(jsonStr);
      } catch {
        // Try adding up to 3 missing closing braces/brackets
        for (let i = 1; i <= 3; i++) {
          try {
            return JSON.parse(jsonStr + '}'.repeat(i));
          } catch { }
          try {
            return JSON.parse(jsonStr + ']'.repeat(i));
          } catch { }
        }
      }
    }
  } catch { }

  // Strategy 4: Fallback for personal/emotional content or when parsing fails
  // This is where "raw metadata leaks" were happening
  let cleanContent = content
    .replace(/```json\n?/g, '')
    .replace(/```\n?/g, '')
    .replace(/\{?[\s\S]*"personalMessage":\s*"/, '') // Remove starting JSON tag
    .replace(/"[\s\S]*\}?$/, '') // Remove ending JSON tag
    .replace(/"(detectedType|taskName|summary|vaguenessLevel|confidenceLevelOfRequirements|budget|vaguePoints|phases|steps|executiveSummary)":\s*[\s\S]*/gi, '') // Strip leaked keys
    .replace(/,\s*$/g, '') // Remove trailing commas
    .replace(/\\n/g, '\n') // Fix escaped newlines
    .replace(/\\"/g, '"') // Fix escaped quotes
    .trim();

  // If after cleaning we still have a bunch of JSON-like artifacts, let's just extract plain sentences
  if (cleanContent.includes('":') || cleanContent.includes('{')) {
    const sentences = cleanContent.match(/[^.!?]+[.!?]+/g);
    if (sentences) {
      cleanContent = sentences.filter(s => !s.includes('":')).join(' ').trim();
    }
  }

  return {
    personalMessage: cleanContent || "I've processed your request.",
    detectedType: 'personal',
    taskName: 'Note/Expression',
    summary: 'Personal expression or note that doesn\'t require a formal plan.',
    vaguePoints: []
  };
}

function createError(type: AIError['type'], message: string, retryable: boolean, originalError?: any): AIError {
  const error: AIError = {
    type,
    message,
    retryable,
    originalError,
  };
  (error as any).type = type; // For instanceof checks
  return error;
}

function delayMs(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Call Groq API with all safety checks and optional conversation history
 */
export async function callGroqAPI(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 8000,
  conversationHistory: Array<{ role: string; content: string }> = []
): Promise<any> {
  // 1. Validate usage before making call
  const usageCheck = await checkUsageBeforeCall();
  if (!usageCheck.allowed) {
    throw createError('usage_limit', usageCheck.error || 'Usage limit reached', false);
  }

  // 2. Make API request with retry logic and history
  const content = await makeRequest(systemPrompt, userPrompt, maxTokens, MAX_RETRIES, conversationHistory);

  // 3. Parse JSON with fallbacks
  let parsed: any;
  try {
    parsed = parseJSON(content);
  } catch (error: any) {
    // If parsing fails, log the raw content for debugging
    console.error('JSON parsing failed. Raw content:', content.substring(0, 500));
    throw error;
  }

  // 4. Increment usage after successful generation
  try {
    await incrementUsage();
  } catch (error) {
    // Non-critical - log but don't fail the request
    console.warn('Failed to increment usage:', error);
  }

  return parsed;
}

/**
 * Get user-friendly error message
 */
export function getErrorMessage(error: AIError | Error): string {
  if ('type' in error) {
    const aiError = error as AIError;
    switch (aiError.type) {
      case 'network':
        return 'Network error. Please check your internet connection and try again.';
      case 'rate_limit':
        return 'Too many requests. Please wait a moment and try again.';
      case 'usage_limit':
        return aiError.message || 'Monthly usage limit reached. Upgrade to Pro for unlimited access.';
      case 'parsing':
        return 'Failed to process the response. Please try again.';
      case 'validation':
        return aiError.message || 'Invalid input. Please check your input and try again.';
      case 'auth':
        return 'Authentication required. Please log in and try again.';
      case 'api':
        return aiError.message || 'AI service error. Please try again in a moment.';
      default:
        return aiError.message || 'An unexpected error occurred. Please try again.';
    }
  }

  return error.message || 'An unexpected error occurred. Please try again.';
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error: AIError | Error): boolean {
  if ('retryable' in error) {
    return (error as AIError).retryable;
  }
  return false;
}
