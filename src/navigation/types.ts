export type RootStackParamList = {
  AppSplash: undefined;
  Onboarding: undefined;
  Auth: undefined;
  MainTabs: undefined;
  SearchResults: {from?: string; to?: string; date?: string} | undefined;
  TrainDetails: {trainId?: string} | undefined;
  LiveStatus: {trainId?: string} | undefined;
  PnrStatus: {pnr?: string} | undefined;
  SeatAvailability: {trainId?: string; from?: string; to?: string; date?: string} | undefined;
  TrainSchedule: {trainId?: string; from?: string; to?: string} | undefined;
  More: undefined;
  Favorites: undefined;
  Language: undefined;
  Legal: {page: LegalPageKey};
};

export type LegalPageKey =
  | 'privacy'
  | 'terms'
  | 'about'
  | 'contact'
  | 'support'
  | 'accountDeletion';

export type TabParamList = {
  Home: undefined;
  Search: undefined;
  Track: undefined;
  Alerts: undefined;
  Profile: undefined;
};
