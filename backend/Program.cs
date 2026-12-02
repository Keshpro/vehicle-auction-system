using Microsoft.AspNetCore.Authentication.Cookies;
using VehicleAuction.Api.Repositories;
using VehicleAuction.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Controllers
builder.Services.AddControllers();

// Auction Management
builder.Services.AddScoped<AuctionRepository>();
builder.Services.AddScoped<AuctionService>();

// Vehicle Management
builder.Services.AddScoped<VehicleRepository>();
builder.Services.AddScoped<VehiclePhotoRepository>();

// Bidding Management
builder.Services.AddScoped<BidRepository>();
builder.Services.AddScoped<BidService>();

// Lot Management
builder.Services.AddScoped<LotRepository>();
builder.Services.AddScoped<LotService>();

// Registration Management
builder.Services.AddScoped<RegistrationRepository>();
builder.Services.AddScoped<RegistrationService>();

// Notifications Management
builder.Services.AddScoped<NotificationRepository>();
builder.Services.AddScoped<NotificationService>();

// Database Migrations
builder.Services.AddScoped<DatabaseMigrationService>();// Auction Closure Background Service
builder.Services.AddHostedService<LotClosureBackgroundService>();

// ==========================================
// COOKIE AUTHENTICATION
// ==========================================

builder.Services.AddAuthentication(
    CookieAuthenticationDefaults.AuthenticationScheme
)
.AddCookie(options =>
{
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;

    options.Cookie.SecurePolicy =
        builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;

    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = 401;
        return Task.CompletedTask;
    };

    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = 403;
        return Task.CompletedTask;
    };
});

// ==========================================
// VEHICLE MANAGEMENT DEMO MODE
// ==========================================

var vehicleDemoMode =
    builder.Environment.IsDevelopment() &&
    builder.Configuration.GetValue<bool>(
        "VehicleManagement:DemoMode");

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("VehicleManagement", policy =>
    {
        if (vehicleDemoMode)
        {
            policy.RequireAssertion(context => true);
        }
        else
        {
            policy.RequireAuthenticatedUser();
            policy.RequireRole("Admin");
        }
    });
});

// ==========================================
// CORS CONFIGURATION
// ==========================================

var allowedOrigins = new[]
{
    "http://localhost:5173",
    "http://127.0.0.1:5173"
};

builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactFrontend", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// Build Application

var app = builder.Build();

// ==========================================
// GLOBAL EXCEPTION HANDLING
// ==========================================

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler(errorApp =>
    {
        errorApp.Run(async context =>
        {
            var logger = context.RequestServices
                .GetRequiredService<ILogger<Program>>();

            var exceptionFeature =
                context.Features.Get<
                    Microsoft.AspNetCore.Diagnostics
                    .IExceptionHandlerPathFeature>();

            logger.LogError(
                exceptionFeature?.Error,
                "Unexpected error at {Path}",
                context.Request.Path);

            context.Response.StatusCode = 500;

            await context.Response.WriteAsJsonAsync(new
            {
                message = "An unexpected server error occurred."
            });
        });
    });
}

// ==========================================
// DATABASE MIGRATIONS
// ==========================================

if (app.Environment.IsDevelopment() &&
    app.Configuration.GetValue<bool>(
        "DatabaseMigrations:RunOnStartup"))
{
    using var scope = app.Services.CreateScope();

    var migrationService = scope.ServiceProvider
        .GetRequiredService<DatabaseMigrationService>();

    migrationService.CheckMigrationFiles();

    await migrationService.ApplyMigrationsAsync();

    Console.WriteLine(
        "[SUCCESS] Automatic database migration completed.");
}
else
{
    Console.WriteLine(
        "[INFO] Automatic database migrations disabled.");
}

// ==========================================
// APPLICATION MIDDLEWARE
// ==========================================

app.UseRouting();

app.UseCors("ReactFrontend");

app.UseAuthentication();

app.UseAuthorization();

// ==========================================
// VEHICLE MODULE REQUEST PROTECTION
// ==========================================

app.Use(async (context, next) =>
{
    var request = context.Request;

    var isVehicleModule =
        request.Path.StartsWithSegments("/api/vehicles") ||
        request.Path.StartsWithSegments("/api/consignors") ||
        request.Path.StartsWithSegments("/api/yard-locations") ||
        request.Path.StartsWithSegments("/api/vehicle-reports");

    // Demo access is restricted to the local computer.
    if (vehicleDemoMode && isVehicleModule)
    {
        var remoteIp = context.Connection.RemoteIpAddress;

        if (remoteIp?.IsIPv4MappedToIPv6 == true)
        {
            remoteIp = remoteIp.MapToIPv4();
        }

        if (remoteIp == null ||
            !System.Net.IPAddress.IsLoopback(remoteIp))
        {
            context.Response.StatusCode = 403;

            await context.Response.WriteAsJsonAsync(new
            {
                message = "Vehicle demo access is local only."
            });

            return;
        }
    }

    var isWriteRequest =
        HttpMethods.IsPost(request.Method) ||
        HttpMethods.IsPut(request.Method) ||
        HttpMethods.IsPatch(request.Method) ||
        HttpMethods.IsDelete(request.Method);

    if (isVehicleModule && isWriteRequest)
    {
        var origin =
            request.Headers["Origin"].ToString();

        if (!allowedOrigins.Contains(
            origin,
            StringComparer.OrdinalIgnoreCase))
        {
            context.Response.StatusCode = 403;

            await context.Response.WriteAsJsonAsync(new
            {
                message = "Request origin is not allowed."
            });

            return;
        }
    }

    await next();
});

// ==========================================
// API CONTROLLERS
// ==========================================

app.MapControllers();

// ==========================================
// HEALTH CHECK
// ==========================================

app.MapGet("/", () => Results.Ok(new
{
    message = "Vehicle Auction API is running"
}));

// ==========================================
// STARTUP INFORMATIONa
// ==========================================

Console.WriteLine(
    "==========================================");

Console.WriteLine(
    "       AUREUM AUCTIONS BACKEND");

Console.WriteLine(
    "==========================================");

Console.WriteLine(
    $"Environment: {app.Environment.EnvironmentName}");

Console.WriteLine(
    $"Vehicle Demo Mode: {(vehicleDemoMode ? "ENABLED" : "DISABLED")}");

Console.WriteLine(
    $"Vehicle Authorization: {(vehicleDemoMode ? "LOCAL DEMO" : "ADMIN ONLY")}");

Console.WriteLine(
    "==========================================");

app.Run();