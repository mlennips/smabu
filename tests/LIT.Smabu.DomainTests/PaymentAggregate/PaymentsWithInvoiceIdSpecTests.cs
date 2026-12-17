using System;
using System.Linq;
using System.Linq.Expressions;
using LIT.Smabu.Domain.InvoiceAggregate;
using LIT.Smabu.Domain.PaymentAggregate;
using LIT.Smabu.Domain.PaymentAggregate.Specifications;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace LIT.Smabu.DomainTests.PaymentAggregate
{
    [TestClass]
    public class PaymentsWithInvoiceIdSpecTests
    {
        [TestMethod]
        public void PaymentsForFiscalYearSpec_ShouldIncludeOnlyIncomingPaidPaymentsFromFiscalYear()
        {
            var fiscalYear = 2025;
            var spec = new PaymentsForFiscalYearSpec(fiscalYear);
            var incoming = Payment.CreateIncoming(
                new PaymentId(Guid.NewGuid()), new PaymentNumber(1234), "Test", "Kunde", "",
                new LIT.Smabu.Domain.CustomerAggregate.CustomerId(Guid.NewGuid()),
                new LIT.Smabu.Domain.InvoiceAggregate.InvoiceId(Guid.NewGuid()),
                "INV-1", new DateTime(fiscalYear, 1, 1), 100m, null,
                PaymentMethod.Default, PaymentCondition.Default);
            incoming.Complete(100m, new DateTime(fiscalYear, 6, 1));

            var outgoing = Payment.CreateOutgoing(
                new PaymentId(Guid.NewGuid()), new PaymentNumber(1235), "Test", "", "Empfänger",
                "OUT-1", new DateTime(fiscalYear, 1, 1), 80m, null,
                PaymentMethod.Default, PaymentCondition.Default);
            outgoing.Complete(80m, new DateTime(fiscalYear, 6, 1));

            Assert.IsTrue(spec.Criteria.Compile()(incoming));
            Assert.IsFalse(spec.Criteria.Compile()(outgoing));
        }

        [TestMethod]
        public void Criteria_ShouldUseEnumerableContains_SoThatCosmosLinqCanTranslateIt()
        {
            var spec = new PaymentsWithInvoiceIdSpec([new InvoiceId(Guid.NewGuid())]);

            var call = (MethodCallExpression)spec.Criteria.Body;

            Assert.AreEqual(typeof(Enumerable), call.Method.DeclaringType);
        }
    }
}
