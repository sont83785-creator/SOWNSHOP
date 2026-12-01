using Microsoft.Data.SqlClient;
using System.Data;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(options =>
{
    options.Cookie.HttpOnly = true;
    options.Cookie.IsEssential = true;
    options.IdleTimeout = TimeSpan.FromHours(8);
});

var app = builder.Build();
app.UseSession();
app.UseDefaultFiles();
app.UseStaticFiles();

var connectionString = app.Configuration.GetConnectionString("SownShopDb")
    ?? throw new InvalidOperationException("Chưa cấu hình SownShopDb");

app.MapGet("/api/session", (HttpContext context) =>
{
    var role = context.Session.GetString("role");
    if (string.IsNullOrEmpty(role)) return Results.Ok(new { authenticated = false });
    return Results.Ok(new
    {
        authenticated = true,
        id = context.Session.GetInt32("userId"),
        name = context.Session.GetString("name"),
        email = context.Session.GetString("email"),
        role
    });
});

app.MapPost("/api/login", async (HttpContext context) =>
{
    using var body = await JsonDocument.ParseAsync(context.Request.Body);
    var root = body.RootElement;
    if (!root.TryGetProperty("email", out var emailElement)
        || !root.TryGetProperty("password", out var passwordElement))
        return Results.BadRequest(new { message = "Dữ liệu không hợp lệ" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT Id, Name, Email, Role
        FROM dbo.Users
        WHERE Email = @Email AND PasswordHash = @Password
        """;
    command.Parameters.AddWithValue("@Email", emailElement.GetString()?.Trim().ToLowerInvariant() ?? "");
    command.Parameters.AddWithValue("@Password", passwordElement.GetString() ?? "");

    await using var reader = await command.ExecuteReaderAsync();
    if (!await reader.ReadAsync())
        return Results.BadRequest(new { message = "Email hoặc mật khẩu không đúng" });

    var user = new
    {
        id = reader.GetInt32(0),
        name = reader.GetString(1),
        email = reader.GetString(2),
        role = reader.GetString(3)
    };
    context.Session.SetInt32("userId", user.id);
    context.Session.SetString("name", user.name);
    context.Session.SetString("email", user.email);
    context.Session.SetString("role", user.role);
    return Results.Ok(user);
});

app.MapPost("/api/register", async (HttpContext context) =>
{
    using var body = await JsonDocument.ParseAsync(context.Request.Body);
    var root = body.RootElement;
    if (!root.TryGetProperty("name", out var nameElement)
        || !root.TryGetProperty("email", out var emailElement)
        || !root.TryGetProperty("password", out var passwordElement))
        return Results.BadRequest(new { message = "Thông tin đăng ký không hợp lệ" });

    var name = nameElement.GetString()?.Trim() ?? "";
    var email = emailElement.GetString()?.Trim().ToLowerInvariant() ?? "";
    var password = passwordElement.GetString() ?? "";
    if (name.Length == 0 || email.Length == 0 || password.Length < 6)
        return Results.BadRequest(new { message = "Thông tin đăng ký không hợp lệ" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        IF EXISTS (SELECT 1 FROM dbo.Users WHERE Email = @Email)
            SELECT 0;
        ELSE
        BEGIN
            INSERT INTO dbo.Users (Name, Email, PasswordHash, Role)
            OUTPUT INSERTED.Id
            VALUES (@Name, @Email, @Password, 'customer');
        END
        """;
    command.Parameters.AddWithValue("@Name", name);
    command.Parameters.AddWithValue("@Email", email);
    command.Parameters.AddWithValue("@Password", password);

    var result = await command.ExecuteScalarAsync();
    if (result is null || Convert.ToInt32(result) == 0)
        return Results.BadRequest(new { message = "Email đã được sử dụng" });

    var id = Convert.ToInt32(result);
    context.Session.SetInt32("userId", id);
    context.Session.SetString("name", name);
    context.Session.SetString("email", email);
    context.Session.SetString("role", "customer");
    return Results.Ok(new { id, name, email, role = "customer" });
});

app.MapPost("/api/logout", (HttpContext context) =>
{
    context.Session.Clear();
    return Results.Ok(new { message = "Đã đăng xuất" });
});

app.MapGet("/api/categories", async () =>
{
    var categories = new List<CategoryRecord>();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = "SELECT Id, Name FROM dbo.Categories ORDER BY Name";
    await using var reader = await command.ExecuteReaderAsync();
    while (await reader.ReadAsync())
        categories.Add(new CategoryRecord(reader.GetInt32(0), reader.GetString(1)));
    return Results.Ok(categories);
});

app.MapPost("/api/admin/categories", async (HttpContext context, CategoryRequest category) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được quản lý danh mục" }, statusCode: 403);
    var name = category.Name.Trim();
    if (name.Length == 0 || name.Length > 100)
        return Results.BadRequest(new { message = "Tên danh mục phải từ 1 đến 100 ký tự" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        IF EXISTS (SELECT 1 FROM dbo.Categories WHERE Name=@Name)
            SELECT 0;
        ELSE
            INSERT INTO dbo.Categories (Name) OUTPUT INSERTED.Id VALUES (@Name);
        """;
    command.Parameters.AddWithValue("@Name", name);
    var id = await command.ExecuteScalarAsync();
    if (id is null || Convert.ToInt32(id) == 0)
        return Results.Conflict(new { message = "Danh mục này đã tồn tại" });
    return Results.Ok(new CategoryRecord(Convert.ToInt32(id), name));
});

app.MapPut("/api/admin/categories/{id:int}", async (HttpContext context, int id, CategoryRequest category) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được quản lý danh mục" }, statusCode: 403);
    var name = category.Name.Trim();
    if (name.Length == 0 || name.Length > 100)
        return Results.BadRequest(new { message = "Tên danh mục phải từ 1 đến 100 ký tự" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        IF EXISTS (SELECT 1 FROM dbo.Categories WHERE Name=@Name AND Id<>@Id)
            SELECT -1;
        ELSE
        BEGIN
            UPDATE dbo.Categories SET Name=@Name WHERE Id=@Id;
            SELECT @@ROWCOUNT;
        END
        """;
    command.Parameters.AddWithValue("@Id", id);
    command.Parameters.AddWithValue("@Name", name);
    var result = Convert.ToInt32(await command.ExecuteScalarAsync());
    if (result == -1) return Results.Conflict(new { message = "Tên danh mục đã được sử dụng" });
    if (result == 0) return Results.NotFound();
    return Results.Ok(new CategoryRecord(id, name));
});

app.MapDelete("/api/admin/categories/{id:int}", async (HttpContext context, int id) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được quản lý danh mục" }, statusCode: 403);

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        IF NOT EXISTS (SELECT 1 FROM dbo.Categories WHERE Id=@Id)
            SELECT -1;
        ELSE IF EXISTS (SELECT 1 FROM dbo.Products WHERE CategoryId=@Id)
            SELECT 0;
        ELSE
        BEGIN
            DELETE FROM dbo.Categories WHERE Id=@Id;
            SELECT 1;
        END
        """;
    command.Parameters.AddWithValue("@Id", id);
    var result = Convert.ToInt32(await command.ExecuteScalarAsync());
    if (result == -1) return Results.NotFound();
    if (result == 0)
        return Results.Conflict(new { message = "Không thể xóa danh mục đang có sản phẩm" });
    return Results.Ok(new { message = "Đã xóa danh mục" });
});

app.MapGet("/api/products", async () =>
{
    var products = new List<ProductRecord>();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT p.Id, p.Name, c.Name, p.Price, p.Stock, p.ImageUrl, p.Description
        FROM dbo.Products p
        INNER JOIN dbo.Categories c ON c.Id = p.CategoryId
        ORDER BY p.Id
        """;
    await using var reader = await command.ExecuteReaderAsync();
    while (await reader.ReadAsync())
        products.Add(new ProductRecord(
            reader.GetInt32(0),
            reader.GetString(1),
            reader.GetString(2),
            reader.GetDecimal(3),
            reader.GetInt32(4),
            reader.IsDBNull(5) ? "" : reader.GetString(5),
            reader.IsDBNull(6) ? "" : reader.GetString(6)));
    return Results.Ok(products);
});

app.MapGet("/api/me/cart", async (HttpContext context) =>
{
    var userId = context.Session.GetInt32("userId");
    if (userId is null) return Results.Unauthorized();
    var items = new List<CartItemResponse>();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT p.Id, p.Name, c.Name, p.Price, p.Stock, p.ImageUrl, p.Description, ci.Quantity
        FROM dbo.CartItems ci
        INNER JOIN dbo.Products p ON p.Id = ci.ProductId
        INNER JOIN dbo.Categories c ON c.Id = p.CategoryId
        WHERE ci.UserId = @UserId
        ORDER BY ci.ProductId
        """;
    command.Parameters.AddWithValue("@UserId", userId.Value);
    await using var reader = await command.ExecuteReaderAsync();
    while (await reader.ReadAsync())
    {
        items.Add(new CartItemResponse(
            reader.GetInt32(0), reader.GetString(1), reader.GetString(2),
            reader.GetDecimal(3), reader.GetInt32(4),
            reader.IsDBNull(5) ? "" : reader.GetString(5),
            reader.IsDBNull(6) ? "" : reader.GetString(6),
            reader.GetInt32(7)));
    }
    return Results.Ok(items);
});

app.MapPut("/api/me/cart", async (HttpContext context, List<CartItemRequest> items) =>
{
    var userId = context.Session.GetInt32("userId");
    if (userId is null) return Results.Unauthorized();
    if (items.Any(item => item.Quantity < 1))
        return Results.BadRequest(new { message = "Số lượng giỏ hàng không hợp lệ" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync();
    try
    {
        await using (var clear = connection.CreateCommand())
        {
            clear.Transaction = transaction;
            clear.CommandText = "DELETE FROM dbo.CartItems WHERE UserId=@UserId";
            clear.Parameters.AddWithValue("@UserId", userId.Value);
            await clear.ExecuteNonQueryAsync();
        }

        foreach (var item in items.GroupBy(item => item.ProductId).Select(group => new CartItemRequest(group.Key, group.Sum(x => x.Quantity))))
        {
            await using var check = connection.CreateCommand();
            check.Transaction = transaction;
            check.CommandText = "SELECT Stock FROM dbo.Products WHERE Id=@ProductId";
            check.Parameters.AddWithValue("@ProductId", item.ProductId);
            var stock = await check.ExecuteScalarAsync();
            if (stock is null || item.Quantity > Convert.ToInt32(stock))
            {
                await transaction.RollbackAsync();
                return Results.BadRequest(new { message = "Sản phẩm không tồn tại hoặc số lượng vượt quá tồn kho" });
            }

            await using var insert = connection.CreateCommand();
            insert.Transaction = transaction;
            insert.CommandText = "INSERT INTO dbo.CartItems (UserId, ProductId, Quantity) VALUES (@UserId, @ProductId, @Quantity)";
            insert.Parameters.AddWithValue("@UserId", userId.Value);
            insert.Parameters.AddWithValue("@ProductId", item.ProductId);
            insert.Parameters.AddWithValue("@Quantity", item.Quantity);
            await insert.ExecuteNonQueryAsync();
        }
        await transaction.CommitAsync();
        return Results.Ok(new { message = "Đã lưu giỏ hàng" });
    }
    catch (SqlException exception) when (exception.Number == 51000)
    {
        await transaction.RollbackAsync(CancellationToken.None);
        return Results.Conflict(new { message = "Tồn kho không đủ để kích hoạt lại đơn hàng" });
    }
    catch
    {
        await transaction.RollbackAsync();
        throw;
    }
});

app.MapGet("/api/me/wishlist", async (HttpContext context) =>
{
    var userId = context.Session.GetInt32("userId");
    if (userId is null) return Results.Unauthorized();
    var ids = new List<int>();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = "SELECT ProductId FROM dbo.WishlistItems WHERE UserId=@UserId ORDER BY CreatedAt DESC";
    command.Parameters.AddWithValue("@UserId", userId.Value);
    await using var reader = await command.ExecuteReaderAsync();
    while (await reader.ReadAsync()) ids.Add(reader.GetInt32(0));
    return Results.Ok(ids);
});

app.MapPut("/api/me/wishlist", async (HttpContext context, List<int> productIds) =>
{
    var userId = context.Session.GetInt32("userId");
    if (userId is null) return Results.Unauthorized();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync();
    try
    {
        await using (var clear = connection.CreateCommand())
        {
            clear.Transaction = transaction;
            clear.CommandText = "DELETE FROM dbo.WishlistItems WHERE UserId=@UserId";
            clear.Parameters.AddWithValue("@UserId", userId.Value);
            await clear.ExecuteNonQueryAsync();
        }
        foreach (var productId in productIds.Distinct())
        {
            await using var insert = connection.CreateCommand();
            insert.Transaction = transaction;
            insert.CommandText = """
                IF EXISTS (SELECT 1 FROM dbo.Products WHERE Id=@ProductId)
                    INSERT INTO dbo.WishlistItems (UserId, ProductId) VALUES (@UserId, @ProductId)
                """;
            insert.Parameters.AddWithValue("@UserId", userId.Value);
            insert.Parameters.AddWithValue("@ProductId", productId);
            await insert.ExecuteNonQueryAsync();
        }
        await transaction.CommitAsync();
        return Results.Ok(new { message = "Đã lưu danh sách yêu thích" });
    }
    catch
    {
        await transaction.RollbackAsync();
        throw;
    }
});

app.MapPost("/api/me/orders", async (HttpContext context, CancellationToken cancellationToken) =>
{
    var userId = context.Session.GetInt32("userId");
    if (userId is null) return Results.Unauthorized();

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);
    await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(
        IsolationLevel.Serializable, cancellationToken);
    try
    {
        string customerName;
        string customerEmail;
        await using (var userCommand = connection.CreateCommand())
        {
            userCommand.Transaction = transaction;
            userCommand.CommandText = "SELECT Name, Email FROM dbo.Users WHERE Id=@UserId";
            userCommand.Parameters.AddWithValue("@UserId", userId.Value);
            await using var userReader = await userCommand.ExecuteReaderAsync(cancellationToken);
            if (!await userReader.ReadAsync(cancellationToken))
            {
                await transaction.RollbackAsync(cancellationToken);
                return Results.Unauthorized();
            }
            customerName = userReader.GetString(0);
            customerEmail = userReader.GetString(1);
        }

        var orderLines = new List<OrderLineDraft>();
        await using (var cartCommand = connection.CreateCommand())
        {
            cartCommand.Transaction = transaction;
            cartCommand.CommandText = """
                SELECT p.Id, p.Name, p.Price, ci.Quantity, p.Stock
                FROM dbo.CartItems ci
                INNER JOIN dbo.Products p WITH (UPDLOCK, HOLDLOCK) ON p.Id = ci.ProductId
                WHERE ci.UserId = @UserId
                ORDER BY p.Id
                """;
            cartCommand.Parameters.AddWithValue("@UserId", userId.Value);
            await using var cartReader = await cartCommand.ExecuteReaderAsync(cancellationToken);
            while (await cartReader.ReadAsync(cancellationToken))
            {
                orderLines.Add(new OrderLineDraft(
                    cartReader.GetInt32(0),
                    cartReader.GetString(1),
                    cartReader.GetDecimal(2),
                    cartReader.GetInt32(3),
                    cartReader.GetInt32(4)));
            }
        }

        if (orderLines.Count == 0)
        {
            await transaction.RollbackAsync(cancellationToken);
            return Results.BadRequest(new { message = "Giỏ hàng đang trống" });
        }

        var unavailableLine = orderLines.FirstOrDefault(line => line.Quantity > line.Stock);
        if (unavailableLine is not null)
        {
            await transaction.RollbackAsync(cancellationToken);
            return Results.BadRequest(new
            {
                message = $"Sản phẩm {unavailableLine.ProductName} không đủ tồn kho"
            });
        }

        var totalAmount = orderLines.Sum(line => line.UnitPrice * line.Quantity);
        int orderId;
        DateTimeOffset orderDate;
        await using (var orderCommand = connection.CreateCommand())
        {
            orderCommand.Transaction = transaction;
            orderCommand.CommandText = """
                INSERT INTO dbo.Orders (UserId, CustomerName, CustomerEmail, TotalAmount, Status)
                OUTPUT INSERTED.Id, INSERTED.OrderDate
                VALUES (@UserId, @CustomerName, @CustomerEmail, @TotalAmount, N'Processing')
                """;
            orderCommand.Parameters.AddWithValue("@UserId", userId.Value);
            orderCommand.Parameters.AddWithValue("@CustomerName", customerName);
            orderCommand.Parameters.AddWithValue("@CustomerEmail", customerEmail);
            orderCommand.Parameters.AddWithValue("@TotalAmount", totalAmount);
            await using var orderReader = await orderCommand.ExecuteReaderAsync(cancellationToken);
            if (!await orderReader.ReadAsync(cancellationToken))
                throw new InvalidOperationException("Không thể tạo đơn hàng");
            orderId = orderReader.GetInt32(0);
            orderDate = orderReader.GetDateTimeOffset(1);
        }

        await using (var historyCommand = connection.CreateCommand())
        {
            historyCommand.Transaction = transaction;
            historyCommand.CommandText = """
                INSERT INTO dbo.OrderStatusHistory (OrderId, PreviousStatus, NewStatus, ChangedBy)
                VALUES (@OrderId, NULL, N'Processing', @ChangedBy)
                """;
            historyCommand.Parameters.AddWithValue("@OrderId", orderId);
            historyCommand.Parameters.AddWithValue("@ChangedBy", userId.Value);
            await historyCommand.ExecuteNonQueryAsync(cancellationToken);
        }

        foreach (var line in orderLines)
        {
            await using var stockCommand = connection.CreateCommand();
            stockCommand.Transaction = transaction;
            stockCommand.CommandText = """
                UPDATE dbo.Products
                SET Stock = Stock - @Quantity
                WHERE Id = @ProductId AND Stock >= @Quantity
                """;
            stockCommand.Parameters.AddWithValue("@ProductId", line.ProductId);
            stockCommand.Parameters.AddWithValue("@Quantity", line.Quantity);
            if (await stockCommand.ExecuteNonQueryAsync(cancellationToken) != 1)
            {
                await transaction.RollbackAsync(cancellationToken);
                return Results.BadRequest(new
                {
                    message = $"Tồn kho sản phẩm {line.ProductName} vừa thay đổi; vui lòng kiểm tra lại giỏ hàng"
                });
            }

            await using var itemCommand = connection.CreateCommand();
            itemCommand.Transaction = transaction;
            itemCommand.CommandText = """
                INSERT INTO dbo.OrderItems (OrderId, ProductId, ProductName, UnitPrice, Quantity)
                VALUES (@OrderId, @ProductId, @ProductName, @UnitPrice, @Quantity)
                """;
            itemCommand.Parameters.AddWithValue("@OrderId", orderId);
            itemCommand.Parameters.AddWithValue("@ProductId", line.ProductId);
            itemCommand.Parameters.AddWithValue("@ProductName", line.ProductName);
            itemCommand.Parameters.AddWithValue("@UnitPrice", line.UnitPrice);
            itemCommand.Parameters.AddWithValue("@Quantity", line.Quantity);
            await itemCommand.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var clearCart = connection.CreateCommand())
        {
            clearCart.Transaction = transaction;
            clearCart.CommandText = "DELETE FROM dbo.CartItems WHERE UserId=@UserId";
            clearCart.Parameters.AddWithValue("@UserId", userId.Value);
            await clearCart.ExecuteNonQueryAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        var response = new OrderCreatedResponse(orderId, totalAmount, orderDate, orderLines.Count);
        return Results.Created($"/api/me/orders/{orderId}", response);
    }
    catch
    {
        await transaction.RollbackAsync(CancellationToken.None);
        throw;
    }
})
.WithSummary("Tạo đơn hàng từ giỏ hàng của khách")
.Produces<OrderCreatedResponse>(StatusCodes.Status201Created)
.Produces(StatusCodes.Status400BadRequest)
.Produces(StatusCodes.Status401Unauthorized);

app.MapGet("/api/me/orders/{id:int}", async (
    HttpContext context, int id, CancellationToken cancellationToken) =>
{
    var userId = context.Session.GetInt32("userId");
    if (userId is null) return Results.Unauthorized();

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT o.Id, o.OrderDate, o.Status, o.TotalAmount,
               oi.ProductName, oi.Quantity, oi.UnitPrice
        FROM dbo.Orders o
        LEFT JOIN dbo.OrderItems oi ON oi.OrderId = o.Id
        WHERE o.Id=@OrderId AND o.UserId=@UserId
        ORDER BY oi.Id
        """;
    command.Parameters.AddWithValue("@OrderId", id);
    command.Parameters.AddWithValue("@UserId", userId.Value);

    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    if (!await reader.ReadAsync(cancellationToken)) return Results.NotFound();

    var orderId = reader.GetInt32(0);
    var orderDate = reader.GetDateTimeOffset(1);
    var status = reader.GetString(2);
    var totalAmount = reader.GetDecimal(3);
    var items = new List<OrderItemResponse>();
    do
    {
        if (!reader.IsDBNull(4))
        {
            var unitPrice = reader.GetDecimal(6);
            var quantity = reader.GetInt32(5);
            items.Add(new OrderItemResponse(reader.GetString(4), quantity, unitPrice, unitPrice * quantity));
        }
    } while (await reader.ReadAsync(cancellationToken));

    return Results.Ok(new OrderDetailsResponse(orderId, orderDate, status, totalAmount, items));
})
.WithSummary("Xem chi tiết đơn hàng của khách đang đăng nhập")
.Produces<OrderDetailsResponse>(StatusCodes.Status200OK)
.Produces(StatusCodes.Status401Unauthorized)
.Produces(StatusCodes.Status404NotFound);

app.MapGet("/api/management/orders", async (HttpContext context, CancellationToken cancellationToken) =>
{
    if (!IsAdminOrStaff(context))
        return Results.Json(new { message = "Không có quyền truy cập" }, statusCode: 403);

    var orders = new List<ManagementOrderResponse>();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT TOP (200) o.Id, o.CustomerName, o.CustomerEmail, o.OrderDate,
               o.TotalAmount, COUNT(oi.Id), o.Status
        FROM dbo.Orders o
        LEFT JOIN dbo.OrderItems oi ON oi.OrderId = o.Id
        GROUP BY o.Id, o.CustomerName, o.CustomerEmail, o.OrderDate, o.TotalAmount, o.Status
        ORDER BY o.OrderDate DESC, o.Id DESC
        """;
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    while (await reader.ReadAsync(cancellationToken))
    {
        orders.Add(new ManagementOrderResponse(
            reader.GetInt32(0), reader.GetString(1), reader.GetString(2),
            reader.GetDateTimeOffset(3), reader.GetDecimal(4), reader.GetInt32(5), reader.GetString(6)));
    }
    return Results.Ok(orders);
});

app.MapPut("/api/management/orders/{id:int}/status", async (
    HttpContext context, int id, UpdateOrderStatusRequest request, CancellationToken cancellationToken) =>
{
    var staffId = context.Session.GetInt32("userId");
    if (staffId is null || !IsAdminOrStaff(context))
        return Results.Json(new { message = "Không có quyền truy cập" }, statusCode: 403);
    if (request.Status is not ("Processing" or "Completed" or "Cancelled"))
        return Results.BadRequest(new { message = "Trạng thái mới không hợp lệ" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);
    await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(
        IsolationLevel.Serializable, cancellationToken);
    try
    {
        string currentStatus;
        await using (var readCommand = connection.CreateCommand())
        {
            readCommand.Transaction = transaction;
            readCommand.CommandText = "SELECT Status FROM dbo.Orders WITH (UPDLOCK, HOLDLOCK) WHERE Id=@Id";
            readCommand.Parameters.AddWithValue("@Id", id);
            var value = await readCommand.ExecuteScalarAsync(cancellationToken);
            if (value is null)
            {
                await transaction.RollbackAsync(cancellationToken);
                return Results.NotFound();
            }
            currentStatus = Convert.ToString(value)!;
        }

        if (currentStatus == request.Status)
        {
            await transaction.CommitAsync(cancellationToken);
            return Results.Ok(new { id, status = currentStatus });
        }
        if (request.Status == "Cancelled" && currentStatus != "Cancelled")
        {
            await using var restoreStock = connection.CreateCommand();
            restoreStock.Transaction = transaction;
            restoreStock.CommandText = """
                UPDATE p
                SET p.Stock = p.Stock + items.Quantity
                FROM dbo.Products p
                INNER JOIN (
                    SELECT ProductId, SUM(Quantity) AS Quantity
                    FROM dbo.OrderItems
                    WHERE OrderId=@OrderId AND ProductId IS NOT NULL
                    GROUP BY ProductId
                ) items ON items.ProductId=p.Id
                """;
            restoreStock.Parameters.AddWithValue("@OrderId", id);
            await restoreStock.ExecuteNonQueryAsync(cancellationToken);
        }
        else if (currentStatus == "Cancelled" && request.Status != "Cancelled")
        {
            await using var deductStock = connection.CreateCommand();
            deductStock.Transaction = transaction;
            deductStock.CommandText = """
                UPDATE p
                SET p.Stock = p.Stock - items.Quantity
                FROM dbo.Products p
                INNER JOIN (
                    SELECT ProductId, SUM(Quantity) AS Quantity
                    FROM dbo.OrderItems
                    WHERE OrderId=@OrderId AND ProductId IS NOT NULL
                    GROUP BY ProductId
                ) items ON items.ProductId=p.Id
                WHERE p.Stock >= items.Quantity;

                IF @@ROWCOUNT <> (
                    SELECT COUNT(DISTINCT ProductId)
                    FROM dbo.OrderItems
                    WHERE OrderId=@OrderId AND ProductId IS NOT NULL
                )
                    THROW 51000, N'Ton kho khong du de kich hoat lai don hang', 1;
                """;
            deductStock.Parameters.AddWithValue("@OrderId", id);
            await deductStock.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var updateCommand = connection.CreateCommand())
        {
            updateCommand.Transaction = transaction;
            updateCommand.CommandText = "UPDATE dbo.Orders SET Status=@Status WHERE Id=@Id";
            updateCommand.Parameters.AddWithValue("@Id", id);
            updateCommand.Parameters.AddWithValue("@Status", request.Status);
            await updateCommand.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var historyCommand = connection.CreateCommand())
        {
            historyCommand.Transaction = transaction;
            historyCommand.CommandText = """
                INSERT INTO dbo.OrderStatusHistory (OrderId, PreviousStatus, NewStatus, ChangedBy)
                VALUES (@OrderId, @PreviousStatus, @NewStatus, @ChangedBy)
                """;
            historyCommand.Parameters.AddWithValue("@OrderId", id);
            historyCommand.Parameters.AddWithValue("@PreviousStatus", currentStatus);
            historyCommand.Parameters.AddWithValue("@NewStatus", request.Status);
            historyCommand.Parameters.AddWithValue("@ChangedBy", staffId.Value);
            await historyCommand.ExecuteNonQueryAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return Results.Ok(new { id, status = request.Status });
    }
    catch
    {
        await transaction.RollbackAsync(CancellationToken.None);
        throw;
    }
});

app.MapGet("/api/management/orders/{id:int}/history", async (
    HttpContext context, int id, CancellationToken cancellationToken) =>
{
    if (!IsAdminOrStaff(context))
        return Results.Json(new { message = "Không có quyền truy cập" }, statusCode: 403);

    var history = new List<OrderStatusHistoryResponse>();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT h.PreviousStatus, h.NewStatus, h.ChangedAt, u.Name
        FROM dbo.OrderStatusHistory h
        INNER JOIN dbo.Users u ON u.Id = h.ChangedBy
        WHERE h.OrderId=@OrderId
        ORDER BY h.ChangedAt, h.Id
        """;
    command.Parameters.AddWithValue("@OrderId", id);
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    while (await reader.ReadAsync(cancellationToken))
    {
        history.Add(new OrderStatusHistoryResponse(
            reader.IsDBNull(0) ? null : reader.GetString(0),
            reader.GetString(1),
            reader.GetDateTimeOffset(2),
            reader.GetString(3)));
    }
    return Results.Ok(history);
});

app.MapGet("/api/admin/settings", async (HttpContext context, CancellationToken cancellationToken) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được truy cập cài đặt" }, statusCode: 403);
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);
    await using var command = connection.CreateCommand();
    command.CommandText = "SELECT ShopName, SupportEmail, SupportPhone, Notice FROM dbo.SystemSettings WHERE Id=1";
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    if (!await reader.ReadAsync(cancellationToken))
        return Results.Problem("Chưa khởi tạo cấu hình cửa hàng", statusCode: 500);
    return Results.Ok(new SystemSettingsResponse(
        reader.GetString(0), reader.GetString(1), reader.GetString(2), reader.GetString(3)));
});

app.MapPut("/api/admin/settings", async (
    HttpContext context, SystemSettingsRequest request, CancellationToken cancellationToken) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được sửa cài đặt" }, statusCode: 403);
    var shopName = request.ShopName.Trim();
    var supportEmail = request.SupportEmail.Trim();
    var supportPhone = request.SupportPhone.Trim();
    var notice = request.Notice.Trim();
    if (shopName.Length is 0 or > 150 || supportEmail.Length is 0 or > 150
        || supportPhone.Length is 0 or > 30 || notice.Length > 500)
        return Results.BadRequest(new { message = "Vui lòng kiểm tra độ dài thông tin cài đặt" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        UPDATE dbo.SystemSettings
        SET ShopName=@ShopName, SupportEmail=@SupportEmail, SupportPhone=@SupportPhone, Notice=@Notice
        WHERE Id=1
        """;
    command.Parameters.AddWithValue("@ShopName", shopName);
    command.Parameters.AddWithValue("@SupportEmail", supportEmail);
    command.Parameters.AddWithValue("@SupportPhone", supportPhone);
    command.Parameters.AddWithValue("@Notice", notice);
    if (await command.ExecuteNonQueryAsync(cancellationToken) != 1)
        return Results.Problem("Chưa khởi tạo cấu hình cửa hàng", statusCode: 500);
    return Results.Ok(new SystemSettingsResponse(shopName, supportEmail, supportPhone, notice));
});

app.MapGet("/api/admin/reports", async (HttpContext context, CancellationToken cancellationToken) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Không có quyền truy cập" }, statusCode: 403);

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync(cancellationToken);

    int completedOrderCount;
    decimal totalRevenue;
    decimal todayRevenue;
    await using (var summaryCommand = connection.CreateCommand())
    {
        summaryCommand.CommandText = """
            SELECT COUNT(*),
                   COALESCE(SUM(TotalAmount), 0),
                   COALESCE(SUM(CASE
                       WHEN CAST(OrderDate AS date) = CAST(SYSUTCDATETIME() AS date)
                       THEN TotalAmount ELSE 0 END), 0)
            FROM dbo.Orders
            WHERE Status = N'Completed'
            """;
        await using var summaryReader = await summaryCommand.ExecuteReaderAsync(cancellationToken);
        await summaryReader.ReadAsync(cancellationToken);
        completedOrderCount = summaryReader.GetInt32(0);
        totalRevenue = summaryReader.GetDecimal(1);
        todayRevenue = summaryReader.GetDecimal(2);
    }

    var dailyRevenue = new List<DailyRevenueResponse>();
    await using (var dailyCommand = connection.CreateCommand())
    {
        dailyCommand.CommandText = """
            SELECT CAST(OrderDate AS date), SUM(TotalAmount)
            FROM dbo.Orders
            WHERE Status = N'Completed'
              AND OrderDate >= TODATETIMEOFFSET(
                  DATEADD(day, -6, CAST(SYSUTCDATETIME() AS date)), '+00:00')
            GROUP BY CAST(OrderDate AS date)
            ORDER BY CAST(OrderDate AS date)
            """;
        await using var dailyReader = await dailyCommand.ExecuteReaderAsync(cancellationToken);
        while (await dailyReader.ReadAsync(cancellationToken))
        {
            dailyRevenue.Add(new DailyRevenueResponse(
                new DateTimeOffset(dailyReader.GetDateTime(0), TimeSpan.Zero),
                dailyReader.GetDecimal(1)));
        }
    }

    var recentOrders = new List<RecentOrderResponse>();
    await using (var recentCommand = connection.CreateCommand())
    {
        recentCommand.CommandText = """
            SELECT TOP (20) o.Id, o.CustomerName, o.CustomerEmail, o.OrderDate,
                   o.TotalAmount, COUNT(oi.Id), o.Status
            FROM dbo.Orders o
            LEFT JOIN dbo.OrderItems oi ON oi.OrderId = o.Id
            GROUP BY o.Id, o.CustomerName, o.CustomerEmail, o.OrderDate, o.TotalAmount, o.Status
            ORDER BY o.OrderDate DESC, o.Id DESC
            """;
        await using var recentReader = await recentCommand.ExecuteReaderAsync(cancellationToken);
        while (await recentReader.ReadAsync(cancellationToken))
        {
            recentOrders.Add(new RecentOrderResponse(
                recentReader.GetInt32(0),
                recentReader.GetString(1),
                recentReader.GetString(2),
                recentReader.GetDateTimeOffset(3),
                recentReader.GetDecimal(4),
                recentReader.GetInt32(5),
                recentReader.GetString(6)));
        }
    }

    return Results.Ok(new RevenueReportResponse(
        totalRevenue,
        todayRevenue,
        completedOrderCount,
        completedOrderCount == 0 ? 0 : totalRevenue / completedOrderCount,
        dailyRevenue,
        recentOrders));
})
.WithSummary("Báo cáo doanh thu và đơn hàng")
.Produces<RevenueReportResponse>(StatusCodes.Status200OK)
.Produces(StatusCodes.Status403Forbidden);

app.MapGet("/api/users", async (HttpContext context) =>
{
    if (!IsAdminOrStaff(context))
        return Results.Json(new { message = "Không có quyền truy cập" }, statusCode: 403);
    var users = new List<UserSummary>();
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = IsAdmin(context)
        ? "SELECT Id, Name, Email, Role FROM dbo.Users ORDER BY Role, Name"
        : "SELECT Id, Name, Email, Role FROM dbo.Users WHERE Role=N'customer' ORDER BY Name";
    await using var reader = await command.ExecuteReaderAsync();
    while (await reader.ReadAsync())
        users.Add(new UserSummary(reader.GetInt32(0), reader.GetString(1), reader.GetString(2), reader.GetString(3)));
    return Results.Ok(users);
});

app.MapPost("/api/admin/staff", async (HttpContext context, CreateStaffRequest request) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được quản lý nhân viên" }, statusCode: 403);
    var name = request.Name.Trim();
    var email = request.Email.Trim().ToLowerInvariant();
    var password = request.Password;
    if (name.Length is 0 or > 150 || email.Length is 0 or > 150 || password.Length < 6)
        return Results.BadRequest(new { message = "Tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự là bắt buộc" });

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        IF EXISTS (SELECT 1 FROM dbo.Users WHERE Email=@Email)
            SELECT 0;
        ELSE
            INSERT INTO dbo.Users (Name, Email, PasswordHash, Role)
            OUTPUT INSERTED.Id
            VALUES (@Name, @Email, @Password, N'staff');
        """;
    command.Parameters.AddWithValue("@Name", name);
    command.Parameters.AddWithValue("@Email", email);
    command.Parameters.AddWithValue("@Password", password);
    var id = await command.ExecuteScalarAsync();
    if (id is null || Convert.ToInt32(id) == 0)
        return Results.Conflict(new { message = "Email đã được sử dụng" });
    return Results.Ok(new UserSummary(Convert.ToInt32(id), name, email, "staff"));
});

app.MapPost("/api/products", async (HttpContext context, ProductRecord product) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được quản lý sản phẩm" }, statusCode: 403);

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        DECLARE @CategoryId INT;
        SELECT @CategoryId = Id FROM dbo.Categories WHERE Name = @Category;
        IF @CategoryId IS NULL
        BEGIN
            INSERT INTO dbo.Categories (Name) VALUES (@Category);
            SET @CategoryId = SCOPE_IDENTITY();
        END
        INSERT INTO dbo.Products (Name, CategoryId, Price, Stock, ImageUrl, Description)
        OUTPUT INSERTED.Id
        VALUES (@Name, @CategoryId, @Price, @Stock, @Image, @Description);
        """;
    command.Parameters.AddWithValue("@Name", product.Name);
    command.Parameters.AddWithValue("@Category", product.Category);
    command.Parameters.AddWithValue("@Price", product.Price);
    command.Parameters.AddWithValue("@Stock", product.Stock);
    command.Parameters.AddWithValue("@Image", (object?)product.Image ?? DBNull.Value);
    command.Parameters.AddWithValue("@Description", (object?)product.Description ?? DBNull.Value);
    var id = Convert.ToInt32(await command.ExecuteScalarAsync());
    return Results.Ok(product with { Id = id });
});

app.MapPut("/api/products/{id:int}", async (HttpContext context, int id, ProductRecord product) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được quản lý sản phẩm" }, statusCode: 403);

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = """
        DECLARE @CategoryId INT;
        SELECT @CategoryId = Id FROM dbo.Categories WHERE Name = @Category;
        IF @CategoryId IS NULL
        BEGIN
            INSERT INTO dbo.Categories (Name) VALUES (@Category);
            SET @CategoryId = SCOPE_IDENTITY();
        END
        UPDATE dbo.Products
        SET Name=@Name, CategoryId=@CategoryId, Price=@Price, Stock=@Stock,
            ImageUrl=@Image, Description=@Description
        WHERE Id=@Id;
        SELECT @@ROWCOUNT;
        """;
    command.Parameters.AddWithValue("@Id", id);
    command.Parameters.AddWithValue("@Name", product.Name);
    command.Parameters.AddWithValue("@Category", product.Category);
    command.Parameters.AddWithValue("@Price", product.Price);
    command.Parameters.AddWithValue("@Stock", product.Stock);
    command.Parameters.AddWithValue("@Image", (object?)product.Image ?? DBNull.Value);
    command.Parameters.AddWithValue("@Description", (object?)product.Description ?? DBNull.Value);
    if (Convert.ToInt32(await command.ExecuteScalarAsync()) == 0)
        return Results.NotFound();
    return Results.Ok(product with { Id = id });
});

app.MapDelete("/api/products/{id:int}", async (HttpContext context, int id) =>
{
    if (!IsAdmin(context))
        return Results.Json(new { message = "Chỉ quản trị viên mới được quản lý sản phẩm" }, statusCode: 403);

    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = "DELETE FROM dbo.Products WHERE Id=@Id; SELECT @@ROWCOUNT;";
    command.Parameters.AddWithValue("@Id", id);
    if (Convert.ToInt32(await command.ExecuteScalarAsync()) == 0)
        return Results.NotFound();
    return Results.Ok(new { message = "Đã xóa sản phẩm" });
});

app.Run();

bool IsAdminOrStaff(HttpContext context) =>
    context.Session.GetString("role") is "admin" or "staff";

bool IsAdmin(HttpContext context) => context.Session.GetString("role") == "admin";

record CategoryRecord(int Id, string Name);
record CategoryRequest(string Name);
record ProductRecord(int Id, string Name, string Category, decimal Price, int Stock, string Image, string Description);
record CartItemRequest(int ProductId, int Quantity);
record CartItemResponse(int Id, string Name, string Category, decimal Price, int Stock, string Image, string Description, int Quantity);
record UserSummary(int Id, string Name, string Email, string Role);
record CreateStaffRequest(string Name, string Email, string Password);
record UpdateOrderStatusRequest(string Status);
record ManagementOrderResponse(
    int Id, string CustomerName, string CustomerEmail, DateTimeOffset OrderDate,
    decimal TotalAmount, int ItemCount, string Status);
record OrderStatusHistoryResponse(string? PreviousStatus, string NewStatus, DateTimeOffset ChangedAt, string ChangedBy);
record SystemSettingsRequest(string ShopName, string SupportEmail, string SupportPhone, string Notice);
record SystemSettingsResponse(string ShopName, string SupportEmail, string SupportPhone, string Notice);

/// <summary>Order line values captured when a customer checks out.</summary>
sealed record OrderLineDraft(int ProductId, string ProductName, decimal UnitPrice, int Quantity, int Stock);

/// <summary>Summary returned after an order is created.</summary>
sealed record OrderCreatedResponse(int Id, decimal TotalAmount, DateTimeOffset OrderDate, int ItemCount);

/// <summary>One product line in a saved order.</summary>
sealed record OrderItemResponse(string ProductName, int Quantity, decimal UnitPrice, decimal LineTotal);

/// <summary>Order details visible to its customer.</summary>
sealed record OrderDetailsResponse(
    int Id, DateTimeOffset OrderDate, string Status, decimal TotalAmount, IReadOnlyList<OrderItemResponse> Items);

/// <summary>Revenue totals for one date.</summary>
sealed record DailyRevenueResponse(DateTimeOffset Date, decimal Revenue);

/// <summary>Recent order values shown in the management report.</summary>
sealed record RecentOrderResponse(
    int Id, string CustomerName, string CustomerEmail, DateTimeOffset OrderDate,
    decimal TotalAmount, int ItemCount, string Status);

/// <summary>Revenue totals and recent orders for the management report.</summary>
sealed record RevenueReportResponse(
    decimal TotalRevenue,
    decimal TodayRevenue,
    int CompletedOrderCount,
    decimal AverageOrderValue,
    IReadOnlyList<DailyRevenueResponse> DailyRevenue,
    IReadOnlyList<RecentOrderResponse> RecentOrders);
