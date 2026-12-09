#include "sensor_task.h"

#include <stdio.h>
#include <stdlib.h>

#include "app_tasks.h"
#include "esp_log.h"
#include "scd4x_driver.h"
#include "sdkconfig.h"

#define WAIT_INTERVAL_MS 1000U

enum
{
    SENSOR_CMD_NONE = ERF_CMD_NONE,
    SENSOR_CMD_START,
    SENSOR_CMD_RETRY,
    SENSOR_CMD_CHECK_READY,
    SENSOR_CMD_REPORT,
    SENSOR_CMD_NUM
};
enum
{
    SENSOR_STATE_INVALID   = ERF_STATE_INVALID,
    SENSOR_STATE_INIT      = ERF_STATE_INIT,
    SENSOR_STATE_STANDBY   = ERF_STATE_STANDBY,
    SENSOR_STATE_MEASURING = ERF_STATE_USER,
    SENSOR_STATE_NUM
};

static const char * const      tag = "sensor_task";
static i2c_master_dev_handle_t sensor;
static erf_timer_t             retry_timer;
static erf_timer_t             ready_timer;
static erf_timer_t             report_timer;

static erf_state_t on_init(void);
static erf_state_t activate_sensor(erf_msg_t *msg);
static erf_state_t report_measurement(erf_msg_t *msg);

static const erf_state_handler_t sensor_state_table[ SENSOR_STATE_NUM ][ SENSOR_CMD_NUM ] = {
    /*                         NONE  START            RETRY            CHECK_READY         REPORT             */
    [SENSOR_STATE_INVALID]   = { NULL, NULL,            NULL,            NULL,               NULL               },
    [SENSOR_STATE_INIT]      = { NULL, NULL,            NULL,            NULL,               NULL               },
    [SENSOR_STATE_STANDBY]   = { NULL, activate_sensor, activate_sensor, NULL,               NULL               },
    [SENSOR_STATE_MEASURING] = { NULL, NULL,            NULL,            report_measurement, report_measurement },
};

const erf_task_def_t sensor_task_def = {
    .id        = TASK_ID_SENSOR,
    .name      = "sensor_task",
    .stack     = 4096,
    .priority  = 5,
    .core      = tskNO_AFFINITY,
    .queue_len = 4,
    .on_init   = on_init,
    ERF_STATE_TABLE(sensor_state_table),
};

erf_err_t sensor_task_start(void)
{
    return erf_msg_send(TASK_ID_SENSOR, SENSOR_CMD_START, ERF_MSG_TYPE_NONE, NULL, 0);
}

static void arm_timer(erf_timer_t timer)
{
    if ( erf_timer_start(timer) != ERF_OK )
    {
        ESP_LOGE(tag, "could not start timer");
        abort();
    }
}

static erf_state_t on_init(void)
{
    const i2c_master_bus_config_t bus_config = {
        .i2c_port          = I2C_NUM_0,
        .sda_io_num        = GPIO_NUM_21,
        .scl_io_num        = GPIO_NUM_47,
        .clk_source        = I2C_CLK_SRC_DEFAULT,
        .glitch_ignore_cnt = 7,
    };
    const i2c_device_config_t device_config = {
        .dev_addr_length = I2C_ADDR_BIT_LEN_7,
        .device_address  = 0x62,
        .scl_speed_hz    = 100000,
    };
    i2c_master_bus_handle_t bus;
    ESP_ERROR_CHECK(i2c_new_master_bus(&bus_config, &bus));
    ESP_ERROR_CHECK(i2c_master_bus_add_device(bus, &device_config, &sensor));
    retry_timer  = erf_timer_create(TASK_ID_SENSOR, SENSOR_CMD_RETRY, WAIT_INTERVAL_MS, false);
    ready_timer  = erf_timer_create(TASK_ID_SENSOR, SENSOR_CMD_CHECK_READY, WAIT_INTERVAL_MS, false);
    report_timer = erf_timer_create(TASK_ID_SENSOR, SENSOR_CMD_REPORT, CONFIG_AIRMONITOR_SEND_INTERVAL_SECONDS * 1000U, true);
    if ( !retry_timer || !ready_timer || !report_timer )
    {
        ESP_LOGE(tag, "could not create timers");
        abort();
    }
    return SENSOR_STATE_STANDBY;
}

static erf_state_t activate_sensor(erf_msg_t *msg)
{
    if ( msg->cmd == SENSOR_CMD_RETRY && !erf_timer_is_current(retry_timer, msg) )
    {
        return ERF_STATE_KEEP;
    }
    // The ESP32 can restart while the SCD41 is still measuring.
    esp_err_t err = scd4x_stop_periodic_measurement(sensor);
    if ( err == ESP_OK || err == ESP_ERR_INVALID_RESPONSE )
    {
        // An idle sensor may NACK stop. Check that start succeeds in either case.
        err = scd4x_start_periodic_measurement(sensor);
    }
    if ( err != ESP_OK )
    {
        ESP_LOGW(tag, "could not start SCD41: %s; retrying", esp_err_to_name(err));
        arm_timer(retry_timer);
        return SENSOR_STATE_STANDBY;
    }
    erf_timer_stop(retry_timer);
    arm_timer(report_timer);
    arm_timer(ready_timer);
    return SENSOR_STATE_MEASURING;
}

static bool print_csv(const scd4x_measurement_t *reading)
{
    return printf("SCD41,%.0f,%.2f,%.2f\n", reading->co2, reading->temperature, reading->humidity) >= 0;
}

static erf_state_t report_measurement(erf_msg_t *msg)
{
    bool from_ready_check = (msg->cmd == SENSOR_CMD_CHECK_READY);
    if ( !erf_timer_is_current(from_ready_check ? ready_timer : report_timer, msg) )
    {
        return ERF_STATE_KEEP;
    }
    bool      ready = false;
    esp_err_t err   = scd4x_get_data_ready_status(sensor, &ready);
    if ( err == ESP_OK && !ready )
    {
        arm_timer(ready_timer);
        return ERF_STATE_KEEP;
    }
    if ( err == ESP_OK )
    {
        erf_timer_stop(ready_timer);
        if ( from_ready_check )
        {
            arm_timer(report_timer);
        }
        scd4x_measurement_t reading;
        err = scd4x_read_measurement(sensor, &reading);
        if ( err == ESP_OK && !print_csv(&reading) )
        {
            ESP_LOGW(tag, "UART write failed");
        }
    }
    if ( err != ESP_OK )
    {
        ESP_LOGW(tag, "SCD41 read failed: %s", esp_err_to_name(err));
    }
    return ERF_STATE_KEEP;
}
