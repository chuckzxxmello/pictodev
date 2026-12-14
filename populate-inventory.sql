-- PICTO Tracker fictional facilities and IT inventory.
-- Run with: psql -h localhost -U postgres -d pictodb -f populate-inventory.sql
-- Product names can be real. Stock, locations, dates and tracking codes are invented.
-- Existing and archived records with these tracking codes are kept as-is.
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL lock_timeout = '10s';
SELECT pg_advisory_xact_lock(546738210322001);

CREATE TEMP TABLE picto_facilities_stock ON COMMIT DROP AS
WITH catalog(sku, item_name, description, unit, stock_threshold, max_quantity) AS (
    VALUES
    ('E01', 'APC Back-UPS 650VA', 'Battery backup for office workstations and network equipment.', 'unit', 1, 5),
    ('E02', 'CyberPower UT1050EG UPS', 'Line-interactive power backup for the records and CCTV stations.', 'unit', 1, 4),
    ('E03', 'Panasonic Eneloop AA 4-pack', 'Rechargeable AA batteries for inspection kits and label makers.', 'pack', 4, 25),
    ('E04', 'Energizer MAX AAA 12-pack', 'Alkaline batteries for remotes, meters and portable accessories.', 'pack', 5, 32),
    ('E05', 'Philips Essential LED Bulb 9W E27', 'Daylight replacement bulbs for offices and common areas.', 'pc', 10, 85),
    ('E06', 'Philips LED Tube T8 18W 1200mm', 'Linear LED replacement tubes for ceiling fixtures.', 'pc', 8, 52),
    ('E07', 'Omni 4-Gang Extension Cord 3m', 'Grounded extension outlet for desks and meeting rooms.', 'pc', 3, 21),
    ('E08', '6-Outlet Surge Protector 2m', 'Grounded outlet strip for desktop and AV installations.', 'pc', 3, 20),
    ('E09', 'Belkin BoostCharge USB-C 30W Charger', 'USB-C Power Delivery wall adapter for shared devices.', 'pc', 3, 17),
    ('E10', 'Anker 20W USB-C Wall Charger', 'Compact power adapter for check-in tablets and handsets.', 'pc', 3, 20),
    ('E11', 'USB-C to USB-C Cable 1m 60W', 'Braided charging lead for loan kits and desk stock.', 'pc', 6, 48),
    ('E12', 'HDMI 2.0 Cable 3m', 'Display cable for meeting room screens and control desks.', 'pc', 4, 30),
    ('E13', 'Baseus HDMI Cable 5m', 'Long HDMI lead for wall-mounted conference displays.', 'pc', 3, 18),
    ('E14', 'Epson EcoTank L3250', 'Ink-tank multifunction printer for shared office use.', 'unit', 0, 4),
    ('E15', 'Brother HL-L2375DW', 'Duplex monochrome laser printer for records and administrative offices.', 'unit', 0, 4),
    ('E16', 'Epson 003 Black Ink 65 mL', 'Black refill bottle for compatible EcoTank printers.', 'bottle', 3, 26),
    ('E17', 'Epson 003 Cyan Ink 65 mL', 'Cyan refill bottle for compatible EcoTank printers.', 'bottle', 2, 22),
    ('E18', 'Brother TN-2480 Black Toner', 'Black toner cartridge for compatible Brother monochrome printers.', 'cartridge', 2, 13),
    ('E19', 'Canon GI-71 Black Ink', 'Black ink refill for compatible Canon MegaTank printers.', 'bottle', 2, 18),
    ('E20', 'Logitech C920 HD Pro Webcam', 'USB webcam for training rooms and shared workstations.', 'unit', 1, 10),
    ('E21', 'Epson EB-X06 Projector', 'Portable meeting and training room projector.', 'unit', 0, 3),
    ('E22', 'JBL Go 3 Bluetooth Speaker', 'Compact speaker kept with portable presentation equipment.', 'unit', 1, 6),
    ('E23', 'Brother P-touch PT-D210', 'Desktop label maker for cabinets, shelf bins and assets.', 'unit', 1, 7),
    ('E24', 'Brother TZe-231 Label Tape 12mm', 'Black-on-white laminated tape for equipment and shelf labels.', 'cassette', 4, 28),

    ('I01', 'NVIDIA GeForce RTX 4060 8GB', 'Spare graphics card for visualization and training workstations.', 'unit', 1, 5),
    ('I02', 'NVIDIA GeForce RTX 3060 12GB', 'Replacement graphics card for existing editing workstations.', 'unit', 1, 4),
    ('I03', 'NVIDIA RTX A2000 6GB', 'Low-profile graphics card for compact CAD workstations.', 'unit', 0, 3),
    ('I04', 'Samsung 870 EVO 500GB SATA SSD', '2.5-inch drive for desktop refurbishments and replacements.', 'unit', 2, 14),
    ('I05', 'Kingston NV2 1TB NVMe SSD', 'M.2 storage drive for compatible office desktops and laptops.', 'unit', 3, 20),
    ('I06', 'Crucial MX500 1TB SATA SSD', '2.5-inch drive for systems that require SATA storage.', 'unit', 2, 14),
    ('I07', 'WD Blue 1TB Desktop HDD', '3.5-inch SATA hard drive for maintenance stock.', 'unit', 2, 12),
    ('I08', 'Kingston ValueRAM DDR4-3200 8GB UDIMM', 'Desktop memory module for compatible office PCs.', 'module', 4, 25),
    ('I09', 'Crucial DDR4-3200 16GB SODIMM', 'Laptop memory module for compatible workstations.', 'module', 3, 18),
    ('I10', 'Logitech MK270 Wireless Keyboard and Mouse', 'Full-size wireless keyboard and mouse for shared desks.', 'set', 3, 20),
    ('I11', 'Logitech M185 Wireless Mouse', 'Compact USB-receiver mouse for workstation replacement stock.', 'unit', 4, 27),
    ('I12', 'Dell P2422H Monitor', '24-inch-class IPS display for office workstations.', 'unit', 1, 10),
    ('I13', 'Lenovo ThinkPad E14 Gen 5', '14-inch laptop held for device rotation and assignment.', 'unit', 1, 6),
    ('I14', 'Dell OptiPlex 7010 Micro', 'Small desktop PC for reception and records workstations.', 'unit', 1, 7),
    ('I15', 'TP-Link TL-SG108 Gigabit Switch', 'Unmanaged 8-port network switch for office expansions.', 'unit', 2, 14),
    ('I16', 'TP-Link Archer AX23 Router', 'Wi-Fi 6 router for isolated training and lab setups.', 'unit', 1, 8),
    ('I17', 'Cat6 UTP Patch Cable 2m Blue', 'Pre-terminated Ethernet lead for desk-to-wall connections.', 'pc', 12, 120),
    ('I18', 'Cat6 UTP Patch Cable 5m Gray', 'Longer Ethernet lead for racks and perimeter desks.', 'pc', 8, 65),
    ('I19', 'Cat6 RJ45 Pass-Through Plug 50-pack', 'Modular network plugs for field cable termination.', 'pack', 3, 18),
    ('I20', 'SanDisk Ultra Flair USB 3.0 64GB', 'Metal USB drive for approved local file transfers.', 'unit', 4, 30),
    ('I21', 'Kingston DataTraveler Exodia 128GB', 'USB drive for software deployment and service kits.', 'unit', 4, 26),
    ('I22', 'UGREEN USB-C Ethernet Adapter', 'USB-C to gigabit Ethernet adapter for laptops without LAN ports.', 'unit', 3, 18),
    ('I23', 'DisplayPort to HDMI Adapter', 'Display adapter for connecting existing PCs to HDMI projectors.', 'pc', 5, 28),
    ('I24', 'Arctic MX-4 Thermal Compound 4g', 'Thermal paste for CPU cooler maintenance and workstation repairs.', 'tube', 3, 18),

    ('J01', 'Ariel Original Powder Detergent 1kg', 'Laundry powder for mop heads and reusable cleaning cloths.', 'bag', 6, 40),
    ('J02', 'Ariel Color Powder Detergent 2kg', 'Laundry powder for color-coded cleaning textiles.', 'bag', 4, 24),
    ('J03', 'Joy Lemon Dishwashing Liquid 475 mL', 'Dishwashing liquid for staff pantry and utility sinks.', 'bottle', 8, 54),
    ('J04', 'Domex Original Toilet Cleaner 500 mL', 'Toilet bowl cleaner kept on the restroom replenishment cart.', 'bottle', 8, 48),
    ('J05', 'Clorox Regular Bleach 1 L', 'Bleach for authorized housekeeping use in utility rooms.', 'bottle', 6, 34),
    ('J06', 'Lysol Disinfectant Spray 340g', 'Aerosol disinfectant stocked for high-touch areas.', 'can', 5, 32),
    ('J07', 'Mr. Muscle Glass Cleaner 500 mL', 'Glass cleaner for mirrors, interior windows and partitions.', 'bottle', 6, 32),
    ('J08', 'Zonrox Colorsafe Bleach 900 mL', 'Laundry additive for washable housekeeping fabrics.', 'bottle', 4, 24),
    ('J09', 'Aluminum Mop Handle 135 cm', 'Replacement threaded handle for reusable mop heads.', 'pc', 3, 18),
    ('J10', 'Cotton String Mop Head 350g', 'Replacement mop head for corridor and restroom cleaning.', 'pc', 6, 41),
    ('J11', 'Microfiber Flat Mop Refill 45 cm', 'Washable mop pad for vinyl and tile floors.', 'pc', 5, 37),
    ('J12', 'Microfiber Cloth 30 x 30 cm Blue 10-pack', 'Color-coded cloths for furniture and office surfaces.', 'pack', 7, 38),
    ('J13', 'Microfiber Cloth 30 x 30 cm Red 10-pack', 'Color-coded cloths reserved for restroom fixtures.', 'pack', 7, 38),
    ('J14', 'Scotch-Brite Heavy Duty Scrub Sponge 3-pack', 'Scrubbing pads for pantry and utility sinks.', 'pack', 8, 60),
    ('J15', 'Black Trash Bags 30-gallon 25-count', 'Heavy-duty liners for corridor and general waste bins.', 'roll', 12, 105),
    ('J16', 'Clear Trash Bags 13-gallon 30-count', 'Liners for office bins and dry recyclables.', 'roll', 12, 96),
    ('J17', 'Jumbo Toilet Tissue 300m', 'Dispenser rolls for high-traffic restrooms.', 'roll', 16, 140),
    ('J18', 'Multifold Paper Towels 250 sheets', 'Hand-towel refills for wall dispensers.', 'pack', 20, 165),
    ('J19', 'Liquid Hand Soap Refill 3.8 L', 'Bulk refill for restroom and pantry soap dispensers.', 'jug', 6, 32),
    ('J20', 'Nitrile Gloves Medium 100-count', 'Disposable gloves for routine housekeeping use.', 'box', 8, 49),
    ('J21', 'Nitrile Gloves Large 100-count', 'Disposable gloves for routine housekeeping use.', 'box', 8, 49),
    ('J22', 'Rubbermaid 26 Qt Mop Bucket and Wringer', 'Rolling cleaning bucket with a side-press wringer.', 'unit', 1, 6),
    ('J23', 'Wet Floor Caution Sign 24-inch', 'Fold-out yellow warning sign for cleaning crews.', 'pc', 2, 12),
    ('J24', 'Hand Pump Spray Bottle 750 mL', 'Empty graduated bottle for approved cleaning solutions.', 'pc', 4, 26),

    ('O01', 'Double A A4 Copy Paper 80 gsm', '500-sheet ream for daily printing and copying.', 'ream', 20, 180),
    ('O02', 'Hard Copy Legal Bond Paper 80 gsm', 'Legal-size paper for forms and longer reports.', 'ream', 10, 75),
    ('O03', 'Kraft Expanding Envelope Long 10-pack', 'Document envelopes for routed and bundled paperwork.', 'pack', 8, 62),
    ('O04', 'A4 Clear Book 40 Pockets', 'Display book for reference documents and training packets.', 'pc', 7, 56),
    ('O05', 'Lever Arch File A4 75mm', 'Wide filing binder for monthly records and procurement documents.', 'pc', 8, 75),
    ('O06', 'Manila File Folder Legal 50-pack', 'Legal-size folders for active records and filing cabinets.', 'pack', 8, 64),
    ('O07', 'Pilot G-2 0.7mm Black 12-pack', 'Black retractable gel pens for admin desks and counters.', 'box', 8, 56),
    ('O08', 'Pilot G-2 0.7mm Blue 12-pack', 'Blue retractable gel pens for routing and review.', 'box', 5, 40),
    ('O09', 'STAEDTLER Textsurfer Classic 4-pack', 'Assorted highlighters for referencing sections of documents.', 'pack', 5, 36),
    ('O10', '3M Post-it Notes 76 x 76mm Yellow', 'Standard sticky note pad for internal reminders and routing.', 'pad', 12, 98),
    ('O11', 'Bostitch 20-Sheet Desk Stapler', 'Desktop stapler for records and shared workstations.', 'pc', 3, 19),
    ('O12', 'Max No. 10 Staples 1000-count', 'Replacement staple strips for compatible desk staplers.', 'box', 8, 58),
    ('O13', 'Binder Clips 32mm 12-count', 'Reusable document clips for bundled forms.', 'box', 9, 65),
    ('O14', 'Whiteboard Marker Set 4 Colors', 'Low-odor dry-erase markers for briefing rooms.', 'set', 5, 38),
    ('O15', 'Deli 2-Hole Punch 20-Sheet', 'Two-hole punch for folders and records binders.', 'pc', 3, 18),
    ('O16', 'Packing Tape 48mm x 50m Clear', 'Carton sealing tape for inter-office shipments.', 'roll', 10, 84),
    ('O17', 'Corrugated Archive Box 35 x 25 x 26 cm', 'Fold-flat storage box for closed files and office transfers.', 'pc', 12, 98),
    ('O18', 'A4 Laminating Pouches 125 micron 100-pack', 'Clear pouches for reusable signs and instructions.', 'box', 5, 32),
    ('O19', 'Nylon Cable Ties 200mm 100-pack', 'General-purpose ties for bundling and organizing equipment.', 'pack', 6, 49),
    ('O20', 'Folding Utility Cart 75kg', 'Portable cart for moving boxed stock between storage areas.', 'unit', 0, 4),
    ('O21', 'Stackable Storage Tote 45 L', 'Lidded tote for spare parts and seasonal supplies.', 'pc', 5, 34),
    ('O22', 'Safety Vest Class 2 Lime XL', 'High-visibility vests for facilities crews and delivery escorts.', 'pc', 7, 40),
    ('O23', 'Work Gloves Nitrile-Coated Large', 'Grip gloves for receiving, packing and handling cartons.', 'pair', 8, 47),
    ('O24', 'First Aid Refill Kit 25-person', 'Sealed refill set for designated office first-aid cabinets.', 'kit', 2, 12)
), locations(category_code, category, stockrooms) AS (
    VALUES
    ('E', 'Electronics', ARRAY['Main Stockroom / Electrical Shelf', 'Admin Annex / Equipment Cage', 'Training Center / AV Cabinet', 'Facilities Office / Spare Parts', 'Records Office / Supply Cabinet', 'Operations Center / Service Bench']),
    ('I', 'IT Supplies', ARRAY['IT Stockroom / Spares Cage', 'Admin Annex / IT Cabinet', 'Training Center / Computer Lab', 'Records Office / Workstation Spares', 'Operations Center / Network Rack Store', 'IT Workshop / Service Bench']),
    ('J', 'Janitorial', ARRAY['Central Utility Store / Housekeeping Rack', 'Admin Annex / Janitor Closet', 'Training Center / Utility Room', 'Records Office / Custodial Cabinet', 'Operations Center / Utility Store', 'Main Building / Service Corridor Store']),
    ('O', 'Other', ARRAY['Main Stockroom / General Supplies', 'Admin Annex / Stationery Cabinet', 'Training Center / Supply Closet', 'Records Office / Filing Store', 'Operations Center / Office Stock', 'Receiving Bay / Dispatch Cabinet'])
), items AS (
    SELECT catalog.*, locations.category, locations.stockrooms,
           substring(catalog.sku FROM 2)::integer AS catalog_number,
           ascii(locations.category_code) AS category_number
    FROM catalog
    JOIN locations ON locations.category_code = left(catalog.sku, 1)
), stock AS (
    SELECT items.*, position.bin,
           items.catalog_number * 29 + items.category_number * 7 + position.bin * 17 AS pattern
    FROM items
    CROSS JOIN LATERAL generate_series(
        1, 2 + (items.catalog_number + items.category_number) % 4
    ) AS position(bin)
), with_quantities AS (
    SELECT stock.*,
           CASE
               WHEN pattern % 19 = 0 THEN 0
               WHEN stock_threshold > 0 AND pattern % 7 = 0 THEN 1 + pattern % stock_threshold
               ELSE stock_threshold + 1 + pattern % (max_quantity - stock_threshold)
           END AS quantity
    FROM stock
)
SELECT item_name, description, category, quantity, unit,
       stockrooms[1 + (catalog_number + bin - 2) % cardinality(stockrooms)] AS location,
       CASE WHEN quantity = 0 THEN 'Unavailable' ELSE 'Available' END AS status,
       CURRENT_DATE - (pattern % 270) AS date_added,
       'PCT-OPS-' || sku || '-' || lpad(bin::text, 2, '0') AS serial_number,
       stock_threshold
FROM with_quantities;

ALTER TABLE picto_facilities_stock ADD PRIMARY KEY (serial_number);

WITH inserted AS (
    INSERT INTO public.picto_inventory (
        item_name, description, category, quantity, unit, location, status,
        date_added, serial_number, stock_threshold
    )
    SELECT stock.item_name, stock.description, stock.category, stock.quantity, stock.unit,
           stock.location, stock.status, stock.date_added, stock.serial_number, stock.stock_threshold
    FROM picto_facilities_stock AS stock
    WHERE NOT EXISTS (
        SELECT 1 FROM public.picto_inventory AS existing
        WHERE existing.serial_number = stock.serial_number
    )
      AND NOT EXISTS (
        SELECT 1 FROM public.picto_archive AS archived
        WHERE archived.serial_number = stock.serial_number
    )
    ORDER BY stock.serial_number
    RETURNING category
)
SELECT (SELECT count(*) FROM picto_facilities_stock) AS catalog_stock_records,
       count(*) AS newly_added
FROM inserted;

SELECT stock.category, count(*) AS active_stock_records,
       count(*) FILTER (WHERE inventory.quantity <= inventory.stock_threshold) AS at_or_below_threshold,
       count(*) FILTER (WHERE inventory.status = 'Unavailable') AS unavailable
FROM picto_facilities_stock AS stock
JOIN public.picto_inventory AS inventory USING (serial_number)
GROUP BY stock.category
ORDER BY stock.category;

COMMIT;
