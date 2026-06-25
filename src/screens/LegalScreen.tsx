import React from 'react';
import {ScrollView, StyleSheet, Text} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Card, Header, Screen} from '../components/ui';
import {legalPages} from '../data/legalPages';
import {useLanguage} from '../i18n/LanguageContext';
import {RootStackParamList} from '../navigation/types';
import {colors} from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Legal'>;

export function LegalScreen({navigation, route}: Props) {
  const page = legalPages[route.params.page];
  const {t} = useLanguage();
  const pageTitles = {
    privacy: t('privacyPolicy'),
    terms: t('termsConditions'),
    about: t('aboutUs'),
    contact: t('contactUs'),
    support: t('supportHelpCenter'),
    accountDeletion: t('accountDeletionPolicy'),
  };

  return (
    <Screen padded={false}>
      <Header title={pageTitles[route.params.page]} subtitle={page.updated} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {page.sections.map(section => (
          <Card key={section.heading} style={styles.card}>
            <Text style={styles.heading}>{section.heading}</Text>
            <Text style={styles.body}>{section.body}</Text>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {padding: 20, paddingBottom: 36, gap: 14},
  card: {gap: 10},
  heading: {fontSize: 15, color: colors.ink, fontWeight: '900'},
  body: {fontSize: 13, lineHeight: 20, color: colors.muted},
});
