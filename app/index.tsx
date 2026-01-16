import { Link } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
    Animated,
    Dimensions,
    ImageBackground,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

export default function OnboardingScreen() {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 1200,
                useNativeDriver: true,
            }),
            Animated.spring(slideAnim, {
                toValue: 0,
                tension: 15,
                friction: 8,
                useNativeDriver: true,
            })
        ]).start();
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
            <ImageBackground
                source={require('@/assets/images/organic_bg.png')}
                style={styles.background}
                resizeMode="cover"
            >
                <View style={styles.overlay} />

                <SafeAreaView style={styles.safeArea}>
                    <View style={styles.content}>
                        {/* Branding - Empty top space to match ref */}
                        <View style={styles.brandArea} />

                        {/* Hero Section */}
                        <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                            <Text style={styles.heroText}>Build tasks{'\n'}rightly</Text>
                        </Animated.View>

                        {/* Actions */}
                        <View style={styles.actions}>
                            <Link href="/(auth)/login" asChild>
                                <TouchableOpacity activeOpacity={0.8} style={styles.glassButton}>
                                    <View style={styles.glassOverlay} />
                                    <Text style={styles.buttonText}>Sign in</Text>
                                </TouchableOpacity>
                            </Link>

                            <Link href="/(auth)/signup" asChild>
                                <TouchableOpacity activeOpacity={0.7} style={styles.linkButton}>
                                    <Text style={styles.linkText}>Create an account</Text>
                                </TouchableOpacity>
                            </Link>
                        </View>
                    </View>
                </SafeAreaView>
            </ImageBackground>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    background: {
        flex: 1,
        width: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(6, 78, 59, 0.25)', // Subtle green overlay
    },
    safeArea: {
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 32,
        justifyContent: 'space-between',
        paddingTop: 20,
        paddingBottom: 60,
    },
    brandArea: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    brandLabel: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    mainContent: {
        flex: 1,
        justifyContent: 'center',
    },
    heroText: {
        fontSize: 56, // Slightly larger for impact
        fontWeight: '800',
        color: '#fff',
        lineHeight: 76, // Maximum breathing room
        letterSpacing: 0.5,
        marginBottom: 20, // Extra space after the text
    },
    heroSubtext: {
        fontSize: 18,
        color: 'rgba(255, 255, 255, 0.9)',
        fontWeight: '500',
        lineHeight: 28,
        letterSpacing: 0.3,
    },
    actions: {
        gap: 20,
        alignItems: 'center',
    },
    glassButton: {
        width: '100%',
        height: 64,
        borderRadius: 32,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    glassOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    linkButton: {
        paddingVertical: 10,
    },
    linkText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        opacity: 0.9,
    },
});
