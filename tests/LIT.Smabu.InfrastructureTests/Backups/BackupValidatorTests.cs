using System.Text.Json;
using System.Text.Json.Nodes;
using LIT.Smabu.Core;
using LIT.Smabu.Domain.CatalogAggregate;
using LIT.Smabu.Domain.Common;
using LIT.Smabu.Domain.CustomerAggregate;
using LIT.Smabu.Domain.FinancialAggregate;
using LIT.Smabu.Domain.InvoiceAggregate;
using LIT.Smabu.Domain.OfferAggregate;
using LIT.Smabu.Domain.OrderAggregate;
using LIT.Smabu.Domain.PaymentAggregate;
using LIT.Smabu.Infrastructure.Persistence;
using LIT.Smabu.UseCases.Backups;

namespace LIT.Smabu.InfrastructureTests.Backups
{
    [TestClass]
    public class BackupValidatorTests
    {
        [TestMethod]
        public void Validate_AcceptsExportedAggregateAndPreservesUnknownFields()
        {
            var catalog = new Catalog(new CatalogId(Guid.NewGuid()), "Test", []);
            var body = JsonNode.Parse(AggregateJsonConverter.ConvertToJson(catalog))!.AsObject();
            body["futureField"] = "preserved";
            var root = Backup(new { aggregateType = "Catalog", aggregateId = catalog.Id.Value, body });

            var result = BackupValidator.Validate(root);

            Assert.AreEqual(1, result.Count);
            Assert.AreEqual(catalog.Id.Value, result[0].AggregateId);
            Assert.AreEqual("Test", result[0].Body.GetProperty("Name").GetString());
            Assert.AreEqual("preserved", result[0].Body.GetProperty("futureField").GetString());
        }

        [TestMethod]
        public void Validate_RejectsWrongVersionCountAndInvalidMetadata()
        {
            foreach (var json in new[]
            {
                "{\"formatVersion\":2,\"createdAtUtc\":\"2026-01-01T00:00:00Z\",\"aggregateCount\":0,\"aggregates\":[]}",
                "{\"formatVersion\":1,\"createdAtUtc\":\"2026-01-01T00:00:00Z\",\"aggregateCount\":1,\"aggregates\":[]}",
                "{\"formatVersion\":\"1\",\"createdAtUtc\":\"2026-01-01T00:00:00Z\",\"aggregateCount\":0,\"aggregates\":[]}"
            })
            {
                using var document = JsonDocument.Parse(json);
                Assert.ThrowsExactly<InvalidBackupException>(() => BackupValidator.Validate(document.RootElement));
            }
        }

        [TestMethod]
        public void Validate_RejectsUnknownDuplicateAndMismatchedAggregates()
        {
            var catalog = new Catalog(new CatalogId(Guid.NewGuid()), "Test", []);
            using var body = JsonDocument.Parse(AggregateJsonConverter.ConvertToJson(catalog));
            var valid = new { aggregateType = "Catalog", aggregateId = catalog.Id.Value, body = body.RootElement };
            var unknown = new { aggregateType = "Unknown", aggregateId = catalog.Id.Value, body = body.RootElement };
            var mismatch = new { aggregateType = "Catalog", aggregateId = Guid.NewGuid(), body = body.RootElement };

            Assert.ThrowsExactly<InvalidBackupException>(() => BackupValidator.Validate(Backup(unknown)));
            Assert.ThrowsExactly<InvalidBackupException>(() => BackupValidator.Validate(Backup(valid, valid)));
            Assert.ThrowsExactly<InvalidBackupException>(() => BackupValidator.Validate(Backup(mismatch)));
        }

        [TestMethod]
        public void Validate_AcceptsEmptyBackup()
        {
            Assert.AreEqual(0, BackupValidator.Validate(Backup()).Count);
        }

        [TestMethod]
        public void Validate_RejectsAmbiguousPropertiesAndUnsupportedTypes()
        {
            using var duplicate = JsonDocument.Parse("{\"formatVersion\":1,\"FormatVersion\":1,\"createdAtUtc\":\"2026-01-01T00:00:00Z\",\"aggregateCount\":0,\"aggregates\":[]}");
            Assert.ThrowsExactly<InvalidBackupException>(() => BackupValidator.Validate(duplicate.RootElement));

            var customer = Customer.Create(new CustomerId(Guid.NewGuid()), new CustomerNumber(1), "Test", "");
            var body = JsonNode.Parse(AggregateJsonConverter.ConvertToJson(customer))!.AsObject();
            body["MainAddress"] = new JsonObject { ["$type"] = "System.IO.FileInfo, System.IO.FileSystem" };
            var backup = Backup(new { aggregateType = "Customer", aggregateId = customer.Id.Value, body });
            Assert.ThrowsExactly<InvalidBackupException>(() => BackupValidator.Validate(backup));
        }

        [TestMethod]
        public void Validate_AcceptsEachExportedAggregateType()
        {
            var customer = Customer.Create(new CustomerId(Guid.NewGuid()), new CustomerNumber(1), "Test", "");
            var address = customer.MainAddress;
            var catalog = Catalog.Create(new CatalogId(Guid.NewGuid()), "Catalog");
            var groupId = new CatalogGroupId(Guid.NewGuid());
            catalog.AddGroup(groupId, "Group", "Description");
            catalog.AddItem(new CatalogItemId(Guid.NewGuid()), groupId, "Item", "Description");
            var invoice = Invoice.Create(new InvoiceId(Guid.NewGuid()), customer.Id, 2026, address,
                new DatePeriod(new DateOnly(2026, 1, 1), new DateOnly(2026, 1, 31)), Currency.EUR, TaxRate.Default, PaymentCondition.Default);
            invoice.AddItem(new InvoiceItemId(Guid.NewGuid()), "Line", new Quantity(2, Unit.Item), 12.50m);
            var offer = Offer.Create(new OfferId(Guid.NewGuid()), customer.Id, new OfferNumber(1), address, Currency.EUR, TaxRate.Default);
            offer.AddItem(new OfferItemId(Guid.NewGuid()), "Line", new Quantity(2, Unit.Item), 12.50m);
            IAggregateRoot[] aggregates = [
                customer,
                catalog,
                AnnualFinancialStatement.Create(new AnnualFinancialStatementId(Guid.NewGuid()), 2026),
                invoice,
                offer,
                Order.Create(new OrderId(Guid.NewGuid()), new OrderNumber(1), customer.Id, "Order", new DateOnly(2026, 1, 1)),
                Payment.CreateOutgoing(new PaymentId(Guid.NewGuid()), new PaymentNumber(1), "", "", "", "", null, 10, null, PaymentMethod.Default, PaymentCondition.Default)
            ];
            var items = aggregates.Select(a => new
            {
                aggregateType = a.GetType().Name,
                aggregateId = a.DisplayId,
                body = JsonNode.Parse(AggregateJsonConverter.ConvertToJson(a))
            }).Cast<object>().ToArray();

            var validated = BackupValidator.Validate(Backup(items));

            Assert.AreEqual(aggregates.Length, validated.Count);
            CollectionAssert.AreEquivalent(aggregates.Select(a => a.DisplayId).ToArray(), validated.Select(a => a.AggregateId).ToArray());
        }

        [TestMethod]
        public void Validate_RejectsMissingRequiredBodyFields()
        {
            var id = Guid.NewGuid();
            var incomplete = new { aggregateType = "Customer", aggregateId = id, body = new { Id = new { Value = id } } };
            Assert.ThrowsExactly<InvalidBackupException>(() => BackupValidator.Validate(Backup(incomplete)));
        }

        [TestMethod]
        public void Validate_DefaultsMissingPaymentMethodToUnknown()
        {
            var payment = Payment.CreateOutgoing(new PaymentId(Guid.NewGuid()), new PaymentNumber(1), "", "", "", "", null, 10, null,
                PaymentMethod.Default, PaymentCondition.Default);
            var body = JsonNode.Parse(AggregateJsonConverter.ConvertToJson(payment))!.AsObject();
            body.Remove("PaymentMethod");
            var item = new { aggregateType = "Payment", aggregateId = payment.Id.Value, body };

            var validated = BackupValidator.Validate(Backup(item));
            var restoredPayment = (Payment)AggregateJsonConverter.ConvertFromBackup(typeof(Payment), validated[0].Body.GetRawText());

            Assert.AreEqual("Unknown", restoredPayment.PaymentMethod.Value);
            Assert.AreEqual("Unknown", validated[0].Body.GetProperty("PaymentMethod").GetProperty("Value").GetString());
        }

        private static JsonElement Backup(params object[] aggregates) => JsonSerializer.SerializeToElement(new
        {
            formatVersion = 1,
            createdAtUtc = DateTimeOffset.UtcNow,
            aggregateCount = aggregates.Length,
            aggregates
        });
    }
}
