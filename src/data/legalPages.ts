import type {LegalPageKey} from '../navigation/types';

export type LegalPage = {
  title: string;
  updated: string;
  sections: {heading: string; body: string}[];
};

export const legalPages: Record<LegalPageKey, LegalPage> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Updated 22 Jun 2026',
    sections: [
      {
        heading: 'Information we collect',
        body: 'SureTrip collects account details, selected language, saved trains, recent searches, alert preferences, and authentication identifiers needed to operate the app.',
      },
      {
        heading: 'How we use data',
        body: 'We use this data to provide train search, live tracking, PNR status, seat availability, notifications, support, fraud prevention, and account security.',
      },
      {
        heading: 'Third-party services',
        body: 'The app may use Firebase Authentication, railway data providers, analytics, crash reporting, and notification providers. Production keys and vendors should be listed here before release.',
      },
      {
        heading: 'Data deletion',
        body: 'Users can request deletion from the app profile screen or through support. Account identifiers and saved preferences are removed unless retention is legally required.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'Updated 22 Jun 2026',
    sections: [
      {
        heading: 'Service scope',
        body: 'SureTrip provides railway information tools for convenience. It does not sell train tickets and is not a substitute for official railway notices.',
      },
      {
        heading: 'Accuracy',
        body: 'Railway data can change due to operational conditions. Users should verify critical journey information with official railway sources before travel.',
      },
      {
        heading: 'Acceptable use',
        body: 'Users must not misuse the app, abuse APIs, attempt unauthorized access, or use the service for unlawful activity.',
      },
    ],
  },
  about: {
    title: 'About Us',
    updated: 'Updated 22 Jun 2026',
    sections: [
      {
        heading: 'SureTrip',
        body: 'SureTrip is built to make train journeys easier with live train status, PNR status, routes, seat availability, alerts, favorites, and Indian language support.',
      },
      {
        heading: 'Mission',
        body: 'Our goal is to give passengers a fast, modern, privacy-conscious railway companion that stays useful even as data providers and plans evolve.',
      },
    ],
  },
  contact: {
    title: 'Contact Us',
    updated: 'Updated 22 Jun 2026',
    sections: [
      {
        heading: 'Email',
        body: 'For product, support, legal, and privacy questions, contact support@suretrip.app.',
      },
      {
        heading: 'Response time',
        body: 'We aim to respond to support and account deletion requests within 7 working days.',
      },
    ],
  },
  support: {
    title: 'Support / Help Center',
    updated: 'Updated 22 Jun 2026',
    sections: [
      {
        heading: 'Common help topics',
        body: 'You can get help with train search, live status, PNR status, alerts, language settings, favorites, and account access.',
      },
      {
        heading: 'Data mismatch',
        body: 'If train data appears delayed or incorrect, refresh the screen and verify urgent travel details with official railway enquiry channels.',
      },
      {
        heading: 'Account help',
        body: 'For sign-in or deletion issues, contact support@suretrip.app with the email address used for your SureTrip account.',
      },
    ],
  },
  accountDeletion: {
    title: 'Account Deletion Policy',
    updated: 'Updated 22 Jun 2026',
    sections: [
      {
        heading: 'In-app deletion',
        body: 'Open Profile, choose Delete Account, and confirm. Firebase Authentication removes the account when the recent sign-in requirement is satisfied.',
      },
      {
        heading: 'Manual request',
        body: 'If in-app deletion fails, email support@suretrip.app from your registered email address. We will verify ownership and process deletion.',
      },
      {
        heading: 'What is deleted',
        body: 'Authentication identifiers, saved preferences, favorites, recent searches, and alert settings are deleted or anonymized unless legal retention is required.',
      },
    ],
  },
};
