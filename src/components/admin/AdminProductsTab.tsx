import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Download,
  Upload,
  X,
  ImagePlus,
  ArrowUp,
  ArrowDown,
  Save,
  Layers,
  ExternalLink,
  FolderOpen,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen,
  FileJson,
  Globe,
  EyeOff,
  PhoneCall,
  Tag,
  CheckSquare,
  Package,
  DollarSign,
} from 'lucide-react';
import type { Product, Collection, ProductVariant } from '../../types/commerce';
import { formatVND } from '../../utils/commerceRules';
import { resolveProductImageSrc } from '../../data/catalogMedia';
import { PhucThoApi } from '../../services/api';

interface AdminProductsTabProps {
  adminToken: string;
  products: Product[];
  collections: Collection[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const HEALTH_NEED_OPTIONS = [
  'tiêu hóa',
  'đại tràng',
  'dạ dày',
  'tiểu đường',
  'tim mạch',
  'huyết áp',
  'giảm cân',
  'ăn chay',
  'mẹ bầu',
  'người lớn tuổi',
  'thanh lọc',
  'bồi bổ',
];

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  adminToken,
  products,
  collections,
  onReload,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [publicFilter, setPublicFilter] = useState<'all' | 'public' | 'hidden'>('all');
  const [priceModeFilter, setPriceModeFilter] = useState<'all' | 'priced' | 'contact'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'in_stock'>('all');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewMode, setViewMode] = useState<'catalog' | 'pricebook'>('catalog');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [busyProductId, setBusyProductId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);
  const [pricebookDrafts, setPricebookDrafts] = useState<
    Record<
      number,
      {
        sku: string;
        cost_price: string;
        price: string;
        compare_at_price: string;
      }
    >
  >({});

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Editor form state (5 sections)
  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('Phúc Thọ');
  const [productType, setProductType] = useState('Thực Phẩm Thực Dưỡng');
  const [status, setStatus] = useState<'active' | 'draft' | 'archived'>('active');
  const [tags, setTags] = useState('');
  const [healthNeeds, setHealthNeeds] = useState<string[]>([]);
  const [selectedCollections, setSelectedCollections] = useState<string[]>(['gao-sach-huu-co']);
  const [isNew, setIsNew] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [hasGiftPromo, setHasGiftPromo] = useState(false);
  const [giftMinQty, setGiftMinQty] = useState('2');

  // Create-mode initial variant fields
  const [initPrice, setInitPrice] = useState('125000');
  const [initComparePrice, setInitComparePrice] = useState('');
  const [initCostPrice, setInitCostPrice] = useState('80000');
  const [initSku, setInitSku] = useState('');
  const [initWeight, setInitWeight] = useState('500');
  const [initInventory, setInitInventory] = useState('40');

  // 4 Macrobiotic HTML tabs
  const [activeHtmlTab, setActiveHtmlTab] = useState<
    'body' | 'ingredients' | 'usage' | 'benefits' | 'preservation'
  >('body');
  const [bodyHtml, setBodyHtml] = useState('');
  const [tabIngredients, setTabIngredients] = useState('');
  const [tabUsage, setTabUsage] = useState('');
  const [tabBenefits, setTabBenefits] = useState('');
  const [tabPreservation, setTabPreservation] = useState('');

  // Images & R2 Library Picker
  const [images, setImages] = useState<Array<{ src: string; alt_text: string }>>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [r2PickerOpen, setR2PickerOpen] = useState(false);
  const [r2PickerLoading, setR2PickerLoading] = useState(false);
  const [r2PickerSearch, setR2PickerSearch] = useState('');
  const [r2Objects, setR2Objects] = useState<
    Array<{ key: string; size: number; uploaded: string; public_url: string }>
  >([]);
  const [r2BucketInfo, setR2BucketInfo] = useState<{ bound: boolean; name: string } | null>(null);

  // Variants inline state (when editing existing product)
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [newVarTitle, setNewVarTitle] = useState('');
  const [newVarSku, setNewVarSku] = useState('');
  const [newVarPrice, setNewVarPrice] = useState('100000');
  const [newVarCost, setNewVarCost] = useState('65000');
  const [newVarWeight, setNewVarWeight] = useState('500');
  const [newVarQty, setNewVarQty] = useState('20');

  // Cross-sell combos
  const [comboIds, setComboIds] = useState<
    Array<{ companion_product_id: number; bundle_note: string; discount_percent: number }>
  >([]);
  const [selectedComboAddId, setSelectedComboAddId] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (collectionFilter !== 'all' && !p.collection_handles.includes(collectionFilter)) {
        return false;
      }
      const isPub = p.is_public !== 0;
      if (publicFilter === 'public' && !isPub) return false;
      if (publicFilter === 'hidden' && isPub) return false;
      const isContact = p.show_contact_price === 1;
      if (priceModeFilter === 'contact' && !isContact) return false;
      if (priceModeFilter === 'priced' && isContact) return false;

      const totalStock = p.variants.reduce((s, v) => s + v.inventory_quantity, 0);
      if (stockFilter === 'low' && !(totalStock > 0 && totalStock <= 5)) return false;
      if (stockFilter === 'out' && totalStock > 0) return false;
      if (stockFilter === 'in_stock' && totalStock <= 0) return false;

      if (!q) return true;
      const skus = [p.sku || '', ...p.variants.map((v) => v.sku)].join(' ').toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.vendor.toLowerCase().includes(q) ||
        skus.includes(q)
      );
    });
  }, [products, search, collectionFilter, statusFilter, publicFilter, priceModeFilter, stockFilter]);

  const publicCount = useMemo(() => products.filter((p) => p.is_public !== 0).length, [products]);
  const hiddenCount = products.length - publicCount;
  const contactPriceCount = useMemo(
    () => products.filter((p) => p.show_contact_price === 1).length,
    [products]
  );

  const getPricebookDraft = (p: Product) => {
    const existing = pricebookDrafts[p.id];
    if (existing) return existing;
    const v = p.variants[0];
    return {
      sku: p.sku || v?.sku || '',
      cost_price: String(v?.cost_price ?? p.cost_price ?? 0),
      price: String(v?.price ?? 0),
      compare_at_price: v?.compare_at_price ? String(v.compare_at_price) : '',
    };
  };

  const updatePricebookDraft = (
    p: Product,
    field: 'sku' | 'cost_price' | 'price' | 'compare_at_price',
    value: string
  ) => {
    setPricebookDrafts((prev) => ({
      ...prev,
      [p.id]: {
        ...getPricebookDraft(p),
        [field]: value,
      },
    }));
  };

  const handleQuickToggle = async (
    p: Product,
    patch: { is_public?: number; show_contact_price?: number }
  ) => {
    setBusyProductId(p.id);
    try {
      await PhucThoApi.quickToggleAdminProduct(adminToken, p.id, patch);
      if (patch.is_public !== undefined) {
        onNotify(
          patch.is_public === 1
            ? `Đã bật Public cho "${p.title}".`
            : `Đã ẩn "${p.title}" khỏi Storefront Web.`
        );
      } else if (patch.show_contact_price !== undefined) {
        onNotify(
          patch.show_contact_price === 1
            ? `Đã bật hiển thị "Liên hệ tư vấn" ngoài Web cho "${p.title}" (giữ nguyên giá Backend/POS).`
            : `Đã hiển thị lại giá bán ngoài Web cho "${p.title}".`
        );
      }
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật nhanh sản phẩm.');
    } finally {
      setBusyProductId(null);
    }
  };

  const handleSavePricebookRow = async (p: Product) => {
    const draft = getPricebookDraft(p);
    setBusyProductId(p.id);
    try {
      await PhucThoApi.quickToggleAdminProduct(adminToken, p.id, {
        variant_id: p.variants[0]?.id,
        sku: draft.sku.trim(),
        cost_price: Math.max(0, Number(draft.cost_price) || 0),
        price: Math.max(0, Number(draft.price) || 0),
        compare_at_price: draft.compare_at_price.trim()
          ? Math.max(0, Number(draft.compare_at_price) || 0)
          : null,
      });
      setPricebookDrafts((prev) => {
        const next = { ...prev };
        delete next[p.id];
        return next;
      });
      onNotify(`Đã lưu Bảng giá nhanh cho mã SKU ${draft.sku.trim() || p.sku || p.id}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể lưu dòng bảng giá.');
    } finally {
      setBusyProductId(null);
    }
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allFilteredSelected =
    filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredProducts.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredProducts.map((p) => p.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleBulkVisibility = async (payload: {
    is_public?: number;
    show_contact_price?: number;
  }) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await PhucThoApi.bulkUpdateAdminProductVisibility(adminToken, {
        product_ids: selectedIds,
        ...payload,
      });
      onNotify(`Đã cập nhật hàng loạt ${res.updated_count} sản phẩm.`);
      setSelectedIds([]);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật hàng loạt.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportPublicJson = async () => {
    setExportingJson(true);
    try {
      const data = await PhucThoApi.exportPublicProductsJson(adminToken);
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `phuctho-public-products-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify(`Đã xuất ${data.total} sản phẩm đang Public ra tệp JSON chuẩn SKU.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xuất JSON sản phẩm Public.');
    } finally {
      setExportingJson(false);
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setIsCreating(true);
    setTitle('');
    setVendor('Phúc Thọ');
    setProductType('Thực Phẩm Thực Dưỡng');
    setStatus('active');
    setTags('thuc-duong');
    setHealthNeeds([]);
    setSelectedCollections(['gao-sach-huu-co']);
    setIsNew(true);
    setIsBestSeller(false);
    setHasGiftPromo(false);
    setGiftMinQty('2');
    setInitPrice('125000');
    setInitComparePrice('');
    setInitCostPrice('80000');
    setInitSku('');
    setInitWeight('500');
    setInitInventory('40');
    setBodyHtml('');
    setTabIngredients('');
    setTabUsage('');
    setTabBenefits('');
    setTabPreservation('');
    setImages([]);
    setVariants([]);
    setComboIds([]);
    setActiveHtmlTab('body');
  };

  const openEditModal = (p: Product) => {
    setIsCreating(false);
    setEditingProduct(p);
    setTitle(p.title);
    setVendor(p.vendor || 'Phúc Thọ');
    setProductType(p.product_type || 'Thực Phẩm Thực Dưỡng');
    setStatus(p.status);
    setTags(p.tags || '');
    setHealthNeeds(
      (p.health_needs_tags || '')
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean)
    );
    setSelectedCollections(
      p.collection_handles.length > 0 ? [...p.collection_handles] : ['gao-sach-huu-co']
    );
    setIsNew(p.is_new === 1);
    setIsBestSeller(p.is_best_seller === 1);
    setHasGiftPromo(p.has_gift_promo === 1);
    setGiftMinQty(String(p.gift_min_quantity || 2));
    setBodyHtml(p.body_html || '');
    setTabIngredients(p.macrobiotic_properties_html || '');
    setTabUsage(p.cooking_guide_html || '');
    setTabBenefits(p.origin_certification_html || '');
    setTabPreservation('');
    setImages(p.images.map((i) => ({ src: i.src, alt_text: i.alt || p.title })));
    setVariants([...p.variants]);
    setComboIds([]);
    setActiveHtmlTab('body');

    // Hydrate combos if available from product detail
    PhucThoApi.getProductByHandle(p.handle)
      .then((res) => {
        if (Array.isArray(res.combos)) {
          setComboIds(
            res.combos.map((c) => ({
              companion_product_id: c.companion_product_id,
              bundle_note: c.bundle_label || '',
              discount_percent: c.bundle_discount_percent || 5,
            }))
          );
        }
      })
      .catch(() => null);
  };

  const closeModal = () => {
    setEditingProduct(null);
    setIsCreating(false);
  };

  const toggleCollection = (handle: string) => {
    setSelectedCollections((prev) =>
      prev.includes(handle) ? prev.filter((h) => h !== handle) : [...prev, handle]
    );
  };

  const toggleHealthNeed = (need: string) => {
    setHealthNeeds((prev) =>
      prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need]
    );
  };

  const loadR2Library = async () => {
    setR2PickerLoading(true);
    try {
      const res = await PhucThoApi.listAdminR2Objects(adminToken);
      setR2Objects(Array.isArray(res.objects) ? res.objects : []);
      setR2BucketInfo({ bound: !!res.bucket_bound, name: res.bucket_name || 'thucduongphuctho-r2' });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải danh sách ảnh từ Cloudflare R2.');
    } finally {
      setR2PickerLoading(false);
    }
  };

  const handleOpenR2Picker = () => {
    setR2PickerOpen((prev) => {
      const next = !prev;
      if (next && r2Objects.length === 0) {
        loadR2Library();
      }
      return next;
    });
  };

  const handleUploadImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await PhucThoApi.uploadAdminR2Image(adminToken, file, 'products');
      setImages((prev) => [...prev, { src: res.url, alt_text: title || file.name }]);
      onNotify(`Đã tải ảnh lên Cloudflare R2: ${res.r2_key}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi tải ảnh lên R2.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (isCreating) {
        await PhucThoApi.createAdminProduct(adminToken, {
          title: title.trim(),
          vendor: vendor.trim() || 'Phúc Thọ',
          product_type: productType.trim() || 'Thực Phẩm Thực Dưỡng',
          price: Number(initPrice) || 0,
          compare_at_price: initComparePrice ? Number(initComparePrice) : null,
          cost_price: Number(initCostPrice) || 0,
          sku: initSku.trim() || undefined,
          weight_grams: Number(initWeight) || 500,
          inventory_quantity: Number(initInventory) || 0,
          collection_handle: selectedCollections[0] || 'gao-sach-huu-co',
          collection_handles: selectedCollections,
          has_gift_promo: hasGiftPromo,
          gift_min_quantity: Number(giftMinQty) || 2,
          is_new: isNew,
          is_best_seller: isBestSeller,
          body_html: bodyHtml,
          tags,
          health_needs: healthNeeds.join(','),
          tab_ingredients_html: tabIngredients,
          tab_usage_html: tabUsage,
          tab_benefits_html: tabBenefits,
          tab_preservation_html: tabPreservation,
          images,
        });
        onNotify(`Đã tạo sản phẩm mới "${title.trim()}".`);
      } else if (editingProduct) {
        await PhucThoApi.updateAdminProduct(adminToken, editingProduct.id, {
          title: title.trim(),
          vendor: vendor.trim() || 'Phúc Thọ',
          product_type: productType.trim() || 'Thực Phẩm Thực Dưỡng',
          status,
          tags,
          health_needs: healthNeeds.join(','),
          collection_handles: selectedCollections,
          has_gift_promo: hasGiftPromo,
          gift_min_quantity: Number(giftMinQty) || 2,
          is_new: isNew,
          is_best_seller: isBestSeller,
          body_html: bodyHtml,
          tab_ingredients_html: tabIngredients,
          tab_usage_html: tabUsage,
          tab_benefits_html: tabBenefits,
          tab_preservation_html: tabPreservation,
          images,
        });

        await PhucThoApi.updateAdminProductCombos(adminToken, editingProduct.id, comboIds).catch(
          () => null
        );
        onNotify(`Đã cập nhật sản phẩm "${title.trim()}".`);
      }
      await onReload();
      closeModal();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể lưu sản phẩm.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVariantInline = async (v: ProductVariant) => {
    try {
      const res = await PhucThoApi.updateAdminVariant(adminToken, v.id, {
        title: v.title,
        sku: v.sku,
        price: v.price,
        compare_at_price: v.compare_at_price,
        cost_price: v.cost_price,
        weight_grams: v.weight_grams,
        inventory_quantity: v.inventory_quantity,
      });
      setVariants((prev) => prev.map((item) => (item.id === v.id ? res.variant : item)));
      onNotify(`Đã lưu biến thể ${res.variant.sku}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật biến thể.');
    }
  };

  const handleAddVariant = async () => {
    if (!editingProduct || !newVarTitle.trim()) return;
    try {
      const res = await PhucThoApi.createAdminVariant(adminToken, editingProduct.id, {
        title: newVarTitle.trim(),
        sku: newVarSku.trim() || undefined,
        price: Number(newVarPrice) || 100000,
        cost_price: Number(newVarCost) || 0,
        weight_grams: Number(newVarWeight) || 500,
        inventory_quantity: Number(newVarQty) || 20,
      });
      setVariants((prev) => [...prev, res.variant]);
      setNewVarTitle('');
      setNewVarSku('');
      onNotify(`Đã thêm biến thể "${res.variant.title}".`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể thêm biến thể.');
    }
  };

  const handleDeleteVariant = async (variantId: number) => {
    try {
      await PhucThoApi.deleteAdminVariant(adminToken, variantId);
      setVariants((prev) => prev.filter((v) => v.id !== variantId));
      onNotify('Đã xóa biến thể.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa biến thể cuối cùng.');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await PhucThoApi.deleteAdminProduct(adminToken, id);
      setConfirmDeleteId(null);
      onNotify('Đã xóa sản phẩm khỏi danh mục.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa sản phẩm.');
    }
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'SKU', 'Title', 'Vendor', 'Price', 'ComparePrice', 'Inventory', 'Status', 'Collections'];
    const rows = filteredProducts.map((p) => {
      const v = p.variants[0];
      return [
        p.id,
        v?.sku || '',
        `"${p.title.replace(/"/g, '""')}"`,
        `"${(p.vendor || '').replace(/"/g, '""')}"`,
        v?.price || 0,
        v?.compare_at_price || '',
        p.variants.reduce((s, item) => s + item.inventory_quantity, 0),
        p.status,
        `"${p.collection_handles.join('|')}"`,
      ].join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phuctho-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Đã xuất ${filteredProducts.length} sản phẩm ra tệp CSV.`);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        onNotify('Tệp CSV cần có dòng tiêu đề và ít nhất 1 dòng dữ liệu.');
        return;
      }
      let createdCount = 0;
      for (let i = 1; i < Math.min(lines.length, 31); i++) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        const rowTitle = cols[0];
        const rowPrice = Number(cols[2]) || 0;
        if (!rowTitle || rowPrice <= 0) continue;
        await PhucThoApi.createAdminProduct(adminToken, {
          title: rowTitle,
          vendor: cols[1] || 'Phúc Thọ',
          price: rowPrice,
          inventory_quantity: Number(cols[3]) || 20,
          collection_handle: cols[4] || 'gao-sach-huu-co',
        });
        createdCount++;
      }
      await onReload();
      onNotify(`Đã nhập thành công ${createdCount} sản phẩm từ CSV.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi nhập tệp CSV.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Top KiotViet-Style Command Bar */}
      <div className="bg-white border border-[#E5E2DC] p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-[#FAF7F2] border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2C2A26] cursor-pointer"
          >
            {sidebarOpen ? (
              <>
                <PanelLeftClose className="w-3.5 h-3.5 text-[#2D4A3E]" />
                <span>Ẩn bộ lọc</span>
              </>
            ) : (
              <>
                <PanelLeftOpen className="w-3.5 h-3.5 text-[#2D4A3E]" />
                <span>Hiện bộ lọc</span>
              </>
            )}
          </button>

          {/* View Switcher: Danh sách hàng hóa <-> Bảng giá nhanh Pricebook */}
          <div className="inline-flex border border-[#D8D3C8] bg-[#FAF7F2] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('catalog')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-bold cursor-pointer ${
                viewMode === 'catalog'
                  ? 'bg-[#2D4A3E] text-white'
                  : 'text-[#57534E] hover:text-[#2C2A26]'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Danh sách hàng hóa</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pricebook')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-bold cursor-pointer ${
                viewMode === 'pricebook'
                  ? 'bg-[#B8863B] text-white'
                  : 'text-[#57534E] hover:text-[#2C2A26]'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Bảng giá nhanh (Pricebook)</span>
            </button>
          </div>

          <div className="relative flex-1 min-w-[220px] sm:w-72">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sản phẩm, mã SKU chuẩn, hãng..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exportingJson}
            onClick={handleExportPublicJson}
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-[#FAF7F2] border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2D4A3E] cursor-pointer disabled:opacity-60"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>{exportingJson ? 'Đang xuất...' : 'Xuất JSON Public'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-white border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2C2A26] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất CSV</span>
          </button>
          <label className="inline-flex items-center gap-1.5 h-9 px-3 bg-white border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2C2A26] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập CSV</span>
            <input type="file" accept=".csv,text/csv" onChange={handleImportCsv} className="hidden" />
          </label>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-xs font-bold uppercase tracking-wide cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm sản phẩm</span>
          </button>
        </div>
      </div>

      {/* Bulk Visibility Action Bar when rows are selected */}
      {selectedIds.length > 0 && (
        <div className="bg-[#2D4A3E] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold">
            <CheckSquare className="w-4 h-4 text-[#E6C98B]" />
            <span>Đã chọn {selectedIds.length} sản phẩm</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkVisibility({ is_public: 1 })}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              <Globe className="w-3 h-3" /> Bật Public
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkVisibility({ is_public: 0 })}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#4B5563] hover:bg-[#374151] text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              <EyeOff className="w-3 h-3" /> Ẩn khỏi Web
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkVisibility({ show_contact_price: 1 })}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#B8863B] hover:bg-[#9E702B] text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              <PhoneCall className="w-3 h-3" /> Bật Giá Liên hệ
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkVisibility({ show_contact_price: 0 })}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              <Tag className="w-3 h-3" /> Hiện giá bán lại
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 py-1 text-white/80 hover:text-white underline cursor-pointer"
            >
              Bỏ chọn
            </button>
          </div>
        </div>
      )}

      {/* KiotViet 2-Column Workspace */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        {/* Collapsible Left Filter Sidebar */}
        {sidebarOpen && (
          <aside className="w-full lg:w-64 shrink-0 space-y-3 text-xs">
            {/* Public / Web Visibility Card */}
            <div className="bg-white border border-[#E5E2DC] p-3.5 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-1.5">
                Hiển thị ngoài Web
              </p>
              {[
                { key: 'all' as const, label: 'Tất cả sản phẩm', count: products.length },
                { key: 'public' as const, label: 'Đang Public', count: publicCount },
                { key: 'hidden' as const, label: 'Chưa Public (Ẩn)', count: hiddenCount },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPublicFilter(opt.key)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-left cursor-pointer ${
                    publicFilter === opt.key
                      ? 'bg-[#EAF3EE] text-[#2D4A3E] font-bold'
                      : 'text-[#57534E] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="tabular-nums text-[11px] opacity-80">{opt.count}</span>
                </button>
              ))}
            </div>

            {/* Price Display Mode Card */}
            <div className="bg-white border border-[#E5E2DC] p-3.5 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-1.5">
                Chế độ giá Storefront
              </p>
              {[
                { key: 'all' as const, label: 'Tất cả', count: products.length },
                { key: 'priced' as const, label: 'Hiện giá bán VND', count: products.length - contactPriceCount },
                { key: 'contact' as const, label: 'Hiện "Liên hệ" ngoài Web', count: contactPriceCount },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPriceModeFilter(opt.key)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-left cursor-pointer ${
                    priceModeFilter === opt.key
                      ? 'bg-[#FEF3C7] text-[#92400E] font-bold'
                      : 'text-[#57534E] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="tabular-nums text-[11px] opacity-80">{opt.count}</span>
                </button>
              ))}
            </div>

            {/* Category / Collection Filter */}
            <div className="bg-white border border-[#E5E2DC] p-3.5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-1.5">
                Nhóm hàng ({collections.length})
              </p>
              <div className="max-h-52 overflow-y-auto space-y-1 pr-0.5">
                <button
                  type="button"
                  onClick={() => setCollectionFilter('all')}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-left cursor-pointer ${
                    collectionFilter === 'all'
                      ? 'bg-[#EAF3EE] text-[#2D4A3E] font-bold'
                      : 'text-[#57534E] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span>Tất cả nhóm hàng</span>
                  <span className="tabular-nums text-[11px]">{products.length}</span>
                </button>
                {collections.map((c) => {
                  const cnt = products.filter((p) => p.collection_handles.includes(c.handle)).length;
                  return (
                    <button
                      key={c.handle}
                      type="button"
                      onClick={() => setCollectionFilter(c.handle)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left cursor-pointer ${
                        collectionFilter === c.handle
                          ? 'bg-[#EAF3EE] text-[#2D4A3E] font-bold'
                          : 'text-[#57534E] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <span className="truncate">{c.title}</span>
                      <span className="tabular-nums text-[11px] shrink-0">{cnt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stock & Status Filter */}
            <div className="bg-white border border-[#E5E2DC] p-3.5 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-1.5">
                Tồn kho &amp; Trạng thái
              </p>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
                className="w-full h-8 px-2 text-xs border border-[#D8D3C8] bg-white"
              >
                <option value="all">Mọi mức tồn kho</option>
                <option value="in_stock">Còn hàng (&gt; 0)</option>
                <option value="low">Sắp hết hàng (1 - 5)</option>
                <option value="out">Hết hàng (= 0)</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-8 px-2 text-xs border border-[#D8D3C8] bg-white"
              >
                <option value="all">Mọi trạng thái bán</option>
                <option value="active">Đang bán (Active)</option>
                <option value="draft">Bản nháp (Draft)</option>
                <option value="archived">Ngừng bán (Archived)</option>
              </select>
              {(collectionFilter !== 'all' ||
                statusFilter !== 'all' ||
                publicFilter !== 'all' ||
                priceModeFilter !== 'all' ||
                stockFilter !== 'all' ||
                search.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setCollectionFilter('all');
                    setStatusFilter('all');
                    setPublicFilter('all');
                    setPriceModeFilter('all');
                    setStockFilter('all');
                    setSearch('');
                  }}
                  className="w-full py-1.5 text-[11px] font-semibold text-[#991B1B] bg-[#FEE2E2]/60 hover:bg-[#FEE2E2] cursor-pointer"
                >
                  Đặt lại toàn bộ bộ lọc
                </button>
              )}
            </div>
          </aside>
        )}

        {/* Right Main Table: Catalog View OR Pricebook View */}
        <div className="flex-1 min-w-0 bg-white border border-[#E5E2DC] overflow-x-auto">
          <div className="px-4 py-2.5 bg-[#FAF7F2] border-b border-[#E5E2DC] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
            <span>
              Hiển thị <strong className="text-[#2D4A3E]">{filteredProducts.length}</strong> /{' '}
              {products.length} sản phẩm · Khóa đồng bộ duy nhất: <code className="font-mono font-bold text-[#2D4A3E]">sku</code>
            </span>
            {viewMode === 'pricebook' && (
              <span className="text-[#92400E] font-semibold">
                Chế độ Bảng giá nhanh: sửa trực tiếp SKU, Giá vốn, Giá bán, Giá gốc rồi bấm Lưu từng dòng
              </span>
            )}
          </div>

          {viewMode === 'catalog' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
                  <th className="py-2.5 px-3 w-9">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      aria-label="Chọn tất cả sản phẩm đang lọc"
                      className="accent-[#2D4A3E]"
                    />
                  </th>
                  <th className="py-2.5 px-3 font-bold">Sản phẩm</th>
                  <th className="py-2.5 px-3 font-bold">Mã SKU chuẩn</th>
                  <th className="py-2.5 px-3 font-bold text-right">Giá bán / Vốn</th>
                  <th className="py-2.5 px-3 font-bold text-right">Tồn</th>
                  <th className="py-2.5 px-3 font-bold">Public / Giá Liên hệ</th>
                  <th className="py-2.5 px-4 font-bold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4] text-xs">
                {filteredProducts.map((p) => {
                  const firstVar = p.variants[0];
                  const canonicalSku = p.sku || firstVar?.sku || '—';
                  const totalStock = p.variants.reduce((sum, v) => sum + v.inventory_quantity, 0);
                  const isPub = p.is_public !== 0;
                  const isContact = p.show_contact_price === 1;
                  const isBusy = busyProductId === p.id;
                  const checked = selectedIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      className={`${checked ? 'bg-[#EAF3EE]/40' : 'hover:bg-[#FAF7F2]/70'}`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectRow(p.id)}
                          aria-label={`Chọn ${p.title}`}
                          className="accent-[#2D4A3E]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveProductImageSrc(p.images[0])}
                            alt={p.title}
                            className="w-10 h-10 object-cover border border-[#E5E2DC] shrink-0 bg-[#FAF7F2]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-[#2C2A26] line-clamp-1">{p.title}</p>
                              <a
                                href={`/products/${p.handle}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Xem trang sản phẩm ngoài Storefront (tab mới)"
                                className="text-[#78716C] hover:text-[#2D4A3E] shrink-0"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            <p className="text-[11px] text-[#78716C]">
                              {p.vendor} · {p.collection_handles.slice(0, 2).join(', ') || 'Chưa phân nhóm'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-mono text-[11px] font-bold text-[#2D4A3E]">{canonicalSku}</p>
                        <p className="text-[10.5px] text-[#78716C]">{p.variants.length} phân loại</p>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <p className="font-bold text-[#2D4A3E]">{formatVND(firstVar?.price || 0)}</p>
                        <p className="text-[10.5px] text-[#78716C]">
                          Vốn: {formatVND(Number(firstVar?.cost_price ?? p.cost_price ?? 0))}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span
                          className={`font-bold ${
                            totalStock <= 5 ? 'text-[#C2410C]' : 'text-[#2C2A26]'
                          }`}
                        >
                          {totalStock}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col gap-1 items-start">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickToggle(p, { is_public: isPub ? 0 : 1 })}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-bold border cursor-pointer disabled:opacity-50 ${
                              isPub
                                ? 'bg-[#EAF3EE] border-[#2D4A3E]/30 text-[#2D4A3E]'
                                : 'bg-[#F3F4F6] border-[#D1D5DB] text-[#4B5563]'
                            }`}
                          >
                            {isPub ? (
                              <>
                                <Globe className="w-3 h-3" /> Đang Public
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" /> Chưa Public
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickToggle(p, { show_contact_price: isContact ? 0 : 1 })
                            }
                            title="Ẩn giá ngoài Web thành nút Liên hệ tư vấn nhưng giữ nguyên giá bán & giá vốn trong Admin/POS"
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-semibold border cursor-pointer disabled:opacity-50 ${
                              isContact
                                ? 'bg-[#FEF3C7] border-[#D97706]/40 text-[#92400E]'
                                : 'bg-white border-[#E5E2DC] text-[#78716C] hover:border-[#B8863B]'
                            }`}
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>{isContact ? 'Giá Liên hệ (Web)' : 'Hiện giá bán'}</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D8D3C8] hover:border-[#2D4A3E] text-[#2C2A26] font-semibold mr-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Sửa</span>
                        </button>
                        {confirmDeleteId === p.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              className="px-2 py-1 bg-[#DC2626] text-white font-bold cursor-pointer"
                            >
                              Xác nhận
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 border border-[#D8D3C8] text-[#57534E] cursor-pointer"
                            >
                              Hủy
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            className="inline-flex items-center p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                            title="Xóa sản phẩm"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs text-[#78716C]">
                      Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            /* Pricebook Fast-Edit Table */
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
                  <th className="py-2.5 px-3 w-9">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      className="accent-[#2D4A3E]"
                    />
                  </th>
                  <th className="py-2.5 px-3 font-bold">Sản phẩm</th>
                  <th className="py-2.5 px-2 font-bold">Mã SKU duy nhất</th>
                  <th className="py-2.5 px-2 font-bold">Giá vốn (₫)</th>
                  <th className="py-2.5 px-2 font-bold">Giá bán (₫)</th>
                  <th className="py-2.5 px-2 font-bold">Giá gốc gạch ngang</th>
                  <th className="py-2.5 px-2 font-bold">Hiển thị Web</th>
                  <th className="py-2.5 px-3 font-bold text-right">Lưu dòng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4] text-xs">
                {filteredProducts.map((p) => {
                  const draft = getPricebookDraft(p);
                  const isDirty = Boolean(pricebookDrafts[p.id]);
                  const isBusy = busyProductId === p.id;
                  const isPub = p.is_public !== 0;
                  const isContact = p.show_contact_price === 1;
                  return (
                    <tr
                      key={p.id}
                      className={`${isDirty ? 'bg-[#FEF3C7]/35' : 'hover:bg-[#FAF7F2]/70'}`}
                    >
                      <td className="py-2 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleSelectRow(p.id)}
                          className="accent-[#2D4A3E]"
                        />
                      </td>
                      <td className="py-2 px-3 max-w-[220px]">
                        <p className="font-semibold text-[#2C2A26] line-clamp-1">{p.title}</p>
                        <p className="text-[10.5px] text-[#78716C]">{p.variants[0]?.title || 'Mặc định'}</p>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={draft.sku}
                          onChange={(e) => updatePricebookDraft(p, 'sku', e.target.value)}
                          className="w-28 h-8 px-2 font-mono text-[11px] border border-[#D8D3C8] bg-white focus:border-[#2D4A3E] focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0}
                          value={draft.cost_price}
                          onChange={(e) => updatePricebookDraft(p, 'cost_price', e.target.value)}
                          className="w-24 h-8 px-2 text-right tabular-nums border border-[#D8D3C8] bg-white focus:border-[#2D4A3E] focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0}
                          value={draft.price}
                          onChange={(e) => updatePricebookDraft(p, 'price', e.target.value)}
                          className="w-24 h-8 px-2 text-right tabular-nums font-bold text-[#2D4A3E] border border-[#D8D3C8] bg-white focus:border-[#2D4A3E] focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0}
                          placeholder="Không giảm"
                          value={draft.compare_at_price}
                          onChange={(e) => updatePricebookDraft(p, 'compare_at_price', e.target.value)}
                          className="w-24 h-8 px-2 text-right tabular-nums border border-[#D8D3C8] bg-white focus:border-[#2D4A3E] focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickToggle(p, { is_public: isPub ? 0 : 1 })}
                            className={`px-1.5 py-1 text-[10px] font-bold border cursor-pointer ${
                              isPub
                                ? 'bg-[#EAF3EE] border-[#2D4A3E]/30 text-[#2D4A3E]'
                                : 'bg-[#F3F4F6] border-[#D1D5DB] text-[#6B7280]'
                            }`}
                          >
                            {isPub ? 'Public' : 'Ẩn'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickToggle(p, { show_contact_price: isContact ? 0 : 1 })
                            }
                            className={`px-1.5 py-1 text-[10px] font-bold border cursor-pointer ${
                              isContact
                                ? 'bg-[#FEF3C7] border-[#D97706]/40 text-[#92400E]'
                                : 'bg-white border-[#D8D3C8] text-[#78716C]'
                            }`}
                          >
                            {isContact ? 'Liên hệ' : 'Hiện giá'}
                          </button>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          disabled={isBusy || !isDirty}
                          onClick={() => handleSavePricebookRow(p)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                            isDirty
                              ? 'bg-[#2D4A3E] hover:bg-[#1E332B] text-white'
                              : 'bg-[#F3F4F6] text-[#9CA3AF] cursor-not-allowed'
                          }`}
                        >
                          <Save className="w-3 h-3" />
                          <span>{isBusy ? '...' : 'Lưu'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-xs text-[#78716C]">
                      Không có sản phẩm nào phù hợp với bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 5-Section Product Editor Modal */}
      {(isCreating || editingProduct) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 md:p-6">
          <div className="bg-[#FAF7F2] border border-[#D8D3C8] w-full max-w-5xl max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 bg-[#2D4A3E] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#E6C98B]" />
                <h3 className="text-sm font-bold uppercase tracking-wide">
                  {isCreating
                    ? 'Thêm sản phẩm thực dưỡng mới (PIM)'
                    : `Chỉnh sửa sản phẩm #${editingProduct?.id}: ${editingProduct?.title}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="overflow-y-auto p-5 space-y-5 flex-1">
              {/* Section 1: Thông tin chung */}
              <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-2">
                  1. Thông tin chung &amp; Danh mục
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                      Tên sản phẩm *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                      Trạng thái hiển thị
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as 'active' | 'draft' | 'archived')}
                      className="w-full h-9 px-2.5 text-xs border border-[#D8D3C8] bg-white"
                    >
                      <option value="active">Đang bán (Active)</option>
                      <option value="draft">Bản nháp (Draft)</option>
                      <option value="archived">Ngừng bán (Archived)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                      Thương hiệu / Nhà cung cấp
                    </label>
                    <input
                      type="text"
                      value={vendor}
                      onChange={(e) => setVendor(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#D8D3C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                      Loại sản phẩm
                    </label>
                    <input
                      type="text"
                      value={productType}
                      onChange={(e) => setProductType(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#D8D3C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                      Tags tìm kiếm (cách nhau dấu phẩy)
                    </label>
                    <input
                      type="text"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#D8D3C8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#57534E] mb-1.5">
                    Danh mục áp dụng
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {collections.map((c) => (
                      <label
                        key={c.handle}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] border cursor-pointer ${
                          selectedCollections.includes(c.handle)
                            ? 'bg-[#EAF3EE] border-[#2D4A3E] text-[#2D4A3E] font-semibold'
                            : 'bg-white border-[#E5E2DC] text-[#57534E]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedCollections.includes(c.handle)}
                          onChange={() => toggleCollection(c.handle)}
                          className="accent-[#2D4A3E]"
                        />
                        <span>{c.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Section 2: Nhu cầu sức khỏe & Huy hiệu */}
              <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-2">
                  2. Nhãn nhu cầu sức khỏe &amp; Nổi bật Storefront
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {HEALTH_NEED_OPTIONS.map((need) => (
                    <button
                      key={need}
                      type="button"
                      onClick={() => toggleHealthNeed(need)}
                      className={`px-2.5 py-1 text-[11px] border cursor-pointer ${
                        healthNeeds.includes(need)
                          ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                          : 'bg-[#FAF7F2] text-[#57534E] border-[#E5E2DC]'
                      }`}
                    >
                      {need}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-5 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isNew}
                      onChange={(e) => setIsNew(e.target.checked)}
                      className="accent-[#2D4A3E]"
                    />
                    <span>Sản phẩm mới</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBestSeller}
                      onChange={(e) => setIsBestSeller(e.target.checked)}
                      className="accent-[#2D4A3E]"
                    />
                    <span>Bán chạy (Best Seller)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasGiftPromo}
                      onChange={(e) => setHasGiftPromo(e.target.checked)}
                      className="accent-[#2D4A3E]"
                    />
                    <span>Có quà tặng kèm khi mua từ</span>
                    <input
                      type="number"
                      min={1}
                      value={giftMinQty}
                      onChange={(e) => setGiftMinQty(e.target.value)}
                      className="w-14 h-7 px-2 border border-[#D8D3C8] text-xs"
                    />
                    <span>sản phẩm</span>
                  </label>
                </div>
              </div>

              {/* Section 3: Giá & Đa biến thể */}
              <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-2">
                  3. Quản lý biến thể, Giá bán, Giá vốn &amp; Tồn kho
                </h4>

                {isCreating ? (
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Giá bán (₫) *</label>
                      <input type="number" required min={1000} value={initPrice} onChange={(e) => setInitPrice(e.target.value)} className="w-full h-9 px-2.5 text-xs border border-[#D8D3C8]" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Giá gốc (₫)</label>
                      <input type="number" value={initComparePrice} onChange={(e) => setInitComparePrice(e.target.value)} className="w-full h-9 px-2.5 text-xs border border-[#D8D3C8]" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Giá vốn (₫)</label>
                      <input type="number" value={initCostPrice} onChange={(e) => setInitCostPrice(e.target.value)} className="w-full h-9 px-2.5 text-xs border border-[#D8D3C8]" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Mã SKU</label>
                      <input type="text" value={initSku} onChange={(e) => setInitSku(e.target.value)} placeholder="Tự sinh" className="w-full h-9 px-2.5 text-xs border border-[#D8D3C8]" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Trọng lượng (g)</label>
                      <input type="number" value={initWeight} onChange={(e) => setInitWeight(e.target.value)} className="w-full h-9 px-2.5 text-xs border border-[#D8D3C8]" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Tồn kho đầu</label>
                      <input type="number" value={initInventory} onChange={(e) => setInitInventory(e.target.value)} className="w-full h-9 px-2.5 text-xs border border-[#D8D3C8]" />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[10px] uppercase text-[#57534E]">
                            <th className="py-2 px-2">Tên phân loại</th>
                            <th className="py-2 px-2">SKU</th>
                            <th className="py-2 px-2">Giá bán</th>
                            <th className="py-2 px-2">Giá vốn</th>
                            <th className="py-2 px-2">Gram</th>
                            <th className="py-2 px-2">Tồn kho</th>
                            <th className="py-2 px-2 text-right">Lưu/Xóa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0ECE4]">
                          {variants.map((v, idx) => (
                            <tr key={v.id}>
                              <td className="py-1.5 px-1">
                                <input
                                  type="text"
                                  value={v.title}
                                  onChange={(e) =>
                                    setVariants((prev) =>
                                      prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                                    )
                                  }
                                  className="w-28 h-8 px-2 border border-[#D8D3C8]"
                                />
                              </td>
                              <td className="py-1.5 px-1">
                                <input
                                  type="text"
                                  value={v.sku}
                                  onChange={(e) =>
                                    setVariants((prev) =>
                                      prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x))
                                    )
                                  }
                                  className="w-28 h-8 px-2 font-mono text-[11px] border border-[#D8D3C8]"
                                />
                              </td>
                              <td className="py-1.5 px-1">
                                <input
                                  type="number"
                                  value={v.price}
                                  onChange={(e) =>
                                    setVariants((prev) =>
                                      prev.map((x, i) =>
                                        i === idx ? { ...x, price: Number(e.target.value) || 0 } : x
                                      )
                                    )
                                  }
                                  className="w-24 h-8 px-2 border border-[#D8D3C8] tabular-nums"
                                />
                              </td>
                              <td className="py-1.5 px-1">
                                <input
                                  type="number"
                                  value={v.cost_price || 0}
                                  onChange={(e) =>
                                    setVariants((prev) =>
                                      prev.map((x, i) =>
                                        i === idx ? { ...x, cost_price: Number(e.target.value) || 0 } : x
                                      )
                                    )
                                  }
                                  className="w-24 h-8 px-2 border border-[#D8D3C8] tabular-nums"
                                />
                              </td>
                              <td className="py-1.5 px-1">
                                <input
                                  type="number"
                                  value={v.weight_grams}
                                  onChange={(e) =>
                                    setVariants((prev) =>
                                      prev.map((x, i) =>
                                        i === idx ? { ...x, weight_grams: Number(e.target.value) || 0 } : x
                                      )
                                    )
                                  }
                                  className="w-20 h-8 px-2 border border-[#D8D3C8] tabular-nums"
                                />
                              </td>
                              <td className="py-1.5 px-1">
                                <input
                                  type="number"
                                  value={v.inventory_quantity}
                                  onChange={(e) =>
                                    setVariants((prev) =>
                                      prev.map((x, i) =>
                                        i === idx
                                          ? { ...x, inventory_quantity: Number(e.target.value) || 0 }
                                          : x
                                      )
                                    )
                                  }
                                  className="w-16 h-8 px-2 border border-[#D8D3C8] tabular-nums"
                                />
                              </td>
                              <td className="py-1.5 px-1 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleSaveVariantInline(v)}
                                  className="px-2 py-1 bg-[#2D4A3E] text-white text-[11px] font-semibold mr-1 cursor-pointer"
                                >
                                  Lưu
                                </button>
                                {variants.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteVariant(v.id)}
                                    className="px-2 py-1 border border-[#FCA5A5] text-[#991B1B] text-[11px] cursor-pointer"
                                  >
                                    Xóa
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Add new variant row */}
                    <div className="pt-2 border-t border-[#F0ECE4] flex flex-wrap items-end gap-2">
                      <div>
                        <label className="block text-[10px] text-[#78716C]">Phân loại mới</label>
                        <input
                          type="text"
                          value={newVarTitle}
                          onChange={(e) => setNewVarTitle(e.target.value)}
                          placeholder="VD: Hũ 500g"
                          className="w-28 h-8 px-2 text-xs border border-[#D8D3C8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#78716C]">SKU</label>
                        <input
                          type="text"
                          value={newVarSku}
                          onChange={(e) => setNewVarSku(e.target.value)}
                          placeholder="Tự tạo"
                          className="w-28 h-8 px-2 text-xs border border-[#D8D3C8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#78716C]">Giá bán</label>
                        <input
                          type="number"
                          value={newVarPrice}
                          onChange={(e) => setNewVarPrice(e.target.value)}
                          className="w-24 h-8 px-2 text-xs border border-[#D8D3C8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#78716C]">Giá vốn</label>
                        <input
                          type="number"
                          value={newVarCost}
                          onChange={(e) => setNewVarCost(e.target.value)}
                          className="w-24 h-8 px-2 text-xs border border-[#D8D3C8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#78716C]">Gram</label>
                        <input
                          type="number"
                          value={newVarWeight}
                          onChange={(e) => setNewVarWeight(e.target.value)}
                          className="w-20 h-8 px-2 text-xs border border-[#D8D3C8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#78716C]">Tồn</label>
                        <input
                          type="number"
                          value={newVarQty}
                          onChange={(e) => setNewVarQty(e.target.value)}
                          className="w-16 h-8 px-2 text-xs border border-[#D8D3C8]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddVariant}
                        className="h-8 px-3 bg-[#B8863B] hover:bg-[#9E702B] text-white text-xs font-semibold cursor-pointer"
                      >
                        + Thêm phân loại
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 4: 4 Tab Thực Dưỡng & Combo Mua Kèm */}
              <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2D4A3E] border-b border-[#F0ECE4] pb-2">
                  4. Mô tả chi tiết 4 Tab Thực Dưỡng &amp; Combo gợi ý
                </h4>
                <div className="flex flex-wrap gap-1.5 border-b border-[#E5E2DC] pb-2">
                  {[
                    { key: 'body', label: 'Mô tả chính' },
                    { key: 'ingredients', label: 'Tab 1: Thành phần' },
                    { key: 'usage', label: 'Tab 2: Cách dùng' },
                    { key: 'benefits', label: 'Tab 3: Công dụng' },
                    { key: 'preservation', label: 'Tab 4: Bảo quản' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveHtmlTab(tab.key as typeof activeHtmlTab)}
                      className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                        activeHtmlTab === tab.key
                          ? 'bg-[#2D4A3E] text-white'
                          : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={4}
                  value={
                    activeHtmlTab === 'body'
                      ? bodyHtml
                      : activeHtmlTab === 'ingredients'
                      ? tabIngredients
                      : activeHtmlTab === 'usage'
                      ? tabUsage
                      : activeHtmlTab === 'benefits'
                      ? tabBenefits
                      : tabPreservation
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (activeHtmlTab === 'body') setBodyHtml(val);
                    else if (activeHtmlTab === 'ingredients') setTabIngredients(val);
                    else if (activeHtmlTab === 'usage') setTabUsage(val);
                    else if (activeHtmlTab === 'benefits') setTabBenefits(val);
                    else setTabPreservation(val);
                  }}
                  placeholder="Nhập nội dung HTML hoặc văn bản mô tả chi tiết cho tab này..."
                  className="w-full p-3 text-xs border border-[#D8D3C8] font-mono focus:outline-none focus:border-[#2D4A3E]"
                />

                {!isCreating && (
                  <div className="pt-2 border-t border-[#F0ECE4] space-y-2">
                    <label className="block text-[11px] font-semibold text-[#57534E]">
                      Sản phẩm mua kèm gợi ý (Smart Combo)
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={selectedComboAddId}
                        onChange={(e) => setSelectedComboAddId(e.target.value)}
                        className="flex-1 h-8 px-2 text-xs border border-[#D8D3C8] bg-white"
                      >
                        <option value="">-- Chọn sản phẩm ghép combo --</option>
                        {products
                          .filter((p) => p.id !== editingProduct?.id)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const cid = Number(selectedComboAddId);
                          if (!cid || comboIds.some((c) => c.companion_product_id === cid)) return;
                          setComboIds((prev) => [
                            ...prev,
                            {
                              companion_product_id: cid,
                              bundle_note: 'Kết hợp cân bằng âm dương chuẩn Phúc Thọ',
                              discount_percent: 5,
                            },
                          ]);
                          setSelectedComboAddId('');
                        }}
                        className="px-3 h-8 bg-[#2D4A3E] text-white text-xs font-semibold cursor-pointer"
                      >
                        + Ghép combo
                      </button>
                    </div>
                    {comboIds.length > 0 && (
                      <div className="space-y-1.5">
                        {comboIds.map((c, idx) => {
                          const prod = products.find((p) => p.id === c.companion_product_id);
                          return (
                            <div
                              key={c.companion_product_id}
                              className="flex items-center justify-between gap-2 bg-[#FAF7F2] px-3 py-1.5 text-xs border border-[#E5E2DC]"
                            >
                              <span className="font-medium text-[#2C2A26] truncate">
                                {prod?.title || `SP #${c.companion_product_id}`}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setComboIds((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-[#991B1B] text-[11px] font-semibold cursor-pointer"
                              >
                                Gỡ
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Section 5: Thư viện ảnh R2 */}
              <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0ECE4] pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2D4A3E]">
                    5. Hình ảnh sản phẩm (Cloudflare R2)
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenR2Picker}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF7F2] border border-[#D8D3C8] hover:border-[#2D4A3E] text-[#2C2A26] text-xs font-semibold cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#2D4A3E]" />
                      <span>{r2PickerOpen ? 'Ẩn thư viện R2' : 'Chọn từ thư viện R2'}</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-xs font-semibold cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{uploadingImage ? 'Đang tải lên R2...' : 'Tải ảnh lên R2'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={handleUploadImageFile}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {r2PickerOpen && (
                  <div className="border border-[#D8D3C8] bg-[#FAF7F2] p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                        <input
                          type="text"
                          value={r2PickerSearch}
                          onChange={(e) => setR2PickerSearch(e.target.value)}
                          placeholder="Lọc tệp ảnh trong R2 theo tên / handle sản phẩm..."
                          className="flex-1 h-8 px-2.5 text-xs bg-white border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
                        />
                        <button
                          type="button"
                          onClick={loadR2Library}
                          disabled={r2PickerLoading}
                          className="inline-flex items-center gap-1 h-8 px-2.5 bg-white border border-[#D8D3C8] hover:border-[#2D4A3E] text-[11px] font-semibold cursor-pointer"
                        >
                          <RefreshCw className={`w-3 h-3 ${r2PickerLoading ? 'animate-spin' : ''}`} />
                          <span>Làm mới</span>
                        </button>
                      </div>
                      {r2BucketInfo && (
                        <span className="text-[11px] text-[#57534E]">
                          Bucket: <strong className="font-mono">{r2BucketInfo.name}</strong> ({r2Objects.length} tệp)
                        </span>
                      )}
                    </div>

                    {r2PickerLoading ? (
                      <p className="text-xs text-[#78716C] py-4 text-center">Đang đọc thư viện Cloudflare R2...</p>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
                        {r2Objects
                          .filter((obj) => {
                            const q = r2PickerSearch.trim().toLowerCase();
                            return !q || obj.key.toLowerCase().includes(q);
                          })
                          .slice(0, 60)
                          .map((obj) => {
                            const alreadyAdded = images.some((i) => i.src === obj.public_url);
                            return (
                              <button
                                key={obj.key}
                                type="button"
                                onClick={() => {
                                  if (!alreadyAdded) {
                                    setImages((prev) => [
                                      ...prev,
                                      { src: obj.public_url, alt_text: title || obj.key },
                                    ]);
                                    onNotify(`Đã gắn ảnh ${obj.key} vào sản phẩm.`);
                                  }
                                }}
                                className={`text-left border p-1 bg-white transition-colors cursor-pointer ${
                                  alreadyAdded
                                    ? 'border-[#2D4A3E] ring-1 ring-[#2D4A3E]'
                                    : 'border-[#E5E2DC] hover:border-[#2D4A3E]'
                                }`}
                                title={obj.key}
                              >
                                <img
                                  src={obj.public_url}
                                  alt={obj.key}
                                  loading="lazy"
                                  className="w-full h-16 object-cover bg-[#FAF7F2]"
                                />
                                <p className="text-[10px] font-mono text-[#57534E] truncate mt-1">
                                  {obj.key.split('/').slice(-2).join('/')}
                                </p>
                              </button>
                            );
                          })}
                        {r2Objects.length === 0 && (
                          <p className="col-span-full text-xs text-[#78716C] py-4 text-center">
                            Chưa có tệp ảnh nào trong bucket R2. Hãy bấm &ldquo;Tải ảnh lên R2&rdquo;.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Hoặc dán đường dẫn ảnh /media/products/..."
                    className="flex-1 h-8 px-2.5 text-xs border border-[#D8D3C8]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newImageUrl.trim()) return;
                      setImages((prev) => [...prev, { src: newImageUrl.trim(), alt_text: title }]);
                      setNewImageUrl('');
                    }}
                    className="px-3 h-8 border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold cursor-pointer"
                  >
                    + Thêm URL
                  </button>
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((img, idx) => (
                      <div key={`${img.src}-${idx}`} className="border border-[#E5E2DC] p-2 bg-[#FAF7F2]">
                        <img
                          src={img.src || '/media/defaults/product-placeholder.svg'}
                          alt={img.alt_text}
                          className="w-full h-24 object-cover bg-white border border-[#E5E2DC]"
                        />
                        <div className="mt-1.5 flex items-center justify-between text-[11px]">
                          <span className="text-[#78716C]">{idx === 0 ? 'Ảnh đại diện' : `Ảnh #${idx + 1}`}</span>
                          <div className="flex items-center gap-1">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...images];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  setImages(next);
                                }}
                                className="p-0.5 text-[#57534E] hover:text-[#2D4A3E] cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                            )}
                            {idx < images.length - 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...images];
                                  [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                  setImages(next);
                                }}
                                className="p-0.5 text-[#57534E] hover:text-[#2D4A3E] cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-0.5 text-[#991B1B] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sticky Footer Action */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 bg-white border border-[#D8D3C8] text-xs font-semibold text-[#57534E] cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#2D4A3E] hover:bg-[#1E332B] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wide cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Đang lưu...' : isCreating ? 'Tạo sản phẩm' : 'Lưu toàn bộ thay đổi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
