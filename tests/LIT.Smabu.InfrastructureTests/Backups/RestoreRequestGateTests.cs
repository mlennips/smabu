using LIT.Smabu.API.Middlewares;

namespace LIT.Smabu.InfrastructureTests.Backups
{
    [TestClass]
    public class RestoreRequestGateTests
    {
        [TestMethod]
        public async Task Restore_WaitsForReadersAndBlocksNewRequestsUntilFinished()
        {
            using var gate = new RestoreRequestGate();
            using var first = await gate.EnterAsync(false, CancellationToken.None);
            using var second = await gate.EnterAsync(false, CancellationToken.None);
            var writer = gate.EnterAsync(true, CancellationToken.None);
            Assert.IsFalse(writer.IsCompleted);
            var nextReader = gate.EnterAsync(false, CancellationToken.None);
            Assert.IsFalse(nextReader.IsCompleted);

            first.Dispose();
            Assert.IsFalse(writer.IsCompleted);
            second.Dispose();
            using var exclusive = await writer.WaitAsync(TimeSpan.FromSeconds(5));
            Assert.IsFalse(nextReader.IsCompleted);
            exclusive.Dispose();
            using var after = await nextReader.WaitAsync(TimeSpan.FromSeconds(5));
        }

        [TestMethod]
        public async Task CancelledWriter_DoesNotBlockSubsequentRequests()
        {
            using var gate = new RestoreRequestGate();
            using var first = await gate.EnterAsync(false, CancellationToken.None);
            using var cancellation = new CancellationTokenSource();
            var writer = gate.EnterAsync(true, cancellation.Token);
            cancellation.Cancel();
            await Assert.ThrowsExactlyAsync<OperationCanceledException>(() => writer);
            using var reader = await gate.EnterAsync(false, CancellationToken.None).WaitAsync(TimeSpan.FromSeconds(5));
        }
    }
}
