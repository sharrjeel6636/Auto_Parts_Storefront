# Staff Guide: CSV Import

This guide explains how to import Parts and Fitment data using CSV files.

## Steps to Import

1. **Prepare your CSV file**: Ensure your file has the correct columns as shown in the samples.
2. **Go to Data Management > Import Jobs**: Click on an existing job or create a new one to access the Import View.
3. **Select File Type**: Choose whether you are importing "Parts" or "Fitment".
4. **Upload File**: Select your CSV file from your computer.
5. **Dry Run**: Press the **Dry Run** button. This will validate your data without saving anything.
6. **Review Results**: Check the counts of valid and invalid rows.
7. **Download Error Report**: If there are invalid rows, download the report to see what needs fixing.
8. **Confirm Import**: Once satisfied, press **Confirm Import** to apply the valid rows to the database.

## Column Requirements

### Parts CSV
- `sku`: Unique ID for the part.
- `part_number`: Manufacturer part number.
- `title`: Display name.
- `category`: Category slug (e.g., `brakes/brake-pads`).
- `brand`: Brand slug or name (e.g., `toyota-genuine-oem` or `Toyota Genuine (OEM)`).
- `price_pkr`: Number (no commas).
- `stock`: Number.

### Fitment CSV
- `part_number`: Must match an existing part.
- `make`, `model`, `year_from`, `year_to`, `engine`: Must match an existing vehicle in the system.
- `verified`: `yes` or `no`. Note: `yes` only counts when a **Checker** or **Admin** imports a row that already exists and was created by someone else.

## Important Notes
- **Upsert**: If a part with the same SKU already exists, it will be updated.
- **Verification**: New fitment rows are always "Unverified", because the person who adds a row may not verify it. Rows imported by Data Entry are "Unverified" regardless of the CSV column.
- **Search**: The search index is updated automatically after import.
