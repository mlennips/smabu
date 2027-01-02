using System.Globalization;
using LIT.Smabu.Core;
using QuestPDF.Fluent;
using QuestPDF.Infrastructure;

namespace LIT.Smabu.Infrastructure.Reports
{
    public class QuestReport(IDocument document) : IReport
    {
        public IDocument Document { get; } = document;

        public byte[] GeneratePdf()
        {
            var originalCulture = CultureInfo.CurrentCulture;
            try
            {
                CultureInfo.CurrentCulture = CultureInfo.GetCultureInfo("de-DE");
                return Document.GeneratePdf();
            }
            finally
            {
                CultureInfo.CurrentCulture = originalCulture;
            }
        }
    }
}
