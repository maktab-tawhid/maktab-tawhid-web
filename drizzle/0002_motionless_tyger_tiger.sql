CREATE TABLE `message` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`kind` enum('contact','comment') NOT NULL,
	`status` enum('new','read','archived','pending','approved','rejected') NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(191) NOT NULL,
	`subject` varchar(200),
	`body` text NOT NULL,
	`article_id` int unsigned,
	`user_id` varchar(36),
	`ip_hash` varchar(64),
	`handled_by` varchar(36),
	`handled_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `message_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `prayer_time` (
	`month` tinyint unsigned NOT NULL,
	`day` tinyint unsigned NOT NULL,
	`fajr` varchar(5) NOT NULL,
	`sunrise` varchar(5) NOT NULL,
	`dhuhr` varchar(5) NOT NULL,
	`sunset` varchar(5) NOT NULL,
	`maghrib` varchar(5) NOT NULL,
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `prayer_time_month_day_pk` PRIMARY KEY(`month`,`day`)
);
--> statement-breakpoint
CREATE TABLE `site_setting` (
	`key` varchar(64) NOT NULL,
	`value` json NOT NULL,
	`updated_by` varchar(36),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `site_setting_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE INDEX `message_inbox_idx` ON `message` (`kind`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `message_article_idx` ON `message` (`article_id`,`status`);--> statement-breakpoint
CREATE INDEX `message_ip_idx` ON `message` (`ip_hash`,`created_at`);