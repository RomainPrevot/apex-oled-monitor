export interface HardwareData {
  cpu: {
    temperature: number;
    load: number;
  };
  gpu: {
    temperature: number;
    load: number;
  };
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
}

export interface DisplayConfig {
  refreshInterval: number; // milliseconds
  updateThreshold: number; // minimum change to update display
}

export interface AppConfig {
  hardwareMonitor: {
    host: string;
    port: number;
  };
  display: DisplayConfig;
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
  };
}
