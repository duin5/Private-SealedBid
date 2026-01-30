-- Delete all test auctions except 454545435
DELETE FROM auctions WHERE id != 454545435;

-- Show remaining auctions
SELECT * FROM auctions;
