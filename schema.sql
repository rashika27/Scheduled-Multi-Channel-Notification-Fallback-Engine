CREATE DATABASE IF NOT EXISTS notification_system;
USE notification_system;

CREATE TABLE notifications (
    id               CHAR(36)      NOT NULL PRIMARY KEY,
    recipent_email   VARCHAR(255)  NULL,
    recipent_phone   VARCHAR(20)   NULL,
    message          VARCHAR(1000) NOT NULL,
    primary_channel  ENUM('email', 'sms') NOT NULL,
    fallback_channel ENUM('email', 'sms') NULL,
    delayed_seconds  INT UNSIGNED  NOT NULL DEFAULT 0,
    scheduled_at     DATETIME(3)   NOT NULL,
    status           ENUM('scheduled', 'queued', 'processing', 'retrying', 'delivered', 'failed') NOT NULL,
    is_test          BOOLEAN       NOT NULL DEFAULT FALSE,
    attempts         INT UNSIGNED  NOT NULL DEFAULT 0,
    delivered_channel ENUM('email', 'sms') NULL,
    delivered_at     DATETIME(3)   NULL,
    last_error       VARCHAR(1000) NULL,
    created_at       DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at       DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_notifications_status (status),
    INDEX idx_notifications_scheduled_at (scheduled_at)
);

CREATE TABLE provider_config (
    channel    ENUM('email', 'sms') NOT NULL PRIMARY KEY,
    mode       ENUM('healthy', 'slow', 'fail') NOT NULL DEFAULT 'healthy',
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

INSERT INTO provider_config (channel, mode) VALUES ('email', 'healthy'), ('sms', 'healthy');
