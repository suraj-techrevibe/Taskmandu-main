import React, { useEffect, useState } from 'react';
import {
  Boxes,
  Check,
  Image as ImageIcon,
  Info,
  Loader2,
  MapPin,
  Package,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { AvailabilityStatus, InventoryCategory, InventoryItem, ItemCondition } from '../../../types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  CATEGORY_CONFIG,
  CONDITION_CONFIG,
  AVAILABILITY_CONFIG,
  INVENTORY_CATEGORIES,
  generateSku,
  PRESET_ELECTRONICS_IMAGES,
} from '../constants';
import { cn } from '@/src/lib/utils';

interface InventoryItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem | null; // null for Create, item for Edit
  onSave: (data: Partial<InventoryItem>) => Promise<void>;
}

export default function InventoryItemModal({
  open,
  onOpenChange,
  item,
  onSave,
}: InventoryItemModalProps) {
  const isEditing = Boolean(item);

  // Form state
  const [activeTab, setActiveTab] = useState<'basics' | 'identifiers' | 'stock' | 'media'>('basics');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('Laptop');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [sku, setSku] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [minStockAlert, setMinStockAlert] = useState(2);
  const [condition, setCondition] = useState<ItemCondition>('New');
  const [availability, setAvailability] = useState<AvailabilityStatus>('Available');
  const [unitPrice, setUnitPrice] = useState<number | ''>('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [image, setImage] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (item) {
      setName(item.name || '');
      setCategory(item.category || 'Laptop');
      setBrand(item.brand || '');
      setModel(item.model || '');
      setSku(item.sku || '');
      setSerialNumber(item.serialNumber || '');
      setLocation(item.location || '');
      setQuantity(item.quantity ?? 1);
      setMinStockAlert(item.minStockAlert ?? 2);
      setCondition(item.condition || 'New');
      setAvailability(item.availability || 'Available');
      setUnitPrice(item.unitPrice ?? '');
      setPurchaseDate(item.purchaseDate || '');
      setImage(item.image || '');
      setNotes(item.notes || '');
      setActiveTab('basics');
      setErrors({});
    } else {
      // Defaults for new item
      setName('');
      setCategory('Laptop');
      setBrand('Apple');
      setModel('');
      setSku(generateSku('Laptop', 'Apple'));
      setSerialNumber('');
      setLocation('Warehouse A · Rack 1');
      setQuantity(5);
      setMinStockAlert(2);
      setCondition('New');
      setAvailability('Available');
      setUnitPrice(1299);
      setPurchaseDate(new Date().toISOString().slice(0, 10));
      setImage('');
      setNotes('');
      setActiveTab('basics');
      setErrors({});
    }
  }, [item, open]);

  const handleGenerateSku = () => {
    const newSku = generateSku(category, brand || 'GEN');
    setSku(newSku);
    if (errors.sku) {
      setErrors((prev) => ({ ...prev, sku: '' }));
    }
  };

  const handleCategoryChange = (newCat: InventoryCategory) => {
    setCategory(newCat);
    const suggestedBrands = CATEGORY_CONFIG[newCat]?.defaultBrands;
    if (suggestedBrands && suggestedBrands.length > 0 && (!brand || !isEditing)) {
      setBrand(suggestedBrands[0]);
      if (!isEditing) {
        setSku(generateSku(newCat, suggestedBrands[0]));
      }
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Product name is required';
    if (!brand.trim()) errs.brand = 'Brand is required';
    if (!model.trim()) errs.model = 'Model is required';
    if (!sku.trim()) errs.sku = 'SKU is required';
    if (quantity < 0) errs.quantity = 'Quantity cannot be negative';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      if (errors.name || errors.brand || errors.model) {
        setActiveTab('basics');
      } else if (errors.sku) {
        setActiveTab('identifiers');
      }
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        brand: brand.trim(),
        model: model.trim(),
        sku: sku.trim().toUpperCase(),
        serialNumber: serialNumber.trim() || undefined,
        location: location.trim() || undefined,
        quantity: Number(quantity),
        minStockAlert: Number(minStockAlert),
        condition,
        availability,
        unitPrice: unitPrice === '' ? 0 : Number(unitPrice),
        purchaseDate: purchaseDate || null,
        image: image.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onOpenChange(false);
    } catch {
      // Error toast is handled in service
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden border-slate-200 max-h-[90vh] flex flex-col">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 border border-teal-200/80 shadow-2xs">
              <Boxes className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900">
                {isEditing ? `Edit ${item?.name}` : 'Add Electronic Product'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                {isEditing
                  ? 'Update hardware specifications, stock count, condition, and availability.'
                  : 'Register a new electronics item into inventory with specs and stock tracking.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)} className="w-full">
            <TabsList className="grid grid-cols-4 w-full h-10 rounded-lg bg-slate-100 p-1 mb-4 border border-slate-200/70 shadow-2xs">
              <TabsTrigger
                value="basics"
                className="rounded-md text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
              >
                1. General
              </TabsTrigger>
              <TabsTrigger
                value="identifiers"
                className="rounded-md text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
              >
                2. Identifier
              </TabsTrigger>
              <TabsTrigger
                value="stock"
                className="rounded-md text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
              >
                3. Stock
              </TabsTrigger>
              <TabsTrigger
                value="media"
                className="rounded-md text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
              >
                4. Specs
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: General Info */}
            <TabsContent value="basics" className="space-y-4 m-0">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">
                  Product Name <span className="text-rose-500">*</span>
                </Label>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  aria-label="Product name"
                  placeholder="e.g. MacBook Pro 16 M3 Max, Dell UltraSharp 4K"
                  className={cn(
                    'rounded-md text-xs h-9 border-slate-200 bg-slate-50 focus-visible:bg-white shadow-2xs',
                    errors.name && 'border-rose-400 bg-rose-50/30',
                  )}
                />
                {errors.name && <p className="text-[11px] text-rose-600 font-semibold">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Category <span className="text-rose-500">*</span>
                  </Label>
                  <Select value={category} onValueChange={(val) => handleCategoryChange(val as InventoryCategory)}>
                    <SelectTrigger className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 shadow-2xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-lg border-slate-200 shadow-xl">
                      {INVENTORY_CATEGORIES.map((cat) => {
                        const conf = CATEGORY_CONFIG[cat];
                        const Icon = conf?.icon;
                        return (
                          <SelectItem key={cat} value={cat} className="text-xs rounded-sm">
                            <div className="flex items-center gap-2">
                              {Icon && <Icon className="w-3.5 h-3.5 text-slate-500" />}
                              <span>{cat}</span>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Brand <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    value={brand}
                    onChange={(e) => {
                      setBrand(e.target.value);
                      if (errors.brand) setErrors((prev) => ({ ...prev, brand: '' }));
                    }}
                    aria-label="Brand"
                    placeholder="e.g. Apple, Dell, Lenovo, Logitech"
                    className={cn(
                      'rounded-md text-xs h-9 border-slate-200 bg-slate-50 focus-visible:bg-white shadow-2xs',
                      errors.brand && 'border-rose-400 bg-rose-50/30',
                    )}
                  />
                  {errors.brand && <p className="text-[11px] text-rose-600 font-semibold">{errors.brand}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">
                  Model / Variant <span className="text-rose-500">*</span>
                </Label>
                <Input
                  value={model}
                  onChange={(e) => {
                    setModel(e.target.value);
                    if (errors.model) setErrors((prev) => ({ ...prev, model: '' }));
                  }}
                  aria-label="Model"
                  placeholder="e.g. 16-inch M3 Max (36GB, 1TB SSD) or U2723QE"
                  className={cn(
                    'rounded-md text-xs h-9 border-slate-200 bg-slate-50 focus-visible:bg-white shadow-2xs',
                    errors.model && 'border-rose-400 bg-rose-50/30',
                  )}
                />
                {errors.model && <p className="text-[11px] text-rose-600 font-semibold">{errors.model}</p>}
              </div>

              {/* Category Quick Presets */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 text-xs text-slate-600 space-y-1.5">
                <span className="font-bold text-slate-700 block">Suggested Brands for {category}:</span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_CONFIG[category]?.defaultBrands.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setBrand(b);
                        if (!isEditing) setSku(generateSku(category, b));
                      }}
                      className={cn(
                        'px-2.5 py-1 rounded-sm text-[11px] font-bold border transition-colors cursor-pointer shadow-2xs',
                        brand === b
                          ? 'bg-teal-50 text-teal-800 border-teal-300 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100',
                      )}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Identification & Location */}
            <TabsContent value="identifiers" className="space-y-4 m-0">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-700">
                    SKU (Stock Keeping Unit) <span className="text-rose-500">*</span>
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleGenerateSku}
                    className="h-6 px-2 text-[11px] font-bold text-teal-700 hover:text-teal-800 hover:bg-teal-50 gap-1 rounded-sm border border-teal-200/60 shadow-2xs"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Auto Generate</span>
                  </Button>
                </div>
                <Input
                  value={sku}
                  onChange={(e) => {
                    setSku(e.target.value.toUpperCase());
                    if (errors.sku) setErrors((prev) => ({ ...prev, sku: '' }));
                  }}
                  aria-label="SKU"
                  placeholder="e.g. LAP-APP-101"
                  className={cn(
                    'rounded-md text-xs h-9 font-mono font-bold uppercase border-slate-200 bg-slate-50 shadow-2xs',
                    errors.sku && 'border-rose-400 bg-rose-50/30',
                  )}
                />
                {errors.sku && <p className="text-[11px] text-rose-600 font-semibold">{errors.sku}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Serial Number (Optional)
                  </Label>
                  <Input
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g. C02G1234MD6R"
                    className="rounded-md text-xs h-9 font-mono border-slate-200 bg-slate-50 shadow-2xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Storage Location / Bay
                  </Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Warehouse A · Rack 1-A"
                    className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 shadow-2xs"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 bg-sky-50/70 border border-sky-200/80 rounded-lg text-sky-900 text-xs shadow-2xs">
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <p>
                  SKU identifiers are unique uppercase codes. Auto-generation derives the code from the category prefix, brand initials, and random sequence.
                </p>
              </div>
            </TabsContent>

            {/* TAB 3: Stock & Status */}
            <TabsContent value="stock" className="space-y-4 m-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Stock Quantity <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={quantity}
                    aria-label="Stock quantity"
                    onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="rounded-md text-xs h-9 border-slate-200 font-bold bg-slate-50 shadow-2xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Low Stock Alert Threshold
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={minStockAlert}
                    aria-label="Low stock alert threshold"
                    onChange={(e) => setMinStockAlert(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                {/* Condition (Independent) */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Physical Condition <span className="text-rose-500">*</span>
                  </Label>
                  <Select value={condition} onValueChange={(val) => setCondition(val as ItemCondition)}>
                    <SelectTrigger className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 shadow-2xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-lg">
                      {Object.entries(CONDITION_CONFIG).map(([cond, conf]) => {
                        const Icon = conf.icon;
                        return (
                          <SelectItem key={cond} value={cond} className="text-xs rounded-sm">
                            <div className="flex items-center gap-2">
                              <Icon className="w-3.5 h-3.5 text-slate-500" />
                              <span>{cond}</span>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-slate-400 font-medium">
                    {CONDITION_CONFIG[condition]?.description}
                  </p>
                </div>

                {/* Availability (Independent) */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Availability Status <span className="text-rose-500">*</span>
                  </Label>
                  <Select value={availability} onValueChange={(val) => setAvailability(val as AvailabilityStatus)}>
                    <SelectTrigger className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 shadow-2xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-lg">
                      {Object.entries(AVAILABILITY_CONFIG).map(([avail, conf]) => (
                        <SelectItem key={avail} value={avail} className="text-xs rounded-sm">
                          <div className="flex items-center gap-2">
                            <span className={cn('w-2 h-2 rounded-full', conf.dotClass)} />
                            <span>{avail}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-slate-400 font-medium">
                    {AVAILABILITY_CONFIG[availability]?.description}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg text-amber-900 text-xs flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Domain Rule:</strong> Condition and Availability are independent. An item in <em>Good</em> condition can be marked <em>Unavailable</em> if it is currently deployed to staff or reserved for maintenance.
                </p>
              </div>
            </TabsContent>

            {/* TAB 4: Media, Price & Specs */}
            <TabsContent value="media" className="space-y-4 m-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Unit Price / Asset Cost ($ USD)
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                    placeholder="e.g. 1299"
                    className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 shadow-2xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Purchase Date
                  </Label>
                  <Input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 shadow-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">
                  Product Image URL
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="rounded-md text-xs h-9 border-slate-200 bg-slate-50 flex-1 shadow-2xs"
                  />
                  {image && (
                    <div className="w-9 h-9 rounded-md border border-slate-200 bg-slate-100 overflow-hidden shrink-0 shadow-2xs">
                      <img src={image} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              {/* Preset Image Selector */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-500">
                  Or select a preset product image:
                </Label>
                <div className="grid grid-cols-5 gap-2">
                  {PRESET_ELECTRONICS_IMAGES.slice(0, 5).map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setImage(preset.url)}
                      className={cn(
                        'relative h-14 rounded-md border overflow-hidden group transition-all cursor-pointer shadow-2xs',
                        image === preset.url
                          ? 'ring-2 ring-teal-600 border-teal-600 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300',
                      )}
                    >
                      <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                      {image === preset.url && (
                        <div className="absolute inset-0 bg-teal-900/40 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700">
                  Technical Specifications & Notes
                </Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="CPU specs, GPU, RAM, storage, warranty terms, accessories included..."
                  rows={3}
                  className="rounded-md text-xs border-slate-200 resize-none bg-slate-50 p-2.5 shadow-2xs"
                />
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-md text-xs h-9 px-4 font-bold border-slate-200 hover:bg-slate-50 shadow-2xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="rounded-md text-xs h-9 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>{isEditing ? 'Save Changes' : 'Create Product'}</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
