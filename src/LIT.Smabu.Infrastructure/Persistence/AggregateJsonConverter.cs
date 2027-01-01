using LIT.Smabu.Core;
using Newtonsoft.Json;
using Newtonsoft.Json.Converters;
using Newtonsoft.Json.Serialization;

namespace LIT.Smabu.Infrastructure.Persistence
{
    public static class AggregateJsonConverter
    {
        static readonly JsonSerializerSettings settings = new()
        {
            TypeNameHandling = TypeNameHandling.Auto,
            NullValueHandling = NullValueHandling.Ignore,
            Converters = { new StringEnumConverter() }
        };

        static AggregateJsonConverter()
        {

        }

        public static string ConvertToJson(IAggregateRoot aggregate)
        {
            var result = JsonConvert.SerializeObject(aggregate, settings);
            return result;
        }

        public static TAggregate ConvertFromJson<TAggregate>(string json) where TAggregate : class, IAggregateRoot
        {
            var result = ConvertFromJson(typeof(TAggregate), json) as TAggregate;
            return result ?? throw new InvalidCastException($"Aggregate has to be type of {typeof(TAggregate)}");
        }

        public static IAggregateRoot ConvertFromJson(Type aggregateType, string json)
        {
            var result = JsonConvert.DeserializeObject(json, aggregateType, settings) as IAggregateRoot;
            return result ?? throw new InvalidCastException($"Aggregate has to be type of {aggregateType}");
        }

        public static IAggregateRoot ConvertFromBackup(Type aggregateType, string json)
        {
            var safeSettings = new JsonSerializerSettings
            {
                TypeNameHandling = TypeNameHandling.Auto,
                NullValueHandling = NullValueHandling.Ignore,
                SerializationBinder = new BackupTypeBinder(),
                Converters = { new StringEnumConverter() }
            };
            return JsonConvert.DeserializeObject(json, aggregateType, safeSettings) as IAggregateRoot
                ?? throw new JsonSerializationException("Invalid aggregate.");
        }

        private sealed class BackupTypeBinder : ISerializationBinder
        {
            private readonly DefaultSerializationBinder binder = new();

            public Type BindToType(string? assemblyName, string typeName)
            {
                var type = binder.BindToType(assemblyName, typeName);
                if (!IsAllowed(type)) throw new JsonSerializationException("Unsupported type in backup.");
                return type;
            }

            public void BindToName(Type serializedType, out string? assemblyName, out string? typeName) =>
                binder.BindToName(serializedType, out assemblyName, out typeName);

            private static bool IsAllowed(Type type)
            {
                if (type.IsGenericType && type.GetGenericTypeDefinition() == typeof(List<>))
                    return IsAllowed(type.GetGenericArguments()[0]);
                return type.Assembly == typeof(LIT.Smabu.Domain.CustomerAggregate.Customer).Assembly &&
                    type.Namespace?.StartsWith("LIT.Smabu.Domain.", StringComparison.Ordinal) == true;
            }
        }
    }
}
