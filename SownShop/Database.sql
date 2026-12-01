IF DB_ID(N'SownShopDb') IS NULL
BEGIN
    CREATE DATABASE SownShopDb;
END;
GO

USE SownShopDb;
GO

IF OBJECT_ID(N'dbo.OrderStatusHistory', N'U') IS NOT NULL DROP TABLE dbo.OrderStatusHistory;
IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NOT NULL DROP TABLE dbo.OrderItems;
IF OBJECT_ID(N'dbo.SystemSettings', N'U') IS NOT NULL DROP TABLE dbo.SystemSettings;
IF OBJECT_ID(N'dbo.Orders', N'U') IS NOT NULL DROP TABLE dbo.Orders;
IF OBJECT_ID(N'dbo.CartItems', N'U') IS NOT NULL DROP TABLE dbo.CartItems;
IF OBJECT_ID(N'dbo.WishlistItems', N'U') IS NOT NULL DROP TABLE dbo.WishlistItems;
IF OBJECT_ID(N'dbo.Products', N'U') IS NOT NULL DROP TABLE dbo.Products;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL DROP TABLE dbo.Users;
IF OBJECT_ID(N'dbo.Categories', N'U') IS NOT NULL DROP TABLE dbo.Categories;
GO

CREATE TABLE dbo.Categories
(
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE dbo.Users
(
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(150) NOT NULL,
    Email NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(64) NOT NULL,
    Role NVARCHAR(20) NOT NULL,
    CONSTRAINT CK_Users_Role CHECK (Role IN ('admin', 'staff', 'customer'))
);

CREATE TABLE dbo.Products
(
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(200) NOT NULL,
    CategoryId INT NOT NULL,
    Price DECIMAL(18,2) NOT NULL,
    Stock INT NOT NULL DEFAULT 0,
    ImageUrl NVARCHAR(MAX) NULL,
    Description NVARCHAR(MAX) NULL,
    CONSTRAINT FK_Products_Categories FOREIGN KEY (CategoryId) REFERENCES dbo.Categories(Id)
);

CREATE TABLE dbo.CartItems
(
    UserId INT NOT NULL,
    ProductId INT NOT NULL,
    Quantity INT NOT NULL CHECK (Quantity > 0),
    CONSTRAINT PK_CartItems PRIMARY KEY (UserId, ProductId),
    CONSTRAINT FK_CartItems_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id),
    CONSTRAINT FK_CartItems_Products FOREIGN KEY (ProductId) REFERENCES dbo.Products(Id)
);

CREATE TABLE dbo.WishlistItems
(
    UserId INT NOT NULL,
    ProductId INT NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_WishlistItems PRIMARY KEY (UserId, ProductId),
    CONSTRAINT FK_WishlistItems_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    CONSTRAINT FK_WishlistItems_Products FOREIGN KEY (ProductId) REFERENCES dbo.Products(Id) ON DELETE CASCADE
);

CREATE TABLE dbo.Orders
(
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    CustomerName NVARCHAR(150) NOT NULL,
    CustomerEmail NVARCHAR(150) NOT NULL,
    OrderDate DATETIMEOFFSET(0) NOT NULL
        CONSTRAINT DF_Orders_OrderDate DEFAULT TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00'),
    Status NVARCHAR(20) NOT NULL
        CONSTRAINT DF_Orders_Status DEFAULT N'Processing',
    TotalAmount DECIMAL(18,2) NOT NULL CHECK (TotalAmount >= 0),
    CONSTRAINT CK_Orders_Status CHECK (Status IN (N'Processing', N'Completed', N'Cancelled')),
    CONSTRAINT FK_Orders_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id)
);

CREATE TABLE dbo.OrderItems
(
    Id INT IDENTITY(1,1) PRIMARY KEY,
    OrderId INT NOT NULL,
    ProductId INT NULL,
    ProductName NVARCHAR(200) NOT NULL,
    UnitPrice DECIMAL(18,2) NOT NULL CHECK (UnitPrice >= 0),
    Quantity INT NOT NULL CHECK (Quantity > 0),
    CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (OrderId)
        REFERENCES dbo.Orders(Id) ON DELETE CASCADE,
    CONSTRAINT FK_OrderItems_Products FOREIGN KEY (ProductId)
        REFERENCES dbo.Products(Id) ON DELETE SET NULL
);

CREATE INDEX IX_Orders_OrderDate_Status ON dbo.Orders(Status, OrderDate);
CREATE INDEX IX_OrderItems_OrderId ON dbo.OrderItems(OrderId);

CREATE TABLE dbo.OrderStatusHistory
(
    Id INT IDENTITY(1,1) PRIMARY KEY,
    OrderId INT NOT NULL,
    PreviousStatus NVARCHAR(20) NULL,
    NewStatus NVARCHAR(20) NOT NULL,
    ChangedBy INT NOT NULL,
    ChangedAt DATETIMEOFFSET(0) NOT NULL
        CONSTRAINT DF_OrderStatusHistory_ChangedAt DEFAULT TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00'),
    CONSTRAINT FK_OrderStatusHistory_Orders FOREIGN KEY (OrderId)
        REFERENCES dbo.Orders(Id) ON DELETE CASCADE,
    CONSTRAINT FK_OrderStatusHistory_Users FOREIGN KEY (ChangedBy)
        REFERENCES dbo.Users(Id)
);
CREATE INDEX IX_OrderStatusHistory_OrderId ON dbo.OrderStatusHistory(OrderId, ChangedAt);

CREATE TABLE dbo.SystemSettings
(
    Id INT NOT NULL PRIMARY KEY CHECK (Id = 1),
    ShopName NVARCHAR(150) NOT NULL,
    SupportEmail NVARCHAR(150) NOT NULL,
    SupportPhone NVARCHAR(30) NOT NULL,
    Notice NVARCHAR(500) NOT NULL
);
INSERT INTO dbo.SystemSettings (Id, ShopName, SupportEmail, SupportPhone, Notice)
VALUES (1, N'SOWNSHOP', N'support@sownshop.vn', N'0900000000', N'Welcome to SOWNSHOP');

INSERT INTO dbo.Categories (Name) VALUES (N'Giày'), (N'Đồng hồ'), (N'Túi xách'), (N'Phụ kiện');

INSERT INTO dbo.Users (Name, Email, PasswordHash, Role)
VALUES
    (N'Quản trị viên', 'admin@sownshop.vn', 'admin123', 'admin'),
    (N'Nhân viên SOWNSHOP', 'staff@sownshop.vn', 'staff123', 'staff'),
    (N'Khách hàng', 'customer@sownshop.vn', 'customer123', 'customer');

INSERT INTO dbo.Products (Name, CategoryId, Price, Stock, ImageUrl, Description)
VALUES
    (N'Giày Nike Air Max', 1, 2490000, 18,
     'https://picsum.photos/seed/sownshop-product-1/700/700',
     N'Giày thể thao nổi bật với đế Air và phần upper thoáng khí'),
    (N'Đồng hồ Chrono S', 2, 3850000, 12,
     'https://picsum.photos/seed/sownshop-product-2/700/700',
     N'Thiết kế tối giản và dây da cao cấp'),
    (N'Túi xách Studio', 3, 1790000, 9,
     'https://picsum.photos/seed/sownshop-product-3/700/700',
     N'Túi da đa dụng cho nhu cầu hằng ngày'),
    (N'Kính râm Classic', 4, 890000, 25,
     'https://picsum.photos/seed/sownshop-product-4/700/700',
     N'Kính râm gọng kim loại kiểu cổ điển');

DECLARE @ProductIndex INT = 5;
DECLARE @CategoryId INT;
DECLARE @Name NVARCHAR(200);
DECLARE @ImageUrl NVARCHAR(MAX);
WHILE @ProductIndex <= 100
BEGIN
    SET @CategoryId = ((@ProductIndex - 1) % 4) + 1;
    SET @Name =
        CASE @CategoryId
            WHEN 1 THEN N'Sản phẩm giày SOWNSHOP '
            WHEN 2 THEN N'Sản phẩm đồng hồ SOWNSHOP '
            WHEN 3 THEN N'Sản phẩm túi xách SOWNSHOP '
            ELSE N'Sản phẩm phụ kiện SOWNSHOP '
        END + CAST(@ProductIndex AS NVARCHAR(10));
    SET @ImageUrl = CONCAT(
        'https://picsum.photos/seed/sownshop-product-',
        @ProductIndex,
        '/700/700'
    );

    INSERT INTO dbo.Products (Name, CategoryId, Price, Stock, ImageUrl, Description)
    VALUES (
        @Name,
        @CategoryId,
        390000 + ((@ProductIndex * 137000) % 3200000),
        3 + ((@ProductIndex * 7) % 48),
        @ImageUrl,
        N'Sản phẩm chính hãng, thiết kế hiện đại và chất lượng cao của SOWNSHOP.'
    );
    SET @ProductIndex += 1;
END;
GO
SELECT * FROM dbo.Categories;
SELECT * FROM dbo.Users;
SELECT * FROM dbo.Products;
SELECT * FROM dbo.CartItems;
SELECT * FROM dbo.WishlistItems;