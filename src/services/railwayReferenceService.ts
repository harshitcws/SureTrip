import stationsJson from '../data/Stations_list.json';
import trainsJson from '../data/Trains_List.json';

type ReferenceItem = {
  code: string;
  name: string;
};

const normalize = (value: string) => value.trim().toUpperCase().replace(/\s+/g, ' ');

const stations = (stationsJson as ReferenceItem[])
  .filter(item => item?.code && item?.name)
  .map(item => ({code: normalize(item.code), name: normalize(item.name)}));

const trainSource = trainsJson as {trains?: ReferenceItem[]} | ReferenceItem[];
const trains = (Array.isArray(trainSource) ? trainSource : trainSource.trains ?? [])
  .filter(item => item?.code && item?.name)
  .map(item => ({code: item.code.trim(), name: normalize(item.name)}));

const stationByCode = new Map(stations.map(station => [station.code, station]));
const trainByCode = new Map(trains.map(train => [train.code, train]));

const bracketCode = (value: string) => value.match(/\(([A-Z0-9]+)\)/)?.[1];

export const resolveStationCode = (value?: string) => {
  const input = normalize(value ?? '');
  if (!input) {
    return '';
  }

  const code = bracketCode(input) ?? input;
  const byCode = stationByCode.get(code);
  if (byCode) {
    return byCode.code;
  }

  const exactName = stations.find(station => station.name === input);
  if (exactName) {
    return exactName.code;
  }

  const startsWithName = stations.find(station => station.name.startsWith(input));
  if (startsWithName) {
    return startsWithName.code;
  }

  return code.split(/\s+/)[0];
};

export const getStationName = (code?: string) => {
  const station = stationByCode.get(normalize(code ?? ''));
  return station?.name ?? code ?? '';
};

export const getTrainName = (code?: string) => {
  const train = trainByCode.get(String(code ?? '').trim());
  return train?.name ?? code ?? '';
};

export const resolveTrainCode = (value?: string) => {
  const rawInput = String(value ?? '').trim();
  const input = normalize(rawInput);

  if (!input) {
    return '';
  }

  const bracketedCode = bracketCode(input);
  if (bracketedCode && trainByCode.has(bracketedCode)) {
    return bracketedCode;
  }

  if (trainByCode.has(rawInput)) {
    return rawInput;
  }

  const exactName = trains.find(train => train.name === input);
  if (exactName) {
    return exactName.code;
  }

  const startsWithName = trains.find(train => train.name.startsWith(input));
  if (startsWithName) {
    return startsWithName.code;
  }

  const includesName = trains.find(train => train.name.includes(input));
  if (includesName) {
    return includesName.code;
  }

  return rawInput;
};
