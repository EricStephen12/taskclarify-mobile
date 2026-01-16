import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRevenueCat } from '@/contexts/RevenueCatContext';

interface CustomerCenterProps {
  onClose: () => void;
}

/**
 * Simplified Customer Center - directs to web
 */
export function CustomerCenter({ onClose }: CustomerCenterProps) {
  const { isPro, isLoading } = useRevenueCat();

  const handleOpenWeb = () => {
    Linking.openURL('https://taskclarify.com/pricing');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color="#111318" />
        </TouchableOpacity>
        <Text style={styles.title}>Subscription</Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.content}>
        {isPro ? (
          <>
            <View style={styles.statusCard}>
              <View style={styles.proIcon}>
                <Ionicons name="star" size={28} color="#7c3aed" />
              </View>
              <Text style={styles.statusTitle}>TaskClarify Pro</Text>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>ACTIVE</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.optionBtn} onPress={handleOpenWeb}>
              <Ionicons name="globe-outline" size={20} color="#185adc" />
              <Text style={styles.optionBtnText}>Manage on Web</Text>
              <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={[styles.statusCard, styles.freeCard]}>
              <View style={[styles.proIcon, styles.freeIcon]}>
                <Ionicons name="person" size={28} color="#636f88" />
              </View>
              <Text style={styles.statusTitle}>Free Plan</Text>
              <Text style={styles.freeText}>5 formats per month</Text>
            </View>

            <Text style={styles.upgradePrompt}>
              Upgrade to Pro for unlimited formats!
            </Text>

            <TouchableOpacity style={styles.optionBtn} onPress={handleOpenWeb}>
              <Ionicons name="rocket-outline" size={20} color="#185adc" />
              <Text style={styles.optionBtnText}>Upgrade to Pro</Text>
              <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity 
          style={styles.helpBtn}
          onPress={() => Linking.openURL('mailto:support@taskclarify.com')}
        >
          <Ionicons name="help-circle-outline" size={18} color="#636f88" />
          <Text style={styles.helpBtnText}>Need help? Contact support</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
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
    padding: 20,
  },
  statusCard: {
    backgroundColor: '#f3e8ff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  freeCard: {
    backgroundColor: '#f6f6f8',
  },
  proIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  freeIcon: {
    backgroundColor: '#e5e7eb',
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111318',
    marginBottom: 4,
  },
  activeBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
  },
  freeText: {
    fontSize: 14,
    color: '#636f88',
    marginTop: 4,
  },
  detailsCard: {
    backgroundColor: '#f6f6f8',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#636f88',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111318',
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#f6f6f8',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  optionBtnText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#111318',
  },
  upgradePrompt: {
    fontSize: 14,
    color: '#636f88',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  restoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginTop: 'auto',
  },
  restoreBtnText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#185adc',
  },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  helpBtnText: {
    fontSize: 13,
    color: '#636f88',
  },
});
