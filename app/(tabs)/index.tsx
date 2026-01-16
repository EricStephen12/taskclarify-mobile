import { ChatBackground } from '@/components/ChatBackground';
import { CustomerCenter } from '@/components/CustomerCenter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OrganicLoader } from '@/components/OrganicLoader';
import { Paywall } from '@/components/Paywall';
import { BlameProofRenderer, MeetingMinutesRenderer, PersonalPlanRenderer, SOPRenderer, SoftwareRequirementRenderer } from '@/components/ResultRenderers';
import { Toast } from '@/components/Toast';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { formatNotes, generateBlameProofDocs, generateMeetingMinutes, generateSOP } from '@/lib/ai';
import { checkUsageBeforeCall, getErrorMessage, isRetryableError, validateInput, type AIError } from '@/lib/aiClient';
import { detectUserIntent, generateConversationalResponse } from '@/lib/conversational';
import { formatResultForCopy } from '@/lib/formatter';
import { requestNotificationPermission, scheduleSOPNotifications } from '@/lib/notifications';
import { PERSONAS, getPersonaPrompt, getUserPreferences, saveUserPreferences, type AssistantPersona, type PersonaType, type UserPreferences } from '@/lib/persona';
import { Conversation, Message, calculateReminderTimes, deleteConversation, deleteNote, deleteSavedSOP, loadConversations, loadNotes, loadSavedSOPs, saveConversation, saveSavedSOP, updateSavedSOPStep } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { SavedNote, SavedSOP } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Mode = 'auto' | 'clarify' | 'blameproof' | 'sop' | 'minutes';
type DrawerTab = 'history' | 'saved';

const FREE_LIMIT = 5;

const MODES: { id: Mode; label: string; icon: string; desc: string }[] = [
  { id: 'auto', label: 'Auto (Chat)', icon: 'chatbubbles', desc: 'Leo/Aria chat naturally, show plans as needed' },
  { id: 'clarify', label: 'Clarify Tasks', icon: 'flash', desc: 'Turn messy notes into requirements' },
  { id: 'blameproof', label: 'Blame-Proof', icon: 'shield-checkmark', desc: 'Generate documentation for accountability' },
  { id: 'sop', label: 'SOP Generator', icon: 'list', desc: 'Create step-by-step procedures' },
  { id: 'minutes', label: 'Meeting Minutes', icon: 'document-text', desc: 'Extract action items from meetings' },
];

function ChatScreenContent() {
  const router = useRouter();
  const { isPro, refreshStatus } = useRevenueCat();
  const [mode, setMode] = useState<Mode>('auto');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConv, setCurrentConv] = useState<Conversation | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('history');
  const [user, setUser] = useState<{ id?: string; email?: string } | null>(null);
  const [savedNotes, setSavedNotes] = useState<SavedNote[]>([]);
  const [savedSOPs, setSavedSOPs] = useState<SavedSOP[]>([]);
  const [selectedSOP, setSelectedSOP] = useState<SavedSOP | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [pendingSOP, setPendingSOP] = useState<any>(null);
  const [scheduleDate, setScheduleDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showCustomerCenter, setShowCustomerCenter] = useState(false);
  const [showModeSelector, setShowModeSelector] = useState(false);
  const [freeUsage, setFreeUsage] = useState(0);
  const [progressStage, setProgressStage] = useState<string>('');
  const [inputError, setInputError] = useState<string>('');
  const [inputHeight, setInputHeight] = useState<number>(32);
  const [inputFocused, setInputFocused] = useState<boolean>(false);
  const [sendButtonScale] = useState(new Animated.Value(1));
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [persona, setPersona] = useState<AssistantPersona>(PERSONAS.aria);
  const scrollRef = useRef<ScrollView>(null);
  const sendTimeoutRef = useRef<number | null>(null);

  // Present paywall (RevenueCat removed, redirect to web)
  const presentPaywall = async () => {
    setToast('Visit web app for Pro subscription');
    setShowPaywall(true);
  };

  useEffect(() => {
    loadConversations().then(setConversations);
    loadNotes().then(setSavedNotes);
    loadSavedSOPs().then(setSavedSOPs);
    requestNotificationPermission();
    supabase.auth.getUser().then(({ data }: { data: { user: any } }) => setUser(data.user));

    // Load persona preferences
    getUserPreferences().then(p => {
      if (p) {
        setPrefs(p);
        setPersona(PERSONAS[p.persona]);
      }
    });

    // Load free usage count from local storage or Supabase
    loadFreeUsage();
  }, []);

  const loadFreeUsage = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
      const { data, error: queryError } = await supabase
        .from('usage_tracking')
        .select('count')
        .eq('user_id', user.id)
        .eq('month', currentMonth)
        .maybeSingle(); // Use maybeSingle() instead of single() to avoid crashes if no record exists

      if (queryError && queryError.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Usage query error:', queryError);
      }

      setFreeUsage(data?.count || 0);
    } catch (error) {
      console.error('Failed to load usage:', error);
      setFreeUsage(0); // Set safe default
    }
  };

  const incrementFreeUsage = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
      const newCount = freeUsage + 1;

      const { error: upsertError } = await supabase
        .from('usage_tracking')
        .upsert({
          user_id: user.id,
          month: currentMonth,
          count: newCount
        }, { onConflict: 'user_id,month' });

      if (upsertError) {
        console.error('Failed to increment usage:', upsertError);
        // Don't update local state if DB update failed
        return;
      }

      setFreeUsage(newCount);
    } catch (error) {
      console.error('Failed to increment usage:', error);
      // Don't crash - just log the error
    }
  };

  useEffect(() => {
    if (currentConv?.messages.length) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [currentConv?.messages]);

  const startNewChat = () => {
    setCurrentConv(null);
    setInput('');
    setDrawerOpen(false);
  };

  const selectConv = (conv: Conversation) => {
    setCurrentConv(conv);
    setMode(conv.mode || 'auto');
    setDrawerOpen(false);
  };

  const deleteConv = async (id: string) => {
    await deleteConversation(id);
    setConversations(prev => prev.filter(c => c.id !== id));
    if (currentConv?.id === id) setCurrentConv(null);
  };

  const deleteNoteItem = async (id: string) => {
    await deleteNote(id);
    setSavedNotes(prev => prev.filter(n => n.id !== id));
    setToast('Document deleted');
  };

  const deleteSOPItem = async (id: string) => {
    await deleteSavedSOP(id);
    setSavedSOPs(prev => prev.filter(s => s.id !== id));
    if (selectedSOP?.id === id) setSelectedSOP(null);
    setToast('SOP deleted');
  };

  const toggleSOPStep = async (sopId: string, stepId: string, completed: boolean) => {
    try {
      const updated = await updateSavedSOPStep(sopId, stepId, completed);
      if (updated) {
        setSavedSOPs(prev => prev.map(sop => sop?.id === sopId ? updated : sop).filter(Boolean));
        if (selectedSOP?.id === sopId) setSelectedSOP(updated);
      }
    } catch (error) {
      console.error('Failed to toggle SOP step:', error);
      setToast('Failed to update step');
    }
  };

  const getSOPProgress = (sop: SavedSOP) => {
    if (!sop?.steps || sop.steps.length === 0) {
      return { completed: 0, total: 0, percent: 0 };
    }
    const completed = sop.steps.filter(s => s?.completed).length;
    const total = sop.steps.length;
    return {
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  };

  const openScheduleModal = (sopResult: any) => {
    setPendingSOP(sopResult);
    setScheduleDate(new Date());
    setShowScheduleModal(true);
  };

  const confirmScheduleSOP = async () => {
    if (!pendingSOP) return;

    const steps = (pendingSOP.steps || []).map((s: any, i: number) => ({
      id: s.id || `step-${i + 1}`,
      stepNumber: i + 1,
      title: s.title,
      description: s.description,
      estimatedDuration: s.estimatedDuration || 5,
      tips: s.tips || [],
      completed: false,
    }));

    const reminders = calculateReminderTimes(steps, scheduleDate);

    const savedSOP: SavedSOP = {
      id: Date.now().toString(),
      name: pendingSOP.name,
      summary: pendingSOP.summary,
      totalDuration: pendingSOP.totalDuration || 0,
      steps,
      createdAt: new Date().toISOString(),
      startTime: scheduleDate.toISOString(),
      status: 'scheduled',
      currentStepIndex: 0,
      reminders,
    };

    // Schedule notifications
    const updatedReminders = await scheduleSOPNotifications(savedSOP);
    savedSOP.reminders = updatedReminders;

    await saveSavedSOP(savedSOP);
    setSavedSOPs(prev => [savedSOP, ...prev]);
    setShowScheduleModal(false);
    setPendingSOP(null);
    setToast('SOP saved with reminders!');
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive', onPress: async () => {
          await supabase.auth.signOut();
          router.replace('/(auth)/login');
        }
      },
    ]);
  };

  const handleSend = async (retry = false) => {
    // Clear any previous debounce
    if (sendTimeoutRef.current) {
      clearTimeout(sendTimeoutRef.current);
      sendTimeoutRef.current = null;
    }

    const trimmedInput = input.trim();

    // Validation
    if (!trimmedInput || loading) return;

    // Simplified validation: allow instant send (1 char) for auto/chat
    const minLength = (mode === 'auto' || mode === 'clarify' || mode === 'blameproof') ? 1 : (mode === 'minutes' ? 20 : 8);
    const maxLength = 10000;
    const validation = validateInput(trimmedInput, minLength, maxLength);

    if (!validation.valid) {
      setInputError(validation.error || 'Invalid input');
      setToast(validation.error || 'Invalid input');
      setTimeout(() => setInputError(''), 3000);
      return;
    }

    setInputError('');
    Keyboard.dismiss();

    // Check usage limit BEFORE making API call (critical fix)
    if (!isPro) {
      setProgressStage('Checking usage limit...');
      const usageCheck = await checkUsageBeforeCall();

      if (!usageCheck.allowed) {
        setProgressStage('');
        Alert.alert(
          'Limit Reached',
          usageCheck.error || 'You\'ve used all free requests this month. Upgrade to Pro for unlimited access!',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Upgrade', onPress: presentPaywall },
          ]
        );
        return;
      }

      // Update UI with remaining count
      if (usageCheck.remaining !== undefined) {
        setFreeUsage(usageCheck.used || 0);
        if (usageCheck.remaining <= 2 && usageCheck.remaining > 0) {
          setToast(`${usageCheck.remaining} free request${usageCheck.remaining > 1 ? 's' : ''} remaining this month`);
        }
      }
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmedInput,
      timestamp: new Date().toISOString(),
    };

    let conv = currentConv || {
      id: Date.now().toString(),
      title: trimmedInput.slice(0, 40) + (trimmedInput.length > 40 ? '...' : ''),
      mode,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    conv = { ...conv, messages: [...conv.messages, userMsg], updatedAt: new Date().toISOString() };
    setCurrentConv(conv);
    let inputToProcess = trimmedInput; // Save before clearing
    setInput('');
    setInputHeight(32); // Reset input height after sending
    setLoading(true);
    setProgressStage('Analyzing input...');

    try {
      setProgressStage('Generating response...');
      const personaPrompt = getPersonaPrompt(persona, prefs?.userName || 'Friend');

      // Build conversation history from last 10 messages (20 turns max)
      const conversationHistory: Array<{ role: string; content: string }> = [];
      const recentMessages = conv.messages.slice(-20); // Last 20 messages = 10 exchanges

      for (const msg of recentMessages) {
        if (msg.role === 'user') {
          conversationHistory.push({
            role: 'user',
            content: msg.content
          });
        } else if (msg.role === 'assistant') {
          let contextContent = msg.content; // Use conversational text if available

          if (msg.result) {
            // SMART HISTORY: For assistant messages with structured results, 
            // append a system summary so the AI knows EXACTLY what it built.
            let summary = ` [SYSTEM: I generated a ${msg.resultType} result`;

            if (msg.resultType === 'clarify' && msg.result.taskName) {
              summary += ` for '${msg.result.taskName}' with ${msg.result.phases?.length || 0} phases.`;
            } else if (msg.resultType === 'blameproof' && msg.result.executiveSummary) {
              summary += ` for '${msg.result.executiveSummary.project}' targeting ${msg.result.executiveSummary.stakeholders}.`;
            } else if (msg.resultType === 'sop' && msg.result.name) {
              summary += ` named '${msg.result.name}' with ${msg.result.steps?.length || 0} steps.`;
            } else if (msg.resultType === 'minutes' && msg.result.meetingInfo) {
              summary += ` for the meeting '${msg.result.meetingInfo.title}' on ${msg.result.meetingInfo.date}.`;
            } else {
              summary += `.]`;
            }

            contextContent = (msg.personalMessage || msg.content || "") + summary;
          }

          conversationHistory.push({
            role: 'assistant',
            content: contextContent || "I provided a result."
          });
        }
      }

      let result: any;
      let conversationalResponse: string | null = null;
      let finalMode: 'clarify' | 'blameproof' | 'sop' | 'minutes' | 'conversational' = mode === 'auto' ? 'conversational' : mode;

      if (mode === 'auto') {
        const intent = await detectUserIntent(inputToProcess, conversationHistory, mode);

        if (intent.mode === 'refine') {
          const refiningType = intent.templateType!;
          setProgressStage('Updating result...');

          const refinementPrompt = `${personaPrompt}\n\nREFINEMENT REQUEST: The user wants to edit the previous result. 
          Modify the existing structured data based on: "${inputToProcess}". 
          Return ONLY the updated JSON structure.`;

          if (refiningType === 'clarify') result = await formatNotes(inputToProcess, undefined, refinementPrompt, conversationHistory);
          else if (refiningType === 'blameproof') result = await generateBlameProofDocs(inputToProcess, refinementPrompt, conversationHistory);
          else if (refiningType === 'sop') result = await generateSOP(inputToProcess, refinementPrompt, conversationHistory);
          else if (refiningType === 'minutes') result = await generateMeetingMinutes(inputToProcess, refinementPrompt, conversationHistory);

          finalMode = refiningType;
        } else if (intent.mode === 'structured') {
          finalMode = intent.templateType!;
          // If the intent detection found a substantive request (from history), use it!
          if (intent.substantiveInput) {
            inputToProcess = intent.substantiveInput;
          }
        } else {
          finalMode = 'conversational';
        }
      }

      // Generate response if not already done by refinement
      if (!result && !conversationalResponse) {
        if (finalMode === 'conversational') {
          setProgressStage('Thinking...');
          conversationalResponse = await generateConversationalResponse(inputToProcess, persona, prefs?.userName || 'Friend', conversationHistory);
        } else if (finalMode === 'clarify') {
          setProgressStage('Analyzing tasks...');
          result = await formatNotes(inputToProcess, undefined, personaPrompt, conversationHistory);
        } else if (finalMode === 'blameproof') {
          setProgressStage('Generating paper trail...');
          result = await generateBlameProofDocs(inputToProcess, personaPrompt, conversationHistory);
        } else if (finalMode === 'sop') {
          setProgressStage('Drafting procedure...');
          result = await generateSOP(inputToProcess, personaPrompt, conversationHistory);
        } else if (finalMode === 'minutes') {
          setProgressStage('Transcribing minutes...');
          result = await generateMeetingMinutes(inputToProcess, personaPrompt, conversationHistory);
        }
      }

      setProgressStage('Formatting results...');

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: conversationalResponse || '',
        timestamp: new Date().toISOString(),
        result,
        resultType: finalMode !== 'conversational' ? finalMode : undefined,
        messageType: finalMode === 'conversational' ? 'conversational' : 'structured',
        personalMessage: result?.personalMessage || result?.structured?.personalMessage,
      };

      conv = { ...conv, messages: [...conv.messages, assistantMsg], updatedAt: new Date().toISOString() };
      setCurrentConv(conv);
      await saveConversation(conv);
      setConversations(await loadConversations());

      // Only increment usage AFTER successful generation (not before)
      if (!isPro) {
        await incrementFreeUsage();
        setFreeUsage(prev => prev + 1);
      }

      setProgressStage('');
      setToast('Generated successfully!');
    } catch (err: any) {
      setProgressStage('');

      const errorMessage = getErrorMessage(err);
      const canRetry = isRetryableError(err);

      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: errorMessage,
        timestamp: new Date().toISOString(),
        errorType: (err as AIError).type || 'unknown',
        retryable: canRetry,
        originalInput: retry ? undefined : inputToProcess, // Store for retry
      };

      conv = { ...conv, messages: [...conv.messages, errorMsg], updatedAt: new Date().toISOString() };
      setCurrentConv(conv);

      // Show toast with retry option for retryable errors
      if (canRetry) {
        setToast('Error occurred. Tap to retry.');
      } else {
        setToast(errorMessage);
      }
    } finally {
      setLoading(false);
      setProgressStage('');
    }
  };

  // Debounced send handler to prevent rapid clicks
  const handleSendDebounced = () => {
    if (loading) return; // Prevent if already loading

    // Clear any existing timeout
    if (sendTimeoutRef.current) {
      clearTimeout(sendTimeoutRef.current);
    }

    // Button animation
    Animated.sequence([
      Animated.timing(sendButtonScale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(sendButtonScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    // Set new timeout
    sendTimeoutRef.current = setTimeout(() => {
      handleSend(false);
      sendTimeoutRef.current = null;
    }, 300); // 300ms debounce
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (sendTimeoutRef.current) {
        clearTimeout(sendTimeoutRef.current);
      }
    };
  }, []);

  // Handle retry for failed messages
  const handleRetry = async (originalInput: string) => {
    setInput(originalInput);
    setTimeout(() => {
      handleSend(true);
    }, 100);
  };

  const handlePaste = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) { setInput(prev => prev + text); setToast('Pasted!'); }
  };

  const copyText = async (text: string) => {
    await Clipboard.setStringAsync(text);
    setToast('Copied!');
  };

  const exportPDF = async (result: any, resultType: string, taskName?: string) => {
    try {
      const { generateResultPDF } = require('@/lib/pdfGenerator');
      await generateResultPDF(result, resultType, taskName);
      setToast('PDF exported!');
    } catch (error) {
      console.error('PDF export error:', error);
      setToast('Failed to export PDF');
    }
  };

  const saveSOPResult = async (sopResult: any) => {
    if (!sopResult) return;
    openScheduleModal(sopResult);
  };

  const renderResult = (msg: Message) => {
    const r = msg.result;
    const type = msg.resultType || 'clarify';

    if (type === 'clarify') {
      // Use proper renderer based on detected type
      if (r.detectedType === 'personal') {
        return (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View style={[styles.badge, { backgroundColor: '#dcfce7' }]}>
                <Text style={[styles.badgeText, { color: '#166534' }]}>PERSONAL PLAN</Text>
              </View>
              <TouchableOpacity onPress={() => copyText(formatResultForCopy(r, 'clarify'))} style={{ marginRight: 12 }}><Ionicons name="copy-outline" size={18} color="#636f88" /></TouchableOpacity>
              <TouchableOpacity onPress={() => exportPDF(r, 'clarify', r.taskName)}><Ionicons name="document-text-outline" size={18} color="#636f88" /></TouchableOpacity>
            </View>
            <Text style={styles.resultTitle}>{r.taskName}</Text>
            <Text style={styles.resultSummary}>{r.summary}</Text>
            <PersonalPlanRenderer result={r} onCopy={copyText} />
          </View>
        );
      }
      // Software/Business/Marketing/Financial
      return (
        <View style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <View style={[styles.badge, { backgroundColor: getBadgeColor(r.detectedType) + '20' }]}>
              <Text style={[styles.badgeText, { color: getBadgeColor(r.detectedType) }]}>
                {r.detectedType === 'software' ? 'SOFTWARE' : r.detectedType === 'business' ? 'BUSINESS' : r.detectedType === 'marketing' ? 'MARKETING' : 'FINANCIAL'}
              </Text>
            </View>
            {r.priority && (
              <View style={[styles.badge, { backgroundColor: r.priority === 'HIGH' ? '#fee2e2' : r.priority === 'MEDIUM' ? '#fef3c7' : '#dcfce7' }]}>
                <Text style={[styles.badgeText, { color: r.priority === 'HIGH' ? '#dc2626' : r.priority === 'MEDIUM' ? '#d97706' : '#16a34a' }]}>{r.priority}</Text>
              </View>
            )}
            <TouchableOpacity onPress={() => copyText(formatResultForCopy(r, 'clarify'))} style={{ marginLeft: 'auto', marginRight: 12 }}><Ionicons name="copy-outline" size={18} color="#636f88" /></TouchableOpacity>
            <TouchableOpacity onPress={() => exportPDF(r, 'clarify', r.taskName)}><Ionicons name="document-text-outline" size={18} color="#636f88" /></TouchableOpacity>
          </View>
          <Text style={styles.resultTitle}>{r.taskName}</Text>
          <Text style={styles.resultSummary}>{r.summary}</Text>
          {r.estimatedComplexity && <Text style={styles.meta}>Complexity: {r.estimatedComplexity}</Text>}
          <SoftwareRequirementRenderer result={r} onCopy={copyText} />
        </View>
      );
    }

    if (type === 'blameproof') {
      return (
        <View style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <View style={[styles.badge, { backgroundColor: '#fee2e2' }]}>
              <Text style={[styles.badgeText, { color: '#dc2626' }]}>BLAME-PROOF</Text>
            </View>
            <TouchableOpacity onPress={() => copyText(formatResultForCopy(r, 'blameproof'))} style={{ marginLeft: 'auto', marginRight: 12 }}><Ionicons name="copy-outline" size={18} color="#636f88" /></TouchableOpacity>
            <TouchableOpacity onPress={() => exportPDF(r, 'blameproof', 'Blame-Proof Documentation')}><Ionicons name="document-text-outline" size={18} color="#636f88" /></TouchableOpacity>
          </View>
          <Text style={styles.resultTitle}>Defensive Documents Generated</Text>
          <BlameProofRenderer result={r} onCopy={copyText} />
        </View>
      );
    }

    if (type === 'sop') {
      if (!r) return null;
      return (
        <View style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <View style={[styles.badge, { backgroundColor: '#d1fae5' }]}>
              <Text style={[styles.badgeText, { color: '#047857' }]}>SOP</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 12, marginLeft: 'auto' }}>
              <TouchableOpacity onPress={() => r && copyText(formatResultForCopy(r, 'sop'))}><Ionicons name="copy-outline" size={18} color="#636f88" /></TouchableOpacity>
              <TouchableOpacity onPress={() => r && saveSOPResult(r)}><Ionicons name="bookmark-outline" size={18} color="#22c55e" /></TouchableOpacity>
              <TouchableOpacity onPress={() => r && exportPDF(r, 'sop', r.name)}><Ionicons name="document-text-outline" size={18} color="#636f88" /></TouchableOpacity>
            </View>
          </View>
          <SOPRenderer result={r} onCopy={copyText} />
        </View>
      );
    }

    if (type === 'minutes') {
      return (
        <View style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <View style={[styles.badge, { backgroundColor: '#f3e8ff' }]}>
              <Text style={[styles.badgeText, { color: '#7c3aed' }]}>MINUTES</Text>
            </View>
            <TouchableOpacity onPress={() => copyText(formatResultForCopy(r, 'minutes'))} style={{ marginLeft: 'auto', marginRight: 12 }}><Ionicons name="copy-outline" size={18} color="#636f88" /></TouchableOpacity>
            <TouchableOpacity onPress={() => exportPDF(r, 'minutes', r.structured?.title || 'Meeting Minutes')}><Ionicons name="document-text-outline" size={18} color="#636f88" /></TouchableOpacity>
          </View>
          <MeetingMinutesRenderer result={r} onCopy={copyText} />
        </View>
      );
    }
    return null;
  };

  const getBadgeColor = (type: string) => {
    const colors: Record<string, string> = { personal: '#22c55e', software: '#10B981', business: '#8b5cf6', marketing: '#f97316', financial: '#eab308' };
    return colors[type] || '#636f88';
  };

  const getModeIcon = (m: Mode) => MODES.find(x => x.id === m)?.icon || 'flash';

  const renderSavedContent = () => (
    <ScrollView style={styles.historyList}>
      {savedNotes.length === 0 && savedSOPs.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="folder-open-outline" size={48} color="#d1d5db" />
          <Text style={styles.emptyStateTitle}>No Saved Documents</Text>
          <Text style={styles.emptyStateText}>Save results from your conversations to see them here</Text>
        </View>
      ) : (
        <>
          {/* Saved Notes */}
          {savedNotes.length > 0 && (
            <View style={styles.savedSection}>
              <Text style={styles.savedSectionTitle}>Documents ({savedNotes.length})</Text>
              {savedNotes.map(note => (
                <View key={note.id} style={styles.savedCard}>
                  <View style={styles.savedCardHeader}>
                    <View style={styles.savedBadges}>
                      <View style={[styles.badge, { backgroundColor: getBadgeColor(note.detectedType) + '20' }]}>
                        <Text style={[styles.badgeText, { color: getBadgeColor(note.detectedType) }]}>
                          {note.detectedType?.toUpperCase() || 'TASK'}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => Alert.alert('Delete?', 'Delete this document?', [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteNoteItem(note.id) }])}>
                      <Ionicons name="trash-outline" size={18} color="#dc2626" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.savedCardTitle} numberOfLines={2}>{note.taskName}</Text>
                  <Text style={styles.savedCardSummary} numberOfLines={2}>{note.summary}</Text>
                  <Text style={styles.savedCardDate}>{new Date(note.createdAt).toLocaleDateString()}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Saved SOPs */}
          {savedSOPs.length > 0 && (
            <View style={styles.savedSection}>
              <Text style={styles.savedSectionTitle}>SOPs ({savedSOPs.length})</Text>
              {savedSOPs.map(sop => {
                const progress = getSOPProgress(sop);
                const statusLabel = sop.status === 'completed' ? 'DONE' : sop.status === 'scheduled' ? 'SCHEDULED' : 'IN PROGRESS';
                const statusColor = sop.status === 'completed' ? '#16a34a' : sop.status === 'scheduled' ? '#7c3aed' : '#1d4ed8';
                const statusBg = sop.status === 'completed' ? '#dcfce7' : sop.status === 'scheduled' ? '#f3e8ff' : '#dbeafe';
                return (
                  <TouchableOpacity key={sop.id} style={styles.savedCard} onPress={() => setSelectedSOP(sop)}>
                    <View style={styles.savedCardHeader}>
                      <View style={styles.savedBadges}>
                        <View style={[styles.badge, { backgroundColor: '#dcfce7' }]}>
                          <Text style={[styles.badgeText, { color: '#16a34a' }]}>SOP</Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: statusBg }]}>
                          <Text style={[styles.badgeText, { color: statusColor }]}>{statusLabel}</Text>
                        </View>
                      </View>
                      <TouchableOpacity onPress={() => Alert.alert('Delete?', 'Delete this SOP?', [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteSOPItem(sop.id) }])}>
                        <Ionicons name="trash-outline" size={18} color="#dc2626" />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.savedCardTitle} numberOfLines={2}>{sop.name}</Text>
                    <Text style={styles.savedCardSummary} numberOfLines={2}>{sop.summary}</Text>
                    {sop.startTime && (
                      <View style={styles.sopScheduleRow}>
                        <Ionicons name="alarm-outline" size={14} color="#7c3aed" />
                        <Text style={styles.sopScheduleText}>{new Date(sop.startTime).toLocaleString()}</Text>
                      </View>
                    )}
                    <View style={styles.progressContainer}>
                      <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${progress.percent}%` }]} />
                      </View>
                      <Text style={styles.progressText}>{progress.completed}/{progress.total} steps</Text>
                    </View>
                    <Text style={styles.savedCardDate}>{sop.totalDuration} mins total • {new Date(sop.createdAt).toLocaleDateString()}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* SOP Detail Modal */}
      <Modal visible={!!selectedSOP} animationType="slide" transparent>
        <View style={styles.drawerOverlay}>
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle} numberOfLines={1}>{selectedSOP?.name}</Text>
              <TouchableOpacity onPress={() => setSelectedSOP(null)}><Ionicons name="close" size={24} color="#111318" /></TouchableOpacity>
            </View>
            {selectedSOP && (
              <ScrollView style={{ flex: 1 }}>
                <Text style={styles.sopDetailSummary}>{selectedSOP.summary}</Text>
                <View style={styles.sopDetailMeta}>
                  <Text style={styles.sopDetailMetaText}>{selectedSOP.steps.length} steps • {selectedSOP.totalDuration} mins</Text>
                  <Text style={styles.sopDetailMetaText}>{getSOPProgress(selectedSOP).completed}/{selectedSOP.steps.length} completed</Text>
                </View>
                {selectedSOP.startTime && (
                  <View style={styles.scheduleInfo}>
                    <Ionicons name="alarm-outline" size={16} color="#10B981" />
                    <Text style={styles.scheduleInfoText}>Scheduled: {new Date(selectedSOP.startTime).toLocaleString()}</Text>
                  </View>
                )}
                <View style={styles.sopStepsList}>
                  {selectedSOP.steps.map((step, i) => (
                    <TouchableOpacity key={step.id} style={[styles.sopStepItem, step.completed && styles.sopStepItemCompleted]} onPress={() => toggleSOPStep(selectedSOP.id, step.id, !step.completed)}>
                      <View style={[styles.sopStepCheckbox, step.completed && styles.sopStepCheckboxChecked]}>
                        {step.completed && <Ionicons name="checkmark" size={14} color="#fff" />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sopStepTitle, step.completed && styles.sopStepTitleCompleted]}>{i + 1}. {step.title}</Text>
                        <Text style={styles.sopStepDesc}>{step.description}</Text>
                        <Text style={styles.sopStepDuration}>{step.estimatedDuration} mins</Text>
                        {step.tips?.length > 0 && step.tips.map((tip, j) => (
                          <Text key={j} style={styles.sopStepTip}>💡 {tip}</Text>
                        ))}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Schedule SOP Modal */}
      <Modal visible={showScheduleModal} animationType="slide" transparent>
        <View style={styles.scheduleModalOverlay}>
          <View style={styles.scheduleModal}>
            <View style={styles.scheduleModalHeader}>
              <View style={styles.scheduleIconCircle}>
                <Ionicons name="alarm" size={28} color="#10B981" />
              </View>
              <Text style={styles.scheduleModalTitle}>Schedule SOP</Text>
              <Text style={styles.scheduleModalSubtitle}>Get notified when each step is due</Text>
            </View>

            <View style={styles.schedulePickerContainer}>
              <View style={styles.schedulePickerRow}>
                <View style={styles.schedulePickerLabel}>
                  <Ionicons name="calendar" size={18} color="#10B981" />
                  <Text style={styles.schedulePickerLabelText}>Date</Text>
                </View>
                <TouchableOpacity style={styles.schedulePickerValue} onPress={() => setShowDatePicker(true)}>
                  <Text style={styles.schedulePickerValueText}>
                    {scheduleDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              <View style={styles.schedulePickerDivider} />

              <View style={styles.schedulePickerRow}>
                <View style={styles.schedulePickerLabel}>
                  <Ionicons name="time" size={18} color="#10B981" />
                  <Text style={styles.schedulePickerLabelText}>Time</Text>
                </View>
                <TouchableOpacity style={styles.schedulePickerValue} onPress={() => setShowTimePicker(true)}>
                  <Text style={styles.schedulePickerValueText}>
                    {scheduleDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
                </TouchableOpacity>
              </View>
            </View>

            {(showDatePicker || showTimePicker) && (
              <View style={styles.pickerWrapper}>
                <DateTimePicker
                  value={scheduleDate}
                  mode={showDatePicker ? 'date' : 'time'}
                  display="spinner"
                  onChange={(event, date) => {
                    if (Platform.OS === 'android') {
                      setShowDatePicker(false);
                      setShowTimePicker(false);
                    }
                    if (date) {
                      if (showDatePicker) {
                        setScheduleDate(prev => {
                          const newDate = new Date(prev);
                          newDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
                          return newDate;
                        });
                      } else {
                        setScheduleDate(prev => {
                          const newDate = new Date(prev);
                          newDate.setHours(date.getHours(), date.getMinutes());
                          return newDate;
                        });
                      }
                    }
                  }}
                  textColor="#111318"
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity style={styles.pickerDoneBtn} onPress={() => { setShowDatePicker(false); setShowTimePicker(false); }}>
                    <Text style={styles.pickerDoneText}>Done</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {pendingSOP && (
              <View style={styles.sopPreview}>
                <Text style={styles.sopPreviewName}>{pendingSOP.name}</Text>
                <Text style={styles.sopPreviewMeta}>{pendingSOP.steps?.length || 0} steps • {pendingSOP.totalDuration || 0} mins</Text>
              </View>
            )}

            <View style={styles.scheduleModalButtons}>
              <TouchableOpacity style={styles.scheduleCancelBtn} onPress={() => { setShowScheduleModal(false); setPendingSOP(null); setShowDatePicker(false); setShowTimePicker(false); }}>
                <Text style={styles.scheduleCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.scheduleConfirmBtn} onPress={confirmScheduleSOP}>
                <Ionicons name="notifications" size={18} color="#fff" />
                <Text style={styles.scheduleConfirmText}>Schedule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Mode Selector Modal */}
      <Modal visible={showModeSelector} transparent animationType="fade">
        <TouchableOpacity style={styles.modeSelectorOverlay} activeOpacity={1} onPress={() => setShowModeSelector(false)}>
          <View style={styles.modeSelectorContainer}>
            <Text style={styles.modeSelectorTitle}>Select Model</Text>
            {MODES.map(m => (
              <TouchableOpacity
                key={m.id}
                style={[styles.modeSelectorItem, mode === m.id && styles.modeSelectorItemActive]}
                onPress={() => {
                  setMode(m.id);
                  startNewChat();
                  setShowModeSelector(false);
                }}
              >
                <View style={[styles.modeIconContainer, mode === m.id && styles.modeIconContainerActive]}>
                  <Ionicons name={m.icon as any} size={20} color={mode === m.id ? '#fff' : '#6b7280'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modeSelectorLabel, mode === m.id && styles.modeSelectorLabelActive]}>{m.label}</Text>
                  <Text style={styles.modeSelectorDesc}>{m.id === 'auto' ? 'Chat naturally, show plans as needed' : m.id === 'clarify' ? 'Break down complex tasks' : m.id === 'blameproof' ? 'Defensive documentation' : m.id === 'sop' ? 'Standard Operating Procedures' : 'Meeting minutes & summaries'}</Text>
                </View>
                {mode === m.id && <Ionicons name="checkmark" size={20} color="#10B981" />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Drawer */}
      <Modal visible={drawerOpen} animationType="fade" transparent>
        <View style={styles.drawerOverlay}>
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <View>
                <View style={styles.drawerBrandRow}>
                  <Ionicons name="leaf" size={24} color="#166534" />
                  <Text style={styles.drawerTitle}>History</Text>
                </View>
                <Text style={styles.drawerSubtitle}>Your productivity journey</Text>
              </View>
              <TouchableOpacity onPress={() => setDrawerTab(drawerTab === 'history' ? 'saved' : 'history')} style={styles.drawerHeaderBtn}>
                <Ionicons name={drawerTab === 'history' ? "bookmark" : "time"} size={20} color={drawerTab === 'history' ? "#166534" : "#64748b"} />
              </TouchableOpacity>
            </View>

            {/* Content List */}
            <View style={{ flex: 1 }}>
              {drawerTab === 'history' ? (
                <ScrollView style={styles.historyList} showsVerticalScrollIndicator={false}>
                  {conversations.length === 0 ? (
                    <Text style={styles.emptyHistory}>No history yet</Text>
                  ) : (
                    conversations.map(c => (
                      <View key={c.id} style={[styles.historyItem, currentConv?.id === c.id && styles.historyItemActive]}>
                        <TouchableOpacity style={{ flex: 1 }} onPress={() => selectConv(c)}>
                          <Text style={[styles.historyTitle, currentConv?.id === c.id && styles.historyTitleActive]} numberOfLines={1}>{c.title}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => deleteConv(c.id)} style={styles.historyDeleteBtn}>
                          <Ionicons name="trash-outline" size={16} color={currentConv?.id === c.id ? "#166534" : "#94a3b8"} />
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                </ScrollView>
              ) : (
                <ScrollView style={styles.historyList} showsVerticalScrollIndicator={false}>
                  {savedNotes.length === 0 && savedSOPs.length === 0 ? (
                    <Text style={styles.emptyHistory}>No saved items</Text>
                  ) : (
                    renderSavedContent()
                  )}
                </ScrollView>
              )}
            </View>

            {/* User Card Polish */}
            <View style={styles.drawerFooter}>
              <View style={styles.userCard}>
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>{(user?.email?.[0] || 'U').toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userEmail} numberOfLines={1}>{user?.email || 'User'}</Text>
                  <Text style={styles.userPlan}>{isPro ? 'Pro Member' : 'Free Plan'}</Text>
                </View>
                <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                  <Ionicons name="log-out-outline" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setDrawerOpen(false)} />
        </View>
      </Modal>

      {/* Paywall Modal */}
      <Modal visible={showPaywall} animationType="slide">
        <Paywall
          onClose={() => setShowPaywall(false)}
          onSuccess={() => {
            setToast('Welcome to Pro! 🎉');
            refreshStatus();
          }}
        />
      </Modal>

      {/* Customer Center Modal */}
      <Modal visible={showCustomerCenter} animationType="slide">
        <CustomerCenter onClose={() => setShowCustomerCenter(false)} />
      </Modal>

      {/* Header - Focused on Persona with Mode Toggle */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setDrawerOpen(true)} style={styles.headerBtn}>
          <Ionicons name="menu" size={24} color="#374151" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerTitleContainer}
          onPress={async () => {
            const newPersona = persona.name === 'Leo' ? PERSONAS.aria : PERSONAS.leo;
            setPersona(newPersona);
            const updatedPrefs: UserPreferences = { ...prefs!, persona: (newPersona.name === 'Leo' ? 'leo' : 'aria') as PersonaType };
            await saveUserPreferences(updatedPrefs);
            setToast(`Switched to ${newPersona.name}`);

            // CONTEXT FIX: Reset conversation state slightly to force fresh context but keep history
            // Actually, simply ensuring 'prefs.userName' is used directly in handleSend is enough, 
            // but we can also trigger a UI refresh if needed.
            // The key was ensuring 'prefs?.userName' is correctly passed in generateConversationalResponse call below.
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Image source={require('@/assets/images/logo.png')} style={{ width: 24, height: 24 }} resizeMode="contain" />
            <Text style={styles.headerAssistantName}>{persona.name}</Text>
            <Ionicons name="swap-horizontal" size={14} color="#94a3b8" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity onPress={startNewChat} style={styles.headerBtn}>
          <Ionicons name="add-circle-outline" size={24} color="#10B981" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Chat Background Pattern */}
        <ChatBackground />

        {/* Messages */}
        <ScrollView ref={scrollRef} style={styles.messages} contentContainerStyle={styles.messagesContent} keyboardShouldPersistTaps="handled">
          {!currentConv?.messages.length ? (
            <View style={styles.empty}>
              <View style={styles.assistantIdentity}>
                <View style={styles.assistantAvatar}>
                  <Ionicons
                    name={persona.gender === 'male' ? 'business' : 'heart'}
                    size={16}
                    color="#065f46"
                  />
                </View>
                <Text style={styles.assistantName}>{persona.name}</Text>
              </View>
              <Text style={styles.emptyTitle}>{persona.greeting.replace("Hey, I'm Leo. ", "").replace("Hi there! I'm Aria. ", "").replace("[Name]", prefs?.userName || "Friend")}</Text>
              <Text style={styles.assistantSubtitle}>I'm your {persona.gender === 'male' ? 'colleague' : 'friend'} {persona.name}. {mode === 'auto' ? `How can I assist you today, ${prefs?.userName || 'Friend'}?` : `How can I assist you with your ${mode} needs today, ${prefs?.userName || 'Friend'}?`}</Text>
            </View>
          ) : (
            currentConv.messages.map(msg => (
              msg.role === 'user' ? (
                <View key={msg.id} style={styles.userMsg}>
                  <View style={styles.userMsgContent}>
                    <Text style={styles.userMsgText}>{msg.content}</Text>
                    <TouchableOpacity onPress={() => { Clipboard.setStringAsync(msg.content); setToast('Copied'); }} style={styles.bubbleCopyBtn}>
                      <Ionicons name="copy-outline" size={12} color="rgba(255,255,255,0.7)" />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : msg.messageType === 'conversational' ? (
                <View key={msg.id} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 }}>
                  <View style={{
                    width: 28, height: 28, borderRadius: 14, marginRight: 8, marginTop: 0,
                    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
                    borderWidth: 1, borderColor: '#10b981'
                  }}>
                    <Image source={require('@/assets/images/logo.png')} style={{ width: 16, height: 16 }} resizeMode="contain" />
                  </View>
                  <View style={[styles.assistantMsgBubble, { marginBottom: 0, borderTopLeftRadius: 4, flex: 1 }]}>
                    <Text style={styles.assistantMsgText}>{msg.content}</Text>
                    <TouchableOpacity onPress={() => { Clipboard.setStringAsync(msg.content); setToast('Copied'); }} style={styles.assistantBubbleCopyBtn}>
                      <Ionicons name="copy-outline" size={12} color="#94a3b8" />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : msg.result ? (
                <View key={msg.id}>
                  {msg.personalMessage && (
                    <View style={styles.assistantPersonalMsg}>
                      <View style={styles.assistantPersonalIcon}>
                        <Image source={require('@/assets/images/logo.png')} style={{ width: 18, height: 18 }} resizeMode="contain" />
                        The above content does NOT show the entire file contents. If you need to view any lines of the file which were not shown to complete your task, call this tool again to view those lines.                      </View>
                      <Text style={styles.assistantPersonalText}>{msg.personalMessage}</Text>
                    </View>
                  )}
                  {renderResult(msg)}
                </View>
              ) : (
                <View key={msg.id} style={styles.errorMsg}>
                  <View style={styles.errorHeader}>
                    <Ionicons
                      name={msg.errorType === 'network' ? 'cloud-offline' : msg.errorType === 'usage_limit' ? 'lock-closed' : 'alert-circle'}
                      size={18}
                      color="#dc2626"
                    />
                    <Text style={styles.errorText}>{msg.content}</Text>
                  </View>
                  {msg.retryable && msg.originalInput && (
                    <TouchableOpacity
                      style={styles.retryBtn}
                      onPress={() => handleRetry(msg.originalInput!)}
                    >
                      <Ionicons name="refresh" size={16} color="#fff" />
                      <Text style={styles.retryBtnText}>Retry</Text>
                    </TouchableOpacity>
                  )}
                  {msg.errorType === 'usage_limit' && (
                    <TouchableOpacity
                      style={styles.upgradeErrorBtn}
                      onPress={presentPaywall}
                    >
                      <Text style={styles.upgradeErrorBtnText}>Upgrade to Pro</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )
            ))
          )}
          {loading && (
            <View style={styles.loadingRow}>
              <OrganicLoader size={24} color="#10B981" />
              <Text style={styles.loadingText}>{progressStage || 'Generating...'}</Text>
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View style={styles.inputContainer}>
          {inputError && (
            <View style={styles.inputErrorBox}>
              <Ionicons name="alert-circle" size={16} color="#dc2626" />
              <Text style={styles.inputErrorText}>{inputError}</Text>
            </View>
          )}
          <View style={styles.inputRow}>
            <TouchableOpacity
              onPress={handlePaste}
              style={[
                styles.inputBtn,
                inputFocused && styles.inputBtnFocused
              ]}
            >
              <Ionicons name="clipboard-outline" size={22} color={inputFocused ? "#166534" : "#64748b"} />
            </TouchableOpacity>

            <View style={[
              styles.inputWrapper,
              inputFocused && styles.inputWrapperFocused,
              inputError && styles.inputWrapperError
            ]}>
              <TextInput
                style={[styles.input, { height: Math.max(32, Math.min(inputHeight, 120)) }]}
                value={input}
                onChangeText={(text) => {
                  setInput(text);
                  setInputError('');
                  if (!text.trim()) setInputHeight(32);
                }}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                onContentSizeChange={(e) => {
                  const height = e.nativeEvent.contentSize.height;
                  if (input.trim()) setInputHeight(height);
                }}
                placeholder={`Collaborate with your ${persona.gender === 'male' ? 'partner' : 'advisor'}...`}
                placeholderTextColor="#94a3b8"
                multiline
                textAlignVertical="center"
                maxLength={10000}
                selectionColor="#166534"
              />

              <View style={styles.inputActionsInside}>
                <VoiceRecorder onTranscriptionComplete={t => setInput(prev => prev ? `${prev} ${t}` : t)} onError={e => setToast(e)} />

                <Animated.View style={[
                  styles.sendBtn,
                  (!input.trim() || loading || input.trim().length < ((mode === 'auto' || mode === 'clarify' || mode === 'blameproof') ? 1 : (mode === 'minutes' ? 20 : 8))) && styles.sendBtnDisabled,
                  { transform: [{ scale: sendButtonScale }] }
                ]}>
                  <TouchableOpacity
                    onPress={handleSendDebounced}
                    disabled={!input.trim() || loading || input.trim().length < ((mode === 'auto' || mode === 'clarify' || mode === 'blameproof') ? 1 : (mode === 'minutes' ? 20 : 8))}
                    style={styles.sendBtnTouchable}
                  >
                    <Ionicons name="arrow-up" size={18} color="#fff" />
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Toast message={toast} visible={!!toast} onHide={() => setToast('')} />
    </SafeAreaView>
  );
}

export default function ChatScreen() {
  return (
    <ErrorBoundary>
      <ChatScreenContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  assistantIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  assistantAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  assistantName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#064e3b',
  },
  assistantSubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 22,
  },
  assistantPersonalMsg: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: 'rgba(240, 253, 244, 0.95)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(5, 150, 105, 0.1)',
    maxWidth: '92%',
    shadowColor: '#064e3b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  assistantPersonalIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#10b981',
    marginTop: 2,
  },
  assistantPersonalText: {
    fontSize: 15,
    color: '#064e3b',
    lineHeight: 22,
    flex: 1,
    fontWeight: '500',
  },
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
    zIndex: 10
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerAssistantName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.5,
  },
  headerAssistantTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: -2,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#111827', letterSpacing: -0.5 },
  // Mode Selector
  modeSelectorOverlay: { flex: 1, backgroundColor: 'rgba(6, 78, 59, 0.4)', paddingTop: 100, alignItems: 'center' },
  modeSelectorContainer: { width: '90%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 28, padding: 20, shadowColor: '#064e3b', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 24, elevation: 12 },
  modeSelectorTitle: { fontSize: 13, fontWeight: '800', color: '#166534', marginBottom: 12, marginLeft: 8, textTransform: 'uppercase', letterSpacing: 1 },
  modeSelectorItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, marginBottom: 4 },
  modeSelectorItemActive: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#dcfce7' },
  modeIconContainer: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center' },
  modeIconContainerActive: { backgroundColor: '#166534' },
  modeSelectorLabel: { fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 2 },
  modeSelectorLabelActive: { color: '#166534' },
  modeSelectorDesc: { fontSize: 12, color: '#64748b', lineHeight: 16 },
  // Sidebar / Drawer
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(6, 78, 59, 0.4)', flexDirection: 'row' },
  drawer: { width: '80%', maxWidth: 300, backgroundColor: '#fcfdfd', height: '100%', paddingVertical: 20 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 24, paddingTop: Platform.OS === 'ios' ? 40 : 20 },
  drawerTitle: { fontSize: 26, fontWeight: '800', color: '#064e3b', letterSpacing: -0.5 },
  drawerHeaderBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#f1f5f9' },
  drawerBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerModeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f3f4f6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 2 },
  headerModeText: { fontSize: 9, fontWeight: '700', color: '#6b7280' },
  drawerSubtitle: { fontSize: 13, color: '#64748b', marginTop: 2, fontWeight: '500' },
  // Messages
  messages: { flex: 1 },
  messagesContent: { paddingHorizontal: 20, paddingVertical: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyIcon: { marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: '#6b7280', textAlign: 'center', marginBottom: 8 },
  emptyHint: { fontSize: 16, color: '#9ca3af', textAlign: 'center' },
  userMsg: { alignItems: 'flex-end', marginVertical: 8, marginHorizontal: 20 },
  userMsgContent: {
    maxWidth: '85%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  userMsgText: {
    backgroundColor: '#166534',
    color: '#fff',
    padding: 16,
    borderRadius: 24,
    borderBottomRightRadius: 4,
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  bubbleCopyBtn: {
    padding: 4,
    marginBottom: 4,
  },
  assistantBubbleCopyBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
    padding: 4,
  },
  // Result Cards
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    marginHorizontal: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#f0fdf4',
    shadowColor: '#064e3b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 4
  },
  resultHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 12 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  resultTitle: { fontSize: 22, fontWeight: '800', color: '#064e3b', marginBottom: 8, letterSpacing: -0.5 },
  resultSummary: { fontSize: 15, color: '#374151', lineHeight: 22, marginBottom: 16 },
  meta: { fontSize: 13, color: '#9ca3af', marginBottom: 8 },
  // Error Messages
  errorMsg: { backgroundColor: '#fef2f2', borderRadius: 20, padding: 16, marginHorizontal: 20, marginVertical: 8, borderWidth: 1, borderColor: '#fecaca' },
  errorHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 },
  errorText: { fontSize: 15, color: '#dc2626', flex: 1, fontWeight: '500' },
  retryBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#166534', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, gap: 8, alignSelf: 'flex-start' },
  retryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  // Loading
  loadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 24, gap: 12 },
  loadingText: { fontSize: 15, color: '#166534', fontWeight: '600' },
  // Input Area
  inputContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f8fafc'
  },
  inputErrorBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 16, padding: 16, marginBottom: 16 },
  inputErrorText: { color: '#dc2626', fontSize: 14, fontWeight: '500', flex: 1 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  inputBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9'
  },
  inputBtnFocused: { backgroundColor: '#effcf4', borderColor: '#dcfce7' },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 4,
    shadowColor: '#064e3b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  inputWrapperFocused: { borderColor: '#166534', backgroundColor: '#fff', shadowOpacity: 0.06 },
  inputWrapperError: { borderColor: '#dc2626', backgroundColor: '#fef2f2' },
  input: { flex: 1, fontSize: 16, color: '#064e3b', paddingVertical: 8, fontWeight: '400', lineHeight: 22, maxHeight: 150 },
  inputActionsInside: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 8,
  },
  inputError: { borderColor: '#dc2626' },
  charCount: { fontSize: 10, color: '#94a3b8', marginTop: 4, textAlign: 'right', fontWeight: '600' },
  sendBtn: {
    backgroundColor: '#166534',
    borderRadius: 20,
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  sendBtnDisabled: { opacity: 0.3, backgroundColor: '#cbd5e1', shadowOpacity: 0 },
  sendBtnTouchable: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  // History
  historyList: { flex: 1, paddingHorizontal: 16 },
  emptyHistory: { fontSize: 15, color: '#94a3b8', textAlign: 'center', marginTop: 40 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 4,
  },
  historyItemActive: { backgroundColor: '#effcf4' },
  historyTitle: { fontSize: 15, color: '#475569', fontWeight: '500' },
  historyTitleActive: { color: '#166534', fontWeight: '700' },
  historyDeleteBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    marginLeft: 8,
  },
  // Empty State
  emptyState: { alignItems: 'center', justifyContent: 'center', padding: 20, marginTop: 40 },
  emptyStateTitle: { fontSize: 16, fontWeight: '600', color: '#64748b', marginTop: 12, marginBottom: 4 },
  emptyStateText: { fontSize: 14, color: '#94a3b8', textAlign: 'center' },
  // Saved Items
  savedSection: { marginBottom: 24 },
  savedSectionTitle: { fontSize: 12, fontWeight: '800', color: '#166534', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1, paddingLeft: 8 },
  savedCard: { padding: 16, backgroundColor: '#f8fafc', borderRadius: 18, marginBottom: 10, borderWidth: 1, borderColor: '#f1f5f9' },
  savedCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  savedBadges: { flexDirection: 'row', gap: 6 },
  savedCardTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  savedCardSummary: { fontSize: 13, color: '#475569', lineHeight: 18 },
  savedCardDate: { fontSize: 12, color: '#94a3b8', marginTop: 10 },
  // Footer
  drawerFooter: { padding: 16, paddingBottom: Platform.OS === 'ios' ? 40 : 20 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 20,
    shadowColor: '#064e3b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    gap: 12,
    borderWidth: 1,
    borderColor: '#f0fdf4',
  },
  userAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#f0fdf4', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#dcfce7' },
  userAvatarText: { fontSize: 18, fontWeight: '800', color: '#166534' },
  userEmail: { fontSize: 14, color: '#064e3b', fontWeight: '700' },
  userPlan: { fontSize: 12, color: '#16a34a', fontWeight: '600' },
  logoutBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fee2e2', borderRadius: 12 },
  // SOP Specific
  sopScheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  sopScheduleText: { fontSize: 12, color: '#7c3aed', fontWeight: '500' },
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  progressBar: { flex: 1, height: 6, backgroundColor: '#e5e7eb', borderRadius: 3 },
  progressFill: { height: '100%', backgroundColor: '#22c55e', borderRadius: 3 },
  progressText: { fontSize: 12, color: '#6b7280', fontWeight: '500' },

  // Modals
  scheduleModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  scheduleModal: { backgroundColor: '#fff', borderRadius: 24, padding: 24, width: '100%', maxWidth: 400 },
  scheduleModalHeader: { alignItems: 'center', marginBottom: 24 },
  scheduleIconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#f0f9ff', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  scheduleModalTitle: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 4 },
  scheduleModalSubtitle: { fontSize: 16, color: '#6b7280', textAlign: 'center' },
  schedulePickerContainer: { gap: 16, marginBottom: 24 },
  schedulePickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f9fafb', padding: 16, borderRadius: 16 },
  schedulePickerLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  schedulePickerLabelText: { fontSize: 15, fontWeight: '600', color: '#374151' },
  schedulePickerValue: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  schedulePickerValueText: { fontSize: 15, color: '#111827', fontWeight: '500' },
  schedulePickerDivider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 16 },
  pickerWrapper: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16 },
  pickerDoneBtn: { alignSelf: 'flex-end', paddingVertical: 8 },
  pickerDoneText: { fontSize: 16, color: '#10B981', fontWeight: '600' },
  sopPreview: { backgroundColor: '#f9fafb', padding: 16, borderRadius: 16, marginBottom: 24 },
  sopPreviewName: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 4 },
  sopPreviewMeta: { fontSize: 14, color: '#6b7280' },
  scheduleModalButtons: { flexDirection: 'row', gap: 12 },
  scheduleCancelBtn: { flex: 1, paddingVertical: 16, borderRadius: 16, borderWidth: 2, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  scheduleCancelText: { fontSize: 16, fontWeight: '600', color: '#6b7280', textAlign: 'center' },
  scheduleConfirmBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, borderRadius: 16, backgroundColor: '#10B981', shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  scheduleConfirmText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  // SOP Detail
  sopDetailSummary: { fontSize: 16, color: '#6b7280', lineHeight: 24, marginBottom: 16 },
  sopDetailMeta: { flexDirection: 'row', gap: 16, marginBottom: 20 },
  sopDetailMetaText: { fontSize: 14, color: '#9ca3af', fontWeight: '500' },
  scheduleInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ecfdf5', padding: 12, borderRadius: 12, marginBottom: 16 },
  scheduleInfoText: { fontSize: 14, color: '#10B981', fontWeight: '500' },
  sopStepsList: { flex: 1 },
  sopStepItem: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  sopStepItemCompleted: { opacity: 0.6 },
  sopStepCheckbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#d1d5db', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 2 },
  sopStepCheckboxChecked: { backgroundColor: '#22c55e', borderColor: '#22c55e' },
  sopStepTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4, lineHeight: 22 },
  sopStepTitleCompleted: { textDecorationLine: 'line-through', color: '#9ca3af' },
  sopStepDesc: { fontSize: 14, color: '#6b7280', lineHeight: 20, marginBottom: 4 },
  sopStepDuration: { fontSize: 12, color: '#9ca3af', marginBottom: 8 },
  sopStepTip: { fontSize: 13, color: '#059669', fontStyle: 'italic', marginBottom: 4 },
  upgradeErrorBtn: { backgroundColor: '#7c3aed', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-start', marginTop: 4 },
  upgradeErrorBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  assistantMsgBubble: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    maxWidth: '85%',
    padding: 16,
    borderRadius: 20,
    borderTopLeftRadius: 4,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f0fdf4',
  },
  assistantMsgText: {
    fontSize: 16,
    color: '#1e293b',
    lineHeight: 24,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dcfce7',
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065f46',
  },
});

