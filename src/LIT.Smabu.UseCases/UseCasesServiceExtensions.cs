using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using LIT.Smabu.UseCases.Backups;

namespace LIT.Smabu.UseCases
{
    public static class UseCasesServiceExtensions
    {
        public static IServiceCollection AddUseCasesServices(this IServiceCollection services)
        {
            services.TryAddSingleton(TimeProvider.System);
            services.AddScoped<CreateBackup>();
            return services;
        }
    }
}
