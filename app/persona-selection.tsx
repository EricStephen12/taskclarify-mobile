import { PERSONAS, PersonaType, saveUserPreferences } from '@/lib/persona';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    Dimensions,
    ImageBackground,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function PersonaSelectionScreen() {
    const router = useRouter();
    const [selected, setSelected] = useState<PersonaType>('aria');
    const [userName, setUserName] = useState('');
    const [loading, setLoading] = useState(false);

    const handleContinue = async () => {
        if (!userName.trim()) return;
        setLoading(true);
        try {
            await saveUserPreferences({
                persona: selected,
                userName: userName.trim(),
                isSet: true
            });
            router.replace('/(tabs)');
        } catch (error) {
            console.error('Failed to save persona:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <ImageBackground
                source={require('@/assets/images/organic_bg.png')}
                style={styles.background}
                resizeMode="cover"
            >
                <View style={styles.overlay} />
                <SafeAreaView style={styles.safeArea}>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={{ flex: 1 }}
                    >
                        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                            <View style={styles.header}>
                                <Text style={styles.title}>Select your{'\n'}strategist</Text>
                                <Text style={styles.subtitle}>Who will help you orchestrate your most ambitious goals today?</Text>
                            </View>

                            <View style={styles.pickerContainer}>
                                {/* Leo */}
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    style={[styles.personaCard, selected === 'leo' && styles.personaCardActive]}
                                    onPress={() => setSelected('leo')}
                                >
                                    <View style={[styles.iconCircle, selected === 'leo' && styles.iconCircleActive]}>
                                        <Ionicons name="business" size={32} color={selected === 'leo' ? '#fff' : '#065f46'} />
                                    </View>
                                    <Text style={[styles.personaName, selected === 'leo' && styles.textActive]}>{PERSONAS.leo.name}</Text>
                                    <Text style={[styles.personaTone, selected === 'leo' && styles.textActiveFade]}>{PERSONAS.leo.tone}</Text>
                                    <View style={styles.checkIcon}>
                                        {selected === 'leo' && <Ionicons name="checkmark-circle" size={24} color="#fff" />}
                                    </View>
                                </TouchableOpacity>

                                {/* Aria */}
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    style={[styles.personaCard, selected === 'aria' && styles.personaCardActive]}
                                    onPress={() => setSelected('aria')}
                                >
                                    <View style={[styles.iconCircle, selected === 'aria' && styles.iconCircleActive]}>
                                        <Ionicons name="heart" size={32} color={selected === 'aria' ? '#fff' : '#065f46'} />
                                    </View>
                                    <Text style={[styles.personaName, selected === 'aria' && styles.textActive]}>{PERSONAS.aria.name}</Text>
                                    <Text style={[styles.personaTone, selected === 'aria' && styles.textActiveFade]}>{PERSONAS.aria.tone}</Text>
                                    <View style={styles.checkIcon}>
                                        {selected === 'aria' && <Ionicons name="checkmark-circle" size={24} color="#fff" />}
                                    </View>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.inputSection}>
                                <Text style={styles.inputLabel}>What should I call you?</Text>
                                <View style={styles.inputWrapper}>
                                    <TextInput
                                        style={styles.input}
                                        value={userName}
                                        onChangeText={setUserName}
                                        placeholder="Your name or nickname"
                                        placeholderTextColor="rgba(255,255,255,0.6)"
                                    />
                                </View>
                            </View>

                            <TouchableOpacity
                                activeOpacity={0.8}
                                style={[styles.continueButton, !userName.trim() && styles.continueButtonDisabled]}
                                onPress={handleContinue}
                                disabled={!userName.trim() || loading}
                            >
                                <Text style={styles.buttonText}>{loading ? 'Setting up...' : 'Get Started'}</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    </KeyboardAvoidingView>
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
        backgroundColor: 'rgba(6, 78, 59, 0.4)', // Darker green for readability
    },
    safeArea: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 32,
        paddingTop: 40,
        paddingBottom: 40,
        justifyContent: 'center',
    },
    header: {
        marginBottom: 40,
    },
    title: {
        fontSize: 42,
        fontWeight: '800',
        color: '#fff',
        lineHeight: 52,
        marginBottom: 16,
    },
    subtitle: {
        fontSize: 18,
        color: 'rgba(255,255,255,0.9)',
        lineHeight: 26,
    },
    pickerContainer: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 40,
    },
    personaCard: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: 24,
        padding: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    personaCardActive: {
        backgroundColor: '#10b981',
        borderColor: '#10b981',
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 8,
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(255,255,255,0.9)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    iconCircleActive: {
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    personaName: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
        marginBottom: 4,
    },
    personaTone: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
    },
    textActive: {
        color: '#fff',
    },
    textActiveFade: {
        color: 'rgba(255,255,255,0.9)',
    },
    checkIcon: {
        position: 'absolute',
        top: 12,
        right: 12,
    },
    inputSection: {
        marginBottom: 40,
    },
    inputLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 12,
    },
    inputWrapper: {
        height: 56,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 16,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
    },
    input: {
        fontSize: 18,
        color: '#fff',
        fontWeight: '500',
    },
    continueButton: {
        height: 64,
        backgroundColor: '#fff',
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    continueButtonDisabled: {
        opacity: 0.5,
    },
    buttonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#065f46',
    },
});
