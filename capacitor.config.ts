export interface CapacitorConfigLike {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    androidScheme?: 'http' | 'https';
    cleartext?: boolean;
  };
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
  };
}

const config: CapacitorConfigLike = {
  appId: 'com.glitchbornrecords.cryptextractor',
  appName: 'Crypt Extractor: GlitchBorn',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#08090D',
    allowMixedContent: false,
  },
};

export default config;
