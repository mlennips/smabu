namespace LIT.Smabu.API.Middlewares
{
    public sealed class RestoreRequestGate : IDisposable
    {
        private readonly SemaphoreSlim turnstile = new(1, 1);
        private readonly SemaphoreSlim resource = new(1, 1);
        private readonly SemaphoreSlim readersLock = new(1, 1);
        private int readers;

        public void Dispose()
        {
            turnstile.Dispose();
            resource.Dispose();
            readersLock.Dispose();
        }

        public async Task<IDisposable> EnterAsync(bool exclusive, CancellationToken cancellationToken)
        {
            await turnstile.WaitAsync(cancellationToken);
            if (exclusive)
            {
                try
                {
                    await resource.WaitAsync(cancellationToken);
                    return new Lease(() => { resource.Release(); turnstile.Release(); });
                }
                catch
                {
                    turnstile.Release();
                    throw;
                }
            }

            try
            {
                await readersLock.WaitAsync(cancellationToken);
                try
                {
                    if (readers == 0) await resource.WaitAsync(cancellationToken);
                    readers++;
                }
                finally { readersLock.Release(); }
            }
            finally { turnstile.Release(); }

            return new Lease(() =>
            {
                readersLock.Wait();
                try { if (--readers == 0) resource.Release(); }
                finally { readersLock.Release(); }
            });
        }

        private sealed class Lease(Action release) : IDisposable
        {
            private Action? release = release;
            public void Dispose() => Interlocked.Exchange(ref release, null)?.Invoke();
        }
    }
}
