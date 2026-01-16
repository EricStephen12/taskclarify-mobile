import { SavedNote, SavedSOP, SOP, SOPReminder } from '@/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const NOTES_KEY = 'taskclarify_notes';
const SOPS_KEY = 'taskclarify_sops';
const SAVED_SOPS_KEY = 'taskclarify_saved_sops';
const CONVERSATIONS_KEY = 'taskclarify_conversations';

// Conversation types
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  result?: any;
  resultType?: 'clarify' | 'blameproof' | 'sop' | 'minutes';
  messageType?: 'conversational' | 'structured';
  errorType?: 'network' | 'rate_limit' | 'api' | 'parsing' | 'auth' | 'validation' | 'usage_limit' | 'unknown';
  retryable?: boolean;
  personalMessage?: string;
  originalInput?: string; // For retry functionality
}

export interface Conversation {
  id: string;
  title: string;
  mode?: 'auto' | 'clarify' | 'blameproof' | 'sop' | 'minutes';
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

// ============ CLOUD CONVERSATION FUNCTIONS (Supabase) ============

export async function saveConversation(conv: Conversation): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      // Fallback to local storage if not logged in
      await saveConversationLocal(conv);
      return;
    }

    const { error } = await supabase
      .from('conversations')
      .upsert({
        id: conv.id,
        user_id: user.id,
        title: conv.title,
        mode: conv.mode || 'clarify',
        messages: conv.messages,
        created_at: conv.createdAt,
        updated_at: conv.updatedAt,
      }, { onConflict: 'id' });

    if (error) {
      console.error('Failed to save conversation to cloud:', error);
      // Fallback to local
      await saveConversationLocal(conv);
    }
  } catch (err) {
    console.error('Error saving conversation:', err);
    await saveConversationLocal(conv);
  }
}

export async function loadConversations(): Promise<Conversation[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return await loadConversationsLocal();
    }

    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Failed to load conversations from cloud:', error);
      return await loadConversationsLocal();
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      title: row.title,
      mode: row.mode,
      messages: row.messages || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  } catch (err) {
    console.error('Error loading conversations:', err);
    return await loadConversationsLocal();
  }
}

export async function deleteConversation(id: string): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await deleteConversationLocal(id);
      return;
    }

    const { error } = await supabase
      .from('conversations')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Failed to delete conversation from cloud:', error);
    }
  } catch (err) {
    console.error('Error deleting conversation:', err);
  }
}

// ============ LOCAL STORAGE FALLBACK ============

async function saveConversationLocal(conv: Conversation): Promise<void> {
  const conversations = await loadConversationsLocal();
  const index = conversations.findIndex(c => c.id === conv.id);
  if (index >= 0) {
    conversations[index] = conv;
  } else {
    conversations.unshift(conv);
  }
  const trimmed = conversations.slice(0, 50);
  await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(trimmed));
}

async function loadConversationsLocal(): Promise<Conversation[]> {
  try {
    const data = await AsyncStorage.getItem(CONVERSATIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

async function deleteConversationLocal(id: string): Promise<void> {
  const conversations = await loadConversationsLocal();
  await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations.filter(c => c.id !== id)));
}

// Migrate local conversations to cloud (call once after login)
export async function migrateLocalConversationsToCloud(): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const localConvs = await loadConversationsLocal();
    if (localConvs.length === 0) return;

    console.log(`Migrating ${localConvs.length} local conversations to cloud...`);

    for (const conv of localConvs) {
      await supabase
        .from('conversations')
        .upsert({
          id: conv.id,
          user_id: user.id,
          title: conv.title,
          mode: conv.mode || 'clarify',
          messages: conv.messages,
          created_at: conv.createdAt,
          updated_at: conv.updatedAt,
        }, { onConflict: 'id' });
    }

    // Clear local storage after migration
    await AsyncStorage.removeItem(CONVERSATIONS_KEY);
    console.log('Migration complete');
  } catch (err) {
    console.error('Migration error:', err);
  }
}

// ============ SAVED NOTES (Supabase) ============

export async function saveNote(note: SavedNote): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await saveNoteLocal(note);
      return;
    }

    const { error } = await supabase
      .from('saved_notes')
      .upsert({
        id: note.id,
        user_id: user.id,
        task_name: note.taskName,
        detected_type: note.detectedType,
        summary: note.summary,
        document_data: note,
        created_at: note.createdAt,
      }, { onConflict: 'id' });

    if (error) {
      console.error('Failed to save note to cloud:', error);
      await saveNoteLocal(note);
    }
  } catch (err) {
    console.error('Error saving note:', err);
    await saveNoteLocal(note);
  }
}

export async function loadNotes(): Promise<SavedNote[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return await loadNotesLocal();
    }

    const { data, error } = await supabase
      .from('saved_notes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load notes from cloud:', error);
      return await loadNotesLocal();
    }

    return (data || []).map((row: any) => ({
      ...row.document_data,
      id: row.id,
      taskName: row.task_name,
      detectedType: row.detected_type,
      summary: row.summary,
      createdAt: row.created_at,
    }));
  } catch (err) {
    console.error('Error loading notes:', err);
    return await loadNotesLocal();
  }
}

export async function deleteNote(id: string): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await deleteNoteLocal(id);
      return;
    }

    const { error } = await supabase
      .from('saved_notes')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Failed to delete note from cloud:', error);
    }
  } catch (err) {
    console.error('Error deleting note:', err);
  }
}

// Local fallback for notes
async function saveNoteLocal(note: SavedNote): Promise<void> {
  const notes = await loadNotesLocal();
  notes.unshift(note);
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

async function loadNotesLocal(): Promise<SavedNote[]> {
  try {
    const data = await AsyncStorage.getItem(NOTES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

async function deleteNoteLocal(id: string): Promise<void> {
  const notes = await loadNotesLocal();
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes.filter(n => n.id !== id)));
}

// ============ SAVED SOPs (Supabase) ============

export async function saveSavedSOP(sop: SavedSOP): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await saveSavedSOPLocal(sop);
      return;
    }

    const { error } = await supabase
      .from('saved_sops')
      .upsert({
        id: sop.id,
        user_id: user.id,
        name: sop.name,
        summary: sop.summary,
        total_duration: sop.totalDuration,
        steps: sop.steps,
        status: sop.status,
        start_time: sop.startTime,
        current_step_index: sop.currentStepIndex,
        reminders: sop.reminders,
        created_at: sop.createdAt,
      }, { onConflict: 'id' });

    if (error) {
      console.error('Failed to save SOP to cloud:', error);
      await saveSavedSOPLocal(sop);
    }
  } catch (err) {
    console.error('Error saving SOP:', err);
    await saveSavedSOPLocal(sop);
  }
}

export async function loadSavedSOPs(): Promise<SavedSOP[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return await loadSavedSOPsLocal();
    }

    const { data, error } = await supabase
      .from('saved_sops')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load SOPs from cloud:', error);
      return await loadSavedSOPsLocal();
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      summary: row.summary,
      totalDuration: row.total_duration,
      steps: row.steps || [],
      status: row.status,
      startTime: row.start_time,
      currentStepIndex: row.current_step_index || 0,
      reminders: row.reminders || [],
      createdAt: row.created_at,
    }));
  } catch (err) {
    console.error('Error loading SOPs:', err);
    return await loadSavedSOPsLocal();
  }
}

export async function deleteSavedSOP(id: string): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await deleteSavedSOPLocal(id);
      return;
    }

    const { error } = await supabase
      .from('saved_sops')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Failed to delete SOP from cloud:', error);
    }
  } catch (err) {
    console.error('Error deleting SOP:', err);
  }
}

export async function updateSavedSOPStep(sopId: string, stepId: string, completed: boolean): Promise<SavedSOP | null> {
  const sops = await loadSavedSOPs();
  const sop = sops.find(s => s.id === sopId);
  if (!sop) return null;

  const stepIndex = sop.steps.findIndex(s => s.id === stepId);
  if (stepIndex === -1) return null;

  sop.steps[stepIndex].completed = completed;
  sop.currentStepIndex = stepIndex + 1;

  // Update status
  const allComplete = sop.steps.every(s => s.completed);
  if (allComplete) {
    sop.status = 'completed';
  } else if (sop.currentStepIndex > 0) {
    sop.status = 'in-progress';
  }

  // Mark reminder as triggered
  const reminderIndex = sop.reminders.findIndex(r => r.stepId === stepId);
  if (reminderIndex !== -1) {
    sop.reminders[reminderIndex].triggered = true;
  }

  // Save to cloud
  await saveSavedSOP(sop);
  return sop;
}

// Local fallback for SOPs
async function saveSavedSOPLocal(sop: SavedSOP): Promise<void> {
  const sops = await loadSavedSOPsLocal();
  const index = sops.findIndex(s => s.id === sop.id);
  if (index >= 0) {
    sops[index] = sop;
  } else {
    sops.unshift(sop);
  }
  await AsyncStorage.setItem(SAVED_SOPS_KEY, JSON.stringify(sops));
}

async function loadSavedSOPsLocal(): Promise<SavedSOP[]> {
  try {
    const data = await AsyncStorage.getItem(SAVED_SOPS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

async function deleteSavedSOPLocal(id: string): Promise<void> {
  const sops = await loadSavedSOPsLocal();
  await AsyncStorage.setItem(SAVED_SOPS_KEY, JSON.stringify(sops.filter(s => s.id !== id)));
}

// Legacy SOP functions (kept for compatibility)
export async function saveSOP(sop: SOP): Promise<void> {
  const sops = await loadSOPs();
  sops.unshift(sop);
  await AsyncStorage.setItem(SOPS_KEY, JSON.stringify(sops));
}

export async function loadSOPs(): Promise<SOP[]> {
  try {
    const data = await AsyncStorage.getItem(SOPS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export async function deleteSOP(id: string): Promise<void> {
  const sops = await loadSOPs();
  await AsyncStorage.setItem(SOPS_KEY, JSON.stringify(sops.filter(s => s.id !== id)));
}

export async function updateSOPStep(sopId: string, stepId: string, completed: boolean): Promise<void> {
  const sops = await loadSOPs();
  const sop = sops.find(s => s.id === sopId);
  if (sop) {
    const step = sop.steps.find(s => s.id === stepId);
    if (step) step.completed = completed;
    await AsyncStorage.setItem(SOPS_KEY, JSON.stringify(sops));
  }
}

export function calculateReminderTimes(steps: SOP['steps'], startTime: Date): SOPReminder[] {
  let currentTime = new Date(startTime);

  return steps.map(step => {
    const reminder: SOPReminder = {
      stepId: step.id,
      scheduledTime: currentTime.toISOString(),
      triggered: false,
    };
    currentTime = new Date(currentTime.getTime() + step.estimatedDuration * 60000);
    return reminder;
  });
}
