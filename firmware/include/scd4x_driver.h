#pragma once

#include <stdbool.h>
#include "driver/i2c_master.h"

typedef struct
{
    float co2;          // ppm
    float temperature;  // °C
    float humidity;     // %RH
} scd4x_measurement_t;

esp_err_t scd4x_start_periodic_measurement(i2c_master_dev_handle_t sensor);
esp_err_t scd4x_stop_periodic_measurement(i2c_master_dev_handle_t sensor);
esp_err_t scd4x_get_data_ready_status(i2c_master_dev_handle_t sensor, bool *ready);
esp_err_t scd4x_read_measurement(i2c_master_dev_handle_t sensor, scd4x_measurement_t *measurement);
