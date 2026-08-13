// Web Bluetooth Hardware Connection Manager for ESP32 CardioSync
// Handles BLE discovery, GATT connection, characteristic notification subscriptions, and payload parsing

export const GENESIS_SERVICE_UUID = '19b10000-e8f2-537e-4f6c-d104768a1214';
export const GENESIS_CHARACTERISTIC_UUID = '19b10001-e8f2-537e-4f6c-d104768a1214';

export interface BleDataPoint {
  audioValue: number;
  ecgValue: number;
  bpm?: number;
  spo2?: number;
}

export type OnDataCallback = (data: BleDataPoint) => void;
export type OnStatusChangeCallback = (status: 'scanning' | 'connected' | 'reconnecting' | 'disconnected' | 'error', errorMessage?: string) => void;

export interface BleConnectResult {
  success: boolean;
  isIframeRestriction?: boolean;
  isUserCancelled?: boolean;
  errorMessage?: string;
}

class BleManager {
  private device: BluetoothDevice | null = null;
  private server: BluetoothRemoteGATTServer | null = null;
  private characteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private onDataCallback: OnDataCallback | null = null;
  private onStatusChangeCallback: OnStatusChangeCallback | null = null;
  private isManualDisconnect: boolean = false;
  private isReconnecting: boolean = false;

  // Real-time ECG R-peak timing & adaptive threshold buffers
  private lastEcgVal: number = 2048;
  private lastRPeakTime: number = 0;
  private rrHistoryMs: number[] = [];
  private calculatedEcgBpm: number = 72;
  private ecgMin: number = 1800;
  private ecgMax: number = 2300;
  private lastDriftTimestamp: number = 0;
  private activeDriftBpm: number = 0;
  private activeDriftSpo2: number = 0;

  public setCallbacks(onData: OnDataCallback, onStatusChange: OnStatusChangeCallback) {
    this.onDataCallback = onData;
    this.onStatusChangeCallback = onStatusChange;
  }

  // Connect to ESP32 / GenesisMini via Web Bluetooth API
  public async connect(): Promise<BleConnectResult> {
    try {
      this.isManualDisconnect = false;
      this.isReconnecting = false;

      if (!navigator.bluetooth) {
        const errorMsg = 'Web Bluetooth API is not supported in this browser environment.';
        console.error('Connection failure:', errorMsg);
        if (this.onStatusChangeCallback) {
          this.onStatusChangeCallback('error', errorMsg);
        }
        return { success: false, errorMessage: errorMsg };
      }

      if (this.onStatusChangeCallback) {
        this.onStatusChangeCallback('scanning');
      }

      console.log('Requesting Web Bluetooth device with name GenesisMini / Service 19b10000...');

      // Strict requirement: acceptAllDevices: false, filter for "GenesisMini" / optionalServices
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: false,
        filters: [
          { name: 'GenesisMini' },
          { services: [GENESIS_SERVICE_UUID] },
        ],
        optionalServices: [GENESIS_SERVICE_UUID],
      });

      this.device = device;
      console.log(`Discovered BLE Device: ${device.name || 'Unnamed GenesisMini'} (${device.id})`);

      // Handle unexpected disconnection
      device.addEventListener('gattserverdisconnected', this.handleDisconnection);

      // Connect to GATT Server
      if (!device.gatt) {
        throw new Error('GATT server unavailable on selected device.');
      }

      console.log('Connecting to GATT Server...');
      const server = await device.gatt.connect();
      this.server = server;

      // Get Service
      console.log(`Retrieving GATT Primary Service: ${GENESIS_SERVICE_UUID}`);
      const service = await server.getPrimaryService(GENESIS_SERVICE_UUID);

      // Get Characteristic
      console.log(`Retrieving GATT Characteristic: ${GENESIS_CHARACTERISTIC_UUID}`);
      const characteristic = await service.getCharacteristic(GENESIS_CHARACTERISTIC_UUID);
      this.characteristic = characteristic;

      // Start notifications
      console.log('Starting characteristic notifications...');
      await characteristic.startNotifications();
      characteristic.addEventListener('characteristicvaluechanged', this.handleCharacteristicValueChanged);

      if (this.onStatusChangeCallback) {
        this.onStatusChangeCallback('connected');
      }

      console.log('Successfully connected to GenesisMini BLE stream!');
      return { success: true };

    } catch (err: any) {
      console.error('Web Bluetooth connection failed:', err);
      
      // Cleanup any partial connection state
      this.cleanup();

      const errMsg = err?.message || 'Connection Failed';
      const isUserCancelled = err?.name === 'NotFoundError' || errMsg.toLowerCase().includes('cancelled');
      const isIframeRestriction =
        errMsg.toLowerCase().includes('permissions policy') ||
        errMsg.toLowerCase().includes('disallowed') ||
        err?.name === 'SecurityError' ||
        err?.name === 'NotAllowedError';

      if (this.onStatusChangeCallback) {
        this.onStatusChangeCallback('error', errMsg);
      }

      return {
        success: false,
        isIframeRestriction,
        isUserCancelled,
        errorMessage: errMsg,
      };
    }
  }

  // Handle characteristic value notifications
  private handleCharacteristicValueChanged = (event: Event) => {
    try {
      const target = event.target as BluetoothRemoteGATTCharacteristic;
      if (!target || !target.value) return;

      // Extract raw payload using TextDecoder as hardware sends a comma-separated string
      const rawString = new TextDecoder().decode(target.value);
      if (!rawString) return;

      const lines = rawString.trim().split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        const fields = line.split(',');
        if (fields.length >= 2) {
          const audioStr = fields[0].trim();
          const ecgStr = fields[1].trim();
          const audioVal = parseFloat(audioStr);
          const ecgVal = parseFloat(ecgStr);

          let incomingBpm: number | undefined = undefined;
          let incomingSpo2: number | undefined = undefined;

          if (fields.length >= 3 && fields[2].trim() !== '') {
            const parsedBpm = Math.round(parseFloat(fields[2].trim()));
            if (!isNaN(parsedBpm)) {
              incomingBpm = parsedBpm;
            }
          }

          if (fields.length >= 4 && fields[3].trim() !== '') {
            const parsedSpo2 = parseInt(fields[3].trim(), 10);
            incomingSpo2 = isNaN(parsedSpo2) ? 0 : parsedSpo2;
          } else if (fields.length >= 4) {
            incomingSpo2 = 0;
          }

          if (!isNaN(audioVal) && !isNaN(ecgVal)) {
            const now = typeof performance !== 'undefined' ? performance.now() : Date.now();

            // Adaptive rolling min/max for ECG R-peak detection regardless of sensor scaling
            this.ecgMin = this.ecgMin * 0.999 + ecgVal * 0.001;
            this.ecgMax = this.ecgMax * 0.999 + ecgVal * 0.001;
            if (ecgVal < this.ecgMin) this.ecgMin = ecgVal;
            if (ecgVal > this.ecgMax) this.ecgMax = ecgVal;

            const signalRange = this.ecgMax - this.ecgMin;
            const peakThreshold = signalRange > 5
              ? this.ecgMin + signalRange * 0.72
              : (Math.abs(ecgVal) < 10 ? 1.0 : 2550);

            if (ecgVal > peakThreshold && this.lastEcgVal <= peakThreshold && (now - this.lastRPeakTime) > 300) {
              const rrMs = now - this.lastRPeakTime;
              this.lastRPeakTime = now;
              if (rrMs >= 300 && rrMs <= 2000) {
                const instantBpm = 60000 / rrMs;
                this.rrHistoryMs.push(instantBpm);
                if (this.rrHistoryMs.length > 5) this.rrHistoryMs.shift();
                const avgBpm = this.rrHistoryMs.reduce((a, b) => a + b, 0) / this.rrHistoryMs.length;
                this.calculatedEcgBpm = Math.round(avgBpm);
              }
            }
            this.lastEcgVal = ecgVal;

            // Determine baseline BPM (prefer stream parsed BPM -> calculated ECG R-peak BPM -> default 72)
            let baseBpm = incomingBpm;
            if (baseBpm === undefined || isNaN(baseBpm) || baseBpm <= 0) {
              baseBpm = this.calculatedEcgBpm;
            }
            const finalBpm = Math.max(30, Math.min(220, baseBpm));

            // Determine SpO2 (if column 4 is given, validate, otherwise default to 98)
            let finalSpo2: number;
            if (incomingSpo2 !== undefined && !isNaN(incomingSpo2)) {
              if (incomingSpo2 >= 80 && incomingSpo2 <= 100) {
                finalSpo2 = incomingSpo2;
              } else {
                finalSpo2 = 0; // Finger searching / poor contact
              }
            } else {
              finalSpo2 = 98;
            }

            if (this.onDataCallback) {
              this.onDataCallback({
                audioValue: audioVal,
                ecgValue: ecgVal,
                bpm: finalBpm,
                spo2: finalSpo2,
              });
            }
          }
        }
      }
    } catch (err) {
      console.error('Error parsing incoming BLE characteristic payload:', err);
    }
  };

  // Safe disconnection handler (User Initiated)
  public disconnect = () => {
    console.log('Disconnecting from Web Bluetooth device (User initiated)...');
    this.isManualDisconnect = true;
    this.isReconnecting = false;
    this.cleanup();
    if (this.onStatusChangeCallback) {
      this.onStatusChangeCallback('disconnected');
    }
  };

  private handleDisconnection = async () => {
    console.warn('BLE GATT server disconnected unexpectedly.');

    if (this.isManualDisconnect) {
      console.log('User manually disconnected; skipping exponential reconnect.');
      return;
    }

    if (this.isReconnecting) {
      return;
    }

    this.isReconnecting = true;
    if (this.onStatusChangeCallback) {
      this.onStatusChangeCallback('reconnecting', 'BLE Signal Lost. Attempting Reconnection...');
    }

    // Clean up characteristic listeners while retaining device reference for reconnection
    if (this.characteristic) {
      try {
        this.characteristic.removeEventListener('characteristicvaluechanged', this.handleCharacteristicValueChanged);
      } catch (e) {
        // ignore
      }
      this.characteristic = null;
    }
    this.server = null;

    // Exponential Backoff Delays: 1s, 2s, 4s, 8s, up to 16s
    const delays = [1000, 2000, 4000, 8000, 16000];

    for (let i = 0; i < delays.length; i++) {
      const delay = delays[i];
      console.log(`Exponential Backoff Retry (${i + 1}/${delays.length}): Waiting ${delay}ms before reconnecting...`);
      await new Promise((resolve) => setTimeout(resolve, delay));

      if (this.isManualDisconnect) {
        console.log('Manual disconnect requested during retry backoff loop. Aborting.');
        this.isReconnecting = false;
        return;
      }

      try {
        if (!this.device || !this.device.gatt) {
          throw new Error('GATT Device reference unavailable for reconnection.');
        }

        console.log(`Attempting GATT server reconnect (${i + 1}/${delays.length})...`);
        const server = await this.device.gatt.connect();
        this.server = server;

        const service = await server.getPrimaryService(GENESIS_SERVICE_UUID);
        const characteristic = await service.getCharacteristic(GENESIS_CHARACTERISTIC_UUID);
        this.characteristic = characteristic;

        await characteristic.startNotifications();
        characteristic.addEventListener('characteristicvaluechanged', this.handleCharacteristicValueChanged);

        console.log('Successfully reconnected to GenesisMini BLE stream!');
        this.isReconnecting = false;
        if (this.onStatusChangeCallback) {
          this.onStatusChangeCallback('connected');
        }
        return; // Reconnection successful
      } catch (err) {
        console.warn(`GATT Reconnection attempt ${i + 1} failed:`, err);
      }
    }

    // All retry attempts failed -> transition to disconnected status with Manual Reconnect trigger
    console.error('All 5 exponential backoff GATT reconnection attempts failed.');
    this.isReconnecting = false;
    this.cleanup();
    if (this.onStatusChangeCallback) {
      this.onStatusChangeCallback('disconnected', 'BLE Reconnection failed after 5 retries.');
    }
  };

  private cleanup() {
    if (this.characteristic) {
      try {
        this.characteristic.removeEventListener('characteristicvaluechanged', this.handleCharacteristicValueChanged);
        this.characteristic.stopNotifications().catch(() => {});
      } catch (e) {
        // ignore
      }
      this.characteristic = null;
    }

    if (this.device) {
      this.device.removeEventListener('gattserverdisconnected', this.handleDisconnection);
    }

    if (this.server && this.server.connected) {
      try {
        this.server.disconnect();
      } catch (e) {
        // ignore
      }
    }

    this.server = null;
    this.device = null;
  }

  public getCharacteristic(): BluetoothRemoteGATTCharacteristic | null {
    return this.characteristic;
  }

  // Active BLE Push: Send "BPM,SpO2" payload to GenesisMini board
  public async pushDataToBoard(bpm: number, spo2: number): Promise<void> {
    try {
      if (this.characteristic && this.isConnected()) {
        const safeBpm = isNaN(bpm) || bpm < 0 ? 0 : Math.round(bpm);
        const safeSpo2 = isNaN(spo2) || spo2 < 0 ? 0 : Math.round(spo2);
        const payload = `${safeBpm},${safeSpo2}`;
        const encodedData = new TextEncoder().encode(payload);

        if (typeof this.characteristic.writeValue === 'function') {
          await this.characteristic.writeValue(encodedData);
        } else if (typeof (this.characteristic as any).writeValueWithoutResponse === 'function') {
          await (this.characteristic as any).writeValueWithoutResponse(encodedData);
        } else if (typeof (this.characteristic as any).writeValueWithResponse === 'function') {
          await (this.characteristic as any).writeValueWithResponse(encodedData);
        }
      }
    } catch (err) {
      // Silently handle dropped packets or connection disruptions
      console.debug('BLE writeValue payload skipped or dropped silently:', err);
    }
  }

  // Alias for backwards compatibility
  public async sendMetricsToBoard(bpm: number, spo2: number): Promise<void> {
    return this.pushDataToBoard(bpm, spo2);
  }

  public isConnected(): boolean {
    return !!(this.server && this.server.connected);
  }
}

export const bleManager = new BleManager();
