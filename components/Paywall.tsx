import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRevenueCat } from '@/contexts/RevenueCatContext';

interface PaywallProps {
  onClose: () => void;
  onSuccess: () => void;
}

/**
 * Simplified Paywall - directs to web for subscription
 */
export function Paywall({ onClose, onSuccess }: PaywallProps) {
  const { isPro } = useRevenueCat();

  const handleOpenWeb = () => {
    Linking.openURL('https://taskclarify.com/pricing');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color="#111318" />
        </TouchableOpacity>
        <Text style={styles.title}>Upgrade to Pro</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.benefitsCard}>
          <View style={styles.proIcon}>
            <Ionicons name="star" size={32} color="#7c3aed" />
          </View>
          <Text style={styles.proTitle}>TaskClarify Pro</Text>
          <Text style={styles.proSubtitle}>Unlock unlimited formatting power</Text>
          
          <View style={styles.benefitsList}>
            <BenefitItem icon="infinite" text="Unlimited formats per month" />
            <BenefitItem icon="flash" text="Priority AI processing" />
            <BenefitItem icon="cloud-done" text="Cloud sync across devices" />
            <BenefitItem icon="notifications" text="Advanced SOP reminders" />
            <BenefitItem icon="shield-checkmark" text="Premium support" />
          </View>
        </View>

        <TouchableOpacity style={styles.paywallBtn} onPress={handleOpenWeb}>
          <Ionicons name="globe-outline" size={20} color="#fff" />
          <Text style={styles.paywallBtnText}>Subscribe on Web</Text>
        </TouchableOpacity>

        <Text style={styles.terms}>
          In-app purchases coming soon! For now, please subscribe via our website.
        </Text>
      </ScrollView>
    </View>
  );
}

function BenefitItem({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.benefitItem}>
      <View style={styles.benefitIcon}>
        <Ionicons name={icon as any} size={18} color="#22c55e" />
      </View>
      <Text style={styles.benefitText}>{text}</Text>
    </View>
  );
}

export function usePaywall() {
  const { isPro } = useRevenueCat();

  const presentPaywall = async (): Promise<boolean> => {
    return false;
  };

  const presentPaywallIfNeeded = async (): Promise<boolean> => {
    return isPro;
  };

  return { presentPaywall, presentPaywallIfNeeded, isPro };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#636f88',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  closeBtn: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111318',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  benefitsCard: {
    backgroundColor: '#f6f6f8',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  proIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f3e8ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  proTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111318',
    marginBottom: 4,
  },
  proSubtitle: {
    fontSize: 15,
    color: '#636f88',
    marginBottom: 20,
  },
  benefitsList: {
    width: '100%',
    gap: 12,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  benefitIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
  },
  paywallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#185adc',
    borderRadius: 14,
    paddingVertical: 16,
    marginBottom: 16,
  },
  paywallBtnText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
  },
  restoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginBottom: 20,
  },
  restoreBtnText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#185adc',
  },
  terms: {
    fontSize: 11,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 16,
  },
});
