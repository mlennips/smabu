using LIT.Smabu.Infrastructure.Identity.Services;
using LIT.Smabu.Infrastructure.Messaging;
using LIT.Smabu.Infrastructure.Persistence;
using LIT.Smabu.Infrastructure.Reports;
using LIT.Smabu.Core;
using LIT.Smabu.UseCases.Base;
using LIT.Smabu.UseCases.SeedData;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using LIT.Smabu.UseCases;
using LIT.Smabu.Infrastructure.Caching;
using Npgsql;

namespace LIT.Smabu.Infrastructure
{
    public static class InfrastructureServiceExtensions
    {
        public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfigurationManager configuration)
        {
            RegisterMediatR(services);
            services.AddScoped<ICurrentUser, CurrentUserService>();
            services.AddScoped<IDomainEventDispatcher, DomainEventDispatcher>();
            RegisterAggregateRepository(services, configuration);
            RegisterAggregateCache(services);
            RegisterUnitOfWork(services);
            RegisterReportService(services, configuration);

            return services;
        }

        private static void RegisterReportService(IServiceCollection services, IConfigurationManager configuration)
        {
            IConfiguration reportConfig = configuration.GetSection("Reports");
            services.Configure<ReportsConfig>(reportConfig);
            services.AddSingleton(reportConfig.Get<ReportsConfig>()!);
            services.AddScoped<IReportFactory, QuestReportFactory>();
        }

        public static async Task InitializePostgresDatabaseAsync(this IApplicationBuilder app, CancellationToken cancellationToken = default)
        {
            var initializer = app.ApplicationServices.GetRequiredService<PostgresDatabaseInitializer>();
            await initializer.InitializeAsync(cancellationToken);
        }

        public static async Task SeedDatabaseAsync(this IApplicationBuilder app)
        {
            using var scope = app.ApplicationServices.CreateScope();
            var aggregateRepository = scope.ServiceProvider.GetRequiredService<IAggregateRepository>();

            var initialSeed = new InitialSeed(aggregateRepository);
            await initialSeed.StartAsync();

            var legacyImporter = new ImportLegacyData(aggregateRepository);
            await legacyImporter.StartAsync();
        }

        private static void RegisterAggregateRepository(IServiceCollection services, IConfiguration configuration)
        {
            services.AddSingleton(_ =>
            {
                var connectionString = configuration.GetConnectionString("smabu")
                    ?? throw new InvalidOperationException("The PostgreSQL connection string 'smabu' is missing.");
                return NpgsqlDataSource.Create(connectionString);
            });
            services.AddSingleton<PostgresDatabaseInitializer>();
            services.AddSingleton<IAggregateRepositoryFactory, AggregateRepositoryFactory>();
            services.AddScoped<IAggregateRepository, PostgresAggregateRepository>();
            services.AddScoped<LIT.Smabu.UseCases.Backups.IBackupReader, PostgresBackupReader>();
            services.AddScoped<LIT.Smabu.UseCases.Backups.IBackupRestorer, PostgresBackupRestorer>();
        }

        private static void RegisterAggregateCache(IServiceCollection services)
        {
            services.AddSingleton<AggregateCache>();
            services.AddSingleton<IAggregateCache>(provider => provider.GetRequiredService<AggregateCache>());
        }

        private static void RegisterUnitOfWork(IServiceCollection services)
        {
            services.AddScoped<IUnitOfWork, UnitOfWork>();
        }

        private static void RegisterMediatR(IServiceCollection services)
        {
            var assemblies = AppDomain.CurrentDomain.GetAssemblies()
                .Where(x => x.ManifestModule.Name?.StartsWith("LIT.Smabu") ?? false).ToArray();

            services.AddMediatR(cfg => {
                cfg.RegisterServicesFromAssemblies(assemblies);
                cfg.AddOpenBehavior(typeof(UnitOfWorkBehavior<,>));
            });
        }
    }
}
