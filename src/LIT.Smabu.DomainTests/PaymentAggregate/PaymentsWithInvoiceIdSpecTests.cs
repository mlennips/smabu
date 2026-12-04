using System;
using System.Linq;
using System.Linq.Expressions;
using LIT.Smabu.Domain.InvoiceAggregate;
using LIT.Smabu.Domain.PaymentAggregate.Specifications;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace LIT.Smabu.DomainTests.PaymentAggregate
{
    [TestClass]
    public class PaymentsWithInvoiceIdSpecTests
    {
        [TestMethod]
        public void Criteria_ShouldUseEnumerableContains_SoThatCosmosLinqCanTranslateIt()
        {
            var spec = new PaymentsWithInvoiceIdSpec([new InvoiceId(Guid.NewGuid())]);

            var call = (MethodCallExpression)spec.Criteria.Body;

            Assert.AreEqual(typeof(Enumerable), call.Method.DeclaringType);
        }
    }
}
