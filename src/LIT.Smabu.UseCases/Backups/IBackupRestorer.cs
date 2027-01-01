using System.Text.Json;

namespace LIT.Smabu.UseCases.Backups
{
    public interface IBackupRestorer
    {
        Task RestoreAsync(JsonElement backup, CancellationToken cancellationToken);
    }

    public sealed class InvalidBackupException(string message) : Exception(message);
}
