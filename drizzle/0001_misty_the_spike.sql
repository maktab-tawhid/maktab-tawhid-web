CREATE TABLE `article` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`author` varchar(191) NOT NULL,
	`topic` enum('kalam','falsafe','sociology') NOT NULL,
	`audience` enum('members','public') NOT NULL DEFAULT 'public',
	`status` enum('pending','published','rejected') NOT NULL DEFAULT 'pending',
	`date_label` varchar(64) NOT NULL,
	`abstract` text NOT NULL,
	`body` mediumtext NOT NULL,
	`keywords` json NOT NULL,
	`pdf_file_id` varchar(36),
	`views` int unsigned NOT NULL DEFAULT 0,
	`featured` boolean NOT NULL DEFAULT false,
	`submitted_by` varchar(36),
	`review_note` varchar(500),
	`reviewed_by` varchar(36),
	`reviewed_at` timestamp(3),
	`published_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `article_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `book` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`author` varchar(191) NOT NULL,
	`summary` text NOT NULL,
	`topic` enum('kalam','falsafe','tarikh') NOT NULL,
	`audience` enum('maktabi','general') NOT NULL DEFAULT 'general',
	`cover_file_id` varchar(36),
	`cover_url` varchar(512),
	`pdf_file_id` varchar(36),
	`featured` boolean NOT NULL DEFAULT false,
	`published` boolean NOT NULL DEFAULT true,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `book_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `journal_issue` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`number` smallint unsigned NOT NULL,
	`title` varchar(255) NOT NULL,
	`summary` text NOT NULL,
	`highlights` json NOT NULL,
	`topic` enum('kalam','entezar') NOT NULL,
	`date_label` varchar(64) NOT NULL,
	`cover_file_id` varchar(36),
	`cover_url` varchar(512),
	`pdf_file_id` varchar(36),
	`published` boolean NOT NULL DEFAULT true,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `journal_issue_id` PRIMARY KEY(`id`),
	CONSTRAINT `journal_issue_number_unique` UNIQUE(`number`)
);
--> statement-breakpoint
CREATE TABLE `media_file` (
	`id` varchar(36) NOT NULL,
	`storage_key` varchar(255) NOT NULL,
	`original_name` varchar(255) NOT NULL,
	`content_type` varchar(64) NOT NULL,
	`kind` enum('image','pdf') NOT NULL,
	`size_bytes` int unsigned NOT NULL,
	`uploaded_by` varchar(36),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `media_file_id` PRIMARY KEY(`id`),
	CONSTRAINT `media_file_storage_key_unique` UNIQUE(`storage_key`)
);
--> statement-breakpoint
CREATE TABLE `scholar` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(191) NOT NULL,
	`title` varchar(191) NOT NULL DEFAULT '',
	`bio` text NOT NULL,
	`education` json NOT NULL,
	`duties` json NOT NULL,
	`image_file_id` varchar(36),
	`image_url` varchar(512),
	`sort_order` smallint NOT NULL DEFAULT 0,
	`published` boolean NOT NULL DEFAULT true,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `scholar_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `article_status_idx` ON `article` (`status`,`audience`,`published_at`);--> statement-breakpoint
CREATE INDEX `article_submitter_idx` ON `article` (`submitted_by`);--> statement-breakpoint
CREATE INDEX `book_pub_idx` ON `book` (`published`,`audience`);--> statement-breakpoint
CREATE INDEX `journal_pub_idx` ON `journal_issue` (`published`,`number`);--> statement-breakpoint
CREATE INDEX `media_uploader_idx` ON `media_file` (`uploaded_by`);--> statement-breakpoint
CREATE INDEX `scholar_order_idx` ON `scholar` (`published`,`sort_order`);