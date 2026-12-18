using LIT.Smabu.UseCases.Backups;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using Moq;
using System.Text.Json;

namespace LIT.Smabu.InfrastructureTests.Backups
{
    [TestClass]
    public class CreateBackupTests
    {
        [TestMethod]
        public async Task ExecuteAsync_PreservesAllDocumentsAndAddsVersionedMetadata()
        {
            var timestamp = new DateTimeOffset(2026, 12, 17, 15, 30, 0, TimeSpan.Zero);
            var clock = new Mock<TimeProvider>();
            clock.Setup(x => x.GetUtcNow()).Returns(timestamp);
            var id = Guid.NewGuid();
            using var document = JsonDocument.Parse("""{"amount":123.45,"optional":null,"items":[{"text":"unchanged"}]}""");
            IReadOnlyList<BackupAggregate> aggregates = [
                new("Invoice", id, document.RootElement.Clone()),
                new("FutureAggregate", id, document.RootElement.Clone())
            ];
            using var cancellation = new CancellationTokenSource();
            var reader = new Mock<IBackupReader>(MockBehavior.Strict);
            reader.Setup(x => x.ReadAsync(cancellation.Token)).ReturnsAsync(aggregates);

            var backup = await new CreateBackup(reader.Object, clock.Object).ExecuteAsync(cancellation.Token);

            Assert.AreEqual(1, backup.FormatVersion);
            Assert.AreEqual(timestamp, backup.CreatedAtUtc);
            Assert.AreEqual(TimeSpan.Zero, backup.CreatedAtUtc.Offset);
            Assert.AreEqual(2, backup.AggregateCount);
            Assert.AreSame(aggregates, backup.Aggregates);
            Assert.AreEqual(123.45m, backup.Aggregates[0].Body.GetProperty("amount").GetDecimal());
            Assert.AreEqual(JsonValueKind.Null, backup.Aggregates[0].Body.GetProperty("optional").ValueKind);
            Assert.AreEqual("unchanged", backup.Aggregates[1].Body.GetProperty("items")[0].GetProperty("text").GetString());
            reader.Verify(x => x.ReadAsync(cancellation.Token), Times.Once);
        }

        [TestMethod]
        public async Task ExecuteAsync_EmptyDatabaseProducesValidEmptyBackup()
        {
            var reader = new Mock<IBackupReader>();
            reader.Setup(x => x.ReadAsync(CancellationToken.None)).ReturnsAsync(Array.Empty<BackupAggregate>());

            var backup = await new CreateBackup(reader.Object, TimeProvider.System).ExecuteAsync(CancellationToken.None);

            Assert.AreEqual(1, backup.FormatVersion);
            Assert.AreEqual(0, backup.AggregateCount);
            Assert.AreEqual(0, backup.Aggregates.Count);
        }

        [TestMethod]
        public async Task ExecuteAsync_DatabaseFailureIsNotReportedAsAnEmptyBackup()
        {
            var failure = new InvalidOperationException("Database unavailable");
            var reader = new Mock<IBackupReader>();
            reader.Setup(x => x.ReadAsync(CancellationToken.None)).ThrowsAsync(failure);

            var actual = await Assert.ThrowsExactlyAsync<InvalidOperationException>(
                () => new CreateBackup(reader.Object, TimeProvider.System).ExecuteAsync(CancellationToken.None));

            Assert.AreSame(failure, actual);
        }

        [TestMethod]
        public async Task ExecuteAsync_PropagatesCancellation()
        {
            using var cancellation = new CancellationTokenSource();
            cancellation.Cancel();
            var reader = new Mock<IBackupReader>();
            reader.Setup(x => x.ReadAsync(cancellation.Token)).ThrowsAsync(new OperationCanceledException(cancellation.Token));

            var actual = await Assert.ThrowsExactlyAsync<OperationCanceledException>(
                () => new CreateBackup(reader.Object, TimeProvider.System).ExecuteAsync(cancellation.Token));

            Assert.AreEqual(cancellation.Token, actual.CancellationToken);
        }
    }
}
