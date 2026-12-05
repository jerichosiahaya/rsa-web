CREATE TABLE `bookings` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`vehicle_id` bigint unsigned NOT NULL,
	`contact_name` varchar(150) NOT NULL,
	`contact_phone` varchar(20) NOT NULL,
	`scheduled_date` date NOT NULL,
	`scheduled_time` time,
	`status` enum('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
	`notes` text,
	`created_by_id` bigint unsigned,
	`open_vehicle_id` bigint unsigned GENERATED ALWAYS AS ((case when `status` = 'scheduled' then `vehicle_id` else null end)) STORED,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bookings_id` PRIMARY KEY(`id`),
	CONSTRAINT `bookings_open_vehicle_uq` UNIQUE(`open_vehicle_id`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(150) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`address` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `service_records` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`vehicle_id` bigint unsigned NOT NULL,
	`booking_id` bigint unsigned,
	`type` enum('booked','walk_in') NOT NULL,
	`service_date` date NOT NULL,
	`odometer_km` int unsigned NOT NULL,
	`notes` text,
	`created_by_id` bigint unsigned,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `service_records_id` PRIMARY KEY(`id`),
	CONSTRAINT `service_records_booking_uq` UNIQUE(`booking_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`username` varchar(50) NOT NULL,
	`name` varchar(150) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` enum('admin','staff') NOT NULL DEFAULT 'staff',
	`is_active` boolean NOT NULL DEFAULT true,
	`session_version` int unsigned NOT NULL DEFAULT 1,
	`last_login_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_uq` UNIQUE(`username`)
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`customer_id` bigint unsigned NOT NULL,
	`vin` varchar(32) NOT NULL,
	`engine_number` varchar(50),
	`plate_number` varchar(20),
	`model` varchar(100) NOT NULL,
	`delivery_date` date,
	`odometer_km` int unsigned,
	`last_service_date` date,
	`next_service_date` date,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vehicles_id` PRIMARY KEY(`id`),
	CONSTRAINT `vehicles_vin_uq` UNIQUE(`vin`)
);
--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_vehicle_id_vehicles_id_fk` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_created_by_id_users_id_fk` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `service_records` ADD CONSTRAINT `service_records_vehicle_id_vehicles_id_fk` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `service_records` ADD CONSTRAINT `service_records_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `service_records` ADD CONSTRAINT `service_records_created_by_id_users_id_fk` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `vehicles` ADD CONSTRAINT `vehicles_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `bookings_vehicle_idx` ON `bookings` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `bookings_status_date_idx` ON `bookings` (`status`,`scheduled_date`);--> statement-breakpoint
CREATE INDEX `customers_phone_idx` ON `customers` (`phone`);--> statement-breakpoint
CREATE INDEX `customers_name_idx` ON `customers` (`name`);--> statement-breakpoint
CREATE INDEX `service_records_vehicle_date_idx` ON `service_records` (`vehicle_id`,`service_date`);--> statement-breakpoint
CREATE INDEX `service_records_date_idx` ON `service_records` (`service_date`);--> statement-breakpoint
CREATE INDEX `vehicles_customer_idx` ON `vehicles` (`customer_id`);--> statement-breakpoint
CREATE INDEX `vehicles_plate_idx` ON `vehicles` (`plate_number`);--> statement-breakpoint
CREATE INDEX `vehicles_next_service_idx` ON `vehicles` (`next_service_date`);