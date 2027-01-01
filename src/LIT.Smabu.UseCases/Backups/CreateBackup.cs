namespace LIT.Smabu.UseCases.Backups
{
    public sealed class CreateBackup(IBackupReader reader, TimeProvider timeProvider)
    {
        public async Task<BackupResponse> ExecuteAsync(CancellationToken cancellationToken)
        {
            var createdAt = timeProvider.GetUtcNow();
            var aggregates = await reader.ReadAsync(cancellationToken);
            return new BackupResponse(1, createdAt, aggregates.Count, aggregates);
        }
    }
}
