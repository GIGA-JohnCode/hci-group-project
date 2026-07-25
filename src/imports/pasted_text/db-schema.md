| table_name         | column_name           | data_type                | is_nullable |
| ------------------ | --------------------- | ------------------------ | ----------- |
| activities         | id                    | uuid                     | NO          |
| activities         | course_id             | uuid                     | NO          |
| activities         | title                 | text                     | NO          |
| activities         | description           | text                     | YES         |
| activities         | type                  | USER-DEFINED             | NO          |
| activities         | due_datetime          | timestamp with time zone | YES         |
| activities         | created_by            | uuid                     | YES         |
| activities         | created_at            | timestamp with time zone | NO          |
| activities         | updated_at            | timestamp with time zone | NO          |
| activities         | activity_date         | date                     | YES         |
| activities         | activity_time         | text                     | YES         |
| activities         | scope                 | text                     | YES         |
| activity_resources | activity_id           | uuid                     | NO          |
| activity_resources | resource_id           | uuid                     | NO          |
| courses            | id                    | uuid                     | NO          |
| courses            | course_code           | text                     | NO          |
| courses            | course_name           | text                     | NO          |
| courses            | teacher_id            | uuid                     | YES         |
| courses            | created_at            | timestamp with time zone | NO          |
| courses            | instructor            | text                     | YES         |
| due_notifications  | id                    | uuid                     | NO          |
| due_notifications  | activity_id           | uuid                     | NO          |
| due_notifications  | user_id               | uuid                     | NO          |
| due_notifications  | remind_at             | timestamp with time zone | NO          |
| due_notifications  | status                | text                     | NO          |
| due_notifications  | created_at            | timestamp with time zone | NO          |
| notificationNow    | id                    | uuid                     | NO          |
| notificationNow    | sender                | text                     | NO          |
| notificationNow    | message               | text                     | NO          |
| notificationNow    | time                  | timestamp with time zone | YES         |
| notificationNow    | activity_id           | uuid                     | YES         |
| notificationNow    | user_id               | uuid                     | YES         |
| notificationNow    | status                | text                     | YES         |
| notificationNow    | notif_date            | date                     | YES         |
| notificationNow    | notif_hour            | smallint                 | YES         |
| notificationNow    | notif_min             | smallint                 | YES         |
| notificationNow    | notif_am_pm           | text                     | YES         |
| notification_now   | id                    | uuid                     | NO          |
| notification_now   | target_user           | uuid                     | YES         |
| notification_now   | title                 | text                     | NO          |
| notification_now   | body                  | text                     | YES         |
| notification_now   | data                  | jsonb                    | YES         |
| notification_now   | category              | text                     | NO          |
| notification_now   | status                | text                     | NO          |
| notification_now   | created_at            | timestamp with time zone | NO          |
| notification_now   | sent_at               | timestamp with time zone | YES         |
| profiles           | id                    | uuid                     | NO          |
| profiles           | full_name             | text                     | YES         |
| profiles           | email                 | text                     | NO          |
| profiles           | profile_pic_url       | text                     | YES         |
| profiles           | role                  | USER-DEFINED             | NO          |
| profiles           | reminder_offset_hours | integer                  | NO          |
| profiles           | created_at            | timestamp with time zone | NO          |
| resources          | id                    | uuid                     | NO          |
| resources          | course_id             | uuid                     | NO          |
| resources          | name                  | text                     | NO          |
| resources          | type                  | USER-DEFINED             | NO          |
| resources          | storage_path          | text                     | NO          |
| resources          | file_size_bytes       | bigint                   | YES         |
| resources          | uploaded_by           | uuid                     | YES         |
| resources          | uploaded_at           | timestamp with time zone | NO          |
| resources          | category              | text                     | YES         |
| resources          | description           | text                     | YES         |
| resources          | url                   | text                     | YES         |
| resources          | size                  | text                     | YES         |
| resources          | created_at            | timestamp with time zone | YES         |