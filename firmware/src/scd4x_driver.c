#include "scd4x_driver.h"

#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

#define I2C_TIMEOUT_MS 100

static esp_err_t send_command(i2c_master_dev_handle_t sensor, uint16_t command)
{
    const uint8_t bytes[] = { (uint8_t)(command >> 8), (uint8_t)command };
    return i2c_master_transmit(sensor, bytes, sizeof(bytes), I2C_TIMEOUT_MS);
}

static uint8_t word_crc(const uint8_t *bytes)
{
    uint8_t crc = 0xff;
    for (size_t i = 0; i < 2; ++i)
    {
        crc ^= bytes[i];
        for (unsigned bit = 0; bit < 8; ++bit)
        {
            crc = (crc & 0x80) ? (uint8_t)((crc << 1) ^ 0x31) : (uint8_t)(crc << 1);
        }
    }
    return crc;
}

static esp_err_t read_words(i2c_master_dev_handle_t sensor, uint16_t command, uint16_t *words, size_t count)
{
    uint8_t bytes[9];  // Longest reply: three words with one CRC byte each.
    esp_err_t err = send_command(sensor, command);
    if (err != ESP_OK)
    {
        return err;
    }
    // Allow the full command duration even when called just before a tick.
    vTaskDelay(pdMS_TO_TICKS(1) + 1);
    err = i2c_master_receive(sensor, bytes, count * 3, I2C_TIMEOUT_MS);
    if (err != ESP_OK)
    {
        return err;
    }
    for (size_t i = 0; i < count; ++i)
    {
        const uint8_t *word = &bytes[3 * i];
        if (word_crc(word) != word[2])
        {
            return ESP_ERR_INVALID_CRC;
        }
        words[i] = ((uint16_t)word[0] << 8) | word[1];
    }
    return ESP_OK;
}

esp_err_t scd4x_start_periodic_measurement(i2c_master_dev_handle_t sensor)
{
    return send_command(sensor, 0x21b1);
}

esp_err_t scd4x_stop_periodic_measurement(i2c_master_dev_handle_t sensor)
{
    esp_err_t err = send_command(sensor, 0x3f86);
    if (err == ESP_OK)
    {
        vTaskDelay(pdMS_TO_TICKS(500) + 1);
    }
    return err;
}

esp_err_t scd4x_get_data_ready_status(i2c_master_dev_handle_t sensor, bool *ready)
{
    if (!ready)
    {
        return ESP_ERR_INVALID_ARG;
    }
    uint16_t status;
    esp_err_t err = read_words(sensor, 0xe4b8, &status, 1);
    if (err == ESP_OK)
    {
        *ready = (status & 0x07ff) != 0;
    }
    return err;
}

esp_err_t scd4x_read_measurement(i2c_master_dev_handle_t sensor, scd4x_measurement_t *measurement)
{
    if (!measurement)
    {
        return ESP_ERR_INVALID_ARG;
    }
    uint16_t words[3];
    esp_err_t err = read_words(sensor, 0xec05, words, 3);
    if (err == ESP_OK)
    {
        *measurement = (scd4x_measurement_t){
            .co2 = words[0],
            .temperature = -45.0f + words[1] * (175.0f / 65536.0f),
            .humidity = words[2] * (100.0f / 65536.0f),
        };
    }
    return err;
}
