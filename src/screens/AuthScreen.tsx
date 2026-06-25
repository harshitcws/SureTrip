import React from 'react';
import {ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useAuth} from '../auth/AuthContext';
import {PrimaryButton} from '../components/ui';
import {useLanguage} from '../i18n/LanguageContext';
import {RootStackParamList} from '../navigation/types';
import {colors} from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

const suretripLogo = require('../Assets/icons/suretripLogo.webp');
const googleIcon = require('../Assets/icons/google.webp');
const appleIcon = require('../Assets/icons/apple.webp');

export function AuthScreen({}: Props) {
  const {t} = useLanguage();
  const {
    initializing,
    authError,
    signInAsGuest,
    signInWithEmail,
    signInWithApple,
    signInWithGoogle,
    signUpWithEmail,
    clearAuthError,
  } = useAuth();
  const [mode, setMode] = React.useState<'login' | 'signup'>('login');
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  if (initializing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.blue} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.brandBlock}>
        <View style={styles.logoMark}>
          <Image source={suretripLogo} style={styles.logoImage} />
        </View>
        <Text style={styles.title}>SureTrip</Text>
        <Text style={styles.subtitle}>{t('authSubtitle')}</Text>
      </View>

      {authError ? (
        <Pressable accessibilityRole="button" style={styles.errorBox} onPress={clearAuthError}>
          <Text style={styles.errorText}>{authError}</Text>
        </Pressable>
      ) : null}

      <View style={styles.segment}>
        {(['login', 'signup'] as const).map(item => (
          <Pressable
            key={item}
            accessibilityRole="button"
            style={[styles.segmentButton, mode === item && styles.segmentActive]}
            onPress={() => setMode(item)}>
            <Text style={[styles.segmentText, mode === item && styles.segmentTextActive]}>
              {item === 'login' ? t('login') : t('signUp')}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === 'signup' ? (
        <TextInput
          autoCapitalize="words"
          placeholder={t('fullName')}
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
          style={styles.input}
        />
      ) : null}
      <TextInput
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder={t('emailAddress')}
        placeholderTextColor={colors.muted}
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />
      <TextInput
        placeholder={t('password')}
        placeholderTextColor={colors.muted}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />
      <PrimaryButton
        title={mode === 'login' ? t('login') : t('createAccount')}
        onPress={() =>
          mode === 'login'
            ? signInWithEmail(email, password)
            : signUpWithEmail(email, password, {name})
        }
      />

      <Pressable accessibilityRole="button" style={styles.oauthButton} onPress={signInWithGoogle}>
        <Image source={googleIcon} style={styles.oauthImage} />
        <Text style={styles.oauthText}>{t('continueWithGoogle')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.oauthButton} onPress={signInWithApple}>
        <Image source={appleIcon} style={styles.oauthImage} />
        <Text style={styles.oauthText}>{t('continueWithApple')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.guestButton} onPress={signInAsGuest}>
        <Text style={styles.guestText}>{t('continueAsGuest')}</Text>
      </Pressable>
      <Text style={styles.legal}>{t('authLegal')}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft},
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 36,
    backgroundColor: colors.soft,
    gap: 16,
  },
  brandBlock: {alignItems: 'center', marginTop: 24, gap: 5},
  logoMark: {
    width: 78,
    height: 78,
    borderRadius: 18,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoImage: {width: 58, height: 58, resizeMode: 'contain'},
  title: {fontSize: 34, fontWeight: '900', color: colors.ink},
  subtitle: {fontSize: 15, lineHeight: 22, color: colors.muted, marginBottom: 12},
  oauthButton: {
    height: 54,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  oauthImage: {width: 22, height: 22, resizeMode: 'contain'},
  oauthText: {fontSize: 14, fontWeight: '900', color: colors.ink},
  segment: {
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    padding: 4,
  },
  segmentButton: {flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 6},
  segmentActive: {backgroundColor: colors.sky},
  segmentText: {fontSize: 13, color: colors.muted, fontWeight: '900'},
  segmentTextActive: {color: colors.blue},
  input: {
    height: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    color: colors.ink,
    fontWeight: '700',
  },
  guestButton: {alignItems: 'center', justifyContent: 'center', minHeight: 44},
  guestText: {color: colors.blue, fontWeight: '900'},
  errorBox: {
    borderRadius: 8,
    backgroundColor: '#FEEEEE',
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFD0D0',
  },
  errorText: {fontSize: 12, color: colors.red, fontWeight: '700'},
  legal: {fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 4},
});
