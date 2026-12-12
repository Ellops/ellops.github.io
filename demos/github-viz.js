/**
 * Embedded-to-Cloud Architecture Explorer & Live RP2040 BitDogLab Matrix Visualizer
 * Grounded in Ewerton Vasconcelos Lopes' verified GitHub repositories (https://github.com/Ellops)
 *
 * Exports: window.PortfolioDemos.mountGithubViz(container)
 */
(function () {
  'use strict';

  window.PortfolioDemos = window.PortfolioDemos || {};

  /* =========================================================================
   * 1. VERIFIED REPOSITORY & ARCHITECTURE DATA (from github.com/Ellops)
   * ========================================================================= */

  const ARCH_LAYERS = [
    {
      id: 'cloud',
      code: 'L4',
      name: 'Cloud, Control & SDKs',
      shortTag: 'Rust · Loco.rs · Tokio · Python asyncio · Docker · Solidity',
      signal: 'TGW1/TGW2 Binary · HMAC/OTA · MQTT · HTTP/JWT',
      summary:
        'Async Rust telemetry & control backends, typed Python asyncio SDKs, containerized time-series observability pipelines, campus-scale IoT cloud infrastructure, and Web3 energy metering.',
      repos: [
        {
          name: 'telemetry-gateway',
          url: 'https://github.com/Ellops/telemetry-gateway',
          role: 'Async Rust Binary IoT Backend',
          langs: ['Rust', 'Loco.rs', 'SQLite'],
          files: [
            'src/data/protocol.rs',
            'src/initializers/tcp_gateway.rs',
            'src/workers/alert_evaluator.rs'
          ],
          detail:
            'Loco.rs 1.4 + Axum 0.8 + SeaORM 2.0 backend with Tokio FrameCodec (:9000) decoding TGW1 v1 & TGW2 TLV frames, HMAC-SHA256 downlink dispatch, OTA codecs, JWT REST API (:5150), and AlertEvaluator worker.'
        },
        {
          name: 'tgw-control-ota',
          url: 'https://github.com/Ellops/tgw-control-ota',
          role: 'Tokio Rules Hub & OTA Rollout',
          langs: ['Rust', 'Tokio', 'MQTT'],
          files: ['crates/tgw-hub/src/lib.rs', 'crates/tgw-ota-cli/src/main.rs'],
          detail:
            'Async Tokio node registry, deterministic automation RulesEngine, chunked Ed25519 OTA rollout orchestrator, Home Assistant MQTT Discovery JSON generator, and live TCP attack/rollback CLI simulator.'
        },
        {
          name: 'tgw-py-sdk',
          url: 'https://github.com/Ellops/tgw-py-sdk',
          role: 'Typed Python Asyncio SDK & CLI',
          langs: ['Python', 'asyncio', 'mypy'],
          files: ['src/tgw_sdk/async_client.py', 'src/tgw_sdk/cli.py'],
          detail:
            'Zero-mandatory-dep Python 3.11+ mypy --strict SDK with multiplexed AsyncTgwClient (concurrent ACK futures + downlink handler), loopback AsyncTgwServer, and inspect/simulate/keygen/sign-ota CLI.'
        },
        {
          name: 'iotcurrent',
          url: 'https://github.com/Ellops/iotcurrent',
          role: 'Docker IIoT Backend',
          langs: ['Docker', 'YAML', 'C'],
          files: ['Backend/docker-compose.yml'],
          detail:
            '4-service Docker Compose stack: eclipse-mosquitto:2.0 ingests batched MQTT JSON, telegraf:1.28 parses arrays into influxdb:2.7 (energy_monitor bucket), visualized in grafana:latest.'
        },
        {
          name: 'SAIOT Platform (UFRN)',
          url: 'https://dev.saiot2.ect.ufrn.br/login',
          secondaryUrl: 'https://github.com/Ellops/Esp32Construction',
          role: 'Full-Stack IoT Ecosystem',
          langs: ['Node.js', 'React', 'MySQL', 'Redis'],
          files: ['Omain/saiotjson.c', 'components/SaiotMqtt/saiotmqtt.c'],
          detail:
            'UFRN cloud IoT platform pairing Node.js, React, MySQL, Redis, MQTT & WebSockets with the reusable Esp32Construction firmware SDK.'
        },
        {
          name: 'solargrid-p2p',
          url: 'https://github.com/Ellops/solargrid-p2p',
          role: 'Web3 P2P Energy Protocol',
          langs: ['Solidity', 'JavaScript', 'Python'],
          files: ['contracts/SolarStaking.sol', 'contracts/SolarDAO.sol', 'hardhat.config.js', 'scripts/edge_node.py'],
          detail:
            'Ethereum Sepolia contracts (Solidity ^0.8.20): SolarStaking with OpenZeppelin ReentrancyGuard & Chainlink ETH/USD AggregatorV3Interface oracle, plus SolarDAO on-chain voting.'
        }
      ]
    },
    {
      id: 'ai',
      code: 'L3',
      name: 'AI, Vision & Signal Analytics',
      shortTag: 'Welford Z-Score · EWMA · Hypothesis · OpenCV · Keras DNN',
      signal: 'Online DSP / Fuzzing / MJPEG / HTTP',
      summary:
        'Zero-heap C++20 DSP & Welford anomaly filtering, online Python Welford/EWMA analytics with Hypothesis property fuzzing, edge-to-fog computer vision, and thermal ML control.',
      repos: [
        {
          name: 'tgw-rt-engine',
          url: 'https://github.com/Ellops/tgw-rt-engine',
          role: 'Zero-Heap C++20 DSP & Anomaly Filter',
          langs: ['C++20', 'DSP', 'Welford'],
          files: [
            'include/tgw/dsp_filter.hpp',
            'include/tgw/rt_pipeline.hpp',
            'apps/tgw_bench.cpp'
          ],
          detail:
            'Deterministic EMA smoothing, O(1) 16-sample sliding RMS vibration magnitude, and pre-update online Welford Z-score anomaly detection sustaining 3.40M frames/s in a 2-stage lock-free pipeline.'
        },
        {
          name: 'tgw-py-sdk',
          url: 'https://github.com/Ellops/tgw-py-sdk',
          role: 'Welford/EWMA Analytics & Fuzzer',
          langs: ['Python', 'Hypothesis', 'mypy'],
          files: ['src/tgw_sdk/analytics.py', 'tests/test_hypothesis_fuzz.py'],
          detail:
            'Zero-dependency Welford streaming mean/variance/std, EWMA, and per-device channel z-score AnomalyDetector paired with Hypothesis property-based round-trip, bit-flip, and framing fuzz tests.'
        },
        {
          name: 'VisualAttendanceTracker',
          url: 'https://github.com/Ellops/VisualAttendanceTracker',
          role: 'Real-Time Face Recognition',
          langs: ['Python', 'C'],
          files: ['PythonClient/visionClient.py', 'PythonClient/historic.csv'],
          detail:
            'Consumes 30+ FPS MJPEG stream via OpenCV, applies YUV Luma cv2.equalizeHist(), runs HOG face_locations + 128-D face_encodings (small model) with np.argmin distance logging.'
        },
        {
          name: 'iotoven',
          url: 'https://github.com/Ellops/iotoven',
          role: 'Thermal Modeling & ML Control',
          langs: ['Python', 'C'],
          files: ['interface/modelv2.py', 'tests/Code/DNN.py', 'tests/Code/modelbase/', 'interface/graph.py'],
          detail:
            '5th-order polynomial step-response identification extracting tau_dead & tau_planta for Ziegler-Nichols / Cohen-Coon PID tuning, alongside a saved Keras DNN + scaler.pkl and Tkinter live GUI.'
        },
        {
          name: 'SafePredict',
          url: 'https://github.com/Ellops/SafePredict',
          role: 'RP2040 Predictive Monitoring',
          langs: ['C', 'CMake'],
          files: ['SafePredict.c', 'config/main_config.h'],
          detail:
            'Fuses motor temperature, humidity, ADC current, and MPU6050 vibration via 10-sample moving-average filters (DHT_WINDOW_SIZE=10, CURRENT_WINDOW_SIZE=10) with ThingSpeak cloud telemetry.'
        }
      ]
    },
    {
      id: 'connectivity',
      code: 'L2',
      name: 'Edge Connectivity & Security',
      shortTag: 'TGW1/TGW2 · HMAC-SHA256 · Ed25519 · Kernel Bridge · SPIFFS',
      signal: 'TCP/IP · LwIP · embassy-net · mbedTLS',
      summary:
        'Zero-alloc binary wire framing, HMAC-SHA256 anti-replay command guards, Ed25519 OTA signing, kernel-to-cloud bridges, store-and-forward flash buffering, and embedded TLS 1.2.',
      repos: [
        {
          name: 'tgw-control-ota',
          url: 'https://github.com/Ellops/tgw-control-ota',
          role: 'TGW2 Wire & HMAC-SHA256 Guard',
          langs: ['Rust', 'no_std', 'Crypto'],
          files: ['crates/tgw2-proto/src/lib.rs', 'crates/tgw2-proto/src/crypto.rs'],
          detail:
            'Pure-Rust #![no_std] forbid(unsafe_code) FIPS 180-4 SHA-256, RFC 2104 HMAC-SHA256, monotonic anti-replay CommandGuard, TlvList, OtaOffer/Chunk/Status codecs, and StreamFramer.'
        },
        {
          name: 'tgw-py-sdk',
          url: 'https://github.com/Ellops/tgw-py-sdk',
          role: 'Python Wire Parity & Crypto Guard',
          langs: ['Python', 'CRC-16', 'Ed25519'],
          files: ['src/tgw_sdk/wire.py', 'src/tgw_sdk/security.py', 'src/tgw_sdk/crc16.py'],
          detail:
            'Byte-for-byte parity across all 9 TGW1/TGW2 frame types, resync StreamFramer, constant-time HMAC-SHA256 CommandGuard, and Ed25519 TGW-OTA-V1 manifest signing/verification.'
        },
        {
          name: 'tgw-chardev',
          url: 'https://github.com/Ellops/tgw-chardev',
          role: 'Rust Kernel-to-Cloud TCP Bridge',
          langs: ['Rust', 'TGW1', 'TCP'],
          files: ['userspace/rust/tgw-bridge/src/main.rs', 'userspace/rust/tgw-bridge/src/lib.rs'],
          detail:
            'Bridges 40-byte fixed-point /dev/tgw_ring kernel ABI records into 41-byte TGW1 CRC-16 TCP frames for telemetry-gateway:9000, with --mock mode for cross-platform host testing.'
        },
        {
          name: 'telemetry-node-esp32',
          url: 'https://github.com/Ellops/telemetry-node-esp32',
          role: 'Zero-Alloc TGW1/TGW2 & Embassy TCP',
          langs: ['Rust', 'no_std'],
          files: ['crates/tgw1-wire/src/lib.rs', 'crates/node-sim/src/main.rs'],
          detail:
            'Zero-dependency #![no_std] TGW1/TGW2 codec (v2 TLV channels, HMAC-SHA256 downlink, OTA frames) + StreamFramer<N> with compile-time CRC-16 table, embassy-net TcpSocket & host node-sim.'
        },
        {
          name: 'iotcurrent',
          url: 'https://github.com/Ellops/iotcurrent',
          role: 'Store-and-Forward Telemetry',
          langs: ['C'],
          files: [
            'Firmware/components/data_store/data_store.c',
            'Firmware/components/mqtt_drain/mqtt_telemetry.c',
            'Firmware/components/network_manager/network_manager.c'
          ],
          detail:
            'Persists binary measurement_record_t FIFO in /spiffs/offline_records.bin; drains MAX_BATCH_RECORDS=5 via zero-heap stack snprintf JSON with atomic rollback on failure, plus mDNS keep-alive & HTTP /update OTA.'
        },
        {
          name: 'Esp32Construction',
          url: 'https://github.com/Ellops/Esp32Construction',
          role: 'SoftAP Provisioning & JSON/SPIFFS',
          langs: ['C'],
          files: ['Omain/saiotprovision.c', 'Omain/saiotjson.c', 'Omain/Library/saiotspiffs.c'],
          detail:
            'wifi_prov_scheme_softap provisioning with MAC-derived PROV_XXXXXX SSID, custom-data endpoint, 10-failure auto-reset, cJSON schema builders, and SPIFFS persistence.'
        },
        {
          name: 'SafePredict',
          url: 'https://github.com/Ellops/SafePredict',
          role: 'Pico W LwIP + mbedTLS',
          langs: ['C'],
          files: ['config/lwipopts.h', 'config/mbedtls_config.h'],
          detail:
            'Tuned LwIP stack (TCP_WND=16384, LWIP_ALTCP_TLS_MBEDTLS) paired with TLS 1.2 mbedTLS (ECDHE-ECDSA, Curve25519, AES-GCM/CBC) for encrypted HTTPS telemetry.'
        },
        {
          name: 'VisualAttendanceTracker',
          url: 'https://github.com/Ellops/VisualAttendanceTracker',
          role: 'HTTP MJPEG Streamer',
          langs: ['C'],
          files: ['espServer/main/webcamera.c'],
          detail:
            'ESP32-CAM SoftAP + esp_http_server serving multipart/x-mixed-replace JPEG frames over chunked HTTP with per-frame FPS instrumentation.'
        }
      ]
    },
    {
      id: 'rtos',
      code: 'L1',
      name: 'RTOS, Real-Time & OTA Firmware',
      shortTag: 'Embassy no_std · Ed25519 A/B OTA · C++20 SPSC · FreeRTOS PID',
      signal: 'Embassy Async · Lock-Free Atomics · vTaskDelayUntil',
      summary:
        'Bare-metal #![no_std] Embedded Rust, Ed25519 A/B flash OTA with anti-rollback, lock-free C++20 SPSC pipelines, and deterministic FreeRTOS C firmware across ESP32-C3, ESP32, ESP8266, and RP2040.',
      repos: [
        {
          name: 'tgw-control-ota',
          url: 'https://github.com/Ellops/tgw-control-ota',
          role: '#![no_std] Ed25519 A/B Flash OTA',
          langs: ['Rust', 'no_std', 'Ed25519'],
          files: ['crates/tgw-ota-core/src/lib.rs'],
          detail:
            'forbid(unsafe_code) #![no_std] OTA engine with ed25519-dalek strict verification, hardware revision & monotonic anti-rollback guard, FlashStorage A/B swap, and automatic watchdog rollback.'
        },
        {
          name: 'tgw-rt-engine',
          url: 'https://github.com/Ellops/tgw-rt-engine',
          role: 'Lock-Free SPSC & consteval TGW1',
          langs: ['C++20', 'Atomics', 'CMake'],
          files: [
            'include/tgw/spsc_ring.hpp',
            'include/tgw/wire_codec.hpp',
            'include/tgw/crc16.hpp'
          ],
          detail:
            '64B cache-line-aligned SpscRing (160M msg/s) + zero-alloc std::span/std::bit_cast TGW1 codec with consteval CRC-16 table, verified under GCC/Clang ASan/UBSan/TSan and MSVC CI.'
        },
        {
          name: 'telemetry-node-esp32',
          url: 'https://github.com/Ellops/telemetry-node-esp32',
          role: 'ESP32-C3 #![no_std] Embassy Node',
          langs: ['Rust', 'esp-hal'],
          files: ['firmware/src/bin/main.rs', 'firmware/src/config.rs', 'firmware/src/sensors.rs'],
          detail:
            'Bare-metal RISC-V ESP32-C3 node running esp-hal + esp-rtos (Embassy) + esp-radio Wi-Fi STA + GPIO8 ACK LED indicator, streaming 41B TGW1 frames with Wokwi simulation support.'
        },
        {
          name: 'iotoven',
          url: 'https://github.com/Ellops/iotoven',
          role: 'Real-Time SMD Reflow Firmware',
          langs: ['C', 'CMake'],
          files: ['main/iot_oven_main.c', 'main/dpid.c', 'main/comms.c'],
          detail:
            'Dual FreeRTOS tasks (temp_task & pid_task @ 250ms deterministic period), filtered discrete PID (N_filter=100), and live vTaskSuspend/vTaskResume switching between local and fog control.'
        },
        {
          name: 'iotcurrent',
          url: 'https://github.com/Ellops/iotcurrent',
          role: 'Low-Power AC Current Monitor',
          langs: ['C', 'Makefile'],
          files: [
            'Firmware/main/main_current.c',
            'Firmware/components/sct013/sct013.c',
            'Firmware/components/ota_update/ota_update.c'
          ],
          detail:
            'Event-driven DEADBAND_THRESHOLD_AMPS=0.5A + 300s Heartbeat logging with WIFI_PS_MODEM light sleep (~1.5 mA avg, 23–28 days on 1000 mAh cell) and SCT-013 RMS sampling.'
        },
        {
          name: 'Esp32Construction',
          url: 'https://github.com/Ellops/Esp32Construction',
          role: 'Modular SAIOT Device SDK',
          langs: ['C', 'CMake'],
          files: ['Omain/main_device.c', 'components/Saiot/saiot.c', 'components/SaiotStruct/saiotstruct.c', 'components/SaiotUtils/include/uuidgen.h'],
          detail:
            'Reusable ESP-IDF component library exposing sensor_init(), device_init(), UUID generation, and callback-driven sensor telemetry loops.'
        },
        {
          name: 'iotweatherstation',
          url: 'https://github.com/Ellops/iotweatherstation',
          role: 'ESP8266 Weather Telemetry Node',
          langs: ['C', 'Makefile'],
          files: ['main/iot_wheater_station.c', 'main/dht11.c', 'main/mqttmod.c', 'main/uv.c'],
          detail:
            'Microsecond bit-banged DHT11 protocol (ets_delay_us 40-bit capture + checksum), UV index sensing, fixed-point makefloat() formatting, and MQTT publishing.'
        }
      ]
    },
    {
      id: 'silicon',
      code: 'L0',
      name: 'Silicon, Kernel & PIO Drivers',
      shortTag: 'Linux kfifo · RP2040 PIO · WS2812B · ST7735S · VSPI',
      signal: 'ioctl / sysfs · PIO ASM · SPI DMA · I2C 1MHz',
      summary:
        'Linux kernel character drivers with fixed-point UAPI ABIs and bare-metal peripheral bring-up: RP2040 PIO state machines, SPI TFT + JPEG/PNG decoders, I2C PMIC control, and DMA thermocouple buses.',
      repos: [
        {
          name: 'tgw-chardev',
          url: 'https://github.com/Ellops/tgw-chardev',
          role: 'Linux 6.x Character Driver (/dev/tgw_ring)',
          langs: ['Kernel C', 'POSIX C11', 'QEMU'],
          files: [
            'kernel/tgw_ring.c',
            'include/uapi/tgw_ring.h',
            'userspace/c/tgw_ctl.c',
            'scripts/qemu-smoke-test.sh'
          ],
          detail:
            'Out-of-tree Linux 6.2–6.16+ driver with zero kernel FPU (40B fixed-point ABI), spin_lock_irqsave + kfifo, wait_event_interruptible + poll(), ioctl/sysfs, and automated QEMU insmod->selftest->rmmod CI.'
        },
        {
          name: 'BitDog_C',
          url: 'https://github.com/Ellops/BitDog_C',
          role: 'RP2040 BitDogLab Hardware Libs',
          langs: ['C', 'CMake'],
          files: ['libs/pico-matrix/matrix.c', 'libs/pico-matrix/matrix.h', 'libs/pico-matrix/matrix.pio.h', 'libs/pico-ssd1306/'],
          detail:
            'Custom 5×5 WS2812B driver on GPIO 7 using 4-instruction 800 kHz PIO state machine (pio_sm_put_blocking), serpentine coordinate mapping, URGB_U32() packing, plus SSD1306 OLED library.'
        },
        {
          name: 'ESP_GAMING',
          url: 'https://github.com/Ellops/ESP_GAMING',
          role: 'TFT Graphics & PMIC Drivers',
          langs: ['C', 'CMake'],
          files: ['components/st7735s/st7735s.c', 'components/st7735s/axp192.c', 'components/st7735s/decode_jpeg.c', 'components/st7735s/decode_png.c', 'main/Game.c'],
          detail:
            'ST7735S SPI display stack with RGB565 JPEG/PNG decoding and FONTX rendering, paired with 1 MHz I2C AXP192 PMIC driver (0x34) managing LDO rails, charge control, and coulomb counter.'
        },
        {
          name: 'SafePredict',
          url: 'https://github.com/Ellops/SafePredict',
          role: 'RP2040 PIO + DMA Sensor Bus',
          langs: ['C', 'CMake'],
          files: ['libs/dht/dht.pio', 'libs/dht/dht.c', 'SafePredict.c'],
          detail:
            '1 MHz PIO + DMA channel DHT capture, I2C1 SSD1306 128×32 OLED @ 0x3C, RP2040 ADC2 current sensing (GPIO 28), MPU6050 IMU, HC-SR04 ultrasonic, and 400 Hz PWM buzzer.'
        },
        {
          name: 'iotoven',
          url: 'https://github.com/Ellops/iotoven',
          role: 'ESP32 VSPI DMA & 13-bit PWM',
          langs: ['C'],
          files: ['main/hal.c', 'main/definitions.h'],
          detail:
            'VSPI_HOST @ 2 MHz with DMA channel 2 for 16-bit thermocouple reads (0.25 °C/LSB + open-probe bit check) and 13-bit 500 Hz LEDC high-speed PWM actuator on GPIO 21.'
        }
      ]
    }
  ];

  /* Exact source byte counts across 15 engineering repositories */
  const CODEBASE_DATASETS = {
    core: {
      label: 'Core Authored Code',
      subtitle: 'Authored source across 15 engineering repos (excl. vendored Doxygen docs)',
      totalBytes: 1220670,
      items: [
        {
          key: 'Rust',
          label: 'Rust (Embedded, Kernel Bridge, OTA & Gateway)',
          bytes: 456837,
          repos: 4,
          repoList: 'telemetry-gateway · tgw-control-ota · telemetry-node-esp32 · tgw-chardev',
          colorDark: '#fb923c',
          colorLight: '#ea580c'
        },
        {
          key: 'C',
          label: 'C (Firmware, Linux Kernel & Drivers)',
          bytes: 445470,
          repos: 9,
          repoList: 'ESP_GAMING · SafePredict · Esp32Construction · BitDog_C · iotcurrent · iotweatherstation · iotoven · VisualAttendanceTracker · tgw-chardev',
          colorDark: '#2dd4bf',
          colorLight: '#0f766e'
        },
        {
          key: 'Python',
          label: 'Python (Asyncio SDK, Fuzzing, AI & Vision)',
          bytes: 183214,
          repos: 6,
          repoList: 'tgw-py-sdk · iotoven · VisualAttendanceTracker · iotcurrent · Esp32Construction · solargrid-p2p',
          colorDark: '#f59e0b',
          colorLight: '#d97706'
        },
        {
          key: 'C++20',
          label: 'C++20 (Lock-Free RT Engine & DSP)',
          bytes: 77056,
          repos: 1,
          repoList: 'tgw-rt-engine',
          colorDark: '#60a5fa',
          colorLight: '#2563eb'
        },
        {
          key: 'Build',
          label: 'CMake & Makefile (IDF / Pico / Kernel)',
          bytes: 47150,
          repos: 10,
          repoList: 'tgw-rt-engine · tgw-chardev · iotweatherstation · SafePredict · BitDog_C · Esp32Construction · iotcurrent · ESP_GAMING · VisualAttendanceTracker · iotoven',
          colorDark: '#38bdf8',
          colorLight: '#0284c7'
        },
        {
          key: 'Other',
          label: 'PureBasic & Solidity (Utilities & Web3)',
          bytes: 10943,
          repos: 2,
          repoList: 'iotoven (8,415 B PureBasic) · solargrid-p2p (2,254 B .sol + 274 B hardhat.config.js)',
          colorDark: '#a78bfa',
          colorLight: '#7c3aed'
        }
      ]
    },
    raw: {
      label: 'All Raw GitHub Bytes',
      subtitle: 'Total source bytes across 15 repos (incl. vendored Doxygen docs)',
      totalBytes: 1775372,
      items: [
        {
          key: 'Rust',
          label: 'Rust (Embedded, Bridge, OTA & Gateway)',
          bytes: 456837,
          repos: 4,
          repoList: 'telemetry-gateway · tgw-control-ota · telemetry-node-esp32 · tgw-chardev',
          colorDark: '#fb923c',
          colorLight: '#ea580c'
        },
        {
          key: 'C',
          label: 'C (Firmware, Linux Kernel & Drivers)',
          bytes: 445470,
          repos: 9,
          repoList: '9 embedded & Linux kernel repositories',
          colorDark: '#2dd4bf',
          colorLight: '#0f766e'
        },
        {
          key: 'HTML',
          label: 'HTML (Vendored Doxygen Docs)',
          bytes: 401040,
          repos: 2,
          repoList: 'SafePredict & BitDog_C (libs/pico-ssd1306/docs/)',
          colorDark: '#fb7185',
          colorLight: '#e11d48'
        },
        {
          key: 'Python',
          label: 'Python (Asyncio SDK, Fuzzing, AI & Vision)',
          bytes: 183214,
          repos: 6,
          repoList: 'tgw-py-sdk · iotoven · VisualAttendanceTracker · iotcurrent · Esp32Construction · solargrid-p2p',
          colorDark: '#f59e0b',
          colorLight: '#d97706'
        },
        {
          key: 'JS',
          label: 'JavaScript (Docs + Hardhat)',
          bytes: 82178,
          repos: 3,
          repoList: 'SafePredict · BitDog_C · solargrid-p2p',
          colorDark: '#a78bfa',
          colorLight: '#7c3aed'
        },
        {
          key: 'C++20',
          label: 'C++20 (Lock-Free RT Engine & DSP)',
          bytes: 77056,
          repos: 1,
          repoList: 'tgw-rt-engine',
          colorDark: '#60a5fa',
          colorLight: '#2563eb'
        },
        {
          key: 'CSS',
          label: 'CSS (Vendored Doxygen Docs)',
          bytes: 71758,
          repos: 2,
          repoList: 'SafePredict & BitDog_C (libs/pico-ssd1306/docs/)',
          colorDark: '#818cf8',
          colorLight: '#4f46e5'
        },
        {
          key: 'Build',
          label: 'CMake & Makefile',
          bytes: 47150,
          repos: 10,
          repoList: 'CMake & Makefile across C++20, Kernel, ESP-IDF & Pico SDK repos',
          colorDark: '#38bdf8',
          colorLight: '#0284c7'
        },
        {
          key: 'Other',
          label: 'PureBasic & Solidity',
          bytes: 10669,
          repos: 2,
          repoList: 'iotoven (8,415 B PureBasic) · solargrid-p2p (2,254 B Solidity)',
          colorDark: '#34d399',
          colorLight: '#059669'
        }
      ]
    }
  };

  /* Real BitDog_C WS2812B color definitions from libs/pico-matrix/matrix.h */
  const LED_PALETTE = [
    {
      id: 'red',
      label: 'U32_RED',
      macro: 'U32_RED',
      r: 0x60,
      g: 0x00,
      b: 0x00,
      css: '#ef4444',
      glow: 'rgba(239, 68, 68, 0.72)'
    },
    {
      id: 'yellow',
      label: 'U32_YELLOW',
      macro: 'U32_YELLOW',
      r: 0x60,
      g: 0x60,
      b: 0x00,
      css: '#f59e0b',
      glow: 'rgba(245, 158, 11, 0.72)'
    },
    {
      id: 'green',
      label: 'U32_GREEN',
      macro: 'U32_GREEN',
      r: 0x00,
      g: 0x60,
      b: 0x00,
      css: '#22c55e',
      glow: 'rgba(34, 197, 94, 0.72)'
    },
    {
      id: 'teal',
      label: 'TEAL',
      macro: 'URGB_U32(0x00, 0x60, 0x58)',
      r: 0x00,
      g: 0x60,
      b: 0x58,
      css: '#2dd4bf',
      glow: 'rgba(45, 212, 191, 0.75)'
    },
    {
      id: 'blue',
      label: 'BLUE',
      macro: 'URGB_U32(0x00, 0x24, 0x60)',
      r: 0x00,
      g: 0x24,
      b: 0x60,
      css: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.72)'
    }
  ];

  const PALETTE_BY_ID = {};
  LED_PALETTE.forEach(function (c) {
    PALETTE_BY_ID[c.id] = c;
  });

  const MATRIX_PRESETS = {
    heart: {
      name: 'Heart',
      grid: [
        [null, 'red', null, 'red', null],
        ['red', 'red', 'red', 'red', 'red'],
        ['red', 'red', 'red', 'red', 'red'],
        [null, 'red', 'red', 'red', null],
        [null, null, 'red', null, null]
      ]
    },
    wave: {
      name: 'IoT Wave',
      grid: [
        ['teal', 'teal', 'teal', null, null],
        [null, null, null, 'teal', null],
        ['green', 'green', null, null, 'teal'],
        [null, null, 'green', null, 'teal'],
        ['yellow', null, 'green', null, 'teal']
      ]
    },
    alert: {
      name: 'Temp Alert',
      grid: [
        [null, null, 'red', null, null],
        [null, 'red', 'yellow', 'red', null],
        ['red', null, 'yellow', null, 'red'],
        ['red', null, null, null, 'red'],
        ['red', 'red', 'yellow', 'red', 'red']
      ]
    },
    clear: {
      name: 'Clear',
      grid: [
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null],
        [null, null, null, null, null]
      ]
    }
  };

  /* =========================================================================
   * 2. HELPERS
   * ========================================================================= */

  function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function getThemeToken(name, fallback) {
    var val = getComputedStyle(document.documentElement).getPropertyValue(name);
    return val ? val.trim() : fallback;
  }

  function formatKB(bytes) {
    if (bytes >= 1024 * 1024) {
      return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }
    if (bytes >= 1024) {
      return (bytes / 1024).toFixed(1) + ' KB';
    }
    return bytes + ' B';
  }

  /* Exact serpentine index formula from BitDog_C/libs/pico-matrix/matrix.c */
  function serpentinePos(x, y) {
    return y % 2 === 0 ? y * 5 + (4 - x) : y * 5 + x;
  }

  /* Exact GRB uint32_t macro from BitDog_C/libs/pico-matrix/matrix.h */
  function urgbU32(r, g, b) {
    return (((g & 0xff) << 16) | ((r & 0xff) << 8) | (b & 0xff)) >>> 0;
  }

  function hex32(n) {
    return '0x' + (n >>> 0).toString(16).toUpperCase().padStart(6, '0');
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* =========================================================================
   * 3. SCOPED STYLES (injected once with gv- prefix)
   * ========================================================================= */

  function injectStyles() {
    if (document.getElementById('gv-viz-styles')) return;

    var style = document.createElement('style');
    style.id = 'gv-viz-styles';
    style.textContent = [
      '.gv-root{font-family:var(--font-body,Inter,system-ui,sans-serif);color:var(--text-primary,#f1f5f9);display:flex;flex-direction:column;gap:18px;width:100%;}',
      '.gv-root *{box-sizing:border-box;}',

      /* Top summary bar */
      '.gv-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,0.15));border-radius:var(--radius-md,14px);}',
      '.gv-topbar-left{display:flex;flex-direction:column;gap:3px;min-width:0;}',
      '.gv-kicker{font-family:var(--font-mono,monospace);font-size:0.72rem;letter-spacing:0.08em;text-transform:uppercase;color:var(--accent,#2dd4bf);display:flex;align-items:center;gap:8px;}',
      '.gv-live-dot{width:7px;height:7px;border-radius:50%;background:var(--accent,#2dd4bf);box-shadow:0 0 8px var(--accent,#2dd4bf);flex-shrink:0;}',
      '.gv-heading{font-family:var(--font-display,Space Grotesk,sans-serif);font-size:1.12rem;font-weight:600;color:var(--text-primary,#f1f5f9);line-height:1.3;}',
      '.gv-kpis{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.gv-kpi{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));font-family:var(--font-mono,monospace);font-size:0.74rem;color:var(--text-secondary,#9fb0c4);}',
      '.gv-kpi strong{color:var(--text-primary,#f1f5f9);font-weight:600;}',
      '.gv-gh-link{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:var(--accent-soft,rgba(45,212,191,0.12));border:1px solid var(--accent-border,rgba(45,212,191,0.32));color:var(--accent,#2dd4bf);font-family:var(--font-mono,monospace);font-size:0.74rem;font-weight:500;text-decoration:none;transition:transform 0.16s ease,background 0.16s ease;}',
      '.gv-gh-link:hover{transform:translateY(-1px);background:var(--accent,#2dd4bf);color:var(--accent-contrast,#042f2e);}',

      /* Section cards */
      '.gv-card{background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,0.15));border-radius:var(--radius-md,14px);padding:18px;display:flex;flex-direction:column;gap:14px;min-width:0;}',
      '.gv-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--border,rgba(148,163,184,0.15));}',
      '.gv-card-title{font-family:var(--font-display,Space Grotesk,sans-serif);font-size:0.98rem;font-weight:600;color:var(--text-primary,#f1f5f9);display:flex;align-items:center;gap:8px;}',
      '.gv-card-sub{font-family:var(--font-mono,monospace);font-size:0.72rem;color:var(--text-muted,#6f8298);}',

      /* Stack Explorer Grid */
      '.gv-stack-grid{display:grid;grid-template-columns:minmax(270px,0.92fr) minmax(0,1.45fr);gap:16px;align-items:start;}',
      '.gv-layers{display:flex;flex-direction:column;gap:8px;position:relative;}',
      '.gv-layer-btn{position:relative;width:100%;text-align:left;padding:12px 14px;border-radius:11px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));cursor:pointer;display:flex;align-items:center;gap:12px;transition:border-color 0.18s ease,background 0.18s ease,transform 0.18s ease,box-shadow 0.18s ease;color:inherit;font-family:inherit;}',
      '.gv-layer-btn:hover{border-color:var(--accent-border,rgba(45,212,191,0.32));transform:translateX(3px);}',
      '.gv-layer-btn:focus-visible{outline:2px solid var(--accent,#2dd4bf);outline-offset:2px;}',
      '.gv-layer-btn.is-active{background:var(--accent-soft,rgba(45,212,191,0.12));border-color:var(--accent,#2dd4bf);box-shadow:0 0 0 1px var(--accent-border,rgba(45,212,191,0.32));}',
      '.gv-layer-code{font-family:var(--font-mono,monospace);font-size:0.72rem;font-weight:600;padding:4px 7px;border-radius:7px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,0.15));color:var(--text-secondary,#9fb0c4);flex-shrink:0;}',
      '.gv-layer-btn.is-active .gv-layer-code{background:var(--accent,#2dd4bf);border-color:var(--accent,#2dd4bf);color:var(--accent-contrast,#042f2e);}',
      '.gv-layer-meta{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;}',
      '.gv-layer-name{font-family:var(--font-display,Space Grotesk,sans-serif);font-size:0.9rem;font-weight:600;color:var(--text-primary,#f1f5f9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.gv-layer-tags{font-family:var(--font-mono,monospace);font-size:0.7rem;color:var(--text-muted,#6f8298);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.gv-layer-count{font-family:var(--font-mono,monospace);font-size:0.7rem;color:var(--text-muted,#6f8298);flex-shrink:0;}',
      '.gv-layer-btn.is-active .gv-layer-count{color:var(--accent,#2dd4bf);font-weight:600;}',
      '.gv-bus-hint{display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 10px;border-radius:8px;background:var(--bg-alt,#0d131b);border:1px dashed var(--border,rgba(148,163,184,0.15));font-family:var(--font-mono,monospace);font-size:0.7rem;color:var(--text-muted,#6f8298);}',
      '.gv-bus-hint span{color:var(--gold,#f59e0b);}',

      /* Evidence Panel */
      '.gv-evidence{display:flex;flex-direction:column;gap:12px;min-width:0;}',
      '.gv-ev-header{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:8px;padding:12px 14px;border-radius:11px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));}',
      '.gv-ev-title{font-family:var(--font-display,Space Grotesk,sans-serif);font-size:0.96rem;font-weight:600;color:var(--text-primary,#f1f5f9);}',
      '.gv-ev-signal{font-family:var(--font-mono,monospace);font-size:0.7rem;padding:3px 9px;border-radius:999px;background:var(--gold-soft,rgba(245,158,11,0.13));border:1px solid var(--gold-border,rgba(245,158,11,0.35));color:var(--gold,#f59e0b);white-space:nowrap;}',
      '.gv-ev-summary{font-size:0.84rem;line-height:1.5;color:var(--text-secondary,#9fb0c4);width:100%;margin-top:4px;}',
      '.gv-repo-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;}',
      '.gv-repo-card{padding:12px 13px;border-radius:11px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));display:flex;flex-direction:column;gap:8px;transition:border-color 0.16s ease;}',
      '.gv-repo-card:hover{border-color:var(--accent-border,rgba(45,212,191,0.32));}',
      '.gv-repo-top{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.gv-repo-link{font-family:var(--font-mono,monospace);font-size:0.82rem;font-weight:600;color:var(--accent,#2dd4bf);text-decoration:none;display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.gv-repo-link:hover{text-decoration:underline;}',
      '.gv-repo-role{font-size:0.7rem;color:var(--text-muted,#6f8298);white-space:nowrap;}',
      '.gv-repo-detail{font-size:0.79rem;line-height:1.48;color:var(--text-secondary,#9fb0c4);}',
      '.gv-file-chips{display:flex;flex-wrap:wrap;gap:5px;}',
      '.gv-file-chip{font-family:var(--font-mono,monospace);font-size:0.68rem;padding:2px 7px;border-radius:6px;background:var(--bg-surface,#121a24);border:1px solid var(--border,rgba(148,163,184,0.15));color:var(--text-primary,#f1f5f9);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.gv-lang-row{display:flex;flex-wrap:wrap;gap:5px;margin-top:auto;padding-top:2px;}',
      '.gv-lang-pill{font-family:var(--font-mono,monospace);font-size:0.66rem;padding:2px 7px;border-radius:999px;background:var(--accent-soft,rgba(45,212,191,0.12));color:var(--accent,#2dd4bf);}',

      /* Bottom 2-column Lab Grid */
      '.gv-bottom-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:stretch;}',

      /* Toggle pills */
      '.gv-seg{display:inline-flex;padding:3px;border-radius:999px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));gap:2px;}',
      '.gv-seg-btn{font-family:var(--font-mono,monospace);font-size:0.7rem;padding:4px 10px;border-radius:999px;border:none;background:transparent;color:var(--text-secondary,#9fb0c4);cursor:pointer;transition:background 0.16s ease,color 0.16s ease;}',
      '.gv-seg-btn.is-active{background:var(--accent,#2dd4bf);color:var(--accent-contrast,#042f2e);font-weight:600;}',
      '.gv-seg-btn:focus-visible{outline:2px solid var(--accent,#2dd4bf);outline-offset:1px;}',

      /* Panel A: Language Distribution */
      '.gv-lang-layout{display:grid;grid-template-columns:168px minmax(0,1fr);gap:16px;align-items:center;}',
      '.gv-donut-wrap{position:relative;width:168px;height:168px;margin:0 auto;}',
      '.gv-donut-canvas{width:100%;height:100%;display:block;cursor:pointer;}',
      '.gv-legend{display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.gv-legend-item{display:flex;flex-direction:column;gap:4px;padding:7px 9px;border-radius:9px;background:var(--bg-alt,#0d131b);border:1px solid transparent;cursor:pointer;transition:border-color 0.15s ease,background 0.15s ease;text-align:left;width:100%;color:inherit;font-family:inherit;}',
      '.gv-legend-item:hover,.gv-legend-item.is-active{border-color:var(--accent-border,rgba(45,212,191,0.32));}',
      '.gv-legend-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.78rem;}',
      '.gv-legend-name{display:inline-flex;align-items:center;gap:7px;font-weight:500;color:var(--text-primary,#f1f5f9);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.gv-swatch{width:9px;height:9px;border-radius:3px;flex-shrink:0;}',
      '.gv-legend-val{font-family:var(--font-mono,monospace);font-size:0.72rem;color:var(--text-secondary,#9fb0c4);white-space:nowrap;}',
      '.gv-bar-track{width:100%;height:5px;border-radius:999px;background:var(--bg-surface,#121a24);overflow:hidden;}',
      '.gv-bar-fill{height:100%;border-radius:999px;transition:width 0.3s ease;}',
      '.gv-lang-foot{padding:9px 11px;border-radius:9px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));font-family:var(--font-mono,monospace);font-size:0.7rem;line-height:1.45;color:var(--text-secondary,#9fb0c4);margin-top:auto;}',
      '.gv-lang-foot strong{color:var(--accent,#2dd4bf);}',

      /* Panel B: BitDog_C 5x5 WS2812B Matrix */
      '.gv-matrix-controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}',
      '.gv-preset-group{display:flex;flex-wrap:wrap;gap:6px;}',
      '.gv-pill-btn{font-family:var(--font-mono,monospace);font-size:0.71rem;padding:5px 10px;border-radius:8px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));color:var(--text-secondary,#9fb0c4);cursor:pointer;transition:all 0.15s ease;}',
      '.gv-pill-btn:hover{border-color:var(--accent-border,rgba(45,212,191,0.32));color:var(--text-primary,#f1f5f9);}',
      '.gv-pill-btn.is-active{background:var(--accent-soft,rgba(45,212,191,0.12));border-color:var(--accent,#2dd4bf);color:var(--accent,#2dd4bf);font-weight:600;}',
      '.gv-pill-btn:focus-visible{outline:2px solid var(--accent,#2dd4bf);outline-offset:1px;}',

      '.gv-matrix-body{display:grid;grid-template-columns:minmax(185px,218px) minmax(0,1fr);gap:14px;align-items:start;}',
      '.gv-pcb-col{display:flex;flex-direction:column;gap:10px;align-items:center;}',
      '.gv-pcb{width:100%;max-width:218px;padding:12px;border-radius:14px;background:var(--bg-alt,#0d131b);border:1px solid var(--border-strong,rgba(148,163,184,0.28));box-shadow:inset 0 0 0 1px rgba(45,212,191,0.06);display:flex;flex-direction:column;gap:8px;user-select:none;-webkit-user-select:none;}',
      '.gv-pcb-label{display:flex;align-items:center;justify-content:space-between;font-family:var(--font-mono,monospace);font-size:0.64rem;color:var(--text-muted,#6f8298);letter-spacing:0.04em;}',
      '.gv-pcb-label span.gv-pio-tag{color:var(--accent,#2dd4bf);}',
      '.gv-led-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;aspect-ratio:1/1;width:100%;}',
      '.gv-led{position:relative;border-radius:8px;border:1px solid var(--border-strong,rgba(148,163,184,0.28));background:var(--bg-surface,#121a24);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:transform 0.1s ease,border-color 0.14s ease,box-shadow 0.16s ease;}',
      '.gv-led:hover{transform:scale(1.06);border-color:var(--accent,#2dd4bf);}',
      '.gv-led:active{transform:scale(0.95);}',
      '.gv-led:focus-visible{outline:2px solid var(--accent,#2dd4bf);outline-offset:1px;}',
      '.gv-led-die{width:54%;height:54%;border-radius:50%;background:var(--border,rgba(148,163,184,0.22));transition:background 0.12s ease,box-shadow 0.14s ease;}',
      '.gv-led-idx{position:absolute;bottom:1px;right:3px;font-family:var(--font-mono,monospace);font-size:0.52rem;color:var(--text-muted,#6f8298);opacity:0.65;pointer-events:none;line-height:1;}',
      '.gv-led.is-lit .gv-led-idx{color:#ffffff;opacity:0.85;text-shadow:0 1px 2px rgba(0,0,0,0.7);}',

      /* Color Swatches */
      '.gv-palette{display:flex;align-items:center;justify-content:center;gap:7px;flex-wrap:wrap;}',
      '.gv-color-btn{width:24px;height:24px;border-radius:999px;border:2px solid transparent;cursor:pointer;position:relative;transition:transform 0.14s ease,border-color 0.14s ease;padding:0;}',
      '.gv-color-btn:hover{transform:scale(1.12);}',
      '.gv-color-btn.is-active{border-color:var(--text-primary,#f1f5f9);transform:scale(1.14);}',
      '.gv-color-btn:focus-visible{outline:2px solid var(--accent,#2dd4bf);outline-offset:2px;}',

      /* Telemetry & Code Output */
      '.gv-code-col{display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.gv-code-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}',
      '.gv-copy-btn{font-family:var(--font-mono,monospace);font-size:0.69rem;padding:4px 9px;border-radius:7px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));color:var(--text-secondary,#9fb0c4);cursor:pointer;transition:all 0.15s ease;}',
      '.gv-copy-btn:hover{border-color:var(--accent,#2dd4bf);color:var(--accent,#2dd4bf);}',
      '.gv-code-box{margin:0;padding:11px 12px;border-radius:10px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));font-family:var(--font-mono,monospace);font-size:0.71rem;line-height:1.5;color:var(--text-primary,#f1f5f9);max-height:192px;overflow:auto;white-space:pre;tab-size:2;}',
      '.gv-telemetry-strip{display:flex;flex-wrap:wrap;gap:6px 12px;font-family:var(--font-mono,monospace);font-size:0.69rem;color:var(--text-muted,#6f8298);padding:7px 10px;border-radius:8px;background:var(--bg-alt,#0d131b);border:1px solid var(--border,rgba(148,163,184,0.15));}',
      '.gv-telemetry-strip strong{color:var(--text-primary,#f1f5f9);}',
      '.gv-pio-pulse{transition:color 0.2s ease;}',
      '.gv-pio-pulse.is-tx{color:var(--gold,#f59e0b) !important;}',

      /* Responsive breakpoints down to 360px */
      '@media (max-width: 900px){',
      '  .gv-stack-grid{grid-template-columns:1fr;}',
      '  .gv-bottom-grid{grid-template-columns:1fr;}',
      '}',
      '@media (max-width: 560px){',
      '  .gv-card{padding:14px;}',
      '  .gv-topbar{padding:12px 14px;}',
      '  .gv-lang-layout{grid-template-columns:1fr;}',
      '  .gv-matrix-body{grid-template-columns:1fr;}',
      '  .gv-repo-list{grid-template-columns:1fr;}',
      '}'
    ].join('\n');

    document.head.appendChild(style);
  }

  /* =========================================================================
   * 4. MOUNT FUNCTION
   * ========================================================================= */

  function mountGithubViz(container) {
    if (!container) return function () {};

    if (typeof container._gvCleanup === 'function') {
      container._gvCleanup();
    }

    injectStyles();

    /* State */
    var activeLayerId = 'silicon';
    var datasetMode = 'core';
    var activeLangIndex = 0;
    var activeBrushId = 'teal';
    var activePresetId = 'heart';
    var codeViewMode = 'api'; /* 'api' | 'buffer' */
    var isPainting = false;
    var paintTargetColor = null;
    var lastTouched = { x: 2, y: 1, pos: serpentinePos(2, 1) };
    var pioTimer = null;

    var grid = cloneGrid(MATRIX_PRESETS.heart.grid);

    function cloneGrid(src) {
      return src.map(function (row) {
        return row.slice();
      });
    }

    /* Root scaffold */
    container.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'gv-root';
    container.appendChild(root);

    /* ---------- Top Summary Strip ---------- */
    var topbar = document.createElement('div');
    topbar.className = 'gv-topbar';
    topbar.innerHTML =
      '<div class="gv-topbar-left">' +
        '<div class="gv-kicker"><span class="gv-live-dot" aria-hidden="true"></span>VERIFIED GITHUB TELEMETRY · SILICON TO CLOUD</div>' +
        '<div class="gv-heading">Embedded-to-Cloud Stack &amp; RP2040 BitDogLab Matrix</div>' +
      '</div>' +
      '<div class="gv-kpis">' +
        '<span class="gv-kpi"><strong>15</strong> Mapped Repos</span>' +
        '<span class="gv-kpi"><strong>1.22 MB</strong> Authored Code</span>' +
        '<span class="gv-kpi"><strong>Rust · C · C++20 · Python</strong></span>' +
        '<a class="gv-gh-link" href="https://github.com/Ellops" target="_blank" rel="noopener noreferrer">github.com/Ellops &#8599;</a>' +
      '</div>';
    root.appendChild(topbar);

    /* ---------- SECTION 1: Interactive Systems Stack Explorer ---------- */
    var stackCard = document.createElement('section');
    stackCard.className = 'gv-card';
    stackCard.setAttribute('aria-label', 'Interactive Embedded-to-Cloud Architecture Explorer');
    stackCard.innerHTML =
      '<div class="gv-card-head">' +
        '<div class="gv-card-title">Interactive Systems Stack Explorer</div>' +
        '<div class="gv-card-sub">Select any layer to inspect verified repos &amp; source modules</div>' +
      '</div>';

    var stackGrid = document.createElement('div');
    stackGrid.className = 'gv-stack-grid';

    var layersCol = document.createElement('div');
    layersCol.className = 'gv-layers';
    layersCol.setAttribute('role', 'tablist');
    layersCol.setAttribute('aria-label', 'Architectural Layers');

    var evidenceCol = document.createElement('div');
    evidenceCol.className = 'gv-evidence';
    evidenceCol.setAttribute('role', 'tabpanel');

    stackGrid.appendChild(layersCol);
    stackGrid.appendChild(evidenceCol);
    stackCard.appendChild(stackGrid);
    root.appendChild(stackCard);

    function renderStackExplorer() {
      layersCol.innerHTML = '';
      var activeLayer = ARCH_LAYERS[0];

      ARCH_LAYERS.forEach(function (layer) {
        var isActive = layer.id === activeLayerId;
        if (isActive) activeLayer = layer;

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gv-layer-btn' + (isActive ? ' is-active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        btn.innerHTML =
          '<span class="gv-layer-code">' + escHtml(layer.code) + '</span>' +
          '<span class="gv-layer-meta">' +
            '<span class="gv-layer-name">' + escHtml(layer.name) + '</span>' +
            '<span class="gv-layer-tags">' + escHtml(layer.shortTag) + '</span>' +
          '</span>' +
          '<span class="gv-layer-count">' + layer.repos.length + ' repos</span>';

        btn.addEventListener('click', function () {
          if (activeLayerId !== layer.id) {
            activeLayerId = layer.id;
            renderStackExplorer();
          }
        });
        layersCol.appendChild(btn);
      });

      var busHint = document.createElement('div');
      busHint.className = 'gv-bus-hint';
      busHint.innerHTML = 'DATA FLOW: <span>L0 Hardware</span> &rarr; L1 RTOS &rarr; L2 Edge Net &rarr; L3 AI &rarr; <span>L4 Cloud</span>';
      layersCol.appendChild(busHint);

      /* Render verified evidence panel for activeLayer */
      var repoCardsHtml = activeLayer.repos
        .map(function (repo) {
          var filesHtml = repo.files
            .map(function (f) {
              return '<span class="gv-file-chip" title="' + escHtml(f) + '">' + escHtml(f) + '</span>';
            })
            .join('');

          var langsHtml = repo.langs
            .map(function (l) {
              return '<span class="gv-lang-pill">' + escHtml(l) + '</span>';
            })
            .join('');

          var secondaryLinkHtml = repo.secondaryUrl
            ? ' <a class="gv-repo-link" style="font-size:0.7rem;opacity:0.85;" href="' +
              escHtml(repo.secondaryUrl) +
              '" target="_blank" rel="noopener noreferrer">(SDK &#8599;)</a>'
            : '';

          return (
            '<article class="gv-repo-card">' +
              '<div class="gv-repo-top">' +
                '<div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
                  '<a class="gv-repo-link" href="' + escHtml(repo.url) + '" target="_blank" rel="noopener noreferrer">' +
                    escHtml(repo.name) + ' &#8599;' +
                  '</a>' +
                  secondaryLinkHtml +
                '</div>' +
                '<span class="gv-repo-role">' + escHtml(repo.role) + '</span>' +
              '</div>' +
              '<p class="gv-repo-detail">' + escHtml(repo.detail) + '</p>' +
              '<div class="gv-file-chips">' + filesHtml + '</div>' +
              '<div class="gv-lang-row">' + langsHtml + '</div>' +
            '</article>'
          );
        })
        .join('');

      evidenceCol.innerHTML =
        '<div class="gv-ev-header">' +
          '<div class="gv-ev-title">' + escHtml(activeLayer.code) + ' &middot; ' + escHtml(activeLayer.name) + '</div>' +
          '<span class="gv-ev-signal">' + escHtml(activeLayer.signal) + '</span>' +
          '<p class="gv-ev-summary">' + escHtml(activeLayer.summary) + '</p>' +
        '</div>' +
        '<div class="gv-repo-list">' + repoCardsHtml + '</div>';
    }

    /* ---------- SECTION 2: Bottom Two-Column Lab ---------- */
    var bottomGrid = document.createElement('div');
    bottomGrid.className = 'gv-bottom-grid';
    root.appendChild(bottomGrid);

    /* ===== PANEL A: Real GitHub Codebase Language Breakdown ===== */
    var langCard = document.createElement('section');
    langCard.className = 'gv-card';
    langCard.setAttribute('aria-label', 'GitHub Codebase Language Distribution');

    var langHead = document.createElement('div');
    langHead.className = 'gv-card-head';

    var langTitleWrap = document.createElement('div');
    langTitleWrap.innerHTML =
      '<div class="gv-card-title">GitHub Codebase Breakdown</div>' +
      '<div class="gv-card-sub" data-gv-lang-sub></div>';

    var langToggle = document.createElement('div');
    langToggle.className = 'gv-seg';
    langToggle.setAttribute('role', 'group');
    langToggle.setAttribute('aria-label', 'Language dataset scope');

    var btnCore = document.createElement('button');
    btnCore.type = 'button';
    btnCore.className = 'gv-seg-btn is-active';
    btnCore.textContent = 'Core Code';

    var btnRaw = document.createElement('button');
    btnRaw.type = 'button';
    btnRaw.className = 'gv-seg-btn';
    btnRaw.textContent = 'Raw GitHub';

    langToggle.appendChild(btnCore);
    langToggle.appendChild(btnRaw);
    langHead.appendChild(langTitleWrap);
    langHead.appendChild(langToggle);
    langCard.appendChild(langHead);

    var langLayout = document.createElement('div');
    langLayout.className = 'gv-lang-layout';

    var donutWrap = document.createElement('div');
    donutWrap.className = 'gv-donut-wrap';
    var donutCanvas = document.createElement('canvas');
    donutCanvas.className = 'gv-donut-canvas';
    donutCanvas.setAttribute('aria-label', 'Language distribution donut chart');
    donutWrap.appendChild(donutCanvas);

    var legendEl = document.createElement('div');
    legendEl.className = 'gv-legend';

    langLayout.appendChild(donutWrap);
    langLayout.appendChild(legendEl);
    langCard.appendChild(langLayout);

    var langFoot = document.createElement('div');
    langFoot.className = 'gv-lang-foot';
    langCard.appendChild(langFoot);

    bottomGrid.appendChild(langCard);

    var langSubEl = langTitleWrap.querySelector('[data-gv-lang-sub]');
    var donutArcs = [];

    function getItemColor(item) {
      return isLightTheme() ? item.colorLight : item.colorDark;
    }

    function drawDonut() {
      var ds = CODEBASE_DATASETS[datasetMode];
      var rect = donutWrap.getBoundingClientRect();
      var size = Math.max(120, Math.round(Math.min(rect.width || 168, rect.height || 168)));
      var dpr = window.devicePixelRatio || 1;

      donutCanvas.width = Math.round(size * dpr);
      donutCanvas.height = Math.round(size * dpr);

      var ctx = donutCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      var cx = size / 2;
      var cy = size / 2;
      var outerR = size * 0.45;
      var ringW = size * 0.145;
      var midR = outerR - ringW / 2;

      var textPrimary = getThemeToken('--text-primary', isLightTheme() ? '#0f172a' : '#f1f5f9');
      var textMuted = getThemeToken('--text-muted', isLightTheme() ? '#64748b' : '#6f8298');
      var trackCol = isLightTheme() ? 'rgba(15, 23, 42, 0.07)' : 'rgba(148, 163, 184, 0.12)';
      var monoFont = getThemeToken('--font-mono', 'monospace');
      var displayFont = getThemeToken('--font-display', 'sans-serif');

      /* Background track */
      ctx.beginPath();
      ctx.arc(cx, cy, midR, 0, Math.PI * 2);
      ctx.strokeStyle = trackCol;
      ctx.lineWidth = ringW;
      ctx.stroke();

      /* Segments */
      donutArcs = [];
      var startAngle = -Math.PI / 2;
      var gap = 0.025;

      ds.items.forEach(function (item, idx) {
        var frac = item.bytes / ds.totalBytes;
        var sweep = Math.max(frac * Math.PI * 2, 0.04);
        var segStart = startAngle + gap / 2;
        var segEnd = startAngle + sweep - gap / 2;
        if (segEnd <= segStart) segEnd = segStart + 0.02;

        var isSelected = idx === activeLangIndex;
        var rDraw = isSelected ? midR + 2.5 : midR;
        var lwDraw = isSelected ? ringW + 3 : ringW;

        ctx.beginPath();
        ctx.arc(cx, cy, rDraw, segStart, segEnd);
        ctx.strokeStyle = getItemColor(item);
        ctx.lineWidth = lwDraw;
        ctx.lineCap = 'butt';
        ctx.stroke();

        donutArcs.push({
          idx: idx,
          start: startAngle,
          end: startAngle + sweep,
          innerR: midR - ringW * 0.75,
          outerR: outerR + 6
        });

        startAngle += sweep;
      });

      /* Center Readout */
      var activeItem = ds.items[activeLangIndex] || ds.items[0];
      var pct = ((activeItem.bytes / ds.totalBytes) * 100).toFixed(1) + '%';

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = getItemColor(activeItem);
      ctx.font = '700 ' + Math.round(size * 0.15) + 'px ' + displayFont;
      ctx.fillText(pct, cx, cy - size * 0.07);

      ctx.fillStyle = textPrimary;
      ctx.font = '600 ' + Math.round(size * 0.075) + 'px ' + monoFont;
      ctx.fillText(activeItem.key, cx, cy + size * 0.07);

      ctx.fillStyle = textMuted;
      ctx.font = '500 ' + Math.round(size * 0.064) + 'px ' + monoFont;
      ctx.fillText(formatKB(activeItem.bytes), cx, cy + size * 0.18);
    }

    function renderLanguagePanel() {
      var ds = CODEBASE_DATASETS[datasetMode];
      if (activeLangIndex >= ds.items.length) activeLangIndex = 0;

      btnCore.classList.toggle('is-active', datasetMode === 'core');
      btnRaw.classList.toggle('is-active', datasetMode === 'raw');
      langSubEl.textContent = ds.subtitle;

      legendEl.innerHTML = '';
      ds.items.forEach(function (item, idx) {
        var pct = (item.bytes / ds.totalBytes) * 100;
        var col = getItemColor(item);

        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'gv-legend-item' + (idx === activeLangIndex ? ' is-active' : '');
        row.innerHTML =
          '<div class="gv-legend-top">' +
            '<span class="gv-legend-name"><span class="gv-swatch" style="background:' + col + ';"></span>' + escHtml(item.label) + '</span>' +
            '<span class="gv-legend-val">' + pct.toFixed(1) + '% &middot; ' + formatKB(item.bytes) + '</span>' +
          '</div>' +
          '<div class="gv-bar-track"><div class="gv-bar-fill" style="width:' + Math.max(pct, 1.5).toFixed(1) + '%;background:' + col + ';"></div></div>';

        row.addEventListener('mouseenter', function () {
          if (activeLangIndex !== idx) {
            activeLangIndex = idx;
            renderLanguagePanel();
          }
        });
        row.addEventListener('click', function () {
          activeLangIndex = idx;
          renderLanguagePanel();
        });
        legendEl.appendChild(row);
      });

      var sel = ds.items[activeLangIndex] || ds.items[0];
      langFoot.innerHTML =
        '<strong>' + escHtml(sel.key) + ' (' + sel.repos + (sel.repos === 1 ? ' repo' : ' repos') + '):</strong> ' +
        escHtml(sel.repoList);

      drawDonut();
    }

    btnCore.addEventListener('click', function () {
      datasetMode = 'core';
      activeLangIndex = 0;
      renderLanguagePanel();
    });

    btnRaw.addEventListener('click', function () {
      datasetMode = 'raw';
      activeLangIndex = 0;
      renderLanguagePanel();
    });

    function hitTestDonut(evt) {
      var rect = donutCanvas.getBoundingClientRect();
      var x = evt.clientX - rect.left - rect.width / 2;
      var y = evt.clientY - rect.top - rect.height / 2;
      var dist = Math.hypot(x, y);
      if (!donutArcs.length) return -1;
      if (dist < donutArcs[0].innerR || dist > donutArcs[0].outerR) return -1;

      var angle = Math.atan2(y, x);
      if (angle < -Math.PI / 2) angle += Math.PI * 2;
      for (var i = 0; i < donutArcs.length; i++) {
        if (angle >= donutArcs[i].start && angle <= donutArcs[i].end) {
          return donutArcs[i].idx;
        }
      }
      return -1;
    }

    donutCanvas.addEventListener('mousemove', function (e) {
      var hit = hitTestDonut(e);
      if (hit >= 0 && hit !== activeLangIndex) {
        activeLangIndex = hit;
        renderLanguagePanel();
      }
    });

    donutCanvas.addEventListener('click', function (e) {
      var hit = hitTestDonut(e);
      if (hit >= 0) {
        activeLangIndex = hit;
        renderLanguagePanel();
      }
    });

    /* ===== PANEL B: Interactive RP2040 5×5 WS2812B LED Matrix (BitDog_C) ===== */
    var matrixCard = document.createElement('section');
    matrixCard.className = 'gv-card';
    matrixCard.setAttribute('aria-label', 'Interactive RP2040 BitDog_C 5x5 WS2812B LED Matrix');

    var matrixHead = document.createElement('div');
    matrixHead.className = 'gv-card-head';
    matrixHead.innerHTML =
      '<div>' +
        '<div class="gv-card-title">RP2040 5&times;5 WS2812B Matrix <span style="font-family:var(--font-mono,monospace);font-size:0.74rem;color:var(--accent,#2dd4bf);font-weight:500;">BitDog_C</span></div>' +
        '<div class="gv-card-sub">libs/pico-matrix/matrix.c &middot; GPIO 7 &middot; 800 kHz PIO SM</div>' +
      '</div>' +
      '<a class="gv-repo-link" style="font-size:0.73rem;" href="https://github.com/Ellops/BitDog_C/blob/main/libs/pico-matrix/matrix.c" target="_blank" rel="noopener noreferrer">matrix.c &#8599;</a>';
    matrixCard.appendChild(matrixHead);

    var controlsRow = document.createElement('div');
    controlsRow.className = 'gv-matrix-controls';

    var presetGroup = document.createElement('div');
    presetGroup.className = 'gv-preset-group';
    presetGroup.setAttribute('role', 'group');
    presetGroup.setAttribute('aria-label', 'Matrix presets');

    var presetButtons = {};
    ['heart', 'wave', 'alert', 'clear'].forEach(function (pid) {
      var p = MATRIX_PRESETS[pid];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gv-pill-btn' + (pid === activePresetId ? ' is-active' : '');
      b.textContent = p.name;
      b.addEventListener('click', function () {
        activePresetId = pid;
        grid = cloneGrid(p.grid);
        flashPio();
        renderMatrix();
      });
      presetButtons[pid] = b;
      presetGroup.appendChild(b);
    });

    var paletteWrap = document.createElement('div');
    paletteWrap.className = 'gv-palette';
    paletteWrap.setAttribute('role', 'group');
    paletteWrap.setAttribute('aria-label', 'LED color brush');

    var paletteButtons = {};
    LED_PALETTE.forEach(function (col) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gv-color-btn' + (col.id === activeBrushId ? ' is-active' : '');
      b.style.background = col.css;
      b.style.boxShadow = '0 0 8px ' + col.glow;
      b.title = 'Brush: ' + col.macro;
      b.setAttribute('aria-label', 'Select ' + col.label + ' color');
      b.addEventListener('click', function () {
        activeBrushId = col.id;
        Object.keys(paletteButtons).forEach(function (k) {
          paletteButtons[k].classList.toggle('is-active', k === activeBrushId);
        });
      });
      paletteButtons[col.id] = b;
      paletteWrap.appendChild(b);
    });

    controlsRow.appendChild(presetGroup);
    controlsRow.appendChild(paletteWrap);
    matrixCard.appendChild(controlsRow);

    var matrixBody = document.createElement('div');
    matrixBody.className = 'gv-matrix-body';

    /* Left: PCB + 5x5 grid */
    var pcbCol = document.createElement('div');
    pcbCol.className = 'gv-pcb-col';

    var pcb = document.createElement('div');
    pcb.className = 'gv-pcb';
    pcb.innerHTML =
      '<div class="gv-pcb-label">' +
        '<span>BITDOGLAB 5&times;5</span>' +
        '<span class="gv-pio-tag gv-pio-pulse" data-gv-pio>PIO0·TX</span>' +
      '</div>';

    var ledGridEl = document.createElement('div');
    ledGridEl.className = 'gv-led-grid';
    ledGridEl.setAttribute('role', 'grid');
    ledGridEl.setAttribute('aria-label', '5 by 5 NeoPixel matrix');

    var ledButtons = [];
    for (var y = 0; y < 5; y++) {
      ledButtons[y] = [];
      for (var x = 0; x < 5; x++) {
        (function (cx, cy) {
          var pos = serpentinePos(cx, cy);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gv-led';
          btn.setAttribute('aria-label', 'LED x ' + cx + ' y ' + cy + ' matrix index ' + pos);
          btn.title = '(' + cx + ', ' + cy + ') -> matrix[' + pos + ']';
          btn.innerHTML =
            '<span class="gv-led-die"></span>' +
            '<span class="gv-led-idx">' + pos + '</span>';

          btn.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            isPainting = true;
            paintTargetColor = grid[cy][cx] === activeBrushId ? null : activeBrushId;
            applyPixel(cx, cy, paintTargetColor);
          });

          btn.addEventListener('pointerenter', function () {
            if (isPainting) {
              applyPixel(cx, cy, paintTargetColor);
            }
          });

          btn.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              var next = grid[cy][cx] === activeBrushId ? null : activeBrushId;
              applyPixel(cx, cy, next);
            }
          });

          ledGridEl.appendChild(btn);
          ledButtons[cy][cx] = btn;
        })(x, y);
      }
    }

    var pcbFoot = document.createElement('div');
    pcbFoot.className = 'gv-pcb-label';
    pcbFoot.innerHTML = '<span>WS2812_PIN = 7</span><span>SERPENTINE [0..24]</span>';

    pcb.appendChild(ledGridEl);
    pcb.appendChild(pcbFoot);
    pcbCol.appendChild(pcb);

    /* Right: Live C Code + Telemetry */
    var codeCol = document.createElement('div');
    codeCol.className = 'gv-code-col';

    var codeBar = document.createElement('div');
    codeBar.className = 'gv-code-bar';

    var codeSeg = document.createElement('div');
    codeSeg.className = 'gv-seg';

    var btnApi = document.createElement('button');
    btnApi.type = 'button';
    btnApi.className = 'gv-seg-btn is-active';
    btnApi.textContent = 'C API Calls';

    var btnBuf = document.createElement('button');
    btnBuf.type = 'button';
    btnBuf.className = 'gv-seg-btn';
    btnBuf.textContent = 'matrix[25] GRB';

    codeSeg.appendChild(btnApi);
    codeSeg.appendChild(btnBuf);

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'gv-copy-btn';
    copyBtn.textContent = 'Copy C';

    codeBar.appendChild(codeSeg);
    codeBar.appendChild(copyBtn);

    var codeBox = document.createElement('pre');
    codeBox.className = 'gv-code-box';

    var telemetryStrip = document.createElement('div');
    telemetryStrip.className = 'gv-telemetry-strip';

    codeCol.appendChild(codeBar);
    codeCol.appendChild(codeBox);
    codeCol.appendChild(telemetryStrip);

    matrixBody.appendChild(pcbCol);
    matrixBody.appendChild(codeCol);
    matrixCard.appendChild(matrixBody);
    bottomGrid.appendChild(matrixCard);

    var pioIndicator = pcb.querySelector('[data-gv-pio]');

    function flashPio() {
      if (!pioIndicator) return;
      pioIndicator.classList.add('is-tx');
      if (pioTimer) clearTimeout(pioTimer);
      pioTimer = setTimeout(function () {
        pioIndicator.classList.remove('is-tx');
      }, 220);
    }

    function applyPixel(x, y, colorId) {
      grid[y][x] = colorId;
      activePresetId = null;
      lastTouched = { x: x, y: y, pos: serpentinePos(x, y) };
      flashPio();
      renderMatrix();
    }

    function generateMatrixCode() {
      var litCalls = [];
      var buf = new Array(25).fill(0);

      for (var row = 0; row < 5; row++) {
        for (var col = 0; col < 5; col++) {
          var cid = grid[row][col];
          if (cid && PALETTE_BY_ID[cid]) {
            var c = PALETTE_BY_ID[cid];
            var pos = serpentinePos(col, row);
            buf[pos] = urgbU32(c.r, c.g, c.b);
            litCalls.push(
              'put_pixel_at_position(' + col + ', ' + row + ', ' + c.macro + '); // [' + pos + ']'
            );
          }
        }
      }

      if (codeViewMode === 'api') {
        var lines = [
          '#include "matrix.h" // WS2812_PIN 7 · 800kHz PIO',
          'init_matrix();',
          'clean_matrix();'
        ];
        if (litCalls.length === 0) {
          lines.push('// All 25 pixels cleared (0x000000)');
        } else {
          lines = lines.concat(litCalls);
        }
        return lines.join('\n');
      }

      /* GRB uint32_t matrix[25] buffer matching BitDog_C/libs/pico-matrix/matrix.c */
      var bufLines = [
        '// Serpentine GRB buffer pushed as (pixel_grb << 8u)',
        'static uint32_t matrix[25] = {'
      ];
      for (var r = 0; r < 5; r++) {
        var chunk = [];
        for (var k = 0; k < 5; k++) {
          chunk.push(hex32(buf[r * 5 + k]));
        }
        bufLines.push('  ' + chunk.join(', ') + (r < 4 ? ',' : ''));
      }
      bufLines.push('};');
      return bufLines.join('\n');
    }

    function renderMatrix() {
      var litCount = 0;
      var estMa = 0;

      for (var row = 0; row < 5; row++) {
        for (var col = 0; col < 5; col++) {
          var cid = grid[row][col];
          var btn = ledButtons[row][col];
          var die = btn.firstChild;

          if (cid && PALETTE_BY_ID[cid]) {
            var c = PALETTE_BY_ID[cid];
            litCount++;
            /* Each RGB channel draws ~20mA at 0xFF; scale proportionally */
            estMa += ((c.r + c.g + c.b) / 255) * 20;
            btn.classList.add('is-lit');
            btn.style.borderColor = c.css;
            btn.style.boxShadow = '0 0 12px ' + c.glow + ', inset 0 0 8px ' + c.glow;
            die.style.background = c.css;
            die.style.boxShadow = '0 0 10px ' + c.css;
          } else {
            btn.classList.remove('is-lit');
            btn.style.borderColor = '';
            btn.style.boxShadow = '';
            die.style.background = '';
            die.style.boxShadow = '';
          }
        }
      }

      Object.keys(presetButtons).forEach(function (pid) {
        presetButtons[pid].classList.toggle('is-active', pid === activePresetId);
      });

      btnApi.classList.toggle('is-active', codeViewMode === 'api');
      btnBuf.classList.toggle('is-active', codeViewMode === 'buffer');

      codeBox.textContent = generateMatrixCode();

      telemetryStrip.innerHTML =
        '<span>Active: <strong>' + litCount + '/25</strong></span>' +
        '<span>Est. I<sub>LED</sub>: <strong>~' + Math.round(estMa) + ' mA</strong></span>' +
        '<span>Last: <strong>(' + lastTouched.x + ',' + lastTouched.y + ') &rarr; matrix[' + lastTouched.pos + ']</strong></span>';
    }

    btnApi.addEventListener('click', function () {
      codeViewMode = 'api';
      renderMatrix();
    });

    btnBuf.addEventListener('click', function () {
      codeViewMode = 'buffer';
      renderMatrix();
    });

    copyBtn.addEventListener('click', function () {
      var code = generateMatrixCode();
      var onCopied = function () {
        copyBtn.textContent = 'Copied!';
        setTimeout(function () {
          copyBtn.textContent = 'Copy C';
        }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(onCopied, function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          onCopied();
        } catch (err) {
          /* ignore */
        }
        document.body.removeChild(ta);
      }
    });

    function handlePointerUp() {
      isPainting = false;
      paintTargetColor = null;
    }
    window.addEventListener('pointerup', handlePointerUp);

    /* ---------- Observers (Theme & Resize) ---------- */
    var themeObserver = new MutationObserver(function () {
      renderLanguagePanel();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    var resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(function () {
        drawDonut();
      });
      resizeObserver.observe(donutWrap);
    }

    /* Initial Render */
    renderStackExplorer();
    renderLanguagePanel();
    renderMatrix();

    /* Cleanup handle */
    var cleanup = function () {
      window.removeEventListener('pointerup', handlePointerUp);
      themeObserver.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      if (pioTimer) clearTimeout(pioTimer);
    };
    container._gvCleanup = cleanup;
    return cleanup;
  }

  window.PortfolioDemos.mountGithubViz = mountGithubViz;
})();
