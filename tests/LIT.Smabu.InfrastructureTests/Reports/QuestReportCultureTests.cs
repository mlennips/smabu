using System.Globalization;
using LIT.Smabu.Domain.Common;
using LIT.Smabu.Infrastructure.Reports;
using QuestPDF.Fluent;
using QuestPDF.Infrastructure;

namespace LIT.Smabu.InfrastructureTests.Reports;

[TestClass]
public class QuestReportCultureTests
{
    [TestMethod]
    public void GeneratePdf_UsesGermanCultureAndRestoresCallerCulture()
    {
        QuestPDF.Settings.License = LicenseType.Community;
        var original = CultureInfo.CurrentCulture;
        try
        {
            CultureInfo.CurrentCulture = CultureInfo.GetCultureInfo("en-US");
            string? amount = null;
            string? date = null;
            var document = Document.Create(container =>
            {
                amount = Currency.EUR.Format(1234.50m);
                date = new DateOnly(2026, 12, 31).ToShortDateString();
                container.Page(page => page.Content().Text("Test"));
            });

            var pdf = new QuestReport(document).GeneratePdf();

            Assert.IsTrue(pdf.Length > 0);
            Assert.AreEqual("1.234,50 €", amount?.Replace('\u00a0', ' '));
            Assert.AreEqual("31.12.2026", date);
            Assert.AreEqual("en-US", CultureInfo.CurrentCulture.Name);
        }
        finally
        {
            CultureInfo.CurrentCulture = original;
        }
    }
}
