<?php

namespace App\Console\Commands;

use App\Services\SecurityLogger;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Throwable;

class BackupDatabaseCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'app:backup-db
        {--keep=7 : Number of recent backups to retain}
        {--disk= : Filesystem disk (defaults to filesystems.backup_disk, e.g. local or s3)}
        {--encrypt : Encrypt the compressed backup archive with Laravel APP_KEY}';

    /**
     * The console command description.
     */
    protected $description = 'Create a compressed (and optionally encrypted) database backup to local or cloud storage.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $keep = max(1, (int) $this->option('keep'));
        $disk = (string) ($this->option('disk') ?: config('filesystems.backup_disk', 'local'));
        $shouldEncrypt = (bool) ($this->option('encrypt') || $disk === 's3');
        $timestamp = now()->format('Y-m-d_His');
        $backupDir = 'backups';
        $extension = $shouldEncrypt ? '.json.gz.enc' : '.json.gz';
        $filename = "ember_backup_{$timestamp}{$extension}";
        $relativePath = "{$backupDir}/{$filename}";

        try {
            $connection = config('database.default');
            $tables = $this->resolveTableNames();

            $snapshot = [
                'app' => config('app.name'),
                'connection' => $connection,
                'created_at' => now()->toISOString(),
                'tables' => [],
            ];

            foreach ($tables as $table) {
                if (in_array($table, ['personal_access_tokens', 'password_reset_tokens', 'sessions'], true)) {
                    $snapshot['tables'][$table] = [];
                    continue;
                }
                $snapshot['tables'][$table] = DB::table($table)->get()->map(fn ($row) => (array) $row)->all();
            }

            $encoded = json_encode($snapshot, JSON_THROW_ON_ERROR);
            $compressed = gzencode($encoded, 9);
            if ($compressed === false) {
                $this->error('Failed to compress backup archive.');
                return self::FAILURE;
            }

            $payload = $shouldEncrypt
                ? Crypt::encryptString(base64_encode($compressed))
                : $compressed;

            Storage::disk($disk)->put($relativePath, $payload);
            $this->pruneOldBackups($disk, $backupDir, $keep);

            SecurityLogger::event('backup.created', [
                'disk' => $disk,
                'encrypted' => $shouldEncrypt,
                'file' => $relativePath,
                'bytes' => strlen($payload),
                'tables' => count($tables),
            ]);

            $this->info("Backup created on [{$disk}]: {$relativePath}");
            return self::SUCCESS;
        } catch (Throwable $e) {
            SecurityLogger::event('backup.failed', [
                'disk' => $disk,
                'error' => SecurityLogger::safeExceptionMessage($e),
            ]);
            $this->error('Backup failed: ' . $e->getMessage());
            return self::FAILURE;
        }
    }

    /**
     * Resolve table names safely across MySQL and SQLite drivers.
     *
     * @return list<string>
     */
    protected function resolveTableNames(): array
    {
        return array_values(array_map(
            fn ($item) => is_array($item) ? (string) ($item['name'] ?? reset($item)) : (string) $item,
            Schema::getTables()
        ));
    }

    /**
     * Remove oldest backups beyond retention limit.
     */
    protected function pruneOldBackups(string $disk, string $backupDir, int $keep): void
    {
        $files = collect(Storage::disk($disk)->files($backupDir))
            ->filter(fn (string $path) => str_ends_with($path, '.json.gz') || str_ends_with($path, '.json.gz.enc'))
            ->sortDesc()
            ->values();

        foreach ($files->slice($keep) as $staleFile) {
            Storage::disk($disk)->delete($staleFile);
        }
    }
}
