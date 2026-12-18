-- ==============================================================================
-- PT SS Travelink Official - Database Operational Data Reset Script
-- Membersihkan seluruh data transaksi operasional (SPJ, Kasir, AR, AP, Jurnal Operasional)
-- dengan tetap mempertahankan Master Data (User, Armada, COA, Rute, Tarif, Rekening),
-- serta Saldo Awal Modal dan Dropping Likuiditas Kas/Bank.
-- ==============================================================================

BEGIN;

-- 1. Putuskan relasi sirkular mutual antar entitas
UPDATE trip_schedules SET spj_id = NULL;
UPDATE spjs SET trip_schedule_id = NULL;
UPDATE journal_entries SET reversal_of_id = NULL;

-- 2. Hapus data jadwal perjalanan operasional
DELETE FROM trip_schedules;

-- 3. Hapus data operasional Meja Kasir Pool terlebih dahulu
-- (karena mengikat referensi ke deklarasi pendapatan spj_revenue_declarations)
DELETE FROM crew_cash_discrepancies;
DELETE FROM crew_cash_remittance_allocations;
DELETE FROM crew_cash_remittances;
DELETE FROM crew_cash_settlements;

-- 4. Hapus entitas anak operasional SPJ
DELETE FROM spj_crew_assignments;
DELETE FROM spj_legs;
DELETE FROM spj_uj_returns;
DELETE FROM spj_uj_additional_requests;
DELETE FROM spj_uj_expenses;
DELETE FROM spj_uj_disbursements;
DELETE FROM spj_uj;
DELETE FROM spj_expenses;
DELETE FROM spj_revenue_declarations;
DELETE FROM spj_meal_records;
DELETE FROM spj_coordination_fees;
DELETE FROM crew_meal_payments;

-- 5. Hapus entitas induk SPJ
DELETE FROM spjs;

-- 6. Hapus data operasional Piutang (AR)
DELETE FROM ar_allocations;
DELETE FROM ar_receipts;
DELETE FROM ar_invoice_lines;
DELETE FROM ar_invoices;

-- 7. Hapus data operasional Utang (AP)
DELETE FROM ap_allocations;
DELETE FROM ap_payments;
DELETE FROM ap_invoice_lines;
DELETE FROM ap_invoices;

-- 8. Hapus batch settlement & mutasi kas kecil operasional
DELETE FROM restaurant_settlement_batches;
DELETE FROM coordination_fee_batches;
DELETE FROM cash_transactions;
DELETE FROM period_close_checks;

-- 9. Hapus transfer dana operasional di luar 4 dropping awal likuiditas
DELETE FROM fund_transfers 
WHERE transfer_no NOT IN ('TRF/2611/0002', 'TRF/2611/0003', 'TRF/2611/0004', 'TRF/2611/0005');

-- 10. Hapus event akuntansi dan jurnal umum operasional
-- (Mempertahankan 5 jurnal modal awal & transfer dropping likuiditas)
DELETE FROM accounting_events 
WHERE journal_entry_id NOT IN (
  '1076505b-8b2f-4fea-bf89-81058fd92213', 
  'c52d2304-f0ee-4916-b582-87794a8d0c65', 
  'f7820e65-c2b8-4a63-94c8-f2ff45b153bc', 
  '3bf30c63-94c6-4523-beaa-58364ba73423', 
  '90849e09-428c-4817-a244-97db3c36e7d2'
);

DELETE FROM journal_lines 
WHERE journal_entry_id NOT IN (
  '1076505b-8b2f-4fea-bf89-81058fd92213', 
  'c52d2304-f0ee-4916-b582-87794a8d0c65', 
  'f7820e65-c2b8-4a63-94c8-f2ff45b153bc', 
  '3bf30c63-94c6-4523-beaa-58364ba73423', 
  '90849e09-428c-4817-a244-97db3c36e7d2'
);

DELETE FROM journal_entries 
WHERE id NOT IN (
  '1076505b-8b2f-4fea-bf89-81058fd92213', 
  'c52d2304-f0ee-4916-b582-87794a8d0c65', 
  'f7820e65-c2b8-4a63-94c8-f2ff45b153bc', 
  '3bf30c63-94c6-4523-beaa-58364ba73423', 
  '90849e09-428c-4817-a244-97db3c36e7d2'
);

-- 11. Reset penomoran dokumen operasional ke awal (0)
UPDATE document_sequences 
SET last_number = 0 
WHERE (period_key != '2611' OR document_type NOT IN ('JOURNAL', 'JOURNAL_ENTRY', 'FUND_TRANSFER'));

UPDATE document_sequences 
SET last_number = 29 
WHERE document_type IN ('JOURNAL', 'JOURNAL_ENTRY') AND period_key = '2611';

UPDATE document_sequences 
SET last_number = 5 
WHERE document_type = 'FUND_TRANSFER' AND period_key = '2611';

COMMIT;
