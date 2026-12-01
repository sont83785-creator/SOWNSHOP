USE SownShopDb;
GO

IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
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
END;
GO

IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NULL
BEGIN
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
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Orders_OrderDate_Status' AND object_id = OBJECT_ID(N'dbo.Orders'))
    CREATE INDEX IX_Orders_OrderDate_Status ON dbo.Orders(Status, OrderDate);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrderItems_OrderId' AND object_id = OBJECT_ID(N'dbo.OrderItems'))
    CREATE INDEX IX_OrderItems_OrderId ON dbo.OrderItems(OrderId);
GO

IF OBJECT_ID(N'dbo.Orders', N'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_Orders_Status' AND parent_object_id = OBJECT_ID(N'dbo.Orders'))
        ALTER TABLE dbo.Orders DROP CONSTRAINT CK_Orders_Status;
    ALTER TABLE dbo.Orders ADD CONSTRAINT CK_Orders_Status
        CHECK (Status IN (N'Processing', N'Completed', N'Cancelled'));

    IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = N'DF_Orders_Status' AND parent_object_id = OBJECT_ID(N'dbo.Orders'))
        ALTER TABLE dbo.Orders DROP CONSTRAINT DF_Orders_Status;
    ALTER TABLE dbo.Orders ADD CONSTRAINT DF_Orders_Status DEFAULT N'Processing' FOR Status;
END;
GO

IF OBJECT_ID(N'dbo.OrderStatusHistory', N'U') IS NULL
BEGIN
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
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrderStatusHistory_OrderId' AND object_id = OBJECT_ID(N'dbo.OrderStatusHistory'))
    CREATE INDEX IX_OrderStatusHistory_OrderId ON dbo.OrderStatusHistory(OrderId, ChangedAt);
GO

IF OBJECT_ID(N'dbo.SystemSettings', N'U') IS NULL
BEGIN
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
END;
GO

IF OBJECT_ID(N'dbo.Orders', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.OrderStatusHistory', N'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.OrderStatusHistory)
BEGIN
    INSERT INTO dbo.OrderStatusHistory (OrderId, PreviousStatus, NewStatus, ChangedBy, ChangedAt)
    SELECT Id, NULL, Status, UserId, OrderDate
    FROM dbo.Orders;
END;
GO
