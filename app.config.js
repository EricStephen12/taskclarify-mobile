// app.config.js - This reads environment variables and makes them available in production builds
// Expo automatically loads .env files, but we need to explicitly load from root .env.local
const path = require('path');
const fs = require('fs');

// Try to load .env.local from root directory (one level up from taskclarify-mobile)
const rootEnvPath = path.join(__dirname, '..', '.env.local');
const localEnvPath = path.join(__dirname, '.env.local');

if (fs.existsSync(rootEnvPath)) {
  // Load from root .env.local
  require('dotenv').config({ path: rootEnvPath });
} else if (fs.existsSync(localEnvPath)) {
  // Fallback to local .env.local
  require('dotenv').config({ path: localEnvPath });
}

// Log for debugging (will be removed in production)
if (process.env.EXPO_PUBLIC_SUPABASE_URL) {
  console.log('✓ Environment variables loaded');
} else {
  console.warn('⚠ EXPO_PUBLIC_SUPABASE_URL not found. Make sure .env.local exists at root level.');
}

module.exports = {
  expo: {
    name: "TaskClarify",
    slug: "taskclarify",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/logo.png",
    scheme: "taskclarifymobile",
    userInterfaceStyle: "automatic",
    newArchEnabled: false,
    splash: {
      image: "./assets/images/logo.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.taskclarify.taskclarify"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: false,
      package: "com.taskclarify.taskclarify",
      permissions: [
        "android.permission.RECORD_AUDIO",
        "android.permission.MODIFY_AUDIO_SETTINGS"
      ]
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: [
      "expo-router",
      "expo-secure-store",
      [
        "expo-notifications",
        {
          icon: "./assets/images/icon.png",
          color: "#185adc"
        }
      ],
      [
        "expo-av",
        {
          microphonePermission: "Allow TaskClarify to access your microphone for voice recording."
        }
      ],
      "@react-native-community/datetimepicker"
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      router: {},
      eas: {
        projectId: "be53661e-8f66-450a-928a-a23eab3bf241"
      }
      // NOTE: EXPO_PUBLIC_* variables are automatically available via process.env
      // No need to add them to extra - they're injected at build time by EAS
    },
    owner: "taskclarify1"
  }
};
