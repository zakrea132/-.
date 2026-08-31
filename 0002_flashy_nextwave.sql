CREATE TABLE `contentBlocks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`kind` enum('banner','button','text','image') NOT NULL DEFAULT 'banner',
	`title` varchar(180) NOT NULL,
	`subtitle` varchar(240),
	`body` text,
	`buttonLabel` varchar(100),
	`buttonUrl` text,
	`imageUrl` text,
	`imageKey` varchar(512),
	`isVisible` boolean NOT NULL DEFAULT true,
	`displayOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contentBlocks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `content_blocks_visible_order_idx` ON `contentBlocks` (`isVisible`,`displayOrder`);