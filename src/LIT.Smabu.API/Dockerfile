FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS base
USER app
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["Directory.Packages.props", "./"]
COPY ["src/LIT.Smabu.API/LIT.Smabu.API.csproj", "src/LIT.Smabu.API/"]
COPY ["src/LIT.Smabu.Core/LIT.Smabu.Core.csproj", "src/LIT.Smabu.Core/"]
COPY ["src/LIT.Smabu.Domain/LIT.Smabu.Domain.csproj", "src/LIT.Smabu.Domain/"]
COPY ["src/LIT.Smabu.Infrastructure/LIT.Smabu.Infrastructure.csproj", "src/LIT.Smabu.Infrastructure/"]
COPY ["src/LIT.Smabu.UseCases/LIT.Smabu.UseCases.csproj", "src/LIT.Smabu.UseCases/"]
RUN dotnet restore "src/LIT.Smabu.API/LIT.Smabu.API.csproj"
COPY . .

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "src/LIT.Smabu.API/LIT.Smabu.API.csproj" -c $BUILD_CONFIGURATION -o /app/publish --no-restore

FROM base AS final
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "LIT.Smabu.API.dll"]