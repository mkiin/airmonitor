idf_component_register(
    SRCS
        "main.c"
        "env_measure.c"
        "env_telemetory.c"
        "scd4x_driver.c"
        "taskmng.c"
        "wifi_service.c"
    INCLUDE_DIRS "../include"
    REQUIRES esp_common esp_timer freertos
    PRIV_REQUIRES
        esp_driver_i2c
        esp_event
        esp_http_client
        esp_netif
        esp_wifi
        json
        log
        mbedtls
        nvs_flash
)
