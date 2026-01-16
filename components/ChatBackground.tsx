import { Ionicons } from '@expo/vector-icons';
import { Dimensions, StyleSheet, View } from 'react-native';

const { width, height } = Dimensions.get('window');

// Scattered icons pattern like WhatsApp
const ICONS = [
  { name: 'document-text-outline', x: 15, y: 50 },
  { name: 'briefcase-outline', x: 75, y: 120 },
  { name: 'leaf-outline', x: 40, y: 200 },
  { name: 'calendar-outline', x: 85, y: 300 },
  { name: 'flash-outline', x: 20, y: 400 },
  { name: 'leaf', x: 60, y: 500 },
  { name: 'list-outline', x: 10, y: 600 },
  { name: 'document-attach-outline', x: 80, y: 700 },
  { name: 'shield-checkmark-outline', x: 35, y: 800 },
  { name: 'leaf', x: 70, y: 900 },
];

export function ChatBackground() {
  return (
    <View style={styles.container} pointerEvents="none">
      {ICONS.map((icon, i) => (
        <View
          key={i}
          style={[
            styles.iconWrapper,
            {
              left: `${icon.x}%`,
              top: icon.y,
              transform: [{ rotate: `${(i * 45) % 360}deg` }],
            },
          ]}
        >
          <Ionicons
            name={icon.name as any}
            size={24 + (i % 3) * 6}
            color="rgba(22, 101, 52, 0.22)" // Clearly visible forest green
          />
        </View>
      ))}
      {/* Second mirror column for coverage */}
      {ICONS.map((icon, i) => (
        <View
          key={`col2-${i}`}
          style={[
            styles.iconWrapper,
            {
              left: `${(icon.x + 50) % 100}%`,
              top: icon.y + 150,
              transform: [{ rotate: `${(i * 30) % 360}deg` }],
            },
          ]}
        >
          <Ionicons
            name={icon.name as any}
            size={20 + (i % 4) * 4}
            color="rgba(16, 185, 129, 0.18)" // Clearly visible emerald
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  iconWrapper: {
    position: 'absolute',
  },
});
