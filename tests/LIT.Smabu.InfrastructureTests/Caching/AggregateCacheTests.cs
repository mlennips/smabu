using LIT.Smabu.Core;
using LIT.Smabu.Domain.CatalogAggregate;
using LIT.Smabu.Domain.Common;
using LIT.Smabu.Domain.CustomerAggregate;
using LIT.Smabu.Domain.InvoiceAggregate;
using LIT.Smabu.Domain.OrderAggregate;
using LIT.Smabu.Domain.PaymentAggregate;
using LIT.Smabu.Domain.Services;
using LIT.Smabu.Infrastructure.Caching;
using LIT.Smabu.Infrastructure.Messaging;
using LIT.Smabu.Infrastructure.Persistence;
using LIT.Smabu.UseCases.Customers;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using Moq;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace LIT.Smabu.InfrastructureTests.Caching
{
    [TestClass()]
    public class AggregateCacheTests
    {
        private Mock<IAggregateRepository> mockAggregateRepository = default!;
        private Mock<IAggregateRepositoryFactory> mockAggregateRepositoryFactory = default!;
        private Mock<ILogger<AggregateCache>> mockLogger = default!;
        private AggregateCache testee = default!;

        [TestInitialize]
        public void Initialize()
        {
            mockAggregateRepository = new Mock<IAggregateRepository>();
            mockAggregateRepositoryFactory = new Mock<IAggregateRepositoryFactory>();
            mockAggregateRepositoryFactory.Setup(x => x.Create())
                .Returns(mockAggregateRepository.Object);
            mockLogger = new Mock<ILogger<AggregateCache>>();

            testee = new AggregateCache(mockLogger.Object, mockAggregateRepositoryFactory.Object);
        }

        [TestMethod()]
        public async Task Handle_AggregateCreated_ShouldAddNewItemToCache()
        {
            // Arrange
            var customer = CreateCustomer();

            // Act
            await testee.Handle(new InformativeNotification.AggregateCreatedEvent(customer), new CancellationToken());

            // Assert
            var cachedCustomer = await testee.GetByAsync(customer.Id);
            Assert.IsNotNull(cachedCustomer);
            Assert.AreEqual(customer.Id, cachedCustomer.Id);
        }

        [TestMethod]
        public async Task Handle_AggregateCreated_WhenInitialCacheContainsItem_ShouldSucceed()
        {
            var catalog = new Catalog(new CatalogId(Guid.NewGuid()), "New", []);
            mockAggregateRepository.Setup(x => x.GetAllAsync<Catalog>()).ReturnsAsync([catalog]);

            await testee.Handle(new InformativeNotification.AggregateCreatedEvent(catalog), CancellationToken.None);

            Assert.AreSame(catalog, await testee.GetByAsync(catalog.Id));
        }

        [TestMethod()]
        public async Task Handle_AggregateUpdated_ShouldUpdateItemInCache()
        {
            // Arrange
            var customer = CreateCustomer();
            customer.Update("updatedName", customer.IndustryBranch, customer.MainAddress, customer.Communication,
                customer.CorporateDesign, customer.VatId, customer.PreferredPaymentMethod, customer.PaymentCondition);
            mockAggregateRepository.Setup(x => x.GetAllAsync<Customer>())
                .ReturnsAsync([CreateCustomer()]);

            // Act
            await testee.Handle(new InformativeNotification.AggregateUpdatedEvent(customer), new CancellationToken());

            // Assert
            var cachedCustomer = await testee.GetByAsync(customer.Id);
            Assert.IsNotNull(cachedCustomer);
            Assert.AreEqual(customer.Id, cachedCustomer.Id);
            Assert.AreEqual("updatedName", cachedCustomer.Name);
        }

        [TestMethod()]
        public async Task Handle_AggregateDeleted_ShouldDeleteItemInCache()
        {
            // Arrange
            var customer1 = CreateCustomer();
            var customers = new Customer[] { customer1, CreateCustomer(), CreateCustomer() };

            mockAggregateRepository.Setup(x => x.GetAllAsync<Customer>())
                .ReturnsAsync(customers);

            // Act
            await testee.Handle(new InformativeNotification.AggregateDeletedEvent(customer1), new CancellationToken());

            // Assert
            var cachedCustomers = await testee.GetAllAsync<Customer>();

            Assert.IsFalse(cachedCustomers.Any(x => x.Id == customer1.Id));
        }

        [TestMethod]
        public async Task ConcurrentReaders_WaitForCompleteInitialCache()
        {
            var invoice = Invoice.Create(new InvoiceId(Guid.NewGuid()), new CustomerId(Guid.NewGuid()), 2025,
                new Address("Name", "", "Street", "1", "12345", "City", "DE"),
                new DatePeriod(new DateOnly(2025, 1, 1), new DateOnly(2025, 1, 31)),
                Currency.EUR, TaxRate.Default, PaymentCondition.Default);
            var load = new TaskCompletionSource<Invoice[]>(TaskCreationOptions.RunContinuationsAsynchronously);
            mockAggregateRepository.Setup(x => x.GetAllAsync<Invoice>()).Returns(load.Task);

            var first = testee.GetAllAsync<Invoice>();
            var second = testee.CountAsync<Invoice>();
            Assert.IsFalse(second.IsCompleted, "A second reader must wait for the initial store load.");
            load.SetResult([invoice]);

            CollectionAssert.AreEqual(new[] { invoice }, await first);
            Assert.AreEqual(1, await second);
            mockAggregateRepository.Verify(x => x.GetAllAsync<Invoice>(), Times.Once);
        }

        [TestMethod]
        public async Task FailedInitialLoad_IsNotCachedAndCanBeRetried()
        {
            mockAggregateRepository.SetupSequence(x => x.GetAllAsync<Order>())
                .ThrowsAsync(new InvalidOperationException("store unavailable"))
                .ReturnsAsync([]);

            await Assert.ThrowsExactlyAsync<InvalidOperationException>(() => testee.GetAllAsync<Order>());
            Assert.AreEqual(0, (await testee.GetAllAsync<Order>()).Length);
            mockAggregateRepository.Verify(x => x.GetAllAsync<Order>(), Times.Exactly(2));
        }

        private static Customer CreateCustomer()
        {
            return new Customer(new CustomerId(Guid.NewGuid()), new CustomerNumber(1), "Name", "Branch", Currency.EUR,
                new Address("name1", "name2", "street", "1", "12345", "city", "country"),
                new Communication("email@email.de", "01234", "0124", "www.q.de"),
                new CorporateDesign("brand", "shortName", "slogan",
                Color.Create("#000000"), Color.Create("#111111"), null),
                "01", PaymentMethod.Default,
                PaymentCondition.Default);
        }
    }
}