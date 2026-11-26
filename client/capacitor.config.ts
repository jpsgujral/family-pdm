import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.family.pdm',
  appName: 'FamilyVault PDM',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // For local testing on Android emulator/device, set your LAN IP:
    // cleartext: true,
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
