idf_component_register(
    SRCS "main.c" "sensor_task.c" "scd4x_driver.c"
    INCLUDE_DIRS "../include"
    REQUIRES framework esp_driver_i2c
)
