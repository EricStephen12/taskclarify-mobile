import { OrganicLoader } from '@/components/OrganicLoader';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  Dimensions,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideUpAnim = useState(new Animated.Value(50))[0];
  const scaleAnim = useState(new Animated.Value(0.95))[0];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.spring(slideUpAnim, {
        toValue: 0,
        tension: 35,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 35,
        friction: 7,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const handleLogin = async () => {
    // Diagnostic check for production config
    if (!process.env.EXPO_PUBLIC_SUPABASE_URL || !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
      return setError('Configuration Missing: Please set EAS Secrets for production builds.');
    }

    if (!email || !password) return setError('Please fill in all fields');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return setError('Please enter a valid email address');

    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      {/* Top Image Section */}
      <View style={styles.imageHeader}>
        <ImageBackground
          source={require('@/assets/images/organic_bg.png')}
          style={styles.bgImage}
          resizeMode="cover"
        >
          <View style={styles.imageOverlay} />

          {/* Wave Overlay */}
          <View style={styles.waveContainer}>
            <Svg
              height={120}
              width={width}
              viewBox={`0 0 ${width} 120`}
              style={styles.svgWave}
            >
              <Path
                d={`M0,60 C${width * 0.25},120 ${width * 0.75},0 ${width},60 L${width},120 L0,120 Z`}
                fill="#fff"
              />
            </Svg>
          </View>
        </ImageBackground>
      </View>

      {/* Login Content Area */}
      <View style={styles.formSection}>
        <Animated.View style={[
          styles.contentScroll,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideUpAnim }],
          }
        ]}>
          <ScrollView
            contentContainerStyle={styles.cardScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.loginContent}>
              {/* Welcome Section */}
              <View style={styles.header}>
                <View style={styles.titleRow}>
                  <Text style={styles.title}>Welcome Back</Text>
                  <Ionicons name="leaf" size={28} color="#166534" style={styles.leafIcon} />
                </View>
                <Text style={styles.subtitle}>Login to your account</Text>
              </View>

              {/* Error Message */}
              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={18} color="#DC2626" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Interaction Form */}
              <View style={styles.form}>
                {/* Email (Full Name Label per ref) */}
                <View style={[
                  styles.inputWrapper,
                  emailFocused && styles.inputWrapperFocused
                ]}>
                  <Ionicons
                    name="person-outline"
                    size={22}
                    color="#166534"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    placeholder="Full Name"
                    placeholderTextColor="#9ca3af"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {/* Password Input */}
                <View style={[
                  styles.inputWrapper,
                  passwordFocused && styles.inputWrapperFocused
                ]}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={22}
                    color="#166534"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    placeholder="Password"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={22}
                      color="#9ca3af"
                    />
                  </TouchableOpacity>
                </View>

                {/* Options Section */}
                <View style={styles.optionsRow}>
                  <TouchableOpacity
                    style={styles.rememberMe}
                    onPress={() => setRememberMe(!rememberMe)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                      {rememberMe && (
                        <Ionicons name="checkmark" size={12} color="#fff" />
                      )}
                    </View>
                    <Text style={styles.rememberMeText}>Remember Me</Text>
                  </TouchableOpacity>
                  <TouchableOpacity activeOpacity={0.7}>
                    <Text style={styles.forgotPassword}>Forgot Password ?</Text>
                  </TouchableOpacity>
                </View>

                {/* Submit Action */}
                <TouchableOpacity
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.9}
                  style={styles.loginBtnWrapper}
                >
                  <View style={styles.loginBtn}>
                    {loading ? (
                      <OrganicLoader size={24} color="#fff" />
                    ) : (
                      <Text style={styles.loginBtnText}>Login</Text>
                    )}
                  </View>
                </TouchableOpacity>

                {/* Signup Navigation Area */}
                <View style={styles.footer}>
                  <Text style={styles.footerText}>Don't have account? </Text>
                  <Link href="/(auth)/signup" asChild>
                    <TouchableOpacity activeOpacity={0.7}>
                      <Text style={styles.footerLink}>Sign up</Text>
                    </TouchableOpacity>
                  </Link>
                </View>
              </View>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  imageHeader: {
    height: height * 0.42,
    width: '100%',
  },
  bgImage: {
    flex: 1,
    width: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  waveContainer: {
    position: 'absolute',
    bottom: -1,
    width: '100%',
  },
  svgWave: {
    marginBottom: -1,
  },
  formSection: {
    flex: 1,
    marginTop: -40,
  },
  contentScroll: {
    flex: 1,
  },
  cardScrollContent: {
    paddingBottom: 40,
  },
  loginContent: {
    paddingHorizontal: 28,
  },
  header: {
    marginBottom: 32,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    fontSize: 38,
    fontWeight: '800',
    color: '#064e3b',
    letterSpacing: -0.5,
  },
  leafIcon: {
    marginTop: 6,
  },
  subtitle: {
    fontSize: 18,
    color: '#6b7280',
    fontWeight: '500',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fee2e2',
    padding: 14,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  form: {
    gap: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#effcf4',
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 64,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputWrapperFocused: {
    borderColor: '#166534',
    backgroundColor: '#fff',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
  },
  eyeBtn: {
    padding: 8,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#166534',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#166534',
  },
  rememberMeText: {
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '500',
  },
  forgotPassword: {
    fontSize: 14,
    fontWeight: '700',
    color: '#064e3b',
  },
  loginBtnWrapper: {
    marginTop: 20,
  },
  loginBtn: {
    height: 60,
    backgroundColor: '#166534',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
  footerText: {
    fontSize: 15,
    color: '#6b7280',
    fontWeight: '500',
  },
  footerLink: {
    fontSize: 15,
    color: '#064e3b',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});
