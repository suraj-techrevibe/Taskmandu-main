import mongoose from 'mongoose';
import { env } from '../config/env';
import logger from '../config/logger';
import { User } from '../features/auth/auth.model';
import { Role } from '../features/role/role.model';
import {
  Inventory,
  type AvailabilityStatus,
  type InventoryCategory,
  type ItemCondition,
} from '../features/inventory/inventory.model';
import {
  Subscription,
  type BillingCycle,
  type SubscriptionCategory,
  type SubscriptionCurrency,
  type SubscriptionStatus,
} from '../features/inventory/subscription.model';

/**
 * Non-destructive inventory seed.
 *
 * Unlike `npm run seed`, this command never clears application collections.
 * Items are upserted by their unique `sku`, so running it repeatedly keeps the
 * catalog in sync without touching users, tasks, or any other data.
 *
 * Usage: npm run seed:inventory
 */

function dateStr(offsetDays: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

interface SeedInventoryItem {
  name: string;
  sku: string;
  serialNumber: string;
  category: InventoryCategory;
  brand: string;
  model: string;
  quantity: number;
  minStockAlert: number;
  condition: ItemCondition;
  availability: AvailabilityStatus;
  unitPrice: number;
  purchaseDate: string;
  image: string;
  location: string;
  notes: string;
}

const IMG = 'https://images.unsplash.com';

const seededInventory: SeedInventoryItem[] = [
  // ---------- Laptops ----------
  {
    name: 'MacBook Pro 16" M3 Max',
    sku: 'LAP-APP-101',
    serialNumber: 'C02G1234MD6R',
    category: 'Laptop',
    brand: 'Apple',
    model: '16-inch M3 Max (36GB, 1TB SSD)',
    quantity: 8,
    minStockAlert: 2,
    condition: 'New',
    availability: 'Available',
    unitPrice: 3499,
    purchaseDate: dateStr(-30),
    image: `${IMG}/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80`,
    location: 'Warehouse A · Rack 1-A',
    notes:
      '16-core CPU, 40-core GPU, Liquid Retina XDR display. High demand workstation laptop for engineering and video production.',
  },
  {
    name: 'ThinkPad X1 Carbon Gen 11',
    sku: 'LAP-LEN-102',
    serialNumber: 'PF3X8921B',
    category: 'Laptop',
    brand: 'Lenovo',
    model: 'X1 Carbon 14" (Core i7, 32GB RAM)',
    quantity: 1,
    minStockAlert: 2,
    condition: 'Good',
    availability: 'Unavailable',
    unitPrice: 1850,
    purchaseDate: dateStr(-90),
    image: `${IMG}/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80`,
    location: 'Assigned to Engineering Lead',
    notes:
      'Ultralight carbon-fiber chassis, 2.8K OLED anti-glare display. Currently assigned to lead DevOps engineer.',
  },
  {
    name: 'Dell XPS 15 9530',
    sku: 'LAP-DEL-103',
    serialNumber: '8HQ29V3',
    category: 'Laptop',
    brand: 'Dell',
    model: 'XPS 15 (OLED 3.5K, RTX 4070)',
    quantity: 3,
    minStockAlert: 2,
    condition: 'Used',
    availability: 'Available',
    unitPrice: 2199,
    purchaseDate: dateStr(-180),
    image: `${IMG}/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=600&q=80`,
    location: 'Warehouse A · Rack 1-B',
    notes:
      'Tested and reconditioned. Minor surface scuffs on bottom casing; display and thermal benchmarks pass 100%.',
  },
  {
    name: 'ASUS ROG Zephyrus G14',
    sku: 'LAP-ASU-104',
    serialNumber: 'M3N0CV02K987',
    category: 'Laptop',
    brand: 'ASUS',
    model: 'Zephyrus G14 (Ryzen 9, RTX 4080)',
    quantity: 1,
    minStockAlert: 2,
    condition: 'Damaged',
    availability: 'Unavailable',
    unitPrice: 1799,
    purchaseDate: dateStr(-60),
    image: `${IMG}/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=600&q=80`,
    location: 'Repair Quarantine Bay · Shelf 4',
    notes:
      'Cracked glass trackpad and bearing noise on secondary exhaust fan. RMA claim filed with Asus warranty support.',
  },

  // ---------- Desktops ----------
  {
    name: 'Mac Studio M2 Ultra',
    sku: 'DSK-APP-201',
    serialNumber: 'H194KJ50A8',
    category: 'Desktop',
    brand: 'Apple',
    model: 'M2 Ultra (64GB RAM, 1TB SSD)',
    quantity: 4,
    minStockAlert: 1,
    condition: 'New',
    availability: 'Available',
    unitPrice: 3999,
    purchaseDate: dateStr(-20),
    image: `${IMG}/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=600&q=80`,
    location: 'Secure Vault · Bay 1',
    notes:
      '24-core CPU, 60-core GPU, 800GB/s memory bandwidth. Intended for local LLM inference and 3D render pipelines.',
  },
  {
    name: 'Dell OptiPlex 7010 Micro',
    sku: 'DSK-DEL-202',
    serialNumber: '92KLP83',
    category: 'Desktop',
    brand: 'Dell',
    model: 'OptiPlex 7010 MFF (Core i5, 16GB)',
    quantity: 12,
    minStockAlert: 3,
    condition: 'Good',
    availability: 'Available',
    unitPrice: 749,
    purchaseDate: dateStr(-120),
    image: `${IMG}/photo-1547082299-de196ea013d6?auto=format&fit=crop&w=600&q=80`,
    location: 'Warehouse B · Bay 2-A',
    notes:
      'Compact micro form factor workstations for reception desks and customer service booths. Pre-imaged with Ubuntu LTS.',
  },
  {
    name: 'HP EliteDesk 800 G9 Mini',
    sku: 'DSK-HP-203',
    serialNumber: '8CC2410XYZ',
    category: 'Desktop',
    brand: 'HP',
    model: 'EliteDesk 800 G9 Mini (Core i7, 16GB)',
    quantity: 0,
    minStockAlert: 2,
    condition: 'Damaged',
    availability: 'Out of Stock',
    unitPrice: 1099,
    purchaseDate: dateStr(-200),
    image: `${IMG}/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80`,
    location: 'Repair Quarantine Bay · Shelf 2',
    notes:
      'Last unit failed POST after a power surge. Returned to vendor for board-level diagnostics; replacement PO pending.',
  },

  // ---------- Monitors ----------
  {
    name: 'Dell UltraSharp U2723QE 4K',
    sku: 'MON-DEL-301',
    serialNumber: 'CN-08Y4NP-74261',
    category: 'Monitor',
    brand: 'Dell',
    model: 'U2723QE 27" 4K IPS Black USB-C Hub',
    quantity: 15,
    minStockAlert: 3,
    condition: 'New',
    availability: 'Available',
    unitPrice: 579,
    purchaseDate: dateStr(-45),
    image: `${IMG}/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80`,
    location: 'Warehouse C · Pallet 4',
    notes:
      '2000:1 contrast ratio, 98% DCI-P3 color gamut, 90W USB-C power delivery. Primary standard display for office workstations.',
  },
  {
    name: 'LG 34WN80C-B UltraWide',
    sku: 'MON-LG-302',
    serialNumber: '109NTPW87234',
    category: 'Monitor',
    brand: 'LG',
    model: '34" 21:9 Curved WQHD IPS',
    quantity: 2,
    minStockAlert: 2,
    condition: 'Under Maintenance',
    availability: 'Unavailable',
    unitPrice: 549,
    purchaseDate: dateStr(-150),
    image: `${IMG}/photo-1586210579191-33b45e38fa2c?auto=format&fit=crop&w=600&q=80`,
    location: 'Internal Diagnostics Bench',
    notes:
      'Intermittent backlight flicker on DisplayPort input. Replacing internal power board before redeploying.',
  },
  {
    name: 'Samsung Odyssey Neo G9 49"',
    sku: 'MON-SAM-303',
    serialNumber: '02G9NEO88412',
    category: 'Monitor',
    brand: 'Samsung',
    model: 'Neo G9 49" Dual QHD 240Hz Mini-LED',
    quantity: 0,
    minStockAlert: 1,
    condition: 'New',
    availability: 'Out of Stock',
    unitPrice: 1399,
    purchaseDate: dateStr(-10),
    image: `${IMG}/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80`,
    location: 'Warehouse C · Shelf 1',
    notes:
      'High-end ultrawide gaming and surveillance display. Purchase order PO-2024-88 placed for 4 replacement units.',
  },
  {
    name: 'ASUS ProArt PA279CV',
    sku: 'MON-ASU-304',
    serialNumber: 'MALMQS012345',
    category: 'Monitor',
    brand: 'ASUS',
    model: 'ProArt 27" 4K UHD IPS (USB-C 65W)',
    quantity: 6,
    minStockAlert: 2,
    condition: 'Good',
    availability: 'Available',
    unitPrice: 469,
    purchaseDate: dateStr(-75),
    image: `${IMG}/photo-1593642532744-d377ab507dc8?auto=format&fit=crop&w=600&q=80`,
    location: 'Warehouse C · Pallet 5',
    notes:
      'Calman-verified color accuracy for the design team. Calibration report stored in the shared design drive.',
  },

  // ---------- Keyboards ----------
  {
    name: 'Logitech MX Mechanical',
    sku: 'KEY-LOG-401',
    serialNumber: '2238LZ014A89',
    category: 'Keyboard',
    brand: 'Logitech',
    model: 'MX Mechanical Full-Size Tactile Quiet',
    quantity: 20,
    minStockAlert: 5,
    condition: 'New',
    availability: 'Available',
    unitPrice: 169,
    purchaseDate: dateStr(-25),
    image: `${IMG}/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 3 · Bin K-01',
    notes:
      'Low profile mechanical keys, smart backlighting, multi-device Bluetooth & Logi Bolt connectivity.',
  },
  {
    name: 'Keychron Q1 Pro Wireless',
    sku: 'KEY-KEY-402',
    serialNumber: 'Q1P-75-RED-902',
    category: 'Keyboard',
    brand: 'Keychron',
    model: 'Q1 Pro 75% CNC Aluminum (Red Switch)',
    quantity: 6,
    minStockAlert: 2,
    condition: 'Good',
    availability: 'Available',
    unitPrice: 199,
    purchaseDate: dateStr(-70),
    image: `${IMG}/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 3 · Bin K-04',
    notes:
      'Hot-swappable double-gasket custom keyboard with QMK/VIA keymap programming support.',
  },
  {
    name: 'Dell KB522 Business Keyboard',
    sku: 'KEY-DEL-403',
    serialNumber: '',
    category: 'Keyboard',
    brand: 'Dell',
    model: 'KB522 Wired Business Multimedia Keyboard',
    quantity: 0,
    minStockAlert: 4,
    condition: 'New',
    availability: 'Out of Stock',
    unitPrice: 39,
    purchaseDate: dateStr(-15),
    image: `${IMG}/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 3 · Bin K-02',
    notes:
      'Bulk-order spare keyboards for onboarding kits. Restock request submitted to procurement.',
  },

  // ---------- Mice ----------
  {
    name: 'Logitech MX Master 3S',
    sku: 'MOU-LOG-501',
    serialNumber: '2311LZ782901',
    category: 'Mouse',
    brand: 'Logitech',
    model: 'MX Master 3S Performance Wireless Mouse',
    quantity: 25,
    minStockAlert: 5,
    condition: 'New',
    availability: 'Available',
    unitPrice: 99,
    purchaseDate: dateStr(-15),
    image: `${IMG}/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 3 · Bin M-02',
    notes:
      '8K DPI any-surface tracking with quiet clicks and MagSpeed electromagnetic scroll wheel. Standard company developer mouse.',
  },
  {
    name: 'Apple Magic Trackpad Black',
    sku: 'MOU-APP-502',
    serialNumber: 'CC210874KLM',
    category: 'Mouse',
    brand: 'Apple',
    model: 'Magic Trackpad Multi-Touch Surface (Black)',
    quantity: 2,
    minStockAlert: 2,
    condition: 'Good',
    availability: 'Unavailable',
    unitPrice: 149,
    purchaseDate: dateStr(-110),
    image: `${IMG}/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80`,
    location: 'Assigned to UI/UX Design Studio',
    notes:
      'Rechargeable wireless multi-touch trackpad with Force Touch sensors. Assigned to digital brand designers.',
  },
  {
    name: 'Dell WM126 Wireless Mouse',
    sku: 'MOU-DEL-503',
    serialNumber: 'CN-0WM126-12345',
    category: 'Mouse',
    brand: 'Dell',
    model: 'WM126 2.4GHz Wireless Optical Mouse',
    quantity: 8,
    minStockAlert: 3,
    condition: 'New',
    availability: 'Available',
    unitPrice: 29,
    purchaseDate: dateStr(-55),
    image: `${IMG}/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 3 · Bin M-05',
    notes:
      'Low-cost wireless mouse bundled with standard workstation deployments and reception desk setups.',
  },

  // ---------- Audio ----------
  {
    name: 'Sony WH-1000XM5 Wireless',
    sku: 'AUD-SON-601',
    serialNumber: '5098231WH5',
    category: 'Audio',
    brand: 'Sony',
    model: 'WH-1000XM5 Noise Cancelling Headphones',
    quantity: 14,
    minStockAlert: 3,
    condition: 'New',
    availability: 'Available',
    unitPrice: 399,
    purchaseDate: dateStr(-40),
    image: `${IMG}/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 4 · Secure Lockbox A',
    notes:
      'Industry leading active noise cancellation with 8 microphones, 30hr battery life, Auto NC Optimizer.',
  },
  {
    name: 'Shure MV7 USB/XLR Mic',
    sku: 'AUD-SHU-602',
    serialNumber: '31289190MV7',
    category: 'Audio',
    brand: 'Shure',
    model: 'MV7 Dynamic Podcast Microphone',
    quantity: 4,
    minStockAlert: 1,
    condition: 'Used',
    availability: 'Available',
    unitPrice: 249,
    purchaseDate: dateStr(-140),
    image: `${IMG}/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80`,
    location: 'Media Studio Storage · Shelf M-2',
    notes:
      'Equipped with Voice Isolation Technology and built-in headphone output for direct monitoring. Tested and sterilized.',
  },
  {
    name: 'JBL Charge 5 Portable Speaker',
    sku: 'AUD-JBL-603',
    serialNumber: 'JBLCH5-2209-X1',
    category: 'Audio',
    brand: 'JBL',
    model: 'Charge 5 Portable Bluetooth Speaker',
    quantity: 5,
    minStockAlert: 2,
    condition: 'Under Maintenance',
    availability: 'Unavailable',
    unitPrice: 179,
    purchaseDate: dateStr(-95),
    image: `${IMG}/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80`,
    location: 'Events Storage · Shelf E-1',
    notes:
      'Used for office events and town halls. Two units awaiting battery diagnostics; do not issue until cleared.',
  },

  // ---------- Networking ----------
  {
    name: 'Cisco Catalyst 1000 24-Port',
    sku: 'NET-CIS-701',
    serialNumber: 'FOC2419L0P3',
    category: 'Networking',
    brand: 'Cisco',
    model: 'Catalyst C1000-24T-4G-L Gigabit Switch',
    quantity: 5,
    minStockAlert: 2,
    condition: 'Good',
    availability: 'Available',
    unitPrice: 890,
    purchaseDate: dateStr(-160),
    image: `${IMG}/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80`,
    location: 'Server Room · Rack 2-U14',
    notes:
      '24x 10/100/1000 Ethernet ports plus 4x 1G SFP uplinks. Enterprise grade layer 2 managed network switch.',
  },
  {
    name: 'Ubiquiti UniFi Dream Machine Pro',
    sku: 'NET-UBI-702',
    serialNumber: 'UDMP-8921-A',
    category: 'Networking',
    brand: 'Ubiquiti',
    model: 'UniFi UDM-Pro 10G Gateway Router',
    quantity: 0,
    minStockAlert: 1,
    condition: 'New',
    availability: 'Out of Stock',
    unitPrice: 379,
    purchaseDate: dateStr(-8),
    image: `${IMG}/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80`,
    location: 'Server Room Storage Shelf',
    notes:
      'All-in-one enterprise security gateway and network appliance. Dual WAN with 10G SFP+ failover.',
  },
  {
    name: 'TP-Link Deco XE75 Mesh (3-Pack)',
    sku: 'NET-TPL-703',
    serialNumber: 'XE75-3PK-99214',
    category: 'Networking',
    brand: 'TP-Link',
    model: 'Deco XE75 AXE5400 Tri-Band Mesh Wi-Fi 6E',
    quantity: 2,
    minStockAlert: 2,
    condition: 'Used',
    availability: 'Available',
    unitPrice: 299,
    purchaseDate: dateStr(-130),
    image: `${IMG}/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 5 · Bin N-03',
    notes:
      'Returned from a branch office refresh. Factory reset and firmware updated; suitable for temporary site connectivity.',
  },

  // ---------- Storage & Drives ----------
  {
    name: 'SanDisk Extreme PRO 2TB',
    sku: 'STR-SAN-801',
    serialNumber: 'SDSSDE81-2T00',
    category: 'Storage & Drives',
    brand: 'SanDisk',
    model: 'Extreme PRO Portable SSD 2TB (2000MB/s)',
    quantity: 18,
    minStockAlert: 4,
    condition: 'New',
    availability: 'Available',
    unitPrice: 219,
    purchaseDate: dateStr(-20),
    image: `${IMG}/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 2 · Bin S-03',
    notes:
      'Forged aluminum chassis, IP55 water and dust resistance, NVMe speed up to 2000MB/s read/write.',
  },
  {
    name: 'Samsung 990 PRO 2TB NVMe',
    sku: 'STR-SAM-802',
    serialNumber: 'S6Z2NJ0T912345',
    category: 'Storage & Drives',
    brand: 'Samsung',
    model: '990 PRO PCIe 4.0 NVMe M.2 SSD 2TB',
    quantity: 30,
    minStockAlert: 6,
    condition: 'New',
    availability: 'Available',
    unitPrice: 189,
    purchaseDate: dateStr(-35),
    image: `${IMG}/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 2 · Bin S-01',
    notes:
      'Internal upgrade drives for engineering workstations and build servers. Keep sealed until allocation.',
  },

  // ---------- Accessories & Cables ----------
  {
    name: 'CalDigit TS4 Thunderbolt 4 Dock',
    sku: 'ACC-CAL-901',
    serialNumber: 'TS4-USA-220491',
    category: 'Accessories & Cables',
    brand: 'CalDigit',
    model: 'TS4 18-Port Thunderbolt 4 Docking Station',
    quantity: 7,
    minStockAlert: 2,
    condition: 'New',
    availability: 'Available',
    unitPrice: 399,
    purchaseDate: dateStr(-35),
    image: `${IMG}/photo-1622434641406-a158123450f9?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 2 · Bin D-01',
    notes:
      '98W charging, 2.5GbE, 8x USB ports, DisplayPort 1.4, SD 4.0 card reader. Flagship docking station for laptop desks.',
  },
  {
    name: 'Anker 737 24,000mAh Power Bank',
    sku: 'ACC-ANK-902',
    serialNumber: 'A1289-BLK-77201',
    category: 'Accessories & Cables',
    brand: 'Anker',
    model: '737 PowerCore 24K (140W, 3-Port)',
    quantity: 1,
    minStockAlert: 3,
    condition: 'Good',
    availability: 'Available',
    unitPrice: 149,
    purchaseDate: dateStr(-65),
    image: `${IMG}/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80`,
    location: 'Aisle 2 · Bin A-04',
    notes:
      'Travel power bank for field engineers and event teams. Only one unit left in the pool — reorder before the next offsite.',
  },

  // ---------- Other ----------
  {
    name: 'APC Smart-UPS 1500VA Rack',
    sku: 'OTH-APC-001',
    serialNumber: 'AS1500RM-88213',
    category: 'Other',
    brand: 'APC',
    model: 'Smart-UPS SMT1500RM2U (1200W)',
    quantity: 3,
    minStockAlert: 1,
    condition: 'Good',
    availability: 'Available',
    unitPrice: 1299,
    purchaseDate: dateStr(-210),
    image: `${IMG}/photo-1593341646782-e0b495cff86d?auto=format&fit=crop&w=600&q=80`,
    location: 'Server Room · Rack 1-U40',
    notes:
      'Rack-mount UPS units for network closets. Batteries replaced last quarter; next maintenance window in six months.',
  },
  {
    name: 'Epson EcoTank ET-4850 Printer',
    sku: 'OTH-EPS-002',
    serialNumber: 'X7PY001234',
    category: 'Other',
    brand: 'Epson',
    model: 'EcoTank ET-4850 Wireless All-in-One',
    quantity: 0,
    minStockAlert: 1,
    condition: 'Used',
    availability: 'Out of Stock',
    unitPrice: 499,
    purchaseDate: dateStr(-260),
    image: `${IMG}/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=600&q=80`,
    location: 'Admin Office · Supply Closet',
    notes:
      'Returned from the finance floor after a paper-feed fault. Awaiting service assessment before reissue.',
  },
];

interface SeedSubscriptionItem {
  name: string;
  vendor: string;
  plan: string;
  category: SubscriptionCategory;
  cost: number;
  currency: SubscriptionCurrency;
  billingCycle: BillingCycle;
  seats: number;
  startDate: string;
  renewalDate: string | null;
  expiryDate: string | null;
  renewalAlertDays: number;
  autoRenew: boolean;
  status: SubscriptionStatus;
  assignedTo: string;
  billingEmail: string;
  notes: string;
}

const seededSubscriptions: SeedSubscriptionItem[] = [
  {
    name: 'Figma Organization',
    vendor: 'Figma Inc.',
    plan: 'Organization Annual',
    category: 'Design & Creative',
    cost: 54000,
    currency: 'NPR',
    billingCycle: 'Yearly',
    seats: 12,
    startDate: dateStr(-360),
    renewalDate: dateStr(5),
    expiryDate: dateStr(5),
    renewalAlertDays: 14,
    autoRenew: true,
    status: 'Active',
    assignedTo: 'Product & UI/UX Design Team',
    billingEmail: 'finance@techmandu.dev',
    notes: 'Includes design systems, FigJam seats, and organization library analytics.',
  },
  {
    name: 'GitHub Enterprise Cloud',
    vendor: 'GitHub',
    plan: 'Enterprise Team',
    category: 'Developer Tools',
    cost: 28000,
    currency: 'NPR',
    billingCycle: 'Monthly',
    seats: 25,
    startDate: dateStr(-180),
    renewalDate: dateStr(19),
    expiryDate: null,
    renewalAlertDays: 14,
    autoRenew: true,
    status: 'Active',
    assignedTo: 'Engineering & DevOps',
    billingEmail: 'devops@techmandu.dev',
    notes: 'Source control, Actions CI runners, and SAML SSO.',
  },
  {
    name: 'Google Workspace Business',
    vendor: 'Google Cloud',
    plan: 'Business Standard',
    category: 'Productivity',
    cost: 36000,
    currency: 'NPR',
    billingCycle: 'Monthly',
    seats: 40,
    startDate: dateStr(-400),
    renewalDate: dateStr(11),
    expiryDate: null,
    renewalAlertDays: 15,
    autoRenew: true,
    status: 'Active',
    assignedTo: 'All Staff',
    billingEmail: 'admin@techmandu.dev',
    notes: 'Corporate Gmail, Drive shared workspaces, and Meet.',
  },
  {
    name: 'Amazon Web Services',
    vendor: 'AWS',
    plan: 'Production + Staging Usage',
    category: 'Cloud Infrastructure',
    cost: 450,
    currency: 'USD',
    billingCycle: 'Monthly',
    seats: 8,
    startDate: dateStr(-300),
    renewalDate: dateStr(24),
    expiryDate: null,
    renewalAlertDays: 7,
    autoRenew: true,
    status: 'Active',
    assignedTo: 'Platform Infrastructure',
    billingEmail: 'infra@techmandu.dev',
    notes: 'EC2, S3 media buckets, CloudFront CDN, and Route53.',
  },
  {
    name: 'Zoom Workplace Pro',
    vendor: 'Zoom Communications',
    plan: 'Pro Host License',
    category: 'Communication',
    cost: 19500,
    currency: 'NPR',
    billingCycle: 'Yearly',
    seats: 5,
    startDate: dateStr(-370),
    renewalDate: dateStr(-4),
    expiryDate: dateStr(-4),
    renewalAlertDays: 14,
    autoRenew: false,
    status: 'Active',
    assignedTo: 'HR & Client Success',
    billingEmail: 'operations@techmandu.dev',
    notes: 'Needs renewal review before next candidate interviews.',
  },
  {
    name: 'Sentry Team Monitoring',
    vendor: 'Functional Software (Sentry)',
    plan: 'Team Trial',
    category: 'Security & Compliance',
    cost: 29,
    currency: 'USD',
    billingCycle: 'Monthly',
    seats: 10,
    startDate: dateStr(-5),
    renewalDate: dateStr(9),
    expiryDate: dateStr(9),
    renewalAlertDays: 14,
    autoRenew: false,
    status: 'Trial',
    assignedTo: 'Backend & QA',
    billingEmail: 'engineering@techmandu.dev',
    notes: 'Evaluating error tracking and release health alerts.',
  },
];

async function seedInventory(): Promise<void> {
  logger.info('🌱 Seeding inventory (non-destructive upsert by SKU)...');

  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  try {
    // Roles seeded before the inventory module existed do not have the
    // `inventory:*` permissions. Add them non-destructively with $addToSet so
    // repeated runs are safe and any custom permissions are preserved.
    const inventoryGrants: Array<{ role: string; permissions: string[] }> = [
      {
        role: 'Super Admin',
        permissions: [
          'inventory:view',
          'inventory:create',
          'inventory:update',
          'inventory:delete',
        ],
      },
      {
        role: 'Manager',
        permissions: ['inventory:view', 'inventory:create', 'inventory:update'],
      },
    ];

    for (const grant of inventoryGrants) {
      const result = await Role.updateOne(
        { name: grant.role },
        { $addToSet: { permissions: { $each: grant.permissions } } },
      );
      if (result.matchedCount > 0) {
        logger.info(
          { role: grant.role, permissions: grant.permissions, modified: result.modifiedCount },
          '🔐 Ensured inventory permissions on role',
        );
      }
    }

    // The seeded Employee demo account may be re-roled by hand in a running
    // environment, so the E2E suite gets its own dedicated RBAC user. It is
    // only created when missing; an existing account is never modified.
    const rbacEmail = 'e2e.employee@techmandu.dev';
    const existingRbacUser = await User.findOne({ email: rbacEmail }).select('_id').lean();
    if (!existingRbacUser) {
      await User.create({
        name: 'E2E Employee',
        email: rbacEmail,
        password: process.env.E2E_EMPLOYEE_PASSWORD ?? 'Techmandu@123',
        role: 'Employee',
        isActive: true,
      });
      logger.info({ email: rbacEmail, role: 'Employee' }, '👤 Created E2E RBAC user');
    }

    const admin = await User.findOne({ role: 'Super Admin', isDeleted: { $ne: true } })
      .select('_id')
      .lean();
    const createdBy = admin?._id ?? null;

    const operations = seededInventory.map((item) => ({
      updateOne: {
        filter: { sku: item.sku },
        update: { $set: { ...item, createdBy } },
        upsert: true,
      },
    }));

    const result = await Inventory.bulkWrite(operations, { ordered: false });

    const subscriptionOps = seededSubscriptions.map((sub) => ({
      updateOne: {
        filter: { name: sub.name, vendor: sub.vendor },
        update: { $set: { ...sub, createdBy } },
        upsert: true,
      },
    }));
    const subResult = await Subscription.bulkWrite(subscriptionOps, { ordered: false });

    logger.info(
      {
        inventoryTotal: seededInventory.length,
        inventoryInserted: result.upsertedCount,
        inventoryUpdated: result.modifiedCount,
        subscriptionsTotal: seededSubscriptions.length,
        subscriptionsInserted: subResult.upsertedCount,
        subscriptionsUpdated: subResult.modifiedCount,
      },
      '✅ Inventory & subscriptions seed complete',
    );
  } finally {
    await mongoose.disconnect();
  }
}

seedInventory().catch((error) => {
  logger.error({ err: error }, '❌ Inventory seed failed');
  process.exitCode = 1;
});
