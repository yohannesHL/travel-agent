import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Abay Air & Travel',
  slug: 'wayfarer-travel',
  version: '0.1.0',
  scheme: 'wayfarer',
  orientation: 'default',
  userInterfaceStyle: 'light',
  ios: { supportsTablet: true, bundleIdentifier: 'com.example.wayfarer' },
  android: { package: 'com.example.wayfarer' },
  plugins: ['expo-router', 'expo-localization', 'expo-secure-store'],
  web: { bundler: 'metro' },
};
export default config;
