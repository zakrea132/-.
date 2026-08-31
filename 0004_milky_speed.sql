CREATE TABLE `promotions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mediaType` enum('image','video') NOT NULL DEFAULT 'image',
	`mediaUrl` text NOT NULL,
	`mediaKey` varchar(512),
	`title` varchar(180),
	`subtitle` varchar(240),
	`buttonLabel` varchar(100),
	`buttonUrl` text,
	`durationSeconds` int NOT NULL DEFAULT 5,
	`isVisible` boolean NOT NULL DEFAULT true,
	`displayOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `promotions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `promotions_visible_order_idx` ON `promotions` (`isVisible`,`displayOrder`);