-- Automatically provision isolated test database for local Docker setups
SELECT 'CREATE DATABASE learnquest_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'learnquest_test')\gexec
