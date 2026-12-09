#include "sensor_task.h"

#include <stdio.h>
#include <stdlib.h>
#include "esp_log.h"
#include "scd4x_driver.h"
#include "sdkconfig.h"

enum { TASK_ID_SENSOR = 0 };
enum { SENSOR_CMD_NONE = ERF_CMD_NONE, SENSOR_CMD_START, SENSOR_CMD_SEND, SENSOR_CMD_NUM };
enum
{
    SENSOR_STATE_INVALID = ERF_STATE_INVALID,
    SENSOR_STATE_INIT = ERF_STATE_INIT,
    SENSOR_STATE_STANDBY = ERF_STATE_STANDBY,
    SENSOR_STATE_MEASURING = ERF_STATE_USER,
    SENSOR_STATE_NUM
};

static const char *const tag = "sensor_task";
static i2c_master_dev_handle_t sensor;
static erf_timer_t send_timer;

static erf_state_t on_init(void);
static erf_state_t start_measurement(erf_msg_t *msg);
static erf_state_t send_reading(erf_msg_t *msg);

static const erf_state_handler_t sensor_state_table[SENSOR_STATE_NUM][SENSOR_CMD_NUM] =
{
    /*                         NONE  START              SEND         */
    [SENSOR_STATE_INVALID]   = { NULL, NULL,              NULL         },
    [SENSOR_STATE_INIT]      = { NULL, NULL,              NULL         },
    [SENSOR_STATE_STANDBY]   = { NULL, start_measurement, NULL         },
    [SENSOR_STATE_MEASURING] = { NULL, NULL,              send_reading },
};

const erf_task_def_t sensor_task_def = {
    .id = TASK_ID_SENSOR,
    .name = "sensor_task",
    .stack = 4096,
    .priority = 5,
    .core = tskNO_AFFINITY,
    .queue_len = 4,
    .on_init = on_init,
    ERF_STATE_TABLE(sensor_state_table),
};

erf_err_t sensor_task_start_measurement(void)
{
    return erf_msg_send(TASK_ID_SENSOR, SENSOR_CMD_START, ERF_MSG_TYPE_NONE, NULL, 0);
}

static erf_state_t on_init(void)
{
    const i2c_master_bus_config_t bus_config = {
        .i2c_port = I2C_NUM_0,
        .sda_io_num = GPIO_NUM_21,
        .scl_io_num = GPIO_NUM_47,
        .clk_source = I2C_CLK_SRC_DEFAULT,
        .glitch_ignore_cnt = 7,
    };
    const i2c_device_config_t device_config = {
        .dev_addr_length = I2C_ADDR_BIT_LEN_7,
        .device_address = 0x62,
        .scl_speed_hz = 100000,
    };
    i2c_master_bus_handle_t bus;
    ESP_ERROR_CHECK(i2c_new_master_bus(&bus_config, &bus));
    ESP_ERROR_CHECK(i2c_master_bus_add_device(bus, &device_config, &sensor));
    send_timer = erf_timer_create(TASK_ID_SENSOR, SENSOR_CMD_SEND, CONFIG_AIRMONITOR_SEND_INTERVAL_SECONDS * 1000U, true);
    if (!send_timer)
    {
        ESP_LOGE(tag, "could not create send timer");
        abort();
    }
    return SENSOR_STATE_STANDBY;
}

static erf_state_t start_measurement(erf_msg_t *msg)
{
    (void)msg;
    // The ESP32 can restart while the SCD41 is still measuring.
    esp_err_t err = scd4x_stop_periodic_measurement(sensor);
    if (err == ESP_OK || err == ESP_ERR_INVALID_RESPONSE)
    {
        // An idle sensor may NACK stop. Check that start succeeds in either case.
        err = scd4x_start_periodic_measurement(sensor);
    }
    if (err != ESP_OK)
    {
        ESP_LOGW(tag, "could not start SCD41: %s; retrying", esp_err_to_name(err));
        vTaskDelay(pdMS_TO_TICKS(1000));
        if (sensor_task_start_measurement() != ERF_OK)
        {
            ESP_LOGE(tag, "could not queue startup retry");
            abort();
        }
        return SENSOR_STATE_STANDBY;
    }
    if (erf_timer_start(send_timer) != ERF_OK)
    {
        ESP_LOGE(tag, "could not start send timer");
        abort();
    }
    return SENSOR_STATE_MEASURING;
}

static bool write_reading(const scd4x_measurement_t *reading)
{
    return printf("SCD41,%.0f,%.2f,%.2f\n", reading->co2, reading->temperature, reading->humidity) >= 0;
}

static erf_state_t send_reading(erf_msg_t *msg)
{
    if (!erf_timer_is_current(send_timer, msg))
    {
        return ERF_STATE_KEEP;
    }
    bool ready;
    esp_err_t err = scd4x_get_data_ready_status(sensor, &ready);
    if (err == ESP_OK && ready)
    {
        scd4x_measurement_t reading;
        err = scd4x_read_measurement(sensor, &reading);
        if (err == ESP_OK && !write_reading(&reading))
        {
            ESP_LOGW(tag, "UART write failed");
        }
    }
    if (err != ESP_OK)
    {
        ESP_LOGW(tag, "SCD41 read failed: %s", esp_err_to_name(err));
    }
    return ERF_STATE_KEEP;
}
