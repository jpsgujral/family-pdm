import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.family.pdm',
  appName: 'FamilyVault PDM',
  webDir: 'dist',
  server: {
    url: 'https://family-pdm.onrender.com',
    androidScheme: 'https',
    allowNavigation: [
      'family-pdm.onrender.com',
      'accounts.google.com',
      '*.google.com',
      '*.googleusercontent.com',
    ],
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#2563eb',
    },
  },
};

export default config;
