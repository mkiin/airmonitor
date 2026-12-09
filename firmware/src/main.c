#include <stdlib.h>

#include "esp_log.h"
#include "sensor_task.h"

void app_main(void)
{
    const erf_task_def_t * const tasks[] = { &sensor_task_def };
    erf_err_t                    err     = erf_task_start_all(tasks, sizeof(tasks) / sizeof(tasks[ 0 ]));
    if ( err == ERF_OK )
    {
        err = sensor_task_start();
    }
    if ( err != ERF_OK )
    {
        ESP_LOGE("main", "sensor task startup failed: %ld", (long)err);
        abort();
    }
}
