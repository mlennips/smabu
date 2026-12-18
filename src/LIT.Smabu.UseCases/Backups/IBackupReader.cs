namespace LIT.Smabu.UseCases.Backups
{
    public interface IBackupReader
    {
        Task<IReadOnlyList<BackupAggregate>> ReadAsync(CancellationToken cancellationToken);
    }
}
