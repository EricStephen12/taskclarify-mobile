import { transcribeAudio } from '@/lib/ai';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  onTranscriptionComplete: (text: string) => void;
  onError?: (error: string) => void;
}

export function VoiceRecorder({ onTranscriptionComplete, onError }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [duration, setDuration] = useState(0);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startRecording = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        onError?.('Microphone permission required');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Use settings optimized for Whisper transcription
      const { recording } = await Audio.Recording.createAsync({
        isMeteringEnabled: true,
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm',
          bitsPerSecond: 128000,
        },
      });

      recordingRef.current = recording;
      setIsRecording(true);
      setDuration(0);
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } catch (err) {
      onError?.('Failed to start recording');
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    setIsRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      const recording = recordingRef.current;
      recordingRef.current = null;

      if (uri) {
        setIsProcessing(true);
        try {
          const text = await transcribeAudio(uri);
          onTranscriptionComplete?.(text);
        } catch (transcribeError) {
          console.error('Transcription error:', transcribeError);
          onError?.('Transcription failed. Please try again.');
        } finally {
          setIsProcessing(false);
        }
      }
    } catch (err) {
      console.error('Stop recording error:', err);
      onError?.('Failed to stop recording');
      setIsProcessing(false);
      recordingRef.current = null;
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {
          // Ignore cleanup errors
        });
        recordingRef.current = null;
      }
    };
  }, []);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  if (isProcessing) {
    return <ActivityIndicator size="small" color="#10B981" style={{ padding: 6 }} />;
  }

  if (isRecording) {
    return (
      <TouchableOpacity onPress={stopRecording} style={styles.recordingBtn}>
        <View style={styles.stopIcon} />
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={startRecording} style={styles.btn}>
      <Ionicons name="mic" size={22} color="#636f88" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { padding: 6 },
  recordingBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#fee2e2', borderRadius: 16 },
  stopIcon: { width: 12, height: 12, backgroundColor: '#ef4444', borderRadius: 2 },
  time: { color: '#ef4444', fontWeight: '600', fontSize: 13 },
});
