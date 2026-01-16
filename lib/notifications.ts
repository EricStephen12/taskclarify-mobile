import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SAVED_SOPS_KEY = 'taskclarify_saved_sops';

export interface SOPReminder {
  stepId: string;
  scheduledTime: string;
  triggered: boolean;
  snoozedUntil?: string;
  notificationId?: string;
}

export interface SavedSOP {
  id: string;
  name: string;
  summary: string;
  totalDuration: number;
  steps: {
    id: string;
    stepNumber: number;
    title: string;
    description: string;
    estimatedDuration: number;
    tips: string[];
    completed: boolean;
  }[];
  createdAt: string;
  startTime: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'archived';
  currentStepIndex: number;
  reminders: SOPReminder[];
}

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      return false;
    }

    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync('sop-reminders', {
          name: 'SOP Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#185adc',
        });
      } catch (channelError) {
        console.warn('Failed to create notification channel:', channelError);
      }
    }

    return true;
  } catch (error) {
    console.warn('Notification permission error:', error);
    return false;
  }
}

export function calculateReminderTimes(steps: SavedSOP['steps'], startTime: Date): SOPReminder[] {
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

export async function scheduleSOPNotifications(sop: SavedSOP): Promise<SOPReminder[]> {
  const updatedReminders: SOPReminder[] = [];
  
  for (const reminder of sop.reminders) {
    const step = sop.steps.find(s => s.id === reminder.stepId);
    if (!step || step.completed) {
      updatedReminders.push(reminder);
      continue;
    }
    
    const scheduledTime = new Date(reminder.scheduledTime);
    const now = new Date();
    
    if (scheduledTime <= now) {
      updatedReminders.push(reminder);
      continue;
    }
    
    try {
      // Calculate seconds from now for the trigger
      const secondsFromNow = Math.max(1, Math.floor((scheduledTime.getTime() - Date.now()) / 1000));
      
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `SOP: ${sop.name}`,
          body: `Step ${step.stepNumber}: ${step.title}`,
          data: { sopId: sop.id, stepId: step.id },
          sound: true,
        },
        trigger: {
          seconds: secondsFromNow,
          channelId: Platform.OS === 'android' ? 'sop-reminders' : undefined,
        } as any,
      });
      
      updatedReminders.push({ ...reminder, notificationId });
    } catch (error) {
      console.error('Failed to schedule notification:', error);
      updatedReminders.push(reminder);
    }
  }
  
  return updatedReminders;
}

export async function cancelSOPNotifications(sop: SavedSOP): Promise<void> {
  for (const reminder of sop.reminders) {
    if (reminder.notificationId) {
      try {
        await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);
      } catch (error) {
        console.error('Failed to cancel notification:', error);
      }
    }
  }
}

export async function snoozeReminder(sopId: string, stepId: string, minutes: number): Promise<void> {
  const sops = await loadSavedSOPs();
  const sop = sops.find(s => s.id === sopId);
  if (!sop) return;
  
  const reminderIndex = sop.reminders.findIndex(r => r.stepId === stepId);
  if (reminderIndex === -1) return;
  
  // Cancel existing notification
  if (sop.reminders[reminderIndex].notificationId) {
    await Notifications.cancelScheduledNotificationAsync(sop.reminders[reminderIndex].notificationId!);
  }
  
  // Schedule new notification
  const snoozeUntil = new Date(Date.now() + minutes * 60000);
  const step = sop.steps.find(s => s.id === stepId);
  
  if (step) {
    // Calculate seconds from now for the trigger
    const secondsFromNow = Math.max(1, Math.floor((snoozeUntil.getTime() - Date.now()) / 1000));
    
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `SOP: ${sop.name}`,
        body: `Step ${step.stepNumber}: ${step.title}`,
        data: { sopId: sop.id, stepId: step.id },
        sound: true,
      },
      trigger: {
        seconds: secondsFromNow,
        channelId: Platform.OS === 'android' ? 'sop-reminders' : undefined,
      } as any,
    });
    
    sop.reminders[reminderIndex].snoozedUntil = snoozeUntil.toISOString();
    sop.reminders[reminderIndex].notificationId = notificationId;
  }
  
  await saveSavedSOPs(sops);
}

export async function loadSavedSOPs(): Promise<SavedSOP[]> {
  try {
    const data = await AsyncStorage.getItem(SAVED_SOPS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export async function saveSavedSOPs(sops: SavedSOP[]): Promise<void> {
  await AsyncStorage.setItem(SAVED_SOPS_KEY, JSON.stringify(sops));
}

export async function saveSavedSOP(sop: SavedSOP): Promise<void> {
  const sops = await loadSavedSOPs();
  const index = sops.findIndex(s => s.id === sop.id);
  if (index >= 0) {
    sops[index] = sop;
  } else {
    sops.unshift(sop);
  }
  await saveSavedSOPs(sops);
}

export async function deleteSavedSOP(id: string): Promise<void> {
  const sops = await loadSavedSOPs();
  const sop = sops.find(s => s.id === id);
  if (sop) {
    await cancelSOPNotifications(sop);
  }
  await saveSavedSOPs(sops.filter(s => s.id !== id));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function getNextReminderTime(sop: SavedSOP): Date | null {
  const now = new Date();
  
  for (const reminder of sop.reminders) {
    if (reminder.triggered) continue;
    
    const step = sop.steps.find(s => s.id === reminder.stepId);
    if (step?.completed) continue;
    
    const scheduledTime = reminder.snoozedUntil 
      ? new Date(reminder.snoozedUntil)
      : new Date(reminder.scheduledTime);
    
    if (scheduledTime > now) {
      return scheduledTime;
    }
  }
  
  return null;
}
