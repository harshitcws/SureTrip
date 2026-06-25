import React from 'react';
import {Image, ImageSourcePropType, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, type CompositeScreenProps} from '@react-navigation/native';
import type {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useAuth} from '../auth/AuthContext';
import {Card, DatePickerField, PrimaryButton, Screen, SearchInput} from '../components/ui';
import {useLanguage} from '../i18n/LanguageContext';
import type {TranslationKey} from '../i18n/translations';
import {RootStackParamList, TabParamList} from '../navigation/types';
import {
  clearRecentSearches,
  getRecentSearches,
  type RecentSearch,
} from '../services/recentSearchService';
import {colors} from '../theme/colors';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

type QuickActionRoute = 'LiveStatus' | 'PnrStatus' | 'TrainSchedule' | 'SeatAvailability';

const actions: readonly [TranslationKey, TranslationKey, ImageSourcePropType, QuickActionRoute][] = [
  ['liveTrain', 'status', require('../Assets/ActionIcon/LiveTrainStatus.webp'), 'LiveStatus'],
  ['pnr', 'status', require('../Assets/ActionIcon/PNRStatus.webp'), 'PnrStatus'],
  ['train', 'schedule', require('../Assets/ActionIcon/TrainSchedule.webp'), 'TrainSchedule'],
  ['seat', 'availability', require('../Assets/ActionIcon/seatAvailability.webp'), 'SeatAvailability'],
] as const;

const stationIcon = require('../Assets/icons/station.webp');
const calendarIcon = require('../Assets/icons/calendar.webp');
const swapIcon = require('../Assets/icons/swap.webp');

export function HomeScreen({navigation}: Props) {
  const {t} = useLanguage();
  const {user} = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? 'SureTrip User';
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [date, setDate] = React.useState('');
  const [validationError, setValidationError] = React.useState('');
  const [recentSearches, setRecentSearches] = React.useState<RecentSearch[]>([]);

  const loadRecentSearches = React.useCallback(() => {
    let active = true;

    getRecentSearches(user?.uid)
      .then(items => {
        if (active) {
          setRecentSearches(items);
        }
      })
      .catch(() => {
        if (active) {
          setRecentSearches([]);
        }
      });

    return () => {
      active = false;
    };
  }, [user?.uid]);

  useFocusEffect(loadRecentSearches);

  const searchTrains = () => {
    const nextFrom = from.trim();
    const nextTo = to.trim();
    const nextDate = date.trim();

    if (!nextFrom || !nextTo || !nextDate) {
      setValidationError('Source, destination, and date are required.');
      return;
    }

    setValidationError('');
    navigation.navigate('SearchResults', {
      from: nextFrom,
      to: nextTo,
      date: nextDate,
    });
  };

  const swapStations = () => {
    setFrom(to);
    setTo(from);
  };

  const clearAllRecentSearches = () => {
    clearRecentSearches(user?.uid)
      .then(() => setRecentSearches([]))
      .catch(() => undefined);
  };

  const openRecentSearch = (item: RecentSearch) => {
    navigation.navigate('SearchResults', {
      from: item.from,
      to: item.to,
      date: item.date,
    });
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <View>
            <Text style={styles.hello}>{t('hello')}, {firstName}</Text>
            <Text style={styles.muted}>{t('whereToGo')}</Text>
          </View>
          <Image source={require('../Assets/ActionIcon/bell.webp')} style={styles.bellIcon} />
        </View>
        <Card style={styles.searchCard}>
          <View style={styles.stationFields}>
            <SearchInput placeholder={t('from')} value={from} onChangeText={setFrom} icon={stationIcon} />
            <Pressable accessibilityRole="button" onPress={swapStations} style={styles.swapButton}>
              <Image source={swapIcon} style={styles.swapIcon} />
            </Pressable>
            <SearchInput placeholder={t('to')} value={to} onChangeText={setTo} icon={stationIcon} />
          </View>
          <DatePickerField placeholder={t('date')} value={date} onChangeText={setDate} icon={calendarIcon} />
          {validationError ? <Text style={styles.errorText}>{validationError}</Text> : null}
          <PrimaryButton title={t('searchTrains')} onPress={searchTrains} />
        </Card>
        <View style={styles.rowTitle}>
          <Text style={styles.sectionTitle}>{t('quickActions')}</Text>
          <Text style={styles.link}>{t('viewAll')}</Text>
        </View>
        <View style={styles.actions}>
          {actions.map(([a, b, icon, route]) => (
            <Pressable
              key={route}
              style={styles.action}
              onPress={() => navigation.navigate(route)}>
              <View style={styles.actionIcon}>
                <Image source={icon} style={styles.actionImage} />
              </View>
              <Text style={styles.actionText}>
                {t(a as TranslationKey)}
                {'\n'}
                {t(b as TranslationKey)}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.rowTitle}>
          <Text style={styles.sectionTitle}>{t('recentSearches')}</Text>
          {recentSearches.length ? (
            <Pressable accessibilityRole="button" onPress={clearAllRecentSearches}>
              <Text style={styles.link}>{t('clearAll')}</Text>
            </Pressable>
          ) : null}
        </View>
        {recentSearches.length ? (
          recentSearches.map(item => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              style={styles.recent}
              onPress={() => openRecentSearch(item)}>
              <View>
                <Text style={styles.recentTitle}>{`${item.from} -> ${item.to}`}</Text>
                <Text style={styles.muted}>{item.date}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))
        ) : (
          <View style={styles.recent}>
            <Text style={styles.muted}>No recent searches yet.</Text>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {paddingBottom: 32},
  top: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18},
  hello: {fontSize: 20, fontWeight: '900', color: colors.ink},
  muted: {fontSize: 13, color: colors.muted, marginTop: 5},
  errorText: {fontSize: 12, color: colors.red, fontWeight: '800'},
  bellIcon: {width: 24, height: 24, resizeMode: 'contain', tintColor: colors.ink},
  searchCard: {gap: 12, marginBottom: 22},
  stationFields: {gap: 12, position: 'relative'},
  swapButton: {
    position: 'absolute',
    right: 14,
    top: 43,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  swapIcon: {width: 18, height: 18, resizeMode: 'contain', tintColor: colors.blue},
  rowTitle: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 12},
  sectionTitle: {fontSize: 16, fontWeight: '900', color: colors.ink},
  link: {fontSize: 12, color: colors.blue, fontWeight: '700'},
  actions: {flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 8},
  action: {flex: 1, alignItems: 'center'},
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.sky,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionImage: {width: 26, height: 26, resizeMode: 'contain', tintColor: colors.blue},
  actionText: {fontSize: 11, textAlign: 'center', color: colors.ink, fontWeight: '700', marginTop: 7},
  recent: {
    minHeight: 58,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    marginBottom: 8,
    borderRadius: 8,
  },
  recentTitle: {fontSize: 14, color: colors.ink, fontWeight: '800'},
  chevron: {fontSize: 24, color: colors.muted},
});
