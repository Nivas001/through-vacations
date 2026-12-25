-- Activity quotations and vouchers use the same tables as every other document. They only need their own numbers.
INSERT OR IGNORE INTO travel_number_series (name, prefix, width, next) VALUES ('activity', 'TV-ACT-', 4, 1), ('activity-voucher', 'TV-AV-', 4, 1);
