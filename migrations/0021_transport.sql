-- Transport quotations and vouchers use the same tables as every other document. They only need their own numbers.
INSERT OR IGNORE INTO travel_number_series (name, prefix, width, next) VALUES ('transport', 'TV-TRN-', 4, 1), ('transport-voucher', 'TV-TV-', 4, 1);
