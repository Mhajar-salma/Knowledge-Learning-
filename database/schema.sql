-- =====================================================================
-- Knowledge Learning - physical data model (MySQL 8 / MariaDB 10.6+)
-- Generated from the Sequelize models (backend/src/models).
-- The application can also create these tables itself: npm run db:sync
-- Prices are stored in cents (INTEGER) to avoid rounding errors.
-- Every table has created_at, updated_at, created_by, updated_by.
-- =====================================================================

USE `knowledge_learning`;

CREATE TABLE IF NOT EXISTS `roles` (`id` INTEGER UNSIGNED auto_increment , `name` VARCHAR(30) NOT NULL UNIQUE, `label` VARCHAR(60) NOT NULL, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `users` (`id` INTEGER UNSIGNED auto_increment , `email` VARCHAR(190) NOT NULL UNIQUE, `password_hash` VARCHAR(100) NOT NULL, `first_name` VARCHAR(80) NOT NULL, `last_name` VARCHAR(80) NOT NULL, `role_id` INTEGER UNSIGNED NOT NULL, `is_active` TINYINT(1) NOT NULL DEFAULT false, `activation_token_hash` VARCHAR(64), `activation_expires_at` DATETIME, `activated_at` DATETIME, `last_login_at` DATETIME, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `themes` (`id` INTEGER UNSIGNED auto_increment , `name` VARCHAR(100) NOT NULL, `slug` VARCHAR(120) NOT NULL UNIQUE, `description` TEXT, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `courses` (`id` INTEGER UNSIGNED auto_increment , `theme_id` INTEGER UNSIGNED NOT NULL, `title` VARCHAR(150) NOT NULL, `slug` VARCHAR(170) NOT NULL UNIQUE, `description` TEXT, `price_cents` INTEGER UNSIGNED NOT NULL, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`theme_id`) REFERENCES `themes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `lessons` (`id` INTEGER UNSIGNED auto_increment , `course_id` INTEGER UNSIGNED NOT NULL, `title` VARCHAR(150) NOT NULL, `slug` VARCHAR(170) NOT NULL UNIQUE, `position` SMALLINT UNSIGNED NOT NULL DEFAULT 1, `content` TEXT NOT NULL, `video_url` VARCHAR(255), `price_cents` INTEGER UNSIGNED NOT NULL, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `orders` (`id` INTEGER UNSIGNED auto_increment , `user_id` INTEGER UNSIGNED NOT NULL, `status` ENUM('pending', 'paid', 'cancelled', 'failed') NOT NULL DEFAULT 'pending', `total_cents` INTEGER UNSIGNED NOT NULL, `currency` VARCHAR(3) NOT NULL DEFAULT 'eur', `payment_provider` VARCHAR(20) NOT NULL, `payment_reference` VARCHAR(255) UNIQUE, `paid_at` DATETIME, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `order_items` (`id` INTEGER UNSIGNED auto_increment , `order_id` INTEGER UNSIGNED NOT NULL, `item_type` ENUM('course', 'lesson') NOT NULL, `course_id` INTEGER UNSIGNED, `lesson_id` INTEGER UNSIGNED, `label` VARCHAR(200) NOT NULL, `unit_price_cents` INTEGER UNSIGNED NOT NULL, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE SET NULL ON UPDATE CASCADE, FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE SET NULL ON UPDATE CASCADE) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `user_lessons` (`id` INTEGER UNSIGNED auto_increment , `user_id` INTEGER UNSIGNED NOT NULL, `lesson_id` INTEGER UNSIGNED NOT NULL, `order_id` INTEGER UNSIGNED, `validated_at` DATETIME, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL ON UPDATE CASCADE) ENGINE=InnoDB;

ALTER TABLE `user_lessons` ADD UNIQUE INDEX `user_lessons_user_id_lesson_id` (`user_id`, `lesson_id`);

CREATE TABLE IF NOT EXISTS `course_validations` (`id` INTEGER UNSIGNED auto_increment , `user_id` INTEGER UNSIGNED NOT NULL, `course_id` INTEGER UNSIGNED NOT NULL, `validated_at` DATETIME NOT NULL, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE) ENGINE=InnoDB;

ALTER TABLE `course_validations` ADD UNIQUE INDEX `course_validations_user_id_course_id` (`user_id`, `course_id`);

CREATE TABLE IF NOT EXISTS `certifications` (`id` INTEGER UNSIGNED auto_increment , `user_id` INTEGER UNSIGNED NOT NULL, `theme_id` INTEGER UNSIGNED NOT NULL, `certificate_code` VARCHAR(40) NOT NULL UNIQUE, `obtained_at` DATETIME NOT NULL, `created_by` INTEGER UNSIGNED, `updated_by` INTEGER UNSIGNED, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY (`theme_id`) REFERENCES `themes` (`id`) ON DELETE CASCADE ON UPDATE CASCADE) ENGINE=InnoDB;

ALTER TABLE `certifications` ADD UNIQUE INDEX `certifications_user_id_theme_id` (`user_id`, `theme_id`);
