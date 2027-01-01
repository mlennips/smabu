using LIT.Smabu.Core;
using LIT.Smabu.Domain.Common;
using LIT.Smabu.Domain.CustomerAggregate;
using LIT.Smabu.Domain.InvoiceAggregate;
using LIT.Smabu.Domain.PaymentAggregate;
using LIT.Smabu.Domain.Services;
using LIT.Smabu.UseCases.Dashboards.Sales;
using Moq;

namespace LIT.Smabu.InfrastructureTests.Caching;

[TestClass]
public class SalesDashboardTests
{
    [TestMethod]
    public async Task EmptyInvoices_ProducesEmptySalesWithoutThrowing()
    {
        var cache = new Mock<IAggregateCache>();
        cache.Setup(x => x.GetAllAsync<Customer>()).ReturnsAsync([]);
        cache.Setup(x => x.GetAllAsync<Invoice>()).ReturnsAsync([]);
        var handler = new GetSalesDashboard.GetSalesDashboardHandler(new SalesStatisticsService(cache.Object), cache.Object);

        var result = await handler.Handle(new GetSalesDashboard.GetSalesDashboardQuery(), CancellationToken.None);

        Assert.IsTrue(result.IsSuccess);
        Assert.IsNotNull(result.Value);
        Assert.AreEqual(0m, result.Value.TotalSales);
        CollectionAssert.AreEqual(new[] { DateTime.Now.Year.ToString() }, result.Value.SalesByYear.ValueLabels);
        CollectionAssert.AreEqual(new[] { 0m }, result.Value.SalesByYear.Series.Single(x => x.Key == "year").Values);
        Assert.AreEqual(0, result.Value.SalesByCustomer.Count);
    }

    [TestMethod]
    public async Task FutureFiscalYear_IsIncludedInSalesDataset()
    {
        var year = DateTime.Now.Year + 1;
        var customer = new Customer(new CustomerId(Guid.NewGuid()), new CustomerNumber(1), "Name", "Branch", Currency.EUR,
            new Address("Name", "", "Street", "1", "12345", "City", "DE"),
            new Communication("email@example.test", "", "", ""),
            new CorporateDesign("Brand", "Customer", "", Color.Create("#000000"), Color.Create("#111111"), null),
            "01", PaymentMethod.Default, PaymentCondition.Default);
        var invoice = Invoice.Create(new InvoiceId(Guid.NewGuid()), customer.Id, year, customer.MainAddress,
            new DatePeriod(new DateOnly(year, 1, 1), new DateOnly(year, 1, 31)),
            Currency.EUR, TaxRate.Default, PaymentCondition.Default);
        invoice.Meta = new AggregateMeta(1, DateTime.Now, "1", "A", null, null, null);
        invoice.AddItem(new InvoiceItemId(Guid.NewGuid()), "Service", new Quantity(1, Unit.Item), 100m);
        var cache = new Mock<IAggregateCache>();
        cache.Setup(x => x.GetAllAsync<Customer>()).ReturnsAsync([customer]);
        cache.Setup(x => x.GetAllAsync<Invoice>()).ReturnsAsync([invoice]);
        var handler = new GetSalesDashboard.GetSalesDashboardHandler(new SalesStatisticsService(cache.Object), cache.Object);

        var result = await handler.Handle(new GetSalesDashboard.GetSalesDashboardQuery(), CancellationToken.None);

        Assert.IsTrue(result.IsSuccess);
        Assert.IsNotNull(result.Value);
        CollectionAssert.AreEqual(new[] { year.ToString() }, result.Value.SalesByYear.ValueLabels);
        CollectionAssert.AreEqual(new[] { 100m }, result.Value.SalesByYear.Series.Single(x => x.Key == "year").Values);
        Assert.AreEqual(100m, result.Value.SalesByCustomer.Single().Total);
    }
}
