namespace BloodBankAPI.Helpers
{
    public class LoggingMiddleware
    {
        private readonly RequestDelegate _next;

        public LoggingMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task Invoke(HttpContext context)
        {
            var request = context.Request;

            var user = context.User?.Identity?.IsAuthenticated == true
                ? context.User.Identity.Name
                : "Anonymous";

            Console.WriteLine("========== REQUEST ==========");
            Console.WriteLine($"Method: {request.Method}");
            Console.WriteLine($"Path: {request.Path}");
            Console.WriteLine($"User: {user}");
            Console.WriteLine($"Time: {DateTime.Now}");
            Console.WriteLine("=============================");

            await _next(context);

            Console.WriteLine("========== RESPONSE ==========");
            Console.WriteLine($"Status Code: {context.Response.StatusCode}");
            Console.WriteLine("==============================");
        }
    }
}
