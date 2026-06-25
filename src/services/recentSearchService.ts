import AsyncStorage from '@react-native-async-storage/async-storage';

export type RecentSearch = {
  id: string;
  from: string;
  to: string;
  date: string;
  savedAt: number;
};

const maxRecentSearches = 10;

const storageKey = (uid?: string) => `suretrip:recent-searches:${uid || 'guest'}`;

const clean = (value?: string) => value?.trim() ?? '';

const searchId = (from: string, to: string, date: string) =>
  `${from.toUpperCase()}::${to.toUpperCase()}::${date}`;

export async function getRecentSearches(uid?: string): Promise<RecentSearch[]> {
  const stored = await AsyncStorage.getItem(storageKey(uid));

  if (!stored) {
    return [];
  }

  try {
    const items = JSON.parse(stored) as RecentSearch[];

    return Array.isArray(items)
      ? items.filter(item => item.from && item.to && item.date)
      : [];
  } catch {
    return [];
  }
}

export async function saveRecentSearch(
  uid: string | undefined,
  params: {from?: string; to?: string; date?: string},
) {
  const from = clean(params.from);
  const to = clean(params.to);
  const date = clean(params.date);

  if (!from || !to || !date) {
    return [];
  }

  const id = searchId(from, to, date);
  const current = await getRecentSearches(uid);
  const next = [
    {id, from, to, date, savedAt: Date.now()},
    ...current.filter(item => item.id !== id),
  ].slice(0, maxRecentSearches);

  await AsyncStorage.setItem(storageKey(uid), JSON.stringify(next));

  return next;
}

export async function clearRecentSearches(uid?: string) {
  await AsyncStorage.removeItem(storageKey(uid));
}
