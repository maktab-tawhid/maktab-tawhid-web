CREATE TABLE `chat_conversation` (
	`id` varchar(36) NOT NULL,
	`secret_hash` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(191),
	`user_id` varchar(36),
	`status` enum('open','closed') NOT NULL DEFAULT 'open',
	`unread_for_admin` int unsigned NOT NULL DEFAULT 0,
	`last_message_at` timestamp(3) NOT NULL DEFAULT (now()),
	`last_admin_reply_at` timestamp(3),
	`notified_at` timestamp(3),
	`ip_hash` varchar(64),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `chat_conversation_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `chat_message` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`conversation_id` varchar(36) NOT NULL,
	`sender` enum('visitor','admin') NOT NULL,
	`admin_id` varchar(36),
	`body` text NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `chat_message_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `chat_conv_activity_idx` ON `chat_conversation` (`last_message_at`);--> statement-breakpoint
CREATE INDEX `chat_conv_ip_idx` ON `chat_conversation` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `chat_msg_conv_idx` ON `chat_message` (`conversation_id`,`id`);