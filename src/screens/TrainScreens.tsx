import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Card, DatePickerField, Header, Pill, PrimaryButton, Screen, SearchInput} from '../components/ui';
import {useAuth} from '../auth/AuthContext';
import type {ApiField, Train} from '../data/trains';
import {
  useLiveTrainStatus,
  usePnrStatus,
  useSeatAvailability,
  useTrainDetails,
  useTrainSearch,
} from '../hooks/useRailwayData';
import {useLanguage} from '../i18n/LanguageContext';
import type {TranslationKey} from '../i18n/translations';
import {RootStackParamList} from '../navigation/types';
import {getStationName} from '../services/railwayReferenceService';
import {saveRecentSearch} from '../services/recentSearchService';
import {colors} from '../theme/colors';

const calendarIcon = require('../Assets/icons/calendar.webp');
const stationIcon = require('../Assets/icons/station.webp');

const travelClassOptions = [
  {value: 'SL', label: 'Sleeper'},
  {value: '3A', label: 'AC 3 Tier'},
  {value: '2A', label: 'AC 2 Tier'},
  {value: '1A', label: 'AC First'},
  {value: 'CC', label: 'Chair Car'},
  {value: '2S', label: 'Second Sitting'},
  {value: '3E', label: 'AC 3 Economy'},
  {value: 'EC', label: 'Exec Chair'},
];

const quotaOptions = [
  {value: 'GN', label: 'General'},
  {value: 'TQ', label: 'Tatkal'},
  {value: 'PT', label: 'Premium Tatkal'},
  {value: 'LD', label: 'Ladies'},
  {value: 'SS', label: 'Senior Citizen'},
  {value: 'HP', label: 'Physically Handicapped'},
];

type StackProps<RouteName extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  RouteName
>;

const stationCode = (value?: string, fallback = '---') => {
  const match = value?.match(/\(([A-Z0-9]+)\)/);
  return match?.[1] ?? value?.trim().slice(0, 5).toUpperCase() ?? fallback;
};

const stationLabel = (value?: string, fallback = '---') => value?.trim() || fallback;

const titleCase = (value: string) =>
  value
    .toLowerCase()
    .replace(/\b\w/g, item => item.toUpperCase());

const routeCityName = (value: string) => {
  const trimmed = value.trim();
  const code = stationCode(trimmed, trimmed);
  const stationName = /^[A-Z0-9]{2,5}$/.test(trimmed.toUpperCase()) ? getStationName(code) : trimmed;
  return titleCase(stationName || trimmed);
};

type SortMode = 'departure' | 'duration' | 'arrival';

const parseDdMmYyyy = (value: string) => {
  const [day, month, year] = value.split('-').map(Number);
  const parsed = new Date(year || 0, (month || 1) - 1, day || 1);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const formatShortDate = (date: Date) =>
  date.toLocaleDateString('en-US', {weekday: 'short', day: '2-digit'});

const formatDdMmYyyy = (date: Date) =>
  [
    String(date.getDate()).padStart(2, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    date.getFullYear(),
  ].join('-');

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const parseTimeValue = (value: string) => {
  const [hours, minutes] = value.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
};

const parseDurationValue = (value: string) => {
  const hours = Number(value.match(/(\d+)h/)?.[1] ?? 0);
  const minutes = Number(value.match(/(\d+)m/)?.[1] ?? 0);
  return hours * 60 + minutes;
};

const weekDayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function SearchResultsScreen({navigation, route}: StackProps<'SearchResults'>) {
  const {t} = useLanguage();
  const {user} = useAuth();
  const from = route.params?.from || '';
  const to = route.params?.to || '';
  const date = route.params?.date || '';
  const [selectedDate, setSelectedDate] = React.useState(date);
  const [sortMode, setSortMode] = React.useState<SortMode>('departure');
  const [bestOnly, setBestOnly] = React.useState(false);
  const [tatkalOnly, setTatkalOnly] = React.useState(false);
  const [acOnly, setAcOnly] = React.useState(false);
  const {data: trains = [], loading, error} = useTrainSearch(from, to, selectedDate);
  const filterTrainClasses = React.useCallback(
    (train: Train) =>
      train.classes.filter(item => {
        const isAc = /A|3E|CC|EC/.test(item.label);
        const isTatkal = item.quota === 'TQ';
        const isBest = item.tone === 'green' || item.status.toLowerCase().includes('available');

        return (!bestOnly || isBest) && (!tatkalOnly || isTatkal) && (!acOnly || isAc);
      }),
    [acOnly, bestOnly, tatkalOnly],
  );
  const visibleTrains = trains
    .map(train => ({...train, classes: filterTrainClasses(train)}))
    .filter(train => !train.classes.length ? !bestOnly && !tatkalOnly && !acOnly : true)
    .sort((a, b) => {
      if (sortMode === 'arrival') {
        return parseTimeValue(a.arrive) - parseTimeValue(b.arrive);
      }

      if (sortMode === 'duration') {
        return parseDurationValue(a.duration) - parseDurationValue(b.duration);
      }

      return parseTimeValue(a.depart) - parseTimeValue(b.depart);
    });
  const routeFromCode = stationCode(visibleTrains[0]?.from || from);
  const routeToCode = stationCode(visibleTrains[0]?.to || to);
  const routeFromCity = visibleTrains[0]?.fromCityName || routeCityName(from);
  const routeToCity = visibleTrains[0]?.toCityName || routeCityName(to);
  const showingNearby =
    visibleTrains.length > 0 &&
    visibleTrains.every(train => stationCode(train.from) !== stationCode(from));
  const journeyDate = parseDdMmYyyy(date || selectedDate);
  const dateItems = Array.from({length: 6}, (_, index) => addDays(journeyDate, index));

  React.useEffect(() => {
    setSelectedDate(date);
  }, [date]);

  React.useEffect(() => {
    saveRecentSearch(user?.uid, {from, to, date: selectedDate}).catch(() => undefined);
  }, [from, selectedDate, to, user?.uid]);

  return (
    <Screen padded={false}>
      <Header
        title={t('searchResults')}
        subtitle={`${routeFromCode} -> ${routeToCode} · ${selectedDate}`}
        onBack={navigation.goBack}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.resultsHero}>
          <Text style={styles.resultsTitle}>{routeFromCity} to {routeToCity} Trains</Text>
          <Text style={styles.resultsSubtitle}>
            {loading ? 'Searching trains...' : `${visibleTrains.length} Trains found between ${routeFromCity} (${routeFromCode}) to ${routeToCity} (${routeToCode})`}
          </Text>
        </View>

        <View style={styles.datePanel}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
            {dateItems.map(item => {
              const itemDate = formatDdMmYyyy(item);
              const active = itemDate === selectedDate;

              return (
              <Pressable
                key={item.toISOString()}
                accessibilityRole="button"
                onPress={() => setSelectedDate(itemDate)}
                style={[styles.dateItem, active && styles.activeDateItem]}>
                <Text style={[styles.dateText, active && styles.activeDateText]}>{formatShortDate(item)}</Text>
                <Text style={styles.seatHint}>• Few Seats</Text>
              </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.quickFilterHeader}>
            <Text style={styles.quickFilterTitle}>Quick Filters</Text>
          </View>
          <View style={styles.quickFilterOptions}>
            <FilterToggle label="Best Available" value={bestOnly} onChange={() => setBestOnly(current => !current)} />
            <FilterToggle label="Tatkal Only" value={tatkalOnly} onChange={() => setTatkalOnly(current => !current)} />
            <FilterToggle label="AC Only" value={acOnly} onChange={() => setAcOnly(current => !current)} />
          </View>
          <View style={styles.sortHeader}>
            <Text style={styles.quickFilterTitle}>Sort By</Text>
          </View>
          <View style={styles.sortRow}>
            {[
              ['departure', 'Departure time'],
              ['duration', 'Duration'],
              ['arrival', 'Arrival time'],
            ].map(([value, label]) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                onPress={() => setSortMode(value as SortMode)}
                style={[styles.sortChip, sortMode === value && styles.activeSortChip]}>
                <Text style={[styles.sortChipText, sortMode === value && styles.activeSortText]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {showingNearby ? <Text style={styles.nearbyNotice}>No direct trains found. Showing nearby station options.</Text> : null}
        <StatusBlock
          loading={loading}
          error={error}
          empty={!loading && !error && visibleTrains.length === 0 ? 'No train found based on your Filter Selection' : undefined}
        />
        {visibleTrains.map(train => (
          <TrainResultCard
            key={train.id}
            train={train}
            from={from}
            to={to}
            onViewRoute={() => navigation.navigate('TrainDetails', {trainId: train.id})}
            onTrackLive={() => navigation.navigate('LiveStatus', {trainId: train.id})}
            onAvailability={() => navigation.navigate('SeatAvailability', {trainId: train.id, from, to, date: selectedDate})}
            labels={{
              availability: t('availability'),
              trackLive: t('trackLive'),
              viewRoute: t('viewRoute'),
            }}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

export function TrainDetailsScreen({navigation, route}: StackProps<'TrainDetails'>) {
  const {data: train, loading, error} = useTrainDetails(route.params?.trainId);
  const {t} = useLanguage();
  const tabs: TranslationKey[] = ['route', 'availability', 'fare', 'coach'];

  return (
    <Screen padded={false}>
      <Header title={train ? `${train.id} · ${train.name}` : t('route')} onBack={navigation.goBack} right={<Text style={styles.headerIcon}>♡</Text>} />
      <View style={styles.tabs}>
        {tabs.map((tab, index) => (
          <Text key={tab} style={[styles.tab, index === 0 && styles.activeTab]}>{t(tab)}</Text>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <StatusBlock loading={loading} error={error} empty={!loading && !error && !train ? 'No train details returned by the API.' : undefined} />
        {train ? (
          <>
            {train.stops.length ? <Timeline stops={train.stops} /> : <Text style={styles.muted}>Route stops are not included in this API response.</Text>}
            <View style={styles.summaryRow}>
              <View>
                <Text style={styles.summaryLabel}>{t('totalDistance')}</Text>
                <Text style={styles.summaryValue}>{train.distance}</Text>
              </View>
              <View>
                <Text style={styles.summaryLabel}>{t('totalDuration')}</Text>
                <Text style={styles.summaryValue}>{train.duration}</Text>
              </View>
            </View>
            <ApiDetails fields={train.apiFields} />
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

export function LiveStatusScreen({navigation, route}: StackProps<'LiveStatus'>) {
  const {t} = useLanguage();
  const [trainId, setTrainId] = React.useState(route.params?.trainId ?? '');
  const [submittedTrainId, setSubmittedTrainId] = React.useState(route.params?.trainId ?? '');
  const [validationError, setValidationError] = React.useState('');
  const {data: status, loading, error} = useLiveTrainStatus(submittedTrainId, {skipEmpty: true});

  const submitTrain = () => {
    const nextTrainId = trainId.trim();
    if (!nextTrainId) {
      setValidationError('Train number or train name is required.');
      return;
    }

    setValidationError('');
    setSubmittedTrainId(nextTrainId);
  };

  return (
    <Screen padded={false}>
      <Header title={t('liveTrainStatus')} subtitle={status ? `${status.trainId} · ${status.trainName}` : undefined} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.liveContent} showsVerticalScrollIndicator={false}>
        <Card style={styles.liveSearchCard}>
          <Text style={styles.label}>{t('trainNumber')}</Text>
          <SearchInput
            placeholder="Train number / train name"
            value={trainId}
            onChangeText={setTrainId}
          />
          <PrimaryButton title={t('trackLive')} onPress={submitTrain} />
        </Card>
        <StatusBlock
          loading={loading}
          error={validationError || error}
          empty={!loading && !validationError && !error && submittedTrainId && !status ? 'No live status returned by the API.' : undefined}
        />
        {status ? (
          <>
            <View style={styles.map}>
              <View style={styles.mapRoadOne} />
              <View style={styles.mapRoadTwo} />
              <View style={styles.mapRoute} />
              <Text style={styles.mapPin}>⌖</Text>
              <Text style={styles.trainPin}>▣</Text>
            </View>
            <Card style={styles.liveCard}>
              <Text style={styles.bigTitle}>{status.currentStation}</Text>
              <View style={styles.nextRow}>
                <View>
                  <Text style={styles.summaryLabel}>{t('next')}: {status.nextStation}</Text>
                  <Text style={styles.muted}>{status.scheduledTime}</Text>
                </View>
                <View style={styles.rightTime}>
                  <Text style={styles.summaryValue}>{status.scheduledTime}</Text>
                  <Text style={styles.muted}>{status.expectedTime}</Text>
                </View>
              </View>
              <View style={styles.metricRow}>
                <Metric label={t('delay')} value={status.delay} tone="red" />
                <Metric label={t('speed')} value={status.speed} />
                <Metric label={t('nextHalt')} value={status.nextHaltDistance} />
              </View>
            </Card>
            <Text style={styles.updated}>{t('lastUpdated')}: {status.lastUpdated}        ↻</Text>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

export function PnrStatusScreen({navigation, route}: StackProps<'PnrStatus'>) {
  const {t} = useLanguage();
  const [pnr, setPnr] = React.useState(route.params?.pnr ?? '');
  const [submittedPnr, setSubmittedPnr] = React.useState(route.params?.pnr ?? '');
  const [validationError, setValidationError] = React.useState('');
  const {data: pnrStatus, loading, error} = usePnrStatus(submittedPnr, {skipEmpty: true});

  const submitPnr = () => {
    const nextPnr = pnr.trim();
    if (!nextPnr) {
      setValidationError('PNR number is required.');
      return;
    }

    setValidationError('');
    setSubmittedPnr(nextPnr);
  };

  return (
    <Screen padded={false}>
      <Header title={t('pnrStatus')} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>{t('enterPnrNumber')}</Text>
        <SearchInput placeholder="PNR" value={pnr} onChangeText={setPnr} keyboardType="number-pad" />
        <PrimaryButton title={t('checkStatus')} onPress={submitPnr} />
        <StatusBlock
          loading={loading}
          error={validationError || error}
          empty={!loading && !validationError && !error && submittedPnr && !pnrStatus ? 'No PNR status returned by the API.' : undefined}
        />
        {pnrStatus ? (
          <>
            <Card>
              <Text style={styles.trainTitle}>PNR: {pnrStatus.pnr}</Text>
              <Text style={styles.muted}>{t('trip')}: {pnrStatus.trip}</Text>
              {pnrStatus.passengers.map(passenger => (
                <Passenger
                  key={`${passenger.number}-${passenger.name}`}
                  number={passenger.number}
                  name={passenger.name}
                  status={passenger.status === 'Confirmed' ? t('confirmed') : passenger.status}
                  seat={passenger.seat}
                  warning={passenger.warning}
                />
              ))}
            </Card>
            <Card>
              <Text style={styles.summaryLabel}>{t('confirmationProbability')}</Text>
              <Text style={styles.percent}>{pnrStatus.confirmationProbability}%</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, {width: `${pnrStatus.confirmationProbability}%`}]} />
              </View>
            </Card>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

export function SeatAvailabilityScreen({navigation, route}: StackProps<'SeatAvailability'>) {
  const {t} = useLanguage();
  const [trainId, setTrainId] = React.useState(route.params?.trainId ?? '');
  const [from, setFrom] = React.useState(route.params?.from ?? '');
  const [to, setTo] = React.useState(route.params?.to ?? '');
  const [date, setDate] = React.useState(route.params?.date ?? '');
  const [travelClass, setTravelClass] = React.useState('SL');
  const [quota, setQuota] = React.useState('GN');
  const [validationError, setValidationError] = React.useState('');
  const [submittedParams, setSubmittedParams] = React.useState(() =>
    route.params?.from && route.params?.to && route.params?.date
      ? {
          trainId: route.params.trainId,
          from: route.params.from,
          to: route.params.to,
          date: route.params.date,
          travelClass: 'SL',
          quota: 'GN',
        }
      : undefined,
  );
  const {data: availability, loading, error} = useSeatAvailability(
    submittedParams ?? {},
    {skipEmpty: true},
  );

  const submitAvailability = () => {
    const nextFrom = from.trim();
    const nextTo = to.trim();
    const nextDate = date.trim();

    if (!nextFrom || !nextTo || !nextDate) {
      setValidationError('From, to, and date are required for seat availability.');
      return;
    }

    setValidationError('');
    setSubmittedParams({
      trainId: trainId.trim(),
      from: nextFrom,
      to: nextTo,
      date: nextDate,
      travelClass: (travelClass || 'SL').trim(),
      quota: (quota || 'GN').trim(),
    });
  };

  return (
    <Screen padded={false}>
      <Header title={t('seatAvailability')} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.formCard}>
          <Text style={styles.label}>Train number / train name</Text>
          <SearchInput placeholder="Optional for route search" value={trainId} onChangeText={setTrainId} />
          <Text style={styles.label}>From station</Text>
          <SearchInput placeholder="Station code / name" value={from} onChangeText={setFrom} icon={stationIcon} />
          <Text style={styles.label}>To station</Text>
          <SearchInput placeholder="Station code / name" value={to} onChangeText={setTo} icon={stationIcon} />
          <Text style={styles.label}>Journey date</Text>
          <DatePickerField placeholder="DD-MM-YYYY" value={date} onChangeText={setDate} icon={calendarIcon} />
          <OptionSelector
            label="Class"
            options={travelClassOptions}
            value={travelClass}
            onChange={setTravelClass}
          />
          <OptionSelector
            label="Quota"
            options={quotaOptions}
            value={quota}
            onChange={setQuota}
          />
          <PrimaryButton title={t('availability')} onPress={submitAvailability} />
        </Card>
        <StatusBlock
          loading={loading}
          error={validationError || error}
          empty={!loading && !validationError && !error && submittedParams && !availability ? 'No seat availability returned by the API.' : undefined}
        />
        {availability ? (
          <>
            {availability.trainId ? <Text style={styles.trainTitle}>{availability.trainId} · {availability.trainName}</Text> : null}
            <Text style={styles.muted}>{availability.route}</Text>
            <View style={styles.table}>
              <View style={styles.tableHead}>
                <Text style={styles.cell}>{t('class')}</Text><Text style={styles.cell}>{t('available')}</Text><Text style={styles.cell}>{t('status')}</Text>
              </View>
              {availability.rows.map(row => (
                <View key={`${row.classCode}-${row.available}-${row.status}`} style={styles.tableRow}>
                  <Text style={styles.cellStrong}>{row.classCode}</Text>
                  <Text style={styles.cell}>{row.available}</Text>
                  <Pill label={row.status} tone={row.tone} />
                </View>
              ))}
            </View>
            <ApiDetails fields={availability.apiFields} />
            {availability.rows.map(row =>
              row.apiFields?.length ? (
                <Card key={`${row.classCode}-${row.available}-details`} style={styles.rawCard}>
                  <Text style={styles.rawTitle}>{row.classCode} API details</Text>
                  <ApiDetails fields={row.apiFields} />
                </Card>
              ) : null,
            )}
            <Text style={styles.updated}>{t('lastUpdated')}: {availability.lastUpdated}        ↻</Text>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

export function TrainScheduleScreen({navigation, route}: StackProps<'TrainSchedule'>) {
  const {t} = useLanguage();
  const [trainId, setTrainId] = React.useState(route.params?.trainId ?? '');
  const [submittedTrainId, setSubmittedTrainId] = React.useState(route.params?.trainId ?? '');
  const [validationError, setValidationError] = React.useState('');
  const {data: train, loading, error} = useTrainDetails(submittedTrainId, {skipEmpty: true});
  const totalStops = Math.max((train?.stops.length ?? 0) - 1, 0);

  const submitSchedule = () => {
    const nextTrainId = trainId.trim();
    if (!nextTrainId) {
      setValidationError('Train number or train name is required.');
      return;
    }

    setValidationError('');
    setSubmittedTrainId(nextTrainId);
  };

  return (
    <Screen padded={false}>
      <Header title={t('trainSchedule')} onBack={navigation.goBack} />
      <View style={styles.tabs}>
        <Text style={[styles.tab, styles.activeTab]}>{submittedTrainId || t('train')}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.formCard}>
          <Text style={styles.label}>{t('trainNumber')}</Text>
          <SearchInput
            placeholder="Train number / train name"
            value={trainId}
            onChangeText={setTrainId}
          />
          <PrimaryButton title={t('trainSchedule')} onPress={submitSchedule} />
        </Card>
        <StatusBlock
          loading={loading}
          error={validationError || error}
          empty={!loading && !validationError && !error && submittedTrainId && !train ? 'No schedule returned by the API.' : undefined}
        />
        {train ? (
          <>
            {train.stops.length ? <Timeline stops={train.stops} compact /> : <Text style={styles.muted}>Schedule stops are not included in this API response.</Text>}
            <View style={styles.summaryRow}>
              <Text style={styles.summaryValue}>{t('totalDuration')}: {train.duration}</Text>
              <Text style={styles.summaryValue}>{t('totalStops')}: {totalStops}</Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function StatusBlock({
  loading,
  error,
  empty,
}: {
  loading?: boolean;
  error?: string;
  empty?: string;
}) {
  if (loading) {
    return (
      <Card style={styles.statusCard}>
        <Text style={styles.statusTitle}>Fetching railway API data...</Text>
      </Card>
    );
  }

  if (error) {
    return (
      <Card style={styles.statusCard}>
        <Text style={styles.errorText}>{error}</Text>
      </Card>
    );
  }

  if (empty) {
    return (
      <Card style={styles.statusCard}>
        <Text style={styles.muted}>{empty}</Text>
      </Card>
    );
  }

  return null;
}

function TrainResultCard({
  train,
  from,
  to,
  onViewRoute,
  onTrackLive,
  onAvailability,
  labels,
}: {
  train: Train;
  from: string;
  to: string;
  onViewRoute: () => void;
  onTrackLive: () => void;
  onAvailability: () => void;
  labels: {viewRoute: string; trackLive: string; availability: string};
}) {
  const isNearby = stationCode(train.from) !== stationCode(from);

  return (
    <Card style={styles.trainCard}>
      <View style={styles.trainHeader}>
        <View style={styles.trainTitleWrap}>
          <Text style={styles.trainNumber}>{train.id}</Text>
          <Text style={styles.trainTitle} numberOfLines={2}>{train.name}</Text>
        </View>
        <View style={styles.trainMeta}>
          <View style={[styles.trainBadge, isNearby && styles.nearbyBadge]}>
            <Text style={[styles.trainBadgeText, isNearby && styles.nearbyBadgeText]}>
              {isNearby ? 'Nearby' : 'Direct'}
            </Text>
          </View>
          <RunningDays days={train.runningDays} />
        </View>
      </View>

      <View style={styles.timeRow}>
        <View style={styles.timeSide}>
          <Text style={styles.time}>{train.depart}</Text>
          <Text style={styles.station}>{stationCode(train.from || from)}</Text>
          <Text style={styles.stationName} numberOfLines={1}>{train.fromCityName || stationLabel(train.from || from)}</Text>
        </View>
        <View style={styles.durationBox}>
          <Text style={styles.duration}>{train.duration}</Text>
          <View style={styles.routeLineWrap}>
            <View style={styles.routeDot} />
            <View style={styles.routeLine} />
            <View style={styles.routeDot} />
          </View>
          <Text style={styles.distanceText}>{train.distance !== '--' ? `${train.distance} km` : 'Distance --'}</Text>
        </View>
        <View style={[styles.timeSide, styles.rightTime]}>
          <Text style={styles.time}>{train.arrive}</Text>
          <Text style={styles.station}>{stationCode(train.to || to)}</Text>
          <Text style={styles.stationName} numberOfLines={1}>{train.toCityName || stationLabel(train.to || to)}</Text>
        </View>
      </View>

      <AvailabilityStrip train={train} />

      <View style={styles.buttonRow}>
        <Pressable style={styles.secondaryButton} onPress={onViewRoute}>
          <Text style={styles.secondaryText}>{labels.viewRoute}</Text>
        </Pressable>
        <Pressable style={styles.trackButton} onPress={onTrackLive}>
          <Text style={styles.trackText}>{labels.trackLive}</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={onAvailability}>
          <Text style={styles.secondaryText}>{labels.availability}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

function RunningDays({days}: {days?: string}) {
  const normalized = /^[01]{7}$/.test(days ?? '') ? days ?? '' : '0000000';

  return (
    <View style={styles.runningDays}>
      {weekDayLabels.map((label, index) => {
        const active = normalized[index] === '1';

        return (
          <View key={`${label}-${index}`} style={[styles.dayChip, active && styles.activeDayChip]}>
            <Text style={[styles.dayText, active && styles.activeDayText]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

function AvailabilityStrip({train}: {train: Train}) {
  if (!train.classes.length) {
    return (
      <View style={styles.emptyAvailability}>
        <Text style={styles.muted}>Availability classes are not included in this API response.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.availabilityRow}>
      {train.classes.map(item => (
        <View
          key={`${item.label}-${item.quota}-${item.fare}-${item.status}`}
          style={[
            styles.availabilityCard,
            item.tone === 'green' && styles.blueAvailabilityCard,
            item.tone === 'orange' && styles.orangeAvailabilityCard,
          ]}>
          {item.updatedAgo ? <Text style={styles.updatedAgo}>{item.updatedAgo}</Text> : null}
          <View style={styles.availabilityTopRow}>
            <Text style={styles.availabilityClass}>{item.label}</Text>
            {item.quota === 'TQ' ? <Text style={styles.tatkalBadge}>Tatkal</Text> : null}
            {item.fare ? <Text style={styles.fareText}>₹{item.fare}</Text> : null}
          </View>
          <Text
            style={[
              styles.availabilityStatus,
              item.tone === 'green' && styles.blueStatus,
              item.tone === 'orange' && styles.orangeStatus,
            ]}
            numberOfLines={1}>
            {item.status}
          </Text>
          {item.prediction ? (
            <Text
              style={[
                styles.predictionText,
                item.tone === 'green' && styles.blueStatus,
                item.tone === 'orange' && styles.orangeStatus,
              ]}
              numberOfLines={1}>
              {item.prediction}
            </Text>
          ) : null}
          <View
            style={[
              styles.availabilityTone,
              item.tone === 'red'
                ? styles.redTone
                : item.tone === 'orange'
                  ? styles.orangeTone
                  : styles.greenTone,
            ]}
          />
        </View>
      ))}
    </ScrollView>
  );
}

function FilterToggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: () => void;
}) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{checked: value}} style={styles.toggleWrap} onPress={onChange}>
      <View style={[styles.toggleTrack, value && styles.activeToggleTrack]}>
        <View style={[styles.toggleKnob, value && styles.activeToggleKnob]} />
      </View>
      <Text style={styles.toggleLabel}>{label}</Text>
    </Pressable>
  );
}

function ApiDetails({fields}: {fields?: ApiField[]}) {
  const [expanded, setExpanded] = React.useState(false);
  const visibleFields = fields?.filter(field => field.value && field.value !== '--') ?? [];

  if (!visibleFields.length) {
    return null;
  }

  const displayFields = expanded ? visibleFields : visibleFields.slice(0, 6);

  return (
    <View style={styles.apiDetails}>
      <Pressable
        accessibilityRole="button"
        style={styles.apiHeader}
        onPress={() => setExpanded(current => !current)}>
        <Text style={styles.rawTitle}>API details</Text>
        <Text style={styles.apiToggle}>{expanded ? 'Hide' : `Show ${visibleFields.length} fields`}</Text>
      </Pressable>
      {expanded ? null : <Text style={styles.apiPreview}>Tap to inspect the full RapidAPI response fields.</Text>}
      <View style={styles.apiGrid}>
        {displayFields.map((field, index) => (
          <View key={`${field.label}-${index}`} style={styles.apiField}>
            <Text style={styles.apiLabel}>{field.label}</Text>
            <Text style={styles.apiValue}>{field.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Timeline({stops, compact = false}: {stops: Train['stops']; compact?: boolean}) {
  return (
    <View style={styles.timeline}>
      {stops.map((stop, index) => (
        <View key={`${stop.code}-${index}`} style={styles.stopRow}>
          <View style={styles.timelineRail}>
            <View style={[styles.dot, index === 0 || index === stops.length - 1 ? styles.activeDot : null]} />
            {index !== stops.length - 1 ? <View style={styles.verticalLine} /> : null}
          </View>
          <View style={[styles.stopCard, compact && index === 0 && styles.highlightStop]}>
            <View>
              <Text style={styles.stopTime}>{stop.depart}</Text>
              <Text style={styles.muted}>{stop.day}</Text>
            </View>
            <View style={styles.stopText}>
              <Text style={styles.stopName}>{stop.station} ({stop.code})</Text>
              {stop.arrive ? <Text style={styles.muted}>{stop.arrive} arrival · {stop.halt} halt</Text> : null}
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function Metric({label, value, tone}: {label: string; value: string; tone?: 'red'}) {
  return (
    <View>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, tone === 'red' && styles.redText]}>{value}</Text>
    </View>
  );
}

function Passenger({
  number,
  name,
  status,
  seat,
  warning,
}: {
  number: string;
  name: string;
  status: string;
  seat: string;
  warning?: boolean;
}) {
  return (
    <View style={styles.passenger}>
      <Text style={styles.passengerNumber}>{number}</Text>
      <View style={styles.flex}>
        <Text style={styles.stopName}>{name}</Text>
        <Text style={[styles.summaryValue, warning && styles.redText]}>{status}</Text>
      </View>
      <Text style={[styles.summaryValue, warning && styles.redText]}>{seat}</Text>
    </View>
  );
}

function OptionSelector({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: {value: string; label: string}[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.optionBlock}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.optionRow}>
        {options.map(option => {
          const active = option.value === value;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              onPress={() => onChange(option.value)}
              style={[styles.optionChip, active && styles.activeOptionChip]}>
              <Text style={[styles.optionCode, active && styles.activeOptionText]}>
                {option.value}
              </Text>
              <Text style={[styles.optionLabel, active && styles.activeOptionLabel]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {padding: 15, paddingBottom: 36, gap: 16, backgroundColor: '#EEEEF0'},
  liveContent: {paddingBottom: 36},
  flex: {flex: 1},
  formCard: {gap: 12},
  optionBlock: {gap: 8},
  optionRow: {gap: 8, paddingRight: 4},
  optionChip: {
    minWidth: 84,
    minHeight: 54,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  activeOptionChip: {
    borderColor: colors.blue,
    backgroundColor: colors.blue,
  },
  optionCode: {fontSize: 14, color: colors.ink, fontWeight: '900'},
  optionLabel: {fontSize: 10, color: colors.muted, marginTop: 2, fontWeight: '700'},
  activeOptionText: {color: colors.surface},
  activeOptionLabel: {color: '#DCE8FF'},
  resultsHero: {gap: 4},
  resultsTitle: {fontSize: 24, color: colors.ink, fontWeight: '800'},
  resultsSubtitle: {fontSize: 14, color: '#4B5563', fontWeight: '500'},
  datePanel: {
    borderRadius: 8,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  dateRow: {paddingLeft: 52},
  dateItem: {
    width: 96,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeDateItem: {borderBottomColor: colors.blue},
  dateText: {fontSize: 14, color: '#4B5563', fontWeight: '700'},
  activeDateText: {color: colors.blue},
  seatHint: {fontSize: 11, color: '#9A5C00', fontWeight: '800', marginTop: 4},
  quickFilterHeader: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  quickFilterOptions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
  },
  quickFilterTitle: {fontSize: 16, color: colors.ink, fontWeight: '900'},
  toggleWrap: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6},
  toggleTrack: {
    width: 31,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#B7BBC5',
    padding: 2,
    justifyContent: 'center',
  },
  activeToggleTrack: {backgroundColor: colors.blue},
  toggleKnob: {width: 14, height: 14, borderRadius: 7, backgroundColor: colors.surface},
  activeToggleKnob: {alignSelf: 'flex-end'},
  toggleLabel: {fontSize: 12, color: '#4B5563', fontWeight: '800', flexShrink: 1},
  sortHeader: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
  },
  sortChip: {
    flex: 1,
    minHeight: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  activeSortChip: {borderColor: colors.blue, backgroundColor: colors.sky},
  sortChipText: {fontSize: 12, color: '#4B5563', fontWeight: '800', textAlign: 'center'},
  activeSortText: {color: colors.blue},
  nearbyNotice: {fontSize: 12, color: '#9A5C00', fontWeight: '800'},
  filterText: {fontWeight: '800', color: colors.ink},
  trainCard: {gap: 14, borderRadius: 8},
  trainHeader: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12},
  trainTitleWrap: {flex: 1, gap: 3},
  trainNumber: {fontSize: 12, color: colors.blue, fontWeight: '900', letterSpacing: 0.3},
  trainTitle: {fontSize: 17, color: colors.ink, fontWeight: '900', lineHeight: 22},
  trainMeta: {alignItems: 'flex-end', gap: 8},
  trainBadge: {
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  nearbyBadge: {backgroundColor: colors.sky},
  trainBadgeText: {fontSize: 11, color: colors.ink, fontWeight: '900'},
  nearbyBadgeText: {color: colors.blue},
  runningDays: {
    flexDirection: 'row',
    gap: 3,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.line,
    padding: 4,
  },
  dayChip: {
    width: 18,
    height: 18,
    borderRadius: 5,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDayChip: {backgroundColor: colors.blue},
  dayText: {fontSize: 10, color: colors.muted, fontWeight: '900'},
  activeDayText: {color: colors.surface},
  timeRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
  timeSide: {width: 78},
  time: {fontSize: 22, color: colors.ink, fontWeight: '900'},
  station: {fontSize: 12, color: colors.muted, marginTop: 4},
  stationName: {fontSize: 10, color: colors.muted, marginTop: 2},
  durationBox: {flex: 1, alignItems: 'center', paddingHorizontal: 6},
  duration: {fontSize: 12, color: colors.muted, fontWeight: '800'},
  routeLineWrap: {height: 12, flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', marginTop: 3},
  routeDot: {width: 6, height: 6, borderRadius: 3, backgroundColor: colors.blue},
  routeLine: {height: 2, backgroundColor: '#C5D3EA', flex: 1},
  distanceText: {fontSize: 10, color: colors.muted},
  rightTime: {alignItems: 'flex-end'},
  availabilityRow: {gap: 12, paddingRight: 4, paddingTop: 2},
  availabilityCard: {
    width: 130,
    minHeight: 78,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFB4B4',
    backgroundColor: '#FFF1F1',
    padding: 10,
    overflow: 'hidden',
  },
  blueAvailabilityCard: {borderColor: '#8BB6FF', backgroundColor: colors.sky},
  orangeAvailabilityCard: {borderColor: '#FFC36B', backgroundColor: '#FFF6E6'},
  updatedAgo: {fontSize: 11, color: '#4B5563', marginBottom: 10},
  availabilityTopRow: {flexDirection: 'row', alignItems: 'center', gap: 4},
  availabilityClass: {fontSize: 13, color: colors.ink, fontWeight: '900'},
  tatkalBadge: {
    borderRadius: 4,
    backgroundColor: colors.blue,
    color: colors.surface,
    fontSize: 11,
    fontWeight: '900',
    paddingHorizontal: 4,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  fareText: {marginLeft: 'auto', fontSize: 12, color: colors.ink, fontWeight: '900'},
  availabilityStatus: {fontSize: 14, color: colors.red, fontWeight: '900', marginTop: 10},
  blueStatus: {color: colors.blue},
  orangeStatus: {color: '#F08A00'},
  predictionText: {fontSize: 12, color: colors.red, fontWeight: '700', marginTop: 3},
  availabilityTone: {position: 'absolute', left: 0, top: 0, bottom: 0, width: 4},
  greenTone: {backgroundColor: colors.blue},
  orangeTone: {backgroundColor: '#F59E0B'},
  redTone: {backgroundColor: colors.red},
  emptyAvailability: {
    borderRadius: 8,
    backgroundColor: colors.sky,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  buttonRow: {flexDirection: 'row', gap: 12},
  secondaryButton: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {color: colors.blue, fontWeight: '900'},
  trackButton: {flex: 1, height: 42, borderRadius: 8, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center'},
  trackText: {color: colors.surface, fontWeight: '900'},
  headerIcon: {fontSize: 24, color: colors.ink},
  tabs: {height: 52, flexDirection: 'row', backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line},
  tab: {flex: 1, textAlign: 'center', textAlignVertical: 'center', color: colors.muted, fontWeight: '800', paddingTop: 16},
  activeTab: {color: colors.blue, borderBottomWidth: 3, borderBottomColor: colors.blue},
  timeline: {gap: 0},
  stopRow: {flexDirection: 'row'},
  timelineRail: {width: 28, alignItems: 'center'},
  dot: {width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.surface, zIndex: 2},
  activeDot: {borderColor: colors.blue, backgroundColor: colors.blue},
  verticalLine: {width: 2, flex: 1, minHeight: 54, backgroundColor: colors.blue},
  stopCard: {flex: 1, flexDirection: 'row', gap: 16, minHeight: 64, paddingBottom: 12},
  highlightStop: {backgroundColor: colors.sky, borderRadius: 8, padding: 10, marginBottom: 4},
  stopTime: {fontSize: 14, color: colors.ink, fontWeight: '900'},
  muted: {fontSize: 12, color: colors.muted},
  stopText: {flex: 1},
  stopName: {fontSize: 14, color: colors.ink, fontWeight: '800'},
  summaryRow: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 16},
  summaryLabel: {fontSize: 12, color: colors.muted},
  summaryValue: {fontSize: 14, color: colors.ink, fontWeight: '900', marginTop: 4},
  map: {height: 330, backgroundColor: '#F0F4EC', overflow: 'hidden'},
  mapRoadOne: {position: 'absolute', width: 520, height: 2, backgroundColor: '#C8D7C2', top: 110, left: -60, transform: [{rotate: '-18deg'}]},
  mapRoadTwo: {position: 'absolute', width: 460, height: 2, backgroundColor: '#C8D7C2', top: 230, left: -30, transform: [{rotate: '14deg'}]},
  mapRoute: {position: 'absolute', width: 4, height: 250, backgroundColor: colors.blue, top: 42, left: '58%', borderRadius: 4, transform: [{rotate: '-14deg'}]},
  mapPin: {position: 'absolute', top: 46, left: 36, fontSize: 34, color: colors.blue},
  trainPin: {position: 'absolute', top: 184, left: '62%', fontSize: 30, color: colors.blue},
  liveSearchCard: {margin: 20, gap: 12},
  liveCard: {margin: 20, marginTop: -54, gap: 16},
  bigTitle: {fontSize: 20, color: colors.ink, fontWeight: '900'},
  nextRow: {flexDirection: 'row', justifyContent: 'space-between'},
  metricRow: {flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12},
  updated: {fontSize: 12, color: colors.muted, marginHorizontal: 20, marginTop: 16},
  label: {fontSize: 13, color: colors.ink, fontWeight: '800'},
  statusCard: {gap: 6},
  statusTitle: {fontSize: 14, color: colors.ink, fontWeight: '800'},
  errorText: {fontSize: 13, color: colors.red, fontWeight: '800'},
  apiDetails: {gap: 8, paddingTop: 2},
  apiHeader: {
    minHeight: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  apiToggle: {fontSize: 12, color: colors.blue, fontWeight: '900'},
  apiPreview: {fontSize: 11, color: colors.muted, paddingHorizontal: 2},
  apiGrid: {gap: 8, paddingTop: 2},
  apiField: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.sky,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  apiLabel: {fontSize: 11, color: colors.muted, fontWeight: '800'},
  apiValue: {fontSize: 13, color: colors.ink, fontWeight: '800', marginTop: 2, lineHeight: 18},
  rawCard: {gap: 8},
  rawTitle: {fontSize: 13, color: colors.ink, fontWeight: '900'},
  percent: {fontSize: 36, color: colors.blue, fontWeight: '900', marginTop: 8},
  progressTrack: {height: 8, borderRadius: 4, backgroundColor: colors.line, marginTop: 18},
  progressFill: {height: 8, width: '92%', borderRadius: 4, backgroundColor: colors.blue},
  passenger: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.line},
  passengerNumber: {width: 26, height: 26, borderRadius: 13, backgroundColor: colors.sky, textAlign: 'center', textAlignVertical: 'center', color: colors.blue, fontWeight: '900'},
  redText: {color: colors.red},
  table: {backgroundColor: colors.surface, borderRadius: 8, overflow: 'hidden'},
  tableHead: {flexDirection: 'row', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line},
  tableRow: {flexDirection: 'row', minHeight: 58, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.line},
  cell: {flex: 1, fontSize: 13, color: colors.muted, paddingHorizontal: 10},
  cellStrong: {flex: 1, fontSize: 14, color: colors.ink, fontWeight: '900', paddingHorizontal: 10},
});
