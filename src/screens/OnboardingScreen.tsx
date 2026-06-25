import React from 'react';
import {Image, Pressable, StatusBar, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList} from '../navigation/types';
import {useLanguage} from '../i18n/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const splashImage = require('../Assets/splash2.webp');
const suretripLogo = require('../Assets/icons/suretripLogo.webp');

export function OnboardingScreen({navigation}: Props) {
  const {t} = useLanguage();
  return (
    <Pressable
      accessibilityRole="button"
      style={styles.container}
      onPress={() => navigation.replace('Auth')}>
      <StatusBar hidden />
      <Image source={splashImage} style={styles.splash} />
      <View style={styles.brandOverlay}>
        <Image source={suretripLogo} style={styles.logo} />
        <Text style={styles.title}>SureTrip</Text>
        <Text style={styles.subtitle}>{t('appTagline')}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={() => navigation.replace('Auth')}>
        <Text style={styles.buttonText}>{t('getStarted')}</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#082D8B',
  },
  splash: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  brandOverlay: {
    position: 'absolute',
    top: 144,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  logo: {
    width: 86,
    height: 86,
    resizeMode: 'contain',
    marginBottom: 24,
    borderRadius: 20,
    padding: 10,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '900',
  },
  subtitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 34,
    marginTop: 24,
    maxWidth: 270,
    textAlign: 'center',
  },
  button: {
    position: 'absolute',
    left: 28,
    right: 28,
    bottom: 70,
    height: 54,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#0F56F6',
    fontSize: 16,
    fontWeight: '900',
  },
});
