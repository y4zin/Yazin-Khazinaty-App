CREATE TABLE `memories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(220) NOT NULL,
	`body` text,
	`memoryDate` varchar(10) NOT NULL,
	`mediaJson` text,
	`folder` varchar(180) NOT NULL DEFAULT 'ذكريات عامة',
	`mood` enum('joy','calm','love','achievement','reflection') NOT NULL DEFAULT 'joy',
	`placeId` int,
	`categoryId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `memories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `savedPlaces` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(220) NOT NULL,
	`address` text,
	`latitude` varchar(32) NOT NULL,
	`longitude` varchar(32) NOT NULL,
	`kind` enum('home','work','favorite','restaurant','travel','custom') NOT NULL DEFAULT 'custom',
	`notes` text,
	`tagsJson` text,
	`googleMapsUrl` text,
	`categoryId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `savedPlaces_id` PRIMARY KEY(`id`)
);
