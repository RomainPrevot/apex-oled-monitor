import type { AppConfig } from '../types';

export const config: AppConfig = {
  hardwareMonitor: {
    host: process.env.HARDWARE_MONITOR_HOST || 'localhost',
    port: parseInt(process.env.HARDWARE_MONITOR_PORT || '8085', 10),
  },
  display: {
    refreshInterval: parseInt(process.env.DISPLAY_REFRESH_INTERVAL || '1000', 10),
    updateThreshold: 0.5, // Update if change > 0.5%
  },
  logging: {
    level: (process.env.LOG_LEVEL || 'info') as 'debug' | 'info' | 'warn' | 'error',
  },
};

export function getConfig(): AppConfig {
  return config;
}

export function printConfig(): void {
  console.log('=== Apex OLED Monitor Configuration ===');
  console.log(`Hardware Monitor: ${config.hardwareMonitor.host}:${config.hardwareMonitor.port}`);
  console.log(`Display Refresh: ${config.display.refreshInterval}ms`);
  console.log(`Log Level: ${config.logging.level}`);
  console.log('========================================');
}
