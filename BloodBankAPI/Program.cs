using BloodBankAPI.Data;
using BloodBankAPI.Helpers;
using BloodBankAPI.Hubs;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Middleware;
using BloodBankAPI.Models;
using BloodBankAPI.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Add services to container
builder.Services.AddDbContext<AppDbContext>(options =>
   options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Register Services
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IDonorService, DonorService>();
builder.Services.AddScoped<IBloodUnitService, BloodUnitService>();
builder.Services.AddScoped<IRequestService, RequestService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IActivityService, ActivityService>();
builder.Services.AddScoped<IHospitalService, HospitalService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IMatchingService, MatchingService>();
builder.Services.AddScoped<IQRCodeService, QRCodeService>();
builder.Services.AddScoped<JwtHelper>();

// Add HttpClient for NotificationService
builder.Services.AddHttpClient();  // <-- الحل الأول

// Add SignalR
builder.Services.AddSignalR();

// JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"] ?? "your-super-secret-key-minimum-32-characters-long";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "BBMS";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "BBMSUsers";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
    };

    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var token = context.Request.Headers["Authorization"].FirstOrDefault();
            if (!string.IsNullOrEmpty(token) && token.StartsWith("Bearer "))
            {
                context.Token = token.Substring("Bearer ".Length).Trim();
            }
            return Task.CompletedTask;
        }
    };
});

// Configure API behavior
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Values
            .SelectMany(v => v.Errors)
            .Select(e => e.ErrorMessage);
        return new BadRequestObjectResult(new
        {
            message = "Validation failed",
            errors
        });
    };
});

// CORS - Allow Frontend to connect
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll",
        policy =>
        {
            policy.AllowAnyOrigin()
                  .AllowAnyHeader()
                  .AllowAnyMethod();
        });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Configure pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Use CORS
app.UseCors("AllowAll");

// Map SignalR Hub
app.MapHub<NotificationHub>("/notificationHub");

app.UseHttpsRedirection();

// Custom middleware
app.UseMiddleware<ExceptionMiddleware>();
app.UseMiddleware<LoggingMiddleware>();

app.UseAuthentication();
app.UseAuthorization();
app.UseStaticFiles();
app.MapControllers();

// Seed data if needed (بدون await - الطريقة الصحيحة)
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();

    // Create database if not exists
    context.Database.EnsureCreated();

    // Seed blood units if empty
    if (!context.BloodUnits.Any())
    {
        context.BloodUnits.AddRange(
            new BloodUnit { BloodType = "A+", Quantity = 50, LastUpdated = DateTime.Now },
            new BloodUnit { BloodType = "A-", Quantity = 30, LastUpdated = DateTime.Now },
            new BloodUnit { BloodType = "B+", Quantity = 45, LastUpdated = DateTime.Now },
            new BloodUnit { BloodType = "B-", Quantity = 25, LastUpdated = DateTime.Now },
            new BloodUnit { BloodType = "O+", Quantity = 80, LastUpdated = DateTime.Now },
            new BloodUnit { BloodType = "O-", Quantity = 40, LastUpdated = DateTime.Now },
            new BloodUnit { BloodType = "AB+", Quantity = 20, LastUpdated = DateTime.Now },
            new BloodUnit { BloodType = "AB-", Quantity = 15, LastUpdated = DateTime.Now }
        );
        context.SaveChanges();
    }

    // Seed admin user if not exists
    if (!context.Users.Any())
    {
        var hashedPassword = BCrypt.Net.BCrypt.HashPassword("123456");
        context.Users.Add(new User
        {
            Name = "Admin User",
            Email = "admin@bbms.com",
            Password = hashedPassword,
            Role = "Admin",
            CreatedAt = DateTime.Now
        });
        context.SaveChanges();
    }
}

app.Run();