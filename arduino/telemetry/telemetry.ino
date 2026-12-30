// ESP32 DevKit: sample a potentiometer on GPIO34 and POST readings over WiFi.
#include <WiFi.h>
#include <HTTPClient.h>
#include <esp_system.h>

const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* RECEIVER_URL = "http://192.168.1.10:8080/readings";
const char* DEVICE_ID = "esp32-01";
const uint8_t SENSOR_PIN = 34;
const unsigned long SAMPLE_MS = 1000;
const unsigned long WIFI_RETRY_MS = 10000;
const unsigned long SEND_RETRY_MS = 3000;
const unsigned long SEND_GAP_MS = 250;
const size_t CAPACITY = 32;

struct Reading {
  uint32_t seq;
  int raw;
  unsigned long sampledMs;
};

Reading queueBuffer[CAPACITY];
size_t head = 0;
size_t count = 0;
uint32_t nextSeq = 0;
uint32_t bootId = 0;
uint32_t dropped = 0;
unsigned long lastSample = 0;
unsigned long lastWifiAttempt = 0;
unsigned long lastSendAttempt = 0;
unsigned long sendWait = 0;

void enqueueReading(int raw, unsigned long now) {
  if (count == CAPACITY) {
    head = (head + 1) % CAPACITY;
    count--;
    dropped++;
  }
  size_t tail = (head + count) % CAPACITY;
  queueBuffer[tail] = {nextSeq++, raw, now};
  count++;
}

bool sendOldest() {
  Reading r = queueBuffer[head];
  char body[192];
  snprintf(body, sizeof(body),
           "{\"device_id\":\"%s\",\"boot_id\":%lu,\"seq\":%lu,\"raw\":%d,\"sampled_ms\":%lu}",
           DEVICE_ID, (unsigned long)bootId, (unsigned long)r.seq, r.raw, r.sampledMs);
  WiFiClient client;
  HTTPClient http;
  http.setConnectTimeout(1500);
  http.setTimeout(1500);
  if (!http.begin(client, RECEIVER_URL)) return false;
  http.addHeader("Content-Type", "application/json");
  int status = http.POST((uint8_t*)body, strlen(body));
  http.end();
  return status >= 200 && status < 300;
}

void setup() {
  Serial.begin(115200);
  pinMode(SENSOR_PIN, INPUT);
  bootId = esp_random();
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  lastWifiAttempt = millis();
  lastSample = millis();
}

void loop() {
  unsigned long now = millis();
  if (now - lastSample >= SAMPLE_MS) {
    lastSample = now;
    enqueueReading(analogRead(SENSOR_PIN), now);
  }

  if (WiFi.status() != WL_CONNECTED) {
    if (now - lastWifiAttempt >= WIFI_RETRY_MS) {
      lastWifiAttempt = now;
      WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    }
    return;
  }

  if (count > 0 && now - lastSendAttempt >= sendWait) {
    bool sent = sendOldest();
    lastSendAttempt = millis();
    if (sent) {
      head = (head + 1) % CAPACITY;
      count--;
      sendWait = SEND_GAP_MS;
      Serial.printf("Sent, queued=%u, dropped=%lu\n", (unsigned)count, (unsigned long)dropped);
    } else {
      sendWait = SEND_RETRY_MS;
      Serial.println("Receiver unavailable; reading retained");
    }
  }
}
