# Development Guide

This guide explains how to extend and integrate the Apex OLED Monitor with SteelSeries devices.

## Project Architecture

### Core Components

**1. HardwareMonitor (`src/hardware/monitor.ts`)**
- Polls LibreHardwareMonitor HTTP API
- Parses sensor data (CPU, GPU, Memory)
- Handles network errors gracefully
- Returns normalized `HardwareData` interface

**2. SteelSeriesDisplay (`src/display/steelseries.ts`)**
- Formats hardware data for OLED display
- Placeholder for actual display communication
- Supports multiple display formats

**3. Config (`src/config/config.ts`)**
- Environment-based configuration
- Centralized settings management
- Supports `.env` files

**4. Logger (`src/utils/logger.ts`)**
- Structured logging with timestamps
- Configurable log levels
- Consistent error handling

## SteelSeries Integration Options

### Option 1: WebSocket API (Recommended for Apex 3)

SteelSeries Engine exposes a WebSocket API on port 9001:

```typescript
// Implementation example
const ws = new WebSocket('ws://localhost:9001/api/v1/ping');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // Handle response
};
```

### Option 2: GG SDK

Use the official SteelSeries GG SDK for deeper integration:
- Download: https://github.com/SteelSeries/SteelSeries-GG-Golang-SDK
- Provides direct device communication
- More reliable than HTTP API

### Option 3: Direct USB (HID)

Use `node-hid` for direct USB communication:

```bash
npm install node-hid
```

```typescript
import HID from 'node-hid';

const devices = HID.devices();
const apexDevice = devices.find(d => d.vendorId === 0x1038 && d.productId === 0x1830);
// Send raw HID commands
```

**SteelSeries Apex 3 Device IDs:**
- Vendor ID: `0x1038`
- Product ID: `0x1830`

## Implementing SteelSeries Display

1. **Add WebSocket dependency:**
```bash
npm install ws
npm install --save-dev @types/ws
```

2. **Update `src/display/steelseries.ts`:**

```typescript
import WebSocket from 'ws';

export class SteelSeriesDisplay {
  private ws: WebSocket | null = null;

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket('ws://localhost:9001/api/v1/ping');
      
      this.ws.on('open', () => {
        logger.info('Connected to SteelSeries Engine');
        resolve();
      });
      
      this.ws.on('error', reject);
    });
  }

  async updateDisplay(data: HardwareData): Promise<void> {
    const text = this.formatDisplayText(data);
    // Send to device
  }
}
```

3. **Update `src/index.ts`:**

```typescript
class ApexOledMonitor {
  async start(): Promise<void> {
    await this.display.connect(); // New line
    // ... rest of startup
  }
}
```

## LibreHardwareMonitor API Format

The HTTP API returns JSON with this structure:

```json
{
  "id": "0",
  "text": "Computer",
  "children": [
    {
      "id": "0/0",
      "text": "Intel Core i7-9700K",
      "children": [
        {
          "id": "0/0/0",
          "text": "CPU Core #1",
          "value": 45.5,
          "min": 30.0,
          "max": 95.0
        },
        {
          "id": "0/0/2",
          "text": "CPU Total Load",
          "value": 42.5,
          "min": 0.0,
          "max": 100.0
        }
      ]
    },
    {
      "id": "0/6",
      "text": "NVIDIA GeForce RTX 2080 Ti",
      "children": [...]
    }
  ]
}
```

## Testing

### Manual Testing

1. Start LibreHardwareMonitor with API:
```bash
LibreHardwareMonitor.exe --server
```

2. Test API endpoint:
```bash
curl http://localhost:8085/data.json
```

3. Run the monitor:
```bash
npm run dev
```

### Adding Tests

Create `src/__tests__/monitor.test.ts`:

```typescript
import { HardwareMonitor } from '../hardware/monitor';

describe('HardwareMonitor', () => {
  it('should parse CPU temperature', () => {
    const monitor = new HardwareMonitor('localhost', 8085);
    // Test implementation
  });
});
```

## Performance Optimization

### Reduce API Calls
Increase `DISPLAY_REFRESH_INTERVAL`:
```bash
DISPLAY_REFRESH_INTERVAL=2000 npm start
```

### Lazy Loading
Only request data when display is connected:
```typescript
if (this.display.isConnected()) {
  const data = await this.monitor.getHardwareData();
}
```

### Caching
Implement data caching to reduce API calls:
```typescript
private cachedData: HardwareData | null = null;
private lastUpdate: number = 0;

async getHardwareData(): Promise<HardwareData> {
  const now = Date.now();
  if (this.cachedData && now - this.lastUpdate < 500) {
    return this.cachedData;
  }
  // Fetch new data
}
```

## Deployment

### Creating Executable

```bash
npm run build
npm run package
```

### Adding to Windows Startup

**Option 1: Manual**
1. `Win + R` → `shell:startup`
2. Copy `apex-oled-monitor.exe`

**Option 2: Programmatic**
```bash
# PowerShell (Admin)
$startupPath = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup"
Copy-Item apex-oled-monitor.exe $startupPath
```

### Logging to File

Add file logging:
```typescript
const logFile = fs.createWriteStream('monitor.log', { flags: 'a' });
console.log = (...args) => logFile.write(args + '\n');
```

## Common Issues

### Device Not Found
- Verify SteelSeries GG software is running
- Check USB connection
- Try restarting SteelSeries Engine

### High Latency
- Reduce refresh interval
- Check network/USB bandwidth
- Monitor system resources

### Memory Leak
- Check for unclosed connections
- Verify event listeners are cleaned up
- Use `--inspect` to profile

```bash
node --inspect dist/index.js
# Open chrome://inspect in Chrome DevTools
```

## Next Steps

1. **Implement WebSocket integration** for live display updates
2. **Add custom display formats** for different data layouts
3. **Create web dashboard** for remote monitoring
4. **Add system tray icon** for easy control
5. **Implement data persistence** for historical trends
6. **Create installer** for easy deployment

## Resources

- [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor)
- [SteelSeries GG SDK](https://github.com/SteelSeries/SteelSeries-GG-Golang-SDK)
- [Node.js Documentation](https://nodejs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
