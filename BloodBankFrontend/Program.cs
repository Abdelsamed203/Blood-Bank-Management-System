var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();   // 👈 مهم
app.UseStaticFiles();    // 👈 مهم

app.Run();
app.Run();
