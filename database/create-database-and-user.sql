-- =====================================================================
-- Knowledge Learning - database and dedicated account creation.
-- Run ONCE as MySQL root:   mysql -u root -p < database/create-database-and-user.sql
--
-- Security: the application never uses "root". It connects with a
-- dedicated account "kl_app" that only has rights on the
-- knowledge_learning database, and only from the local machine.
-- Change the password below before running the script!
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `knowledge_learning`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'kl_app'@'localhost' IDENTIFIED BY 'ChangeMe!2026';

-- Rights limited to this database (no GRANT OPTION, no access to other databases).
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON `knowledge_learning`.* TO 'kl_app'@'localhost';

FLUSH PRIVILEGES;
