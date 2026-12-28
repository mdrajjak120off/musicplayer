// Capacitor configuration template for wrapping the built `dist/` folder into Android / iOS.
// After installing Capacitor (`npm install @capacitor/core @capacitor/cli @capacitor/android`),
// you may replace this local interface with: `import type { CapacitorConfig } from '@capacitor/cli';`

interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime?: boolean;
  server?: {
    androidScheme?: 'http' | 'https';
    cleartext?: boolean;
  };
  android?: {
    allowMixedContent?: boolean;
    backgroundColor?: string;
    webContentsDebuggingEnabled?: boolean;
  };
  plugins?: {
    SplashScreen?: {
      launchShowDuration?: number;
      backgroundColor?: string;
      showSpinner?: boolean;
    };
    StatusBar?: {
      style?: 'DARK' | 'LIGHT' | 'DEFAULT';
      backgroundColor?: string;
    };
  };
}

const config: CapacitorConfig = {
  appId: 'studio.sonictube.app',
  appName: 'SonicTube Studio',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#0B0B0D',
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#0B0B0D',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B0B0D',
    },
  },
};

export default config;
