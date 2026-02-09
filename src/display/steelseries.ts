import { readFileSync } from 'fs';
import type { HardwareData } from '../types';
import { logger } from '../utils/logger';
import axios from 'axios';
import path from 'path';

export class SteelSeriesDisplay {
    private serverUrl?: string;
    private readonly gameId = 'APEX_OLED_MONITOR';
    private readonly helloEvent = 'HELLO_EVENT';

    constructor() {
        try {
            const programData = process.env.PROGRAMDATA || 'C:\\ProgramData';
            const corePropsPath = path.join(programData, 'SteelSeries', 'SteelSeries Engine 3', 'coreProps.json');
            const coreProps = JSON.parse(readFileSync(corePropsPath, 'utf-8'));

            // Prefer the official `address` field per your note.
            let addr: string | undefined = coreProps?.address;

            // If for some reason `address` is missing, fall back but only if needed.
            if (!addr && coreProps?.ggEncryptedAddress) addr = coreProps.ggEncryptedAddress;
            if (!addr && coreProps?.encryptedAddress) addr = coreProps.encryptedAddress;

            if (addr) {
                // Ensure scheme is present for axios (e.g. "http://127.0.0.1:49824")
                if (!/^https?:\/\//i.test(addr)) addr = `http://${addr}`;
                addr = addr.replace(/\\/g, '/').trim();
                this.serverUrl = addr.replace(/\/$/, '');
                logger.info('SteelSeries Engine Server URL: ' + this.serverUrl);
                logger.debug('coreProps.json content:', coreProps);
            } else {
                logger.warn('No address found in coreProps.json; Gamesense integration disabled');
                this.serverUrl = undefined;
            }
        } catch (err) {
            logger.warn('Could not read SteelSeries coreProps.json; Gamesense integration disabled', err instanceof Error ? err.message : String(err));
            this.serverUrl = undefined;
        }
    }

    // Call this once at startup to register the game and an example event
    async init(): Promise<void> {
        if (!this.serverUrl) {
            logger.warn('SteelSeries server URL not configured; display updates disabled');
            return;
        }
        logger.info('Initializing SteelSeries display...');
        await this.registerGameMetadata();
        await this.registerHelloEvent();
    }

    private async registerGameMetadata(): Promise<void> {
        try {
            const url = `${this.serverUrl}/game_metadata`;
            const body = {
                game: this.gameId,
                game_display_name: 'Apex OLED Monitor',
                developer: 'local',
                icon_url: '',
                // include supported devices to help Engine validate the payload
                supported_devices: ['screened']
            };
            await axios.post(url, body, { timeout: 2000 });
            logger.info('Registered game metadata with SteelSeries Engine');
        } catch (err) {
            // If the Engine returns a 400/4xx, include the response body for diagnosis
            const msg = err instanceof Error ? err.message : String(err);
            // axios error shape
            // @ts-ignore
            const resp = err && typeof err === 'object' && 'response' in err ? (err as any).response : undefined;
            logger.warn('Failed to register game metadata', { message: msg, status: resp?.status, body: resp?.data });
        }
    }

    // Register the text-based OLED display handler
    private async registerHelloEvent(): Promise<void> {
        if (!this.serverUrl) return;
        
        try {
            const url = `${this.serverUrl}/bind_game_event`;
            
            // Use text-based display (Apex 3 OLED supports this via multi-line text)
            const body = {
                game: this.gameId,
                event: this.helloEvent,
                min_value: 0,
                max_value: 100,
                icon: '',
                handlers: [
                    {
                        "device-type": "screened-128x40",
                        zone: "one",
                        mode: "screen",
                        datas: [
                            {
                                "lines": [
                                    {
                                        "has-text": true,
                                        "context-frame-key": "line1"
                                    },
                                    {
                                        "has-text": true,
                                        "context-frame-key": "line2"
                                    },
                                    {
                                        "has-text": true,
                                        "context-frame-key": "line3"
                                    }
                                ]
                            }
                        ]
                    }
                ]
            };
            
            logger.debug(`Registering text-based OLED handler`);
            await axios.post(url, body, { timeout: 2000 });
            logger.info(`Successfully registered text-based OLED handler`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            // @ts-ignore
            const resp = err && typeof err === 'object' && 'response' in err ? (err as any).response : undefined;
            logger.error('Failed to register OLED handler', { message: msg, status: resp?.status, body: resp?.data });
        }
    }

    async sendHello(data: HardwareData): Promise<void> {
        if (!this.serverUrl) return;
        try {
            const url = `${this.serverUrl}/game_event`;
            
            const cpu = data.cpu.temperature.toFixed(0);
            const gpu = data.gpu.temperature.toFixed(0);
            const mem = data.memory.percentage.toFixed(0);
            const cpuLoad = (data.cpu.load || 0).toFixed(0);
            const gpuLoad = (data.gpu.load || 0).toFixed(0);
            
            const body = {
                game: this.gameId,
                event: this.helloEvent,
                data: {
                    frame: {
                        "line1": `C:${cpu}° G:${gpu}° M:${mem}%`,
                        "line2": `CPU ${cpuLoad}%  GPU ${gpuLoad}%`
                    }
                }
            };
            
            await axios.post(url, body, { timeout: 2000 });
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            // @ts-ignore
            const resp = err && typeof err === 'object' && 'response' in err ? (err as any).response : undefined;
            logger.warn('Failed to send hello event', { message: msg, status: resp?.status });
        }
    }

    async updateDisplay(data: HardwareData): Promise<void> {
        try {
            logger.debug(`Updating display: CPU:${data.cpu.temperature.toFixed(1)}°C GPU:${data.gpu.temperature.toFixed(1)}°C | MEM:${data.memory.percentage.toFixed(1)}%`);
            await this.sendHello(data);
        } catch (error) {
            logger.error('Failed to update display', error instanceof Error ? error.message : String(error));
        }
    }

    // Helper methods for text formatting
    formatDisplayText(data: HardwareData): string {
        const cpu = data.cpu.temperature.toFixed(1);
        const gpu = data.gpu.temperature.toFixed(1);
        const mem = data.memory.percentage.toFixed(1);
        return `CPU:${cpu}°C GPU:${gpu}°C | MEM:${mem}%`;
    }

    formatDetailedText(data: HardwareData): string {
        const cpu = data.cpu.temperature.toFixed(1);
        const gpu = data.gpu.temperature.toFixed(1);
        const cpuLoad = data.cpu.load.toFixed(0);
        const gpuLoad = data.gpu.load.toFixed(0);
        const memUsed = Math.round(data.memory.used / 1024);
        const memTotal = Math.round(data.memory.total / 1024);
        const mem = data.memory.percentage.toFixed(0);

        return `CPU: ${cpu}°C (${cpuLoad}%)\nGPU: ${gpu}°C (${gpuLoad}%)\nMEM: ${mem}% (${memUsed}/${memTotal}MB)`;
    }
}