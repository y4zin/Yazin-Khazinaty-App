CREATE TABLE `calendarEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(220) NOT NULL,
	`details` text,
	`eventDate` varchar(10) NOT NULL,
	`endDate` varchar(10),
	`type` enum('event','reminder','appointment','birthday') NOT NULL DEFAULT 'event',
	`color` varchar(16) NOT NULL DEFAULT '#7C6CFA',
	`categoryId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `calendarEvents_id` PRIMARY KEY(`id`)
);
