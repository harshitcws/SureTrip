This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# SureTrip railway data

SureTrip reads train search, train details, live status, PNR, and seat availability through `src/services/railwayService.ts`.

The app does not render bundled train, PNR, passenger, alert, or favorite demo data. Railway screens show real RapidAPI data when credentials are configured, and otherwise show an empty/error state. The MVP railway adapter is wired for RapidAPI's `IRCTC API` provider at `irctc-api4.p.rapidapi.com`.

To enable real calls locally, expose your key as `SURETRIP_RAPIDAPI_KEY` before starting Metro:

```sh
SURETRIP_RAPIDAPI_KEY="YOUR_RAPIDAPI_KEY" npm start
```

If your React Native CLI bundle does not expose custom environment variables, temporarily put the key in `localRapidApiKey` inside `src/config/railwayApi.ts` for local MVP testing and keep it out of commits.

If the app shows a 403 error, open the same RapidAPI `IRCTC API` page for the account that owns the key and click `Subscribe to Test`. A 403 from RapidAPI usually means the key is valid-looking but the account is not subscribed to that API, the key was rotated/expired, or the request is using a different RapidAPI host than the subscription.

The app reads that key in `src/config/railwayApi.ts`:

```ts
const localRapidApiKey = '';
const rapidApiKey = localRapidApiKey || readRuntimeConfig('SURETRIP_RAPIDAPI_KEY');

export const railwayApiConfig = {
  enabled: rapidApiKey.trim().length > 0,
  provider: 'rapidapi',
  baseUrl: 'https://irctc-api4.p.rapidapi.com',
  apiKey: rapidApiKey,
  apiHost: 'irctc-api4.p.rapidapi.com',
  plan: 'free',
  freeDailyLimit: 50,
  endpoints: {
    searchTrains: '/search.php',
    trainDetails: '/train-schedule.php',
    liveStatus: '/train-running-status.php',
    pnrStatus: '/pnr-status.php',
    seatAvailability: '/seat-availability.php',
  },
};
```

For a paid plan, set `plan: 'paid'`. The service then stops applying the local free daily limit and keeps using the provider for every request.

## Firebase railway cache

Railway API calls are cache-first through Firestore:

- `railwayApiCache` stores raw RapidAPI responses with `expiresAtMs`.
- `railwayStations` stores station `{code, name}` from `src/data/Stations_list.json`.
- `railwayTrains` stores train `{code, name}` from `src/data/Trains_List.json`.
- `railwayMeta/referenceData` tracks the last monthly station/train reference sync.

TTL values live in `src/config/railwayApi.ts` under `cacheTtlMs`, so later you can shorten or extend cache duration without touching screen code. Current MVP defaults:

- Train search: 6 hours
- Train schedule: 30 days
- Live status: 2 minutes
- PNR status: 15 minutes
- Seat availability: 30 minutes

When a signed-in Firebase user opens the app, SureTrip checks `railwayMeta/referenceData`. If the current month is not synced, it uploads the local station and train JSON records to Firestore in batches. Other users in the same month reuse the same Firestore data.

Suggested MVP Firestore rules:

```txt
match /railwayApiCache/{docId} {
  allow read, write: if request.auth != null;
}
match /railwayStations/{docId} {
  allow read, write: if request.auth != null;
}
match /railwayTrains/{docId} {
  allow read, write: if request.auth != null;
}
match /railwayMeta/{docId} {
  allow read, write: if request.auth != null;
}
```

Do not commit RapidAPI keys. For production, move the RapidAPI call behind a small backend proxy so the mobile app never ships with the secret.

See `docs/railway-api-rd.md` for the API comparison and launch recommendation.

# Authentication setup

Firebase Authentication, Google Sign-In, Apple Sign-In, and account deletion are wired in code.

Before a production build:

1. Add `google-services.json` to `android/app/`.
2. Add `GoogleService-Info.plist` to `ios/SureTrip/` and include it in the Xcode target.
3. Replace `REPLACE_WITH_FIREBASE_WEB_CLIENT_ID` in `src/config/auth.ts`.
4. Enable Email/Password, Google, and Apple providers in Firebase Authentication.
5. Configure Apple Sign-In capability and Google OAuth URL schemes in the native projects.

The app includes a guest mode so UI testing can continue before Firebase credentials are added.

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
