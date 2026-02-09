import axios from 'axios';
import type { HardwareData } from '../types';
import { logger } from '../utils/logger';

interface HardwareNode {
  id: string;
  Text: string;
  Value?: string;
  Children?: HardwareNode[];
}

export class HardwareMonitor {
  private host: string;
  private port: number;

  constructor(host: string, port: number) {
    this.host = host;
    this.port = port;
  }

  async getHardwareData(): Promise<HardwareData> {
    try {
      const response = await axios.get(
        `http://${this.host}:${this.port}/data.json`,
        { timeout: 5000 }
      );

      const data = this.parseHardwareData(response.data);
      return data;
    } catch (error) {
      logger.error('Failed to fetch hardware data', error instanceof Error ? error.message : String(error));
      // Return default/cached data on error
      return this.getDefaultData();
    }
  }

  private parseHardwareData(responseData: unknown): HardwareData {
    // Handle if data is wrapped in a property or is an array
    let nodes: HardwareNode[] = [];
    
    if (Array.isArray(responseData)) {
      nodes = responseData;
    } else if (responseData && typeof responseData === 'object') {
      const obj = responseData as Record<string, unknown>;
      if ('Children' in obj && Array.isArray(obj.Children)) {
        nodes = obj.Children as HardwareNode[];
      } else if ('children' in obj && Array.isArray(obj.children)) {
        nodes = obj.children as HardwareNode[];
      }
    }

    if (!Array.isArray(nodes) || nodes.length === 0) {
      logger.debug('Unexpected response format, returning default data');
      return this.getDefaultData();
    }

    let cpuTemp = 0;
    let cpuLoad = 0;
    let gpuTemp = 0;
    let gpuLoad = 0;
    let memUsed = 0;
    let memTotal = 0;

    // Check if we have a single root node (like BAPHOMET) with children
    // or if we have multiple hardware nodes directly
    let hardwareNodes = nodes;
    if (nodes.length === 1 && ((nodes[0].Children?.length || 0) > 5 || nodes[0].Text === 'BAPHOMET')) {
      // We have a root container node, use its children
      hardwareNodes = (nodes[0].Children || []) as HardwareNode[];
      logger.debug(`Detected root container node "${nodes[0].Text}", processing ${hardwareNodes.length} children`);
    }

    for (const node of hardwareNodes) {
      const nodeText = (node.Text || '').toLowerCase();
      const children = (node.Children || []) as HardwareNode[];

      if (nodeText.includes('cpu') || nodeText.includes('intel') || nodeText.includes('amd')) {
        this.parseHardwareChildren(children, 'cpu', (type, value) => {
          if (type === 'temp') cpuTemp = Math.max(cpuTemp, value);
          if (type === 'load') cpuLoad = Math.max(cpuLoad, value);
        });
      }

      if (nodeText.includes('gpu') || nodeText.includes('nvidia') || nodeText.includes('amd radeon')) {
        this.parseHardwareChildren(children, 'gpu', (type, value) => {
          if (type === 'temp') gpuTemp = Math.max(gpuTemp, value);
          if (type === 'load') gpuLoad = Math.max(gpuLoad, value);
        });
      }

      if (nodeText.includes('memory') || nodeText.includes('ram')) {
        this.parseHardwareChildren(children, 'memory', (type, value) => {
          if (type === 'used') memUsed = value;
          if (type === 'total') memTotal = value;
        });
      }
    }

    const memPercentage = memTotal > 0 ? (memUsed / memTotal) * 100 : 0;

    return {
      cpu: {
        temperature: cpuTemp,
        load: cpuLoad,
      },
      gpu: {
        temperature: gpuTemp,
        load: gpuLoad,
      },
      memory: {
        used: memUsed,
        total: memTotal,
        percentage: memPercentage,
      },
    };
  }

  private parseHardwareChildren(
    children: HardwareNode[],
    type: 'cpu' | 'gpu' | 'memory',
    callback: (type: string, value: number) => void
  ): void {
    for (const node of children) {
      const nodeText = (node.Text || '').toLowerCase();
      const value = this.parseNumericValue(node.Value || '');
      const grandchildren = (node.Children || []) as HardwareNode[];

      // Check current node first
      if (type === 'cpu') {
        // Match temperature sensors (can be "cpu core #X" or "cpu package" etc with actual temp value)
        if ((nodeText.includes('cpu') || nodeText.includes('core') || nodeText.includes('package')) && 
            !nodeText.includes('load') && value > 0) {
          callback('temp', value);
        }
        // Match load sensors
        if (nodeText.includes('load') && nodeText.includes('total')) callback('load', value);
      } else if (type === 'gpu') {
        // Match GPU temperature (hot spot, package, core, etc)
        if ((nodeText.includes('hot spot') || nodeText.includes('gpu package') || nodeText.includes('gpu core')) && 
            !nodeText.includes('load') && value > 0 && value < 200) {
          callback('temp', value);
        }
        // Match load sensors
        if (nodeText.includes('load') && !nodeText.includes('total')) callback('load', value);
      } else if (type === 'memory') {
        // The "memory" sensor in LibreHardwareMonitor is the memory usage percentage
        if (nodeText === 'memory') {
          callback('used', value);
          callback('total', 100);
        }
      }

      // Recursively search children
      if (grandchildren.length > 0) {
        this.parseHardwareChildren(grandchildren, type, callback);
      }
    }
  }

  private parseNumericValue(value: string): number {
    // Parse strings like "45,5 °C" or "42,5 %" to numeric values
    const match = value.match(/[\d.,]+/);
    if (match) {
      // Replace comma with dot for decimal parsing
      return parseFloat(match[0].replace(',', '.'));
    }
    return 0;
  }

  private getDefaultData(): HardwareData {
    return {
      cpu: { temperature: 0, load: 0 },
      gpu: { temperature: 0, load: 0 },
      memory: { used: 0, total: 0, percentage: 0 },
    };
  }
}
