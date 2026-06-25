import React from 'react';
import {Alert, Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {CommonActions, type CompositeScreenProps} from '@react-navigation/native';
import type {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Card, DatePickerField, Header, PrimaryButton, Screen, SearchInput} from '../components/ui';
import {useAuth} from '../auth/AuthContext';
import {useLanguage} from '../i18n/LanguageContext';
import {LanguageCode, languageOptions} from '../i18n/translations';
import {RootStackParamList, TabParamList} from '../navigation/types';
import {colors} from '../theme/colors';

type TabProps<RouteName extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, RouteName>,
  NativeStackScreenProps<RootStackParamList>
>;

const stationIcon = require('../Assets/icons/station.webp');
const calendarIcon = require('../Assets/icons/calendar.webp');
const swapIcon = require('../Assets/icons/swap.webp');
const profileMenuIcons = {
  accountDeletion: require('../Assets/icons/AccountDeletionPolicy.webp'),
  aboutUs: require('../Assets/icons/AboutUs.webp'),
  contactUs: require('../Assets/icons/contactUs.webp'),
  deleteAccount: require('../Assets/icons/deleteAccount.webp'),
  helpCenter: require('../Assets/icons/HelpCenter.webp'),
  language: require('../Assets/icons/Language.webp'),
  myBookings: require('../Assets/icons/MyBookings.webp'),
  passengerDetails: require('../Assets/icons/PassengerDetails.webp'),
  paymentMethod: require('../Assets/icons/PaymentMethod.webp'),
  privacyPolicy: require('../Assets/icons/PrivacyPolicy.webp'),
  savedSearches: require('../Assets/icons/SavedSearchs.webp'),
  signOut: require('../Assets/icons/SignOut.webp'),
  termsConditions: require('../Assets/icons/terms&Conditions.webp'),
};

type ProfileMenuRow = {
  icon: number;
  label: string;
  route?: 'Language';
  value?: string;
};

export function SearchScreen({navigation}: TabProps<'Search'>) {
  const {t} = useLanguage();
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [date, setDate] = React.useState('');

  const submitSearch = () => {
    navigation.navigate('SearchResults', {
      from: from.trim(),
      to: to.trim(),
      date: date.trim(),
    });
  };

  const swapStations = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.gapContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('searchTrains')}</Text>
        <Card style={styles.gap}>
          <View style={styles.stationFields}>
            <SearchInput placeholder={t('from')} value={from} onChangeText={setFrom} icon={stationIcon} />
            <Pressable accessibilityRole="button" onPress={swapStations} style={styles.swapButton}>
              <Image source={swapIcon} style={styles.swapIcon} />
            </Pressable>
            <SearchInput placeholder={t('to')} value={to} onChangeText={setTo} icon={stationIcon} />
          </View>
          <DatePickerField placeholder={t('date')} value={date} onChangeText={setDate} icon={calendarIcon} />
          <PrimaryButton title={t('searchTrains')} onPress={submitSearch} />
        </Card>
        <Text style={styles.sectionTitle}>{t('popularRoutes')}</Text>
        <View style={styles.listRow}>
          <Text style={styles.body}>Popular routes will appear after real API-backed usage data is available.</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

export function TrackScreen({navigation}: TabProps<'Track'>) {
  const {t} = useLanguage();
  const [train, setTrain] = React.useState('');
  const [pnr, setPnr] = React.useState('');

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.gapContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('trackJourney')}</Text>
        <Card style={styles.gap}>
          <SearchInput
            placeholder="Train number / train name"
            value={train}
            onChangeText={setTrain}
          />
          <PrimaryButton title={t('trackLive')} onPress={() => navigation.navigate('LiveStatus', {trainId: train.trim()})} />
        </Card>
        <Card style={styles.gap}>
          <Text style={styles.sectionTitle}>{t('quickPnrCheck')}</Text>
          <SearchInput placeholder="PNR number" value={pnr} onChangeText={setPnr} keyboardType="number-pad" />
          <PrimaryButton title={t('viewPnrStatus')} onPress={() => navigation.navigate('PnrStatus', {pnr: pnr.trim()})} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

export function AlertsScreen() {
  const {t} = useLanguage();
  const tabs = [t('all'), t('train'), t('pnr'), t('system')];

  return (
    <Screen padded={false}>
      <Header title={t('alerts')} />
      <View style={styles.tabs}>
        {tabs.map((tab, index) => (
          <Text key={tab} style={[styles.tab, index === 0 && styles.activeTab]}>{tab}</Text>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.alertCard}>
          <Text style={styles.body}>No live alerts yet.</Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

export function FavoritesScreen({navigation}: NativeStackScreenProps<RootStackParamList, 'Favorites'>) {
  const {t} = useLanguage();
  const tabs = [t('trains'), t('stations'), t('pnr')];

  return (
    <Screen padded={false}>
      <Header title={t('favorites')} onBack={navigation.goBack} />
      <View style={styles.tabs}>
        {tabs.map((tab, index) => (
          <Text key={tab} style={[styles.tab, index === 0 && styles.activeTab]}>{tab}</Text>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.favoriteRow}>
          <Text style={styles.body}>No favorites saved yet.</Text>
        </View>
        <PrimaryButton title={`+  ${t('addNew')}`} onPress={() => navigation.goBack()} />
      </ScrollView>
    </Screen>
  );
}

export function ProfileScreen({navigation}: TabProps<'Profile'>) {
  const {languageName, t} = useLanguage();
  const {user, signOut, deleteAccount, authError} = useAuth();
  const rows: ProfileMenuRow[] = [
    {icon: profileMenuIcons.myBookings, label: t('myBookings')},
    {icon: profileMenuIcons.passengerDetails, label: t('passengerDetails')},
    {icon: profileMenuIcons.savedSearches, label: t('savedSearches')},
    {icon: profileMenuIcons.paymentMethod, label: t('paymentMethods')},
    {icon: profileMenuIcons.language, label: t('language'), route: 'Language', value: languageName},
  ];
  const legalLinks = [
    {label: t('privacyPolicy'), page: 'privacy' as const, icon: profileMenuIcons.privacyPolicy},
    {label: t('termsConditions'), page: 'terms' as const, icon: profileMenuIcons.termsConditions},
    {label: t('aboutUs'), page: 'about' as const, icon: profileMenuIcons.aboutUs},
    {label: t('contactUs'), page: 'contact' as const, icon: profileMenuIcons.contactUs},
    {label: t('supportHelpCenter'), page: 'support' as const, icon: profileMenuIcons.helpCenter},
    {label: t('accountDeletionPolicy'), page: 'accountDeletion' as const, icon: profileMenuIcons.accountDeletion},
  ] as const;

  const resetToAuth = () => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: 'Auth'}],
      }),
    );
  };

  const confirmSignOut = () => {
    Alert.alert(
      t('signOutConfirmTitle'),
      t('signOutConfirmBody'),
      [
        {text: t('cancel'), style: 'cancel'},
        {
          text: t('signOut'),
          style: 'destructive',
          onPress: () => {
            signOut().then(resetToAuth).catch(() => undefined);
          },
        },
      ],
    );
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      t('deleteAccountConfirmTitle'),
      t('deleteAccountConfirmBody'),
      [
        {text: t('cancel'), style: 'cancel'},
        {
          text: t('delete'),
          style: 'destructive',
          onPress: () => {
            deleteAccount().then(resetToAuth).catch(() => undefined);
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.profileTop}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{user?.name?.slice(0, 2).toUpperCase() ?? 'ST'}</Text></View>
          <View>
            <Text style={styles.title}>{user?.name ?? 'SureTrip User'}</Text>
            <Text style={styles.body}>{user?.phone ?? t('trainCompanionAccount')}</Text>
            <Text style={styles.body}>{user?.email ?? t('signInToSync')}</Text>
          </View>
        </View>
        {authError ? <Text style={styles.errorText}>{authError}</Text> : null}
        {rows.map(({icon, label, route, value}) => (
          <Pressable
            key={label}
            style={styles.menuRow}
            onPress={() => {
              if (route === 'Language') navigation.navigate(route);
            }}>
            <Image source={icon} style={styles.menuImageIcon} />
            <Text style={styles.menuText}>{label}</Text>
            {value ? <Text style={styles.menuValue}>{value}</Text> : null}
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
        <Text style={styles.sectionTitle}>{t('legalRequiredPages')}</Text>
        {legalLinks.map(({label, page, icon}) => (
          <Pressable
            key={page}
            accessibilityRole="button"
            style={styles.menuRow}
            onPress={() => navigation.navigate('Legal', {page})}>
            <Image source={icon} style={styles.menuImageIcon} />
            <Text style={styles.menuText}>{label}</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" style={styles.menuRow} onPress={confirmSignOut}>
          <Image source={profileMenuIcons.signOut} style={styles.menuImageIcon} />
          <Text style={styles.menuText}>{t('signOut')}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.dangerRow} onPress={confirmDeleteAccount}>
          <Image source={profileMenuIcons.deleteAccount} style={styles.dangerImageIcon} />
          <Text style={styles.dangerText}>{t('deleteAccount')}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

export function MoreScreen({navigation}: NativeStackScreenProps<RootStackParamList, 'More'>) {
  const {t} = useLanguage();
  const active = [
    t('offlineRouteView'),
    t('trainSchedule'),
    t('seatAvailability'),
    t('fareEnquiry'),
    t('shareApp'),
    t('language'),
  ];
  const soon = [
    t('ticketBooking'),
    t('confirmationProbability'),
    t('whatsAppAlerts'),
    t('refundStatus'),
    t('connectingTrains'),
  ];
  const legalLinks = [
    [t('privacyPolicy'), 'privacy'],
    [t('termsConditions'), 'terms'],
    [t('aboutUs'), 'about'],
    [t('contactUs'), 'contact'],
    [t('supportHelpCenter'), 'support'],
    [t('accountDeletionPolicy'), 'accountDeletion'],
  ] as const;

  return (
    <Screen padded={false}>
      <Header title={t('more')} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {active.map((item, index) => (
          <Pressable
            key={item}
            style={styles.menuRow}
            onPress={() => {
              if (index === 1) navigation.navigate('TrainSchedule');
              if (index === 2) navigation.navigate('SeatAvailability');
              if (index === 5) navigation.navigate('Language');
            }}>
            <Text style={styles.menuIcon}>▣</Text>
            <Text style={styles.menuText}>{item}</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
        <Text style={styles.sectionTitle}>{t('comingSoonPhase2')}</Text>
        {soon.map(item => (
          <View key={item} style={styles.menuRow}>
            <Text style={styles.menuIconMuted}>▣</Text>
            <Text style={[styles.menuText, styles.disabled]}>{item}</Text>
            <View style={styles.soonPill}><Text style={styles.soonText}>{t('comingSoon')}</Text></View>
          </View>
        ))}
        <Text style={styles.sectionTitle}>{t('legalSupport')}</Text>
        {legalLinks.map(([label, page]) => (
          <Pressable
            key={page}
            style={styles.menuRow}
            onPress={() => navigation.navigate('Legal', {page})}>
            <Text style={styles.menuIcon}>§</Text>
            <Text style={styles.menuText}>{label}</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

export function LanguageScreen({navigation}: NativeStackScreenProps<RootStackParamList, 'Language'>) {
  const {language, setLanguage, t} = useLanguage();

  return (
    <Screen padded={false}>
      <Header title={t('chooseLanguage')} subtitle={t('indiaOnly')} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {languageOptions.map(item => {
          const selected = item.code === language;

          return (
            <Pressable
              key={item.code}
              accessibilityRole="button"
              style={[styles.languageRow, selected && styles.selectedLanguage]}
              onPress={() => setLanguage(item.code as LanguageCode)}>
              <View style={styles.languageBadge}>
                <Text style={styles.languageCode}>{item.code.toUpperCase()}</Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{item.nativeLabel}</Text>
                <Text style={styles.body}>{item.label}</Text>
              </View>
              {selected ? <Text style={styles.selectedText}>✓ {t('selected')}</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: {gap: 14},
  gapContent: {gap: 16, paddingBottom: 32},
  flex: {flex: 1},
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
  content: {padding: 20, paddingBottom: 36, gap: 14},
  title: {fontSize: 20, color: colors.ink, fontWeight: '900'},
  sectionTitle: {fontSize: 16, color: colors.ink, fontWeight: '900', marginTop: 20,marginBottom: 10},
  listRow: {
    minHeight: 56,
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.line,
  },
  rowTitle: {fontSize: 14, color: colors.ink, fontWeight: '900'},
  body: {fontSize: 13, color: colors.ink, marginTop: 4},
  muted: {fontSize: 11, color: colors.muted},
  chevron: {fontSize: 24, color: colors.muted},
  tabs: {height: 52, flexDirection: 'row', backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line},
  tab: {flex: 1, textAlign: 'center', color: colors.muted, fontWeight: '800', paddingTop: 16},
  activeTab: {color: colors.blue, borderBottomWidth: 3, borderBottomColor: colors.blue},
  alertCard: {flexDirection: 'row', gap: 12, shadowOpacity: 0.03},
  alertIcon: {width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  blueAlert: {backgroundColor: colors.sky},
  redAlert: {backgroundColor: '#FEEEEE'},
  greenAlert: {backgroundColor: '#EAF9F0'},
  alertGlyph: {color: colors.blue, fontWeight: '900'},
  rowBetween: {flexDirection: 'row', justifyContent: 'space-between', gap: 8},
  favoriteRow: {
    minHeight: 74,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
  },
  star: {fontSize: 22, color: '#FFB020'},
  profileTop: {flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 8, paddingBottom: 22},
  avatar: {width: 72, height: 72, borderRadius: 36, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center'},
  avatarText: {fontSize: 22, fontWeight: '900', color: colors.blue},
  menuRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
  },
  menuIcon: {width: 26, textAlign: 'center', color: colors.blue, fontSize: 17},
  menuIconMuted: {width: 26, textAlign: 'center', color: colors.muted, fontSize: 17},
  menuImageIcon: {width: 26, height: 26, resizeMode: 'contain', tintColor: colors.blue},
  dangerImageIcon: {width: 26, height: 26, resizeMode: 'contain'},
  menuText: {flex: 1, color: colors.ink, fontSize: 14, fontWeight: '800'},
  menuValue: {fontSize: 12, color: colors.blue, fontWeight: '900'},
  errorText: {fontSize: 12, color: colors.red, fontWeight: '800', marginBottom: 8},
  dangerRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#FFD0D0',
    backgroundColor: '#FEEEEE',
    paddingHorizontal: 14,
    marginTop: 16,
    marginBottom: 24,
  },
  dangerText: {flex: 1, color: colors.red, fontSize: 14, fontWeight: '900'},
  disabled: {color: colors.muted},
  soonPill: {borderRadius: 8, backgroundColor: colors.sky, paddingHorizontal: 8, paddingVertical: 4},
  soonText: {fontSize: 10, color: colors.blue, fontWeight: '900'},
  languageRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  selectedLanguage: {borderColor: colors.blue, backgroundColor: colors.sky},
  languageBadge: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  languageCode: {fontSize: 12, color: colors.blue, fontWeight: '900'},
  selectedText: {fontSize: 12, color: colors.blue, fontWeight: '900'},
});
