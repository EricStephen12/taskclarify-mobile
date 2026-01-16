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
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);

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

  const handleSignup = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !password || !confirmPassword) return setError('Please fill in all fields');
    if (!emailRegex.test(email)) return setError('Please enter a valid email address');
    if (password !== confirmPassword) return setError('Passwords do not match');
    if (password.length < 6) return setError('Password must be at least 6 characters');

    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
    else setSuccess(true);
    setLoading(false);
  };

  if (success) {
    return (
      <View style={styles.container}>
        <ImageBackground
          source={require('@/assets/images/organic_bg.png')}
          style={styles.bgImage}
          resizeMode="cover"
        >
          <View style={styles.imageOverlay} />
          <SafeAreaView style={styles.successContainer}>
            <View style={styles.successCard}>
              <View style={styles.successIconWrapper}>
                <Ionicons name="checkmark-circle" size={80} color="#166534" />
              </View>
              <Text style={styles.successTitle}>Check your email</Text>
              <Text style={styles.successSubtitle}>
                We've sent a confirmation link to{'\n'}
                <Text style={styles.successEmail}>{email}</Text>
              </Text>
              <Link href="/(auth)/login" asChild>
                <TouchableOpacity activeOpacity={0.9} style={styles.loginBtnWrapper}>
                  <View style={styles.loginBtn}>
                    <Text style={styles.loginBtnText}>Back to Login</Text>
                  </View>
                </TouchableOpacity>
              </Link>
            </View>
          </SafeAreaView>
        </ImageBackground>
      </View>
    );
  }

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

          {/* Back Button */}
          <SafeAreaView style={styles.backBtnWrapper}>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity style={styles.backBtn}>
                <Ionicons name="chevron-back" size={20} color="#064e3b" />
              </TouchableOpacity>
            </Link>
          </SafeAreaView>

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

      {/* Content Area */}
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
                  <Text style={styles.title}>Register</Text>
                  <Ionicons name="leaf" size={28} color="#166534" style={styles.leafIcon} />
                </View>
                <Text style={styles.subtitle}>Create your new account</Text>
              </View>

              {/* Error Message */}
              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={18} color="#DC2626" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Form */}
              <View style={styles.form}>
                {/* Email Input */}
                <View style={[
                  styles.inputWrapper,
                  emailFocused && styles.inputWrapperFocused
                ]}>
                  <Ionicons
                    name="mail-outline"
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
                    placeholder="Email Address"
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

                {/* Confirm Password Input */}
                <View style={[
                  styles.inputWrapper,
                  confirmPasswordFocused && styles.inputWrapperFocused
                ]}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={22}
                    color="#166534"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    onFocus={() => setConfirmPasswordFocused(true)}
                    onBlur={() => setConfirmPasswordFocused(false)}
                    placeholder="Confirm Password"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry={!showPassword}
                  />
                </View>

                {/* Submit Action */}
                <TouchableOpacity
                  onPress={handleSignup}
                  disabled={loading}
                  activeOpacity={0.9}
                  style={styles.loginBtnWrapper}
                >
                  <View style={styles.loginBtn}>
                    {loading ? (
                      <OrganicLoader size={24} color="#fff" />
                    ) : (
                      <Text style={styles.loginBtnText}>Register</Text>
                    )}
                  </View>
                </TouchableOpacity>

                {/* Terms */}
                <Text style={styles.terms}>
                  By joining, you agree to our{' '}
                  <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
                  <Text style={styles.termsLink}>Privacy Policy</Text>
                </Text>

                {/* Login Navigation Area */}
                <View style={styles.footer}>
                  <Text style={styles.footerText}>Already have an account? </Text>
                  <Link href="/(auth)/login" asChild>
                    <TouchableOpacity activeOpacity={0.7}>
                      <Text style={styles.footerLink}>Sign in</Text>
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
    height: height * 0.35,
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
  backBtnWrapper: {
    position: 'absolute',
    top: 20,
    left: 20,
    zIndex: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
    marginBottom: 4,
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
  loginBtnWrapper: {
    marginTop: 10,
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
  terms: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 8,
  },
  termsLink: {
    color: '#166534',
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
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
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  successCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  successIconWrapper: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#064e3b',
    marginBottom: 12,
  },
  successSubtitle: {
    fontSize: 16,
    color: '#4b5563',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  successEmail: {
    fontWeight: '800',
    color: '#166534',
  },
});
