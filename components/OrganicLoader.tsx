import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

interface OrganicLoaderProps {
    size?: number;
    color?: string;
}

export function OrganicLoader({ size = 50, color = '#166534' }: OrganicLoaderProps) {
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const rotateAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Pulsating effect for the leaf
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.2,
                    duration: 1000,
                    useNativeDriver: true,
                    easing: Easing.inOut(Easing.ease),
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                    easing: Easing.inOut(Easing.ease),
                }),
            ])
        ).start();

        // Subtle rotation for the container
        Animated.loop(
            Animated.timing(rotateAnim, {
                toValue: 1,
                duration: 3000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ).start();
    }, []);

    const spin = rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
    });

    return (
        <View style={[styles.container, { width: size * 1.5, height: size * 1.5 }]}>
            {/* Outer rotating Track */}
            <Animated.View
                style={[
                    styles.track,
                    {
                        width: size * 1.2,
                        height: size * 1.2,
                        borderColor: color + '20', // Very faint
                        transform: [{ rotate: spin }],
                    },
                ]}
            />

            {/* Pulsating Leaf */}
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <Ionicons name="leaf" size={size} color={color} />
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    track: {
        position: 'absolute',
        borderRadius: 1000,
        borderWidth: 2,
        borderStyle: 'dashed',
    },
});
