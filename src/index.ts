import { getConfig, printConfig } from './config/config';
import { HardwareMonitor } from './hardware/monitor';
import { SteelSeriesDisplay } from './display/steelseries';
import { logger } from './utils/logger';

class ApexOledMonitor {
  private monitor: HardwareMonitor;
  private display: SteelSeriesDisplay;
  private isRunning = false;

  constructor() {
    const cfg = getConfig();
    logger.setLevel(cfg.logging.level);

    this.monitor = new HardwareMonitor(cfg.hardwareMonitor.host, cfg.hardwareMonitor.port);
    this.display = new SteelSeriesDisplay();
  }


  async start(): Promise<void> {
    logger.info('Starting Apex OLED Monitor...');
    this.isRunning = true;

    const cfg = getConfig();
    await this.display.init();

    while (this.isRunning) {
      try {
        const hardwareData = await this.monitor.getHardwareData();
        await this.display.updateDisplay(hardwareData);

        const displayText = this.display.formatDisplayText(hardwareData);
        logger.info('Display updated', displayText);
      } catch (error) {
        logger.error('Error in monitoring loop', error instanceof Error ? error.message : String(error));
      }

      // Wait for refresh interval
      await new Promise((resolve) => setTimeout(resolve, cfg.display.refreshInterval));
    }
  }

  stop(): void {
    logger.info('Stopping Apex OLED Monitor...');
    this.isRunning = false;
  }
}

async function main(): Promise<void> {
  try {
    logger.info('Initializing Apex OLED Monitor');
    printConfig();
    
    const monitor = new ApexOledMonitor();

    // Handle graceful shutdown
    process.on('SIGINT', () => {
      monitor.stop();
      process.exit(0);
    });

    process.on('SIGTERM', () => {
      monitor.stop();
      process.exit(0);
    });

    await monitor.start();
  } catch (error) {
    logger.error('Fatal error', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
