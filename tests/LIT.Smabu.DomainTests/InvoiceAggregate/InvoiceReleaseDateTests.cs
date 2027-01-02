using LIT.Smabu.Domain.Common;
using LIT.Smabu.Domain.CustomerAggregate;
using LIT.Smabu.Domain.InvoiceAggregate;
using LIT.Smabu.Domain.PaymentAggregate;

namespace LIT.Smabu.DomainTests.InvoiceAggregate;

[TestClass]
public class InvoiceReleaseDateTests
{
    [DataTestMethod]
    [DataRow("2026-12-31T22:59:00Z", 2026, 12, 31)]
    [DataRow("2026-12-31T23:00:00Z", 2027, 1, 1)]
    [DataRow("2026-06-30T21:59:00Z", 2026, 6, 30)]
    [DataRow("2026-06-30T22:00:00Z", 2026, 7, 1)]
    public void Release_UsesBerlinDateForUtcInstants(string instant, int year, int month, int day)
    {
        var invoice = CreateInvoice();
        var releasedAt = DateTime.Parse(instant, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.AdjustToUniversal);

        var result = invoice.Release(InvoiceNumber.CreateFirst(2026), releasedAt);

        Assert.IsTrue(result.IsSuccess);
        Assert.AreEqual(releasedAt, invoice.ReleasedAt);
        Assert.AreEqual(new DateOnly(year, month, day), invoice.InvoiceDate);
    }

    [TestMethod]
    public void Release_PreservesExplicitInvoiceDate()
    {
        var invoice = CreateInvoice();
        var explicitDate = new DateOnly(2026, 12, 15);
        invoice.Update(invoice.PerformancePeriod, invoice.TaxRate, explicitDate, PaymentCondition.Default);

        var result = invoice.Release(InvoiceNumber.CreateFirst(2026), new DateTime(2026, 12, 31, 23, 30, 0, DateTimeKind.Utc));

        Assert.IsTrue(result.IsSuccess);
        Assert.AreEqual(explicitDate, invoice.InvoiceDate);
    }

    [TestMethod]
    public void Release_PreservesLegacyUnspecifiedDate()
    {
        var invoice = CreateInvoice();
        var releasedAt = new DateTime(2026, 12, 31, 23, 30, 0, DateTimeKind.Unspecified);

        var result = invoice.Release(InvoiceNumber.CreateFirst(2026), releasedAt);

        Assert.IsTrue(result.IsSuccess);
        Assert.AreEqual(new DateOnly(2026, 12, 31), invoice.InvoiceDate);
    }

    private static Invoice CreateInvoice()
    {
        var invoice = Invoice.Create(new InvoiceId(Guid.NewGuid()), new CustomerId(Guid.NewGuid()), 2026,
            new Address("Name", "", "Street", "1", "12345", "City", "DE"),
            new DatePeriod(new DateOnly(2026, 1, 1), new DateOnly(2026, 1, 31)),
            Currency.EUR, TaxRate.Default, PaymentCondition.Default);
        invoice.AddItem(new InvoiceItemId(Guid.NewGuid()), "Service", new Quantity(1, Unit.Item), 1);
        return invoice;
    }
}
