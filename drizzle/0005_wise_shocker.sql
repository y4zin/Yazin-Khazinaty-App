ALTER TABLE `userPreferences` ADD `language` varchar(8) DEFAULT 'ar' NOT NULL;--> statement-breakpoint
ALTER TABLE `userPreferences` ADD `guideDismissed` int DEFAULT 0 NOT NULL;