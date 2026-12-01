USE SownShopDb;
GO

SET XACT_ABORT ON;
BEGIN TRANSACTION;

DECLARE @ProductImages TABLE
(
    CategoryId INT NOT NULL,
    ProductPosition INT NOT NULL,
    ImageUrl NVARCHAR(MAX) NOT NULL,
    PRIMARY KEY (CategoryId, ProductPosition)
);

INSERT INTO @ProductImages (CategoryId, ProductPosition, ImageUrl)
VALUES
    (1, 1, 'https://upload.wikimedia.org/wikipedia/commons/3/36/Nike_Air_Max_1.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
    (1, 2, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/2023_Adidas_Yeezy_350_V2_EF2905_%281%29.jpg/960px-2023_Adidas_Yeezy_350_V2_EF2905_%281%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (1, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Professional_Sneakers_-_Sneakers_for_hostesses%2C_pilots_and_other_professionals._Comfortable_sneakers_produced_in_leather_inside_and_outside.jpg/960px-Professional_Sneakers_-_Sneakers_for_hostesses%2C_pilots_and_other_professionals._Comfortable_sneakers_produced_in_leather_inside_and_outside.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (1, 4, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Street_dance_sneakers_%28Fuego%29.jpg/960px-Street_dance_sneakers_%28Fuego%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (1, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/North_Star_sneakers_%282%29.jpg/960px-North_Star_sneakers_%282%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (1, 6, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Haxby_Collective_%2824185585463%29.jpg/960px-Haxby_Collective_%2824185585463%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (1, 7, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/North_Star_sneakers_%281%29.jpg/960px-North_Star_sneakers_%281%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (1, 8, 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Vegetarian_Shoes_Panther_Hemp_Sneaker.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
    (1, 9, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Avia_Shoes.jpg/960px-Avia_Shoes.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (1, 10, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/FILA_FLOAT_MAXXI_and_FILA_AXILUS_ACE_in_Brazil.jpg/960px-FILA_FLOAT_MAXXI_and_FILA_AXILUS_ACE_in_Brazil.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 1, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Rolex_Cosmograph_Daytona_Panda.jpg/960px-Rolex_Cosmograph_Daytona_Panda.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 2, 'https://upload.wikimedia.org/wikipedia/commons/b/be/Kijkshop_Ectron_dual_watch_close-up.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
    (2, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1e/Wristwatch%2C_Hour_Angle%2C_Lindbergh%2C_King_Collection_-_DPLA_-_48cd2a784bc2d3d4768d0a357ac04d32.jpg/960px-Wristwatch%2C_Hour_Angle%2C_Lindbergh%2C_King_Collection_-_DPLA_-_48cd2a784bc2d3d4768d0a357ac04d32.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 4, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Vintage_Wittnauer_Polara_300_Digital_Quartz_Watch%2C_A_Product_Of_The_Longines-Wittnauer_Watch_Company%2C_LED_Display%2C_Circa_1976_%2827343124818%29.jpg/960px-Vintage_Wittnauer_Polara_300_Digital_Quartz_Watch%2C_A_Product_Of_The_Longines-Wittnauer_Watch_Company%2C_LED_Display%2C_Circa_1976_%2827343124818%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 5, 'https://upload.wikimedia.org/wikipedia/commons/8/83/Vintage_Campbell_Soup_Wristwatch_%28Boy%29_%288023312622%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
    (2, 6, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Vintage_Waltham_Electrodyne_Electronic_Calendar_Watch%2C_An_International_Product_Of_Waltham_Of_Chicago_%28Made_In_France%29%2C_Circa_1970_%2827321547728%29.jpg/960px-Vintage_Waltham_Electrodyne_Electronic_Calendar_Watch%2C_An_International_Product_Of_Waltham_Of_Chicago_%28Made_In_France%29%2C_Circa_1970_%2827321547728%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 7, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Louis_Vuitton_Tambour_Taiko_Watch_%2854393696498%29.jpg/960px-Louis_Vuitton_Tambour_Taiko_Watch_%2854393696498%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 8, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Original_Rolex_Submariner_diving_wristwatch_%28l.%29_and_three_watches_copying_its_design_%28Alpha%2C_Invicta_and_Steeldive%29.jpg/960px-Original_Rolex_Submariner_diving_wristwatch_%28l.%29_and_three_watches_copying_its_design_%28Alpha%2C_Invicta_and_Steeldive%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 9, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Kijkshop_Ectron_dual_watch.jpg/960px-Kijkshop_Ectron_dual_watch.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (2, 10, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Watch_photo.jpg/960px-Watch_photo.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 1, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Handbag_And_Purse_%2848709107547%29.jpg/960px-Handbag_And_Purse_%2848709107547%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 2, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Vintage_1960%E2%80%99s_Handbag_Wood_Purse_Collapsible_Bag_-_VirginVintage2012.jpg/960px-Vintage_1960%E2%80%99s_Handbag_Wood_Purse_Collapsible_Bag_-_VirginVintage2012.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Purse_%28AM_13345-9%29.jpg/960px-Purse_%28AM_13345-9%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 4, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/A_handbag_made_with_a_skin_of_an_animal.jpg/960px-A_handbag_made_with_a_skin_of_an_animal.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Handbag_at_Nordstrom_Rack_-_Santa_Rosa_-_December_2022_-_Sarah_Stierch.jpg/960px-Handbag_at_Nordstrom_Rack_-_Santa_Rosa_-_December_2022_-_Sarah_Stierch.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 6, 'https://upload.wikimedia.org/wikipedia/commons/3/3c/Cebu_resin_Purse.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'),
    (3, 7, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Handbag_%28ST539%29_-_Costume_Accessory-Handbag_-_MoMu_Antwerp.jpg/960px-Handbag_%28ST539%29_-_Costume_Accessory-Handbag_-_MoMu_Antwerp.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 8, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/A_handbag.jpg/960px-A_handbag.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 9, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/Handbag_%28ST538%29_-_Costume_Accessory-Handbag_-_MoMu_Antwerp.jpg/960px-Handbag_%28ST538%29_-_Costume_Accessory-Handbag_-_MoMu_Antwerp.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (3, 10, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Handbag_and_purse_%28AM_2016.7.19-7%29.jpg/960px-Handbag_and_purse_%28AM_2016.7.19-7%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 1, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/2008-07-27_Sunglasses.jpg/960px-2008-07-27_Sunglasses.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 2, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Sunglasses_in_Mexico.jpg/960px-Sunglasses_in_Mexico.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Koh_Kut%2C_Thailand%2C_Sunglasses_2.jpg/960px-Koh_Kut%2C_Thailand%2C_Sunglasses_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 4, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Pair_of_sunglasses_lens_down.jpg/960px-Pair_of_sunglasses_lens_down.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Mezmay%2C_Sports_sunglasses%2C_Reflective_mirrored_sunglasses%2C_Russia.jpg/960px-Mezmay%2C_Sports_sunglasses%2C_Reflective_mirrored_sunglasses%2C_Russia.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 6, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Women%27s_sunglasses_VERSACE_Violet_Gradient_%28Creative_Commons%29.jpg/960px-Women%27s_sunglasses_VERSACE_Violet_Gradient_%28Creative_Commons%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 7, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Mezmay%2C_Sports_sunglasses%2C_Black_sunglasses%2C_Russia.jpg/960px-Mezmay%2C_Sports_sunglasses%2C_Black_sunglasses%2C_Russia.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 8, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Sunglasses_%2840941%29.jpg/960px-Sunglasses_%2840941%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 9, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Chiang_Mai%2C_Thailand%2C_Sunglasses.jpg/960px-Chiang_Mai%2C_Thailand%2C_Sunglasses.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (4, 10, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Mezmay%2C_Sports_sunglasses%2C_Russia.jpg/960px-Mezmay%2C_Sports_sunglasses%2C_Russia.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail');

;WITH RankedProducts AS
(
    SELECT
        p.Id,
        p.CategoryId,
        ROW_NUMBER() OVER (PARTITION BY p.CategoryId ORDER BY p.Id) AS ProductPosition
    FROM dbo.Products p
    WHERE p.CategoryId IN (1, 2, 3, 4)
)
UPDATE p
SET p.ImageUrl = images.ImageUrl
FROM dbo.Products p
INNER JOIN RankedProducts ranked ON ranked.Id = p.Id
INNER JOIN @ProductImages images
    ON images.CategoryId = ranked.CategoryId
    AND images.ProductPosition = ranked.ProductPosition
WHERE ranked.ProductPosition <= 10;

;WITH RankedProducts AS
(
    SELECT
        p.Id,
        ROW_NUMBER() OVER (PARTITION BY p.CategoryId ORDER BY p.Id) AS ProductPosition
    FROM dbo.Products p
    WHERE p.CategoryId IN (1, 2, 3, 4)
)
DELETE p
FROM dbo.Products p
INNER JOIN RankedProducts ranked ON ranked.Id = p.Id
WHERE ranked.ProductPosition > 10;

COMMIT TRANSACTION;
GO
