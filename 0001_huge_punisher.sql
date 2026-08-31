CREATE TABLE `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`imageUrl` text,
	`imageKey` varchar(512),
	`isVisible` boolean NOT NULL DEFAULT true,
	`displayOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoryId` int,
	`name` varchar(160) NOT NULL,
	`description` text,
	`price` int NOT NULL,
	`imageUrl` text,
	`imageKey` varchar(512),
	`badge` enum('new','popular','available','soldout') NOT NULL DEFAULT 'available',
	`isVisible` boolean NOT NULL DEFAULT true,
	`isAvailable` boolean NOT NULL DEFAULT true,
	`displayOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storeSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storeName` varchar(160) NOT NULL,
	`heroLabel` varchar(160) NOT NULL,
	`heroTitle` text NOT NULL,
	`heroDescription` text NOT NULL,
	`announcement` text,
	`logoUrl` text,
	`logoKey` varchar(512),
	`primaryColor` varchar(16) NOT NULL,
	`secondaryColor` varchar(16) NOT NULL,
	`accentColor` varchar(16) NOT NULL,
	`whatsappNumber` varchar(32) NOT NULL,
	`phoneNumber` varchar(32) NOT NULL,
	`address` text NOT NULL,
	`mapUrl` text NOT NULL,
	`aboutText` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `storeSettings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `products` ADD CONSTRAINT `products_categoryId_categories_id_fk` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `categories_visible_order_idx` ON `categories` (`isVisible`,`displayOrder`);--> statement-breakpoint
CREATE INDEX `products_category_idx` ON `products` (`categoryId`);--> statement-breakpoint
CREATE INDEX `products_visible_order_idx` ON `products` (`isVisible`,`displayOrder`);