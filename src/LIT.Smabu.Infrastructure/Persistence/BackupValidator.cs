using System.Text.Json;
using System.Text.Json.Nodes;
using LIT.Smabu.Domain.CatalogAggregate;
using LIT.Smabu.Domain.CustomerAggregate;
using LIT.Smabu.Domain.FinancialAggregate;
using LIT.Smabu.Domain.InvoiceAggregate;
using LIT.Smabu.Domain.OfferAggregate;
using LIT.Smabu.Domain.OrderAggregate;
using LIT.Smabu.Domain.PaymentAggregate;
using LIT.Smabu.UseCases.Backups;

namespace LIT.Smabu.Infrastructure.Persistence
{
    public static class BackupValidator
    {
        private static readonly Dictionary<string, Type> AggregateTypes = new(StringComparer.Ordinal)
        {
            [nameof(Catalog)] = typeof(Catalog),
            [nameof(Customer)] = typeof(Customer),
            [nameof(AnnualFinancialStatement)] = typeof(AnnualFinancialStatement),
            [nameof(Invoice)] = typeof(Invoice),
            [nameof(Offer)] = typeof(Offer),
            [nameof(Order)] = typeof(Order),
            [nameof(Payment)] = typeof(Payment)
        };

        private static readonly Dictionary<string, string[]> RequiredFields = new(StringComparer.Ordinal)
        {
            [nameof(Catalog)] = ["Id", "Name", "Groups"],
            [nameof(Customer)] = ["Id", "Number", "Name", "IndustryBranch", "Currency", "MainAddress", "Communication", "CorporateDesign", "VatId", "PreferredPaymentMethod", "PaymentCondition"],
            [nameof(AnnualFinancialStatement)] = ["Id", "FiscalYear", "Period", "Currency", "Incomes", "Expenditures", "Status"],
            [nameof(Invoice)] = ["Id", "CustomerId", "FiscalYear", "Number", "CustomerAddress", "PerformancePeriod", "Currency", "TaxRate", "Items", "PaymentCondition"],
            [nameof(Offer)] = ["Id", "CustomerId", "Number", "CustomerAddress", "OfferDate", "ExpiresOn", "Currency", "TaxRate", "Items"],
            [nameof(Order)] = ["Id", "Number", "CustomerId", "Name", "Description", "OrderDate", "BunchKey", "References"],
            [nameof(Payment)] = ["Id", "Number", "Direction", "Details", "Payer", "Payee", "ReferenceNr", "AmountDue", "AmountPaid", "Currency", "Status", "PaymentCondition"]
        };

        public static IReadOnlyList<BackupAggregate> Validate(JsonElement root)
        {
            RejectDuplicateProperties(root);
            if (root.ValueKind != JsonValueKind.Object ||
                !root.TryGetProperty("formatVersion", out var version) || version.ValueKind != JsonValueKind.Number || !version.TryGetInt32(out var number) || number != 1 ||
                !root.TryGetProperty("createdAtUtc", out var timestamp) || timestamp.ValueKind != JsonValueKind.String || !timestamp.TryGetDateTimeOffset(out _) ||
                !root.TryGetProperty("aggregateCount", out var count) || count.ValueKind != JsonValueKind.Number || !count.TryGetInt32(out var expected) || expected < 0 ||
                !root.TryGetProperty("aggregates", out var items) || items.ValueKind != JsonValueKind.Array || items.GetArrayLength() != expected)
            {
                throw new InvalidBackupException("Ungültiges oder nicht unterstütztes Sicherungsformat.");
            }

            var result = new List<BackupAggregate>(expected);
            var keys = new HashSet<(string, Guid)>();
            foreach (var item in items.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object ||
                    !item.TryGetProperty("aggregateType", out var typeValue) || typeValue.ValueKind != JsonValueKind.String ||
                    typeValue.GetString() is not { Length: > 0 } typeName || !AggregateTypes.TryGetValue(typeName, out var type) ||
                    !item.TryGetProperty("aggregateId", out var idValue) || idValue.ValueKind != JsonValueKind.String || !idValue.TryGetGuid(out var id) || id == Guid.Empty ||
                    !item.TryGetProperty("body", out var body) || body.ValueKind != JsonValueKind.Object ||
                    !keys.Add((type.Name, id)))
                {
                    throw new InvalidBackupException("Die Sicherung enthält ungültige, unbekannte oder doppelte Datensätze.");
                }

                var normalizedBody = NormalizeLegacyPaymentMethod(type, body);
                if (RequiredFields[type.Name].Any(field => !normalizedBody.TryGetProperty(field, out var value) || value.ValueKind == JsonValueKind.Null))
                    throw new InvalidBackupException("Ein Datensatz enthält nicht alle erforderlichen Felder.");

                try
                {
                    if (AggregateJsonConverter.ConvertFromBackup(type, normalizedBody.GetRawText()).DisplayId != id)
                        throw new InvalidBackupException("Eine Datensatz-ID stimmt nicht mit ihrem Inhalt überein.");
                }
                catch (Newtonsoft.Json.JsonException)
                {
                    throw new InvalidBackupException("Ein Datensatz kann nicht gelesen werden.");
                }
                result.Add(new BackupAggregate(type.Name, id, normalizedBody));
            }
            return result;
        }

        private static JsonElement NormalizeLegacyPaymentMethod(Type aggregateType, JsonElement body)
        {
            if (aggregateType != typeof(Payment) ||
                (body.TryGetProperty("PaymentMethod", out var paymentMethod) && paymentMethod.ValueKind != JsonValueKind.Null))
            {
                return body;
            }

            var normalizedBody = JsonNode.Parse(body.GetRawText())!.AsObject();
            normalizedBody["PaymentMethod"] = new JsonObject
            {
                ["Name"] = "Unbekannt",
                ["Value"] = "Unknown",
                ["ShortName"] = ""
            };
            return JsonSerializer.SerializeToElement(normalizedBody);
        }

        private static void RejectDuplicateProperties(JsonElement element)
        {
            if (element.ValueKind == JsonValueKind.Object)
            {
                var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (var property in element.EnumerateObject())
                {
                    if (!names.Add(property.Name))
                        throw new InvalidBackupException("Die Sicherung enthält mehrdeutige JSON-Felder.");
                    RejectDuplicateProperties(property.Value);
                }
            }
            else if (element.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in element.EnumerateArray()) RejectDuplicateProperties(item);
            }
        }
    }
}
