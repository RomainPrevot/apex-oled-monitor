# Apex OLED Monitor

Display Libre Hardware Monitor data on your SteelSeries Apex 3 OLED screen.

## Prerequisites

- **Node.js 18+** - Download from [nodejs.org](https://nodejs.org)
- **LibreHardwareMonitor** - Download from [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor)
  - Run with `--server` flag to enable HTTP API: `LibreHardwareMonitor.exe --server`
  - Default API endpoint: `http://localhost:8085`

## Project Structure

```
src/
├── index.ts              # Application entry point
├── hardware/
│   └── monitor.ts        # Libre Hardware Monitor polling
├── display/
│   └── steelseries.ts    # SteelSeries Apex OLED display interface
├── config/
│   └── config.ts         # Configuration management
├── types.ts              # TypeScript type definitions
└── utils/
    └── logger.ts         # Logging utilities
dist/                      # Compiled JavaScript output
```

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start LibreHardwareMonitor

```bash
# Windows - run in Command Prompt or PowerShell
LibreHardwareMonitor.exe --server
```

### 3. Configure (Optional)

Copy `.env.example` to `.env` and customize:

```bash
cp .env.example .env
```

Edit `.env`:
```env
HARDWARE_MONITOR_HOST=localhost
HARDWARE_MONITOR_PORT=8085
DISPLAY_REFRESH_INTERVAL=1000
LOG_LEVEL=info
```

### 4. Run the App

**Development (with hot reload):**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

## Development

### Build TypeScript

```bash
npm run build          # Single build
npm run build:watch    # Watch mode
```

### Linting

```bash
npm run lint           # Check code
npm run type-check     # Type checking
```

## Production Build

Create a standalone Windows executable:

```bash
npm run build
npm run package
```

This generates `apex-oled-monitor.exe` (~50MB with bundled Node runtime).

### Add to Windows Startup

1. Press `Win + R` and type `shell:startup`
2. Copy `apex-oled-monitor.exe` to this folder
3. The app will run automatically on next system startup

## Configuration

All settings can be controlled via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `HARDWARE_MONITOR_HOST` | localhost | LibreHardwareMonitor server host |
| `HARDWARE_MONITOR_PORT` | 8085 | LibreHardwareMonitor API port |
| `DISPLAY_REFRESH_INTERVAL` | 1000 | Display update interval (ms) |
| `LOG_LEVEL` | info | Log level: debug, info, warn, error |

## Current Features

✅ **Hardware Monitoring**
- CPU temperature & load
- GPU temperature & load
- Memory usage

✅ **Development Tools**
- Hot reload with nodemon
- TypeScript strict mode
- ESLint configuration
- Type checking

⏳ **Coming Soon**
- Direct SteelSeries Engine API integration
- Customizable display layouts
- Web dashboard
- System tray icon

## Troubleshooting

### "Failed to fetch hardware data"

1. Verify LibreHardwareMonitor is running with `--server` flag
2. Check the host/port in configuration
3. Try accessing `http://localhost:8085/data.json` in browser

### High CPU Usage

Decrease `DISPLAY_REFRESH_INTERVAL` value (in milliseconds)

### Port Already in Use

Change `HARDWARE_MONITOR_PORT` to a different port

## License

MIT
