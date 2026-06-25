import {railwayApiConfig, isRailwayApiUnlimited} from '../config/railwayApi';
import type {ApiField, Train, TrainClass} from '../data/trains';
import {
  getCachedRailwayData,
  railwayCacheKey,
  setCachedRailwayData,
} from './firebaseCacheService';
import {getTrainName, resolveStationCode, resolveTrainCode} from './railwayReferenceService';

export type SearchTrainsParams = {
  from: string;
  to: string;
  date: string;
};

export type LiveTrainStatus = {
  trainId: string;
  trainName: string;
  currentStation: string;
  nextStation: string;
  scheduledTime: string;
  expectedTime: string;
  delay: string;
  speed: string;
  nextHaltDistance: string;
  lastUpdated: string;
};

export type PnrPassenger = {
  number: string;
  name: string;
  status: string;
  seat: string;
  warning?: boolean;
};

export type PnrStatus = {
  pnr: string;
  trip: string;
  passengers: PnrPassenger[];
  confirmationProbability: number;
};

export type SeatAvailability = {
  trainId: string;
  trainName: string;
  route: string;
  lastUpdated: string;
  rows: {
    classCode: string;
    available: string;
    status: string;
    tone: 'green' | 'orange' | 'red';
    apiFields?: ApiField[];
  }[];
  apiFields?: ApiField[];
};

export type SeatAvailabilityParams = {
  trainId?: string;
  from?: string;
  to?: string;
  date?: string;
  travelClass?: string;
  quota?: string;
};

export type AlternateAvailabilityParams = SeatAvailabilityParams & {
  dojs?: string;
  availability?: string;
  percentage?: string;
};

export type RailwayReferenceItem = {
  code: string;
  name: string;
};

type DailyUsage = {
  date: string;
  count: number;
};

let dailyUsage: DailyUsage = {
  date: new Date().toISOString().slice(0, 10),
  count: 0,
};

const todayKey = () => new Date().toISOString().slice(0, 10);

const assertCanUseApi = () => {
  if (!railwayApiConfig.enabled || !railwayApiConfig.apiKey || !railwayApiConfig.baseUrl) {
    throw new Error('Railway API key is missing. Add SURETRIP_RAPIDAPI_KEY or localRapidApiKey.');
  }

  if (dailyUsage.date !== todayKey()) {
    dailyUsage = {date: todayKey(), count: 0};
  }

  if (!isRailwayApiUnlimited() && dailyUsage.count >= railwayApiConfig.freeDailyLimit) {
    throw new Error('Railway API daily limit reached.');
  }
};

const markApiCall = () => {
  if (!isRailwayApiUnlimited()) {
    dailyUsage = {...dailyUsage, count: dailyUsage.count + 1};
  }
};

const apiHeaders = (contentType = 'application/json') => ({
  Accept: 'application/json',
  'Content-Type': contentType,
  'X-RapidAPI-Key': railwayApiConfig.apiKey,
  ...(railwayApiConfig.apiHost ? {'X-RapidAPI-Host': railwayApiConfig.apiHost} : {}),
});

const describeApiError = (status: number, body: string) => {
  const details = body.trim();
  const lowerDetails = details.toLowerCase();

  if (status === 401 || status === 403) {
    if (lowerDetails.includes('not subscribed') || lowerDetails.includes('not subscribe')) {
      return 'RapidAPI subscription is not active for this IRCTC API. Open the API page and click Subscribe to Test.';
    }

    if (lowerDetails.includes('invalid') || lowerDetails.includes('key')) {
      return 'RapidAPI key is invalid or expired. Rotate the key and update localRapidApiKey.';
    }

    return 'RapidAPI rejected this request. Check that the key is active and this account is subscribed to irctc-api4.';
  }

  return details ? `Railway API failed with ${status}: ${details}` : `Railway API failed with ${status}`;
};

async function apiRequest<T>(
  path: string,
  options: {method?: 'GET' | 'POST'; params?: Record<string, string>; body?: Record<string, string>} = {},
) {
  assertCanUseApi();

  const url = new URL(path, railwayApiConfig.baseUrl);
  Object.entries(options.params ?? {}).forEach(([key, value]) => url.searchParams.set(key, value));
  const method = options.method ?? 'GET';

  markApiCall();
  const response = await fetch(url.toString(), {
    method,
    headers: apiHeaders(
      method === 'POST' ? 'application/x-www-form-urlencoded' : 'application/json',
    ),
    body:
      method === 'POST'
        ? new URLSearchParams(options.body ?? {}).toString()
        : undefined,
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(describeApiError(response.status, text));
  }

  if (!text.trim()) {
    throw new Error('Railway API returned an empty response.');
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
}

async function cacheFirstRequest<T>(
  cacheKey: string,
  ttlMs: number,
  request: () => Promise<T>,
) {
  const cached = await getCachedRailwayData<T>(cacheKey);

  if (cached !== undefined) {
    return cached;
  }

  const data = await request();
  await setCachedRailwayData(cacheKey, data, ttlMs);

  return data;
}

const endpoint = (key: keyof typeof railwayApiConfig.endpoints) =>
  railwayApiConfig.endpoints[key];

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const normalizeKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

const formatFieldLabel = (key: string) =>
  key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, value => value.toUpperCase());

const stringifyFieldValue = (value: unknown) => {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }

  if (Array.isArray(value)) {
    if (value.every(item => ['string', 'number', 'boolean'].includes(typeof item))) {
      return value.join(', ');
    }

    return value.length ? `${value.length} item${value.length === 1 ? '' : 's'}` : '';
  }

  const record = asRecord(value);
  if (record) {
    return Object.keys(record).length ? `${Object.keys(record).length} field${Object.keys(record).length === 1 ? '' : 's'}` : '';
  }

  return '';
};

const apiFieldsFromRecord = (value: unknown, excludeKeys: string[] = []): ApiField[] => {
  const record = asRecord(value);
  if (!record) {
    return [];
  }

  const excluded = new Set(excludeKeys.map(normalizeKey));
  const fields: ApiField[] = [];

  const collect = (source: Record<string, unknown>, prefix = '', depth = 0) => {
    Object.entries(source).forEach(([key, item]) => {
      if (!prefix && excluded.has(normalizeKey(key))) {
        return;
      }

      const label = prefix ? `${prefix} ${formatFieldLabel(key)}` : formatFieldLabel(key);
      const itemRecord = asRecord(item);

      if (itemRecord && depth < 2) {
        collect(itemRecord, label, depth + 1);
        return;
      }

      const field = {
        label,
        value: stringifyFieldValue(item),
      };

      if (field.value.length > 0) {
        fields.push(field);
      }
    });
  };

  collect(record);
  return fields;
};

const readString = (value: unknown, keys: string[]) => {
  const record = asRecord(value);
  if (!record) {
    return '';
  }

  const normalizedKeys = keys.map(normalizeKey);
  const match = Object.entries(record).find(([key, item]) =>
    normalizedKeys.includes(normalizeKey(key)) &&
    item !== null &&
    item !== undefined &&
    String(item).trim().length > 0,
  );

  return match ? String(match[1]).trim() : '';
};

const findFirstRecord = (value: unknown): Record<string, unknown> | undefined => {
  const record = asRecord(value);
  if (!record) {
    return undefined;
  }

  const nestedData = record.data ?? record.result ?? record.response;
  return asRecord(nestedData) ?? record;
};

const findObjectArray = (value: unknown, visited = new Set<unknown>()): Record<string, unknown>[] => {
  if (Array.isArray(value)) {
    return value.filter(asRecord) as Record<string, unknown>[];
  }

  const record = asRecord(value);
  if (!record || visited.has(record)) {
    return [];
  }
  visited.add(record);

  const preferredKeys = [
    'trainList',
    'nearbyTrains',
    'trains',
    'train',
    'data',
    'result',
    'results',
    'route',
    'stations',
    'availability',
    'passengers',
  ];

  for (const key of preferredKeys) {
    const nested = record[key];
    if (Array.isArray(nested)) {
      const records = nested.filter(asRecord) as Record<string, unknown>[];
      if (records.length) {
        return records;
      }
    }

    const nestedRecords = findObjectArray(nested, visited);
    if (nestedRecords.length) {
      return nestedRecords;
    }
  }

  for (const item of Object.values(record)) {
    if (Array.isArray(item)) {
      const records = item.filter(asRecord) as Record<string, unknown>[];
      if (records.length) {
        return records;
      }
    }

    const nestedRecords = findObjectArray(item, visited);
    if (nestedRecords.length) {
      return nestedRecords;
    }
  }

  return [];
};

const formatDuration = (value: string) => {
  const minutes = Number(value);
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return value;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
};

const formatUpdatedAgo = (value: string) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  const minutes = Math.max(1, Math.round((Date.now() - parsed.getTime()) / 60000));
  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  }

  const hours = Math.round(minutes / 60);
  return `${hours} hr${hours === 1 ? '' : 's'} ago`;
};

const formatApiDate = (value: string) => {
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    return value;
  }

  const parsed = new Date(value.replace(',', ''));
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-GB').replace(/\//g, '-');
};

const toTone = (value: string): 'green' | 'orange' | 'red' => {
  const text = value.toLowerCase();
  if (text.includes('wl') || text.includes('wait') || text.includes('regret')) {
    return 'red';
  }
  if (text.includes('rac')) {
    return 'orange';
  }
  return 'green';
};

const normalizeTrain = (item: unknown): Train | undefined => {
  const trainId = readString(item, [
    'train_no',
    'trainNo',
    'train_number',
    'trainNumber',
    'number',
    'id',
  ]);
  const trainName = readString(item, ['train_name', 'trainName', 'name']) || getTrainName(trainId);

  if (!trainId || !trainName) {
    return undefined;
  }

  const from = readString(item, [
    'source',
    'from',
    'source_station',
    'sourceStationName',
    'fromStnCode',
    'fromStnName',
  ]);
  const to = readString(item, [
    'destination',
    'to',
    'destination_station',
    'destinationStationName',
    'toStnCode',
    'toStnName',
  ]);
  const duration = readString(item, ['duration', 'travel_time', 'travelTime']);
  const buildClasses = (cache: unknown, fallbackQuota: string): TrainClass[] => {
    const record = asRecord(cache);
    if (!record) {
      return [];
    }

    return Object.entries(record)
        .map(([classCode, availability]) => {
          const displayName =
            readString(availability, ['availabilityDisplayName']) ||
            readString(availability, ['availability']) ||
            '--';
          const prediction = readString(availability, ['predictionDisplayName', 'prediction']);
          const fare = readString(availability, ['fare']);
          const quota = readString(availability, ['quota']) || fallbackQuota;
          const cacheTime = readString(availability, ['cacheTime']);
          const predictionPercentage = Number(readString(availability, ['predictionPercentage']));
          const rawAvailability = readString(availability, ['availability']).toLowerCase();
          const normalizedDisplay = displayName.toLowerCase();
          const hasAvailableSeats =
            rawAvailability.startsWith('available') ||
            (normalizedDisplay.includes('available') && !normalizedDisplay.includes('not available'));
          const tone = hasAvailableSeats
            ? 'green'
            : Number.isFinite(predictionPercentage) && predictionPercentage >= 50
              ? 'orange'
              : 'red';

          return {
            label: classCode,
            status: displayName,
            tone: tone as 'green' | 'orange' | 'red',
            quota,
            fare,
            prediction,
            updatedAgo: cacheTime ? formatUpdatedAgo(cacheTime) : '',
          };
        });
  };
  const classes = [
    ...buildClasses(asRecord(item)?.availabilityCache, 'GN'),
    ...buildClasses(asRecord(item)?.availabilityCacheTatkal, 'TQ'),
  ];

  return {
    id: trainId,
    name: trainName,
    from,
    to,
    fromCityName:
      readString(item, ['fromCityName', 'sourceCityName', 'fromStnName', 'sourceStationName']) || from,
    toCityName:
      readString(item, ['toCityName', 'destinationCityName', 'toStnName', 'destinationStationName']) || to,
    runningDays: readString(item, ['runningDays', 'running_days']),
    depart: readString(item, ['departure', 'depart', 'departure_time', 'departureTime', 'std']) || '--:--',
    arrive: readString(item, ['arrival', 'arrive', 'arrival_time', 'arrivalTime', 'sta']) || '--:--',
    duration: duration ? formatDuration(duration) : '--',
    distance: readString(item, ['distance', 'distance_from_source', 'distanceFromSource']) || '--',
    classes,
    stops: [],
    apiFields: apiFieldsFromRecord(item),
  };
};

const normalizeStops = (value: unknown): Train['stops'] => {
  return findObjectArray(value)
    .map((item, index) => {
      const station = readString(item, ['station_name', 'stationName', 'station', 'name']);
      const code = readString(item, ['station_code', 'stationCode', 'code']);
      const depart = readString(item, ['departure', 'depart', 'departure_time', 'departureTime', 'std']);
      const arrive = readString(item, ['arrival', 'arrive', 'arrival_time', 'arrivalTime', 'sta']);

      if (!station && !code) {
        return undefined;
      }

      return {
        station: station || code,
        code: code || station.slice(0, 5).toUpperCase(),
        day: readString(item, ['day', 'day_count', 'dayCount']) || `Day ${index + 1}`,
        arrive,
        depart: depart || arrive || '--:--',
        halt: readString(item, ['halt', 'halt_time', 'haltTime']),
      };
    })
    .filter(Boolean) as Train['stops'];
};

const normalizeAvailabilityRows = (value: unknown): SeatAvailability['rows'] => {
  const rows = findObjectArray(value)
    .map(item => {
      const classCode = readString(item, [
        'class',
        'classCode',
        'travelClass',
        'travel_class',
        'quota',
      ]);
      const available = readString(item, [
        'available',
        'availability',
        'availability_status',
        'current_status',
        'status',
      ]);

      if (!classCode && !available) {
        return undefined;
      }

      return {
        classCode: classCode || '--',
        available: available || '--',
        status: readString(item, ['status']) || available || '--',
        tone: toTone(available),
        apiFields: apiFieldsFromRecord(item),
      };
    })
    .filter(Boolean) as SeatAvailability['rows'];

  if (rows.length) {
    return rows;
  }

  const record = findFirstRecord(value);
  const availability = readString(record, [
    'available',
    'availability',
    'availability_status',
    'current_status',
    'status',
  ]);
  const classCode = readString(record, ['class', 'classCode', 'travelClass', 'travel_class', 'quota']);

  return availability || classCode
    ? [
        {
          classCode: classCode || '--',
          available: availability || '--',
          status: availability || '--',
          tone: toTone(availability),
          apiFields: apiFieldsFromRecord(record),
        },
      ]
    : [];
};

const normalizeReferenceItems = (value: unknown): RailwayReferenceItem[] =>
  findObjectArray(value)
    .map(item => {
      const code = readString(item, [
        'code',
        'station_code',
        'stationCode',
        'train_no',
        'trainNo',
        'train_number',
        'number',
      ]);
      const name = readString(item, [
        'name',
        'station_name',
        'stationName',
        'train_name',
        'trainName',
      ]);

      return code && name ? {code, name} : undefined;
    })
    .filter(Boolean) as RailwayReferenceItem[];

export async function searchTrains(params: SearchTrainsParams) {
  const source = resolveStationCode(params.from);
  const destination = resolveStationCode(params.to);
  const date = params.date.trim();

  if (!source || !destination || !date) {
    throw new Error('From, to, and date are required for train search.');
  }

  const apiDate = formatApiDate(date);
  const data = await cacheFirstRequest(
    railwayCacheKey('trainSearch', source, destination, apiDate),
    railwayApiConfig.cacheTtlMs.trainSearch,
    () =>
      apiRequest<unknown>(endpoint('searchTrains'), {
        method: 'POST',
        body: {
          source,
          destination,
          date: apiDate,
        },
      }),
  );

  return findObjectArray(data).map(normalizeTrain).filter(Boolean) as Train[];
}

export async function getTrainDetails(trainId?: string) {
  const trainNo = resolveTrainCode(trainId);
  if (!trainNo) {
    throw new Error('Train number or train name is required.');
  }

  const data = await cacheFirstRequest(
    railwayCacheKey('trainSchedule', trainNo),
    railwayApiConfig.cacheTtlMs.trainSchedule,
    () =>
      apiRequest<unknown>(endpoint('trainSchedule'), {
        method: 'POST',
        body: {train_no: trainNo},
      }),
  );
  const record = findFirstRecord(data);
  const train = normalizeTrain(record) ?? {
    id: trainNo,
    name: readString(record, ['train_name', 'trainName', 'name']) || getTrainName(trainNo),
    from: readString(record, ['source', 'from']),
    to: readString(record, ['destination', 'to']),
    depart: readString(record, ['departure', 'depart', 'std']) || '--:--',
    arrive: readString(record, ['arrival', 'arrive', 'sta']) || '--:--',
    duration: readString(record, ['duration']) || '--',
    distance: readString(record, ['distance']) || '--',
    classes: [],
    stops: [],
    runningDays: readString(record, ['runningDays', 'running_days']),
    apiFields: apiFieldsFromRecord(record),
  };

  return {...train, stops: normalizeStops(data), apiFields: train.apiFields?.length ? train.apiFields : apiFieldsFromRecord(record)};
}

export async function getLiveTrainStatus(trainId?: string) {
  const trainNo = resolveTrainCode(trainId);
  if (!trainNo) {
    throw new Error('Train number or train name is required.');
  }

  const data = await cacheFirstRequest(
    railwayCacheKey('liveStatus', trainNo),
    railwayApiConfig.cacheTtlMs.liveStatus,
    () =>
      apiRequest<unknown>(endpoint('liveStatus'), {
        method: 'POST',
        body: {train_no: trainNo},
      }),
  );
  const record = findFirstRecord(data);
  const currentStation = readString(record, [
    'current_station',
    'currentStation',
    'station',
    'last_station',
    'lastStation',
  ]);

  if (!record || !currentStation) {
    throw new Error('Live status is unavailable for this train.');
  }

  return {
    trainId: readString(record, ['train_no', 'trainNo', 'train_number']) || trainNo,
    trainName: readString(record, ['train_name', 'trainName']) || getTrainName(trainNo),
    currentStation,
    nextStation: readString(record, ['next_station', 'nextStation']) || '--',
    scheduledTime: readString(record, ['scheduled_time', 'scheduledTime', 'std', 'schedule']) || '--:--',
    expectedTime: readString(record, ['expected_time', 'expectedTime', 'eta', 'actual_time']) || '--:--',
    delay: readString(record, ['delay', 'late_by', 'lateBy']) || '--',
    speed: readString(record, ['speed']) || '--',
    nextHaltDistance: readString(record, ['next_halt_distance', 'nextHaltDistance', 'distance']) || '--',
    lastUpdated: readString(record, ['last_updated', 'lastUpdated', 'updated_at']) || 'Just now',
  };
}

export async function getPnrStatus(pnr: string) {
  const pnrNumber = pnr.trim();
  if (!pnrNumber) {
    throw new Error('PNR number is required.');
  }

  const data = await cacheFirstRequest(
    railwayCacheKey('pnrStatus', pnrNumber),
    railwayApiConfig.cacheTtlMs.pnrStatus,
    () =>
      apiRequest<unknown>(endpoint('pnrStatus'), {
        method: 'POST',
        body: {pnr: pnrNumber},
      }),
  );
  const record = findFirstRecord(data);
  const passengerRows = findObjectArray(record?.passengers ?? record?.passenger ?? record);
  const passengers = passengerRows
    .map((passenger, index) => {
      const status = readString(passenger, [
        'current_status',
        'currentStatus',
        'booking_status',
        'bookingStatus',
        'status',
      ]);

      return {
        number: readString(passenger, ['number', 'serial', 'passenger_no']) || String(index + 1),
        name: readString(passenger, ['name']) || `Passenger ${index + 1}`,
        status: status || '--',
        seat: readString(passenger, ['seat', 'coach', 'berth', 'booking_berth']) || '--',
        warning: toTone(status) !== 'green',
      };
    });

  if (!record || !passengers.length) {
    throw new Error('PNR status is unavailable.');
  }

  const source = readString(record, ['source', 'from', 'boarding_station', 'boardingStation']);
  const destination = readString(record, ['destination', 'to', 'reservation_upto', 'reservationUpto']);
  const date = readString(record, ['date', 'journey_date', 'journeyDate', 'doj']);

  return {
    pnr: readString(record, ['pnr', 'pnr_number', 'pnrNumber']) || pnrNumber,
    trip: `${source || '--'} -> ${destination || '--'}${date ? ` · ${date}` : ''}`,
    passengers,
    confirmationProbability:
      Number(readString(record, ['confirmation_probability', 'probability', 'confirm_probability'])) || 0,
  };
}

export async function getStationsList() {
  const data = await cacheFirstRequest(
    railwayCacheKey('stationsList'),
    railwayApiConfig.cacheTtlMs.referenceData,
    () => apiRequest<unknown>(endpoint('stations'), {method: 'GET'}),
  );

  return normalizeReferenceItems(data);
}

export async function getTrainsList() {
  const data = await cacheFirstRequest(
    railwayCacheKey('trainsList'),
    railwayApiConfig.cacheTtlMs.referenceData,
    () => apiRequest<unknown>(endpoint('trains'), {method: 'GET'}),
  );

  return normalizeReferenceItems(data);
}

export async function fetchSeatAvailabilityByDate(params: SeatAvailabilityParams) {
  const trainNo = resolveTrainCode(params.trainId);
  const source = resolveStationCode(params.from);
  const destination = resolveStationCode(params.to);
  const date = params.date?.trim();
  const travelClass = (params.travelClass || 'SL').trim().toUpperCase();
  const quota = (params.quota || 'GN').trim().toUpperCase();

  if (!trainNo || !source || !destination || !date) {
    throw new Error('Train, from, to, and date are required for seat availability.');
  }

  const apiDate = formatApiDate(date);
  const data = await cacheFirstRequest(
    railwayCacheKey('seatAvailabilityByDate', trainNo, source, destination, apiDate, travelClass, quota),
    railwayApiConfig.cacheTtlMs.seatAvailabilityByDate,
    () =>
      apiRequest<unknown>(endpoint('fetchAvailabilityByDate'), {
        method: 'POST',
        body: {
          trainNo,
          sourceStationCode: source,
          destinationStationCode: destination,
          dateOfJourney: apiDate,
          travelClass,
          quota,
        },
      }),
  );
  const rows = normalizeAvailabilityRows(data);

  if (!rows.length) {
    throw new Error('Seat availability is unavailable for this train and route.');
  }

  return {
    trainId: trainNo,
    trainName: getTrainName(trainNo),
    route: `${source} -> ${destination} · ${apiDate} · ${travelClass}/${quota}`,
    lastUpdated: 'Just now',
    rows,
    apiFields: apiFieldsFromRecord(findFirstRecord(data)),
  };
}

export async function getAlternatesAllDates(params: AlternateAvailabilityParams) {
  const trainNo = resolveTrainCode(params.trainId);
  const source = resolveStationCode(params.from);
  const destination = resolveStationCode(params.to);
  const travelClass = (params.travelClass || 'SL').trim().toUpperCase();

  if (!trainNo || !source || !destination) {
    throw new Error('Train, from, and to are required for alternate availability.');
  }

  const dojs = (params.dojs || params.date || '').trim();
  const data = await cacheFirstRequest(
    railwayCacheKey(
      'alternatesAllDates',
      trainNo,
      source,
      destination,
      dojs,
      params.availability,
      travelClass,
      params.percentage,
    ),
    railwayApiConfig.cacheTtlMs.alternatesAllDates,
    () =>
      apiRequest<unknown>(endpoint('alternatesAllDates'), {
        method: 'POST',
        body: {
          trainNo,
          source,
          destination,
          dojs,
          availability: params.availability || '',
          travelClass,
          percentage: params.percentage || '',
        },
      }),
  );

  return normalizeAvailabilityRows(data);
}

export async function getSeatAvailability(params: SeatAvailabilityParams) {
  const trainNo = resolveTrainCode(params.trainId);
  const source = resolveStationCode(params.from);
  const destination = resolveStationCode(params.to);
  const date = params.date?.trim();

  if (!source || !destination || !date) {
    throw new Error('From, to, and date are required for seat availability.');
  }

  if (trainNo) {
    return fetchSeatAvailabilityByDate({...params, trainId: trainNo});
  }

  const apiDate = formatApiDate(date);
  const data = await cacheFirstRequest(
    railwayCacheKey('seatAvailability', source, destination, apiDate),
    railwayApiConfig.cacheTtlMs.seatAvailability,
    () =>
      apiRequest<unknown>(endpoint('seatAvailability'), {
        method: 'POST',
        body: {
          source,
          destination,
          date: apiDate,
        },
      }),
  );
  const rows = normalizeAvailabilityRows(data);

  if (!rows.length) {
    throw new Error('Seat availability is unavailable for this route.');
  }

  return {
    trainId: '',
    trainName: '',
    route: `${source} -> ${destination} · ${apiDate}`,
    lastUpdated: 'Just now',
    rows,
    apiFields: apiFieldsFromRecord(findFirstRecord(data)),
  };
}
