/**
 * Intent Detection and Conversational AI Functions
 */

import type { AssistantPersona } from './persona';
import { getConversationalPrompt } from './persona';

export interface IntentDetectionResult {
    mode: 'conversational' | 'structured' | 'refine';
    templateType?: 'clarify' | 'blameproof' | 'sop' | 'minutes';
    confidence: number;
    substantiveInput?: string; // The active content to process
}

/**
 * Detect user intent using AI for sophisticated, context-aware classification.
 */
async function detectIntentWithAI(
    input: string,
    conversationHistory: Array<{ role: string; content: string }>
): Promise<Partial<IntentDetectionResult>> {
    const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
    if (!apiKey) return { mode: 'conversational' };

    const prompt = `You are an intent detection engine for TaskClarify. 
Classify the user's latest message into one of these categories:
- conversational: General chat, greeting, venting, gratitude (thanks, perfect), or small talk.
- clarify: Building a project plan, personal plan, or strategy.
- blameproof: Creating a record/email to protect against office politics or poor management.
- sop: Creating a step-by-step procedure or "how-to" guide.
- minutes: Summarizing a meeting or discussion.
- refine: Editing, updating, or changing an existing result already shown on screen.

Rules:
1. If the user says "thanks", "legend", "love it", "perfect", or similar gratitude, it MUST be "conversational".
2. If the user says "change it", "edit it", "shorter", or specific edits to the current result, choose "refine".
3. If the user is venting or complaining, favor "blameproof" or "conversational" based on whether they need a document.
4. If in doubt (especially for short messages), choose "conversational".

Return ONLY a JSON object: {"templateType": "clarify|blameproof|sop|minutes|refine|none", "confidence": 0.0-1.0}`;

    try {
        const messages = [
            { role: 'system', content: prompt },
            ...conversationHistory.slice(-5), // More context for transitions
            { role: 'user', content: input }
        ];

        // ... rest of the fetch logic ...
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages,
                temperature: 0,
                max_tokens: 50,
                response_format: { type: 'json_object' }
            }),
        });

        if (!response.ok) return { mode: 'conversational' };

        const data = await response.json();
        const result = JSON.parse(data.choices[0].message.content);

        if (result.templateType === 'refine' && result.confidence > 0.7) {
            return { mode: 'refine', confidence: result.confidence };
        }

        if (result.templateType && result.templateType !== 'none' && result.confidence > 0.8) {
            return {
                mode: 'structured',
                templateType: result.templateType,
                confidence: result.confidence
            };
        }
    } catch (e) {
        console.error('AI Intent Error:', e);
    }

    return { mode: 'conversational' };
}

/**
 * Detect user intent - should we chat, show a template, or refine an existing one?
 */
export async function detectUserIntent(
    input: string,
    conversationHistory: Array<{ role: string; content: string }>,
    forcedMode?: 'auto' | 'clarify' | 'blameproof' | 'sop' | 'minutes'
): Promise<IntentDetectionResult> {
    // If user selected a specific mode (other than auto), force that template
    if (forcedMode && forcedMode !== 'auto') {
        return {
            mode: 'structured',
            templateType: forcedMode as any,
            confidence: 1.0
        };
    }

    const lowerInput = input.toLowerCase();

    // 0. IGNORE LIST: Prevent false positives for vague conversational queries
    const ignoreList = ['help', 'info', 'how does this work', 'what are you', 'what can you do', 'who are you', 'tell me about', 'how do i', 'what is this'];
    const cleanedInput = lowerInput.trim().replace(/[?.,!]/g, '');
    if (ignoreList.some(phrase => cleanedInput === phrase || cleanedInput.startsWith(phrase + ' '))) {
        return {
            mode: 'conversational',
            confidence: 1.0
        };
    }

    // 1. Check for AFFIRMATION of a previous suggestion
    const affirmations = ['yes', 'do it', 'sure', 'ok', 'go ahead', 'yep', 'absolutely', 'please do', 'build it', 'create it', 'now', 'please'];
    if (affirmations.some(aff => lowerInput === aff || lowerInput.trim().endsWith(aff))) {
        // Look for the last assistant message that suggested a tool
        const assistantMsgs = [...conversationHistory].filter(m => m.role === 'assistant').reverse();
        const lastAssistantMsg = assistantMsgs[0];

        if (lastAssistantMsg) {
            const content = lastAssistantMsg.content.toLowerCase();
            let type: any = null;
            if (content.includes('i can build a plan') || content.includes('should i build the plan')) type = 'clarify';
            if (content.includes('i can write this email') || content.includes('should i write the email')) type = 'blameproof';
            if (content.includes('i can create an sop') || content.includes('should i create the sop')) type = 'sop';
            if (content.includes('i can summarize these minutes') || content.includes('should i generate the minutes')) type = 'minutes';

            if (type) {
                // IMPORTANT: Find the previous user message that prompted this suggestion
                // Usually it's the user message immediately BEFORE the last assistant message
                const lastUserMsg = [...conversationHistory].reverse().find(m => m.role === 'user' && m.content.toLowerCase() !== lowerInput);

                return {
                    mode: 'structured',
                    templateType: type,
                    confidence: 1.0,
                    substantiveInput: lastUserMsg ? lastUserMsg.content : input
                };
            }
        }
    }

    // 2. Check for REFINEMENT intent (editing existing results)
    const refinementPhrases = [
        'make it', 'change', 'edit', 'update', 'shorter', 'longer', 'more detail',
        'add', 'remove', 'owner', 'deadline', 'priority', 'phase'
    ];

    // Check if we have a previous structured result in history
    const lastResult = [...conversationHistory].reverse().find(m => m.content.includes('[SYSTEM: I generated a'));

    if (lastResult) {
        const isRefinement = refinementPhrases.some(phrase => lowerInput.includes(phrase));
        if (isRefinement) {
            // Determine what type of result we're refining
            let type: any = 'clarify';
            if (lastResult.content.includes('Blame-Proof')) type = 'blameproof';
            if (lastResult.content.includes('SOP')) type = 'sop';
            if (lastResult.content.includes('Meeting Minutes')) type = 'minutes';

            return {
                mode: 'refine',
                templateType: type,
                confidence: 0.9
            };
        }
    }

    // 3. AI INTENT DETECTION (The "Human-Like" Brain)
    // For anything substantive, ask the AI what the user actually wants
    const wordCount = input.trim().split(/\s+/).length;

    // Explicit ignore for gratitude phrases
    const gratitudePhrases = ['thanks', 'thank you', 'love it', 'legend', 'perfect', 'awesome', 'great', 'cheers'];
    if (wordCount < 4 && gratitudePhrases.some(p => lowerInput.includes(p))) {
        return { mode: 'conversational', confidence: 1.0 };
    }

    if (wordCount >= 2) { // Lower substantive threshold but rely on AI and gratitude check
        const aiIntent = await detectIntentWithAI(input, conversationHistory);

        if (aiIntent.mode === 'refine') {
            // Find the last structured result to determine what we're refining
            const lastResult = [...conversationHistory].reverse().find(m => m.content.includes('[SYSTEM: I generated a'));
            if (lastResult) {
                let type: any = 'clarify';
                if (lastResult.content.includes('Blame-Proof')) type = 'blameproof';
                if (lastResult.content.includes('SOP')) type = 'sop';
                if (lastResult.content.includes('Meeting Minutes')) type = 'minutes';

                return { mode: 'refine', templateType: type, confidence: aiIntent.confidence || 0.9 };
            }
        }

        if (aiIntent.mode === 'structured') {
            return aiIntent as IntentDetectionResult;
        }
    }

    // Default to conversational
    return {
        mode: 'conversational',
        confidence: 1.0
    };
}

/**
 * Generate a conversational response (no structured template)
 */
export async function generateConversationalResponse(
    input: string,
    persona: AssistantPersona,
    userName: string,
    conversationHistory: Array<{ role: string; content: string }>
): Promise<string> {
    const systemPrompt = getConversationalPrompt(persona, userName);

    // For conversational mode, we don't use callGroqAPI (which expects JSON)
    // Instead, we need to call the API directly for plain text
    const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
    if (!apiKey) {
        throw new Error('API configuration error');
    }

    const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: input }
    ];

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages,
            temperature: 0.8, // Slightly higher for more natural conversation
            max_tokens: 500, // Shorter for conversational responses
        }),
    });

    if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
        throw new Error('No response from AI');
    }

    return content.trim();
}
