# Production Security & Deployment Checklist

This document covers host, database, cloud storage, and network controls that sit outside the application repository.

## 1. Environment & Secret Rotation (Mandatory Before First Deploy)
1. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
2. Generate unique secrets on the production host (never reuse repository defaults):
   - `php artisan key:generate`
   - Set `APP_ENV=production` and `APP_DEBUG=false`.
   - Set a fresh 48+ character hex string for `REVERB_APP_SECRET` (never expose it in `frontend/`).
   - Set `REVERB_ALLOWED_ORIGINS="https://app.emberchat.dev"` and `SANCTUM_STATEFUL_DOMAINS="app.emberchat.dev"`.
   - Set `SESSION_SECURE_COOKIE=true` and `SESSION_SAME_SITE=lax` over HTTPS.
   - Ensure `VITE_ENABLE_DEMO_MODE="false"`.

## 2. Database Least Privilege & Root Hardening
1. The application connects using a dedicated least-privilege MySQL user (`ember_app`), **never `root`**.
2. On the database host, enforce a strong password or `auth_socket` plugin for `root@localhost` (on local Laragon dev hosts, update Laragon's phpMyAdmin config if you change `root` password so local tools stay synced):
   ```sql
   ALTER USER 'root'@'localhost' IDENTIFIED BY '<STRONG_RANDOM_PASSWORD>';
   CREATE USER IF NOT EXISTS 'ember_app'@'127.0.0.1' IDENTIFIED BY '<APP_RANDOM_PASSWORD>';
   GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER, REFERENCES ON ember_chat.* TO 'ember_app'@'127.0.0.1';
   FLUSH PRIVILEGES;
   ```

## 3. Encrypted Offsite Backups (S3 / Compatible Object Storage)
1. Configure `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, and `BACKUP_DISK=s3` in `backend/.env`.
2. Laravel's scheduler (`routes/console.php`) runs `app:backup-db --keep=7` daily. When targeting `s3` or passing `--encrypt`, archives are gzipped, encrypted via `APP_KEY` (`Crypt::encryptString`), and exclude ephemeral token/session tables.
3. Run a test restore quarterly into an isolated staging database to verify backup integrity.

## 4. Network, Edge WAF, TLS & Log Monitoring
1. Deploy behind Nginx using `deploy/nginx/emberchat.conf` (TLS 1.2/1.3, HSTS, strict CSP, edge rate limits on `/api/login` & `/api/register`).
2. Restrict firewall ports: only allow `80/443` publicly; keep MySQL (`3306`), Redis (`6379`), and Reverb internal port (`8080`) bound to `127.0.0.1` / private VPC.
3. Forward `backend/storage/logs/security-*.log` to your SIEM or log aggregator and alert on spikes in `auth.login_failed`, `access.denied`, and `429` responses.

## 5. Honest Scope Note
Software security is continuous: no single checklist guarantees absolute immunity against future zero-days, misconfigured cloud IAM roles, or compromised client devices. Keep Composer (`composer audit`), npm (`npm audit`), OS packages, and periodic external penetration testing up to date.
