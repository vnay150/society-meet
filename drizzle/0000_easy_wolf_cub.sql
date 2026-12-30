CREATE TABLE `blocks` (
	`actor` text NOT NULL,
	`target` text NOT NULL,
	PRIMARY KEY(`actor`, `target`)
);
--> statement-breakpoint
CREATE TABLE `chats` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sender` text NOT NULL,
	`target` text NOT NULL,
	`body` text NOT NULL,
	`at` integer NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sent` ON `chats` (`sender`,`target`,`id`);--> statement-breakpoint
CREATE INDEX `received` ON `chats` (`target`,`sender`,`id`);--> statement-breakpoint
CREATE TABLE `circles` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`admin` text NOT NULL,
	`invite` text,
	`expires` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `circles_invite_unique` ON `circles` (`invite`);--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`account` text NOT NULL,
	`room` text NOT NULL,
	`name` text NOT NULL,
	`face` integer NOT NULL,
	`bio` text NOT NULL,
	`topics` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `members_account_unique` ON `members` (`account`);--> statement-breakpoint
CREATE INDEX `membership` ON `members` (`room`);--> statement-breakpoint
CREATE TABLE `pairs` (
	`lo` text NOT NULL,
	`hi` text NOT NULL,
	`sender` text NOT NULL,
	`state` text NOT NULL,
	PRIMARY KEY(`lo`, `hi`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`actor` text NOT NULL,
	`target` text NOT NULL,
	`reason` text NOT NULL
);
