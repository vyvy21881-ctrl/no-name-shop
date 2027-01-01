import type { Product, StoreSettings, TimestampLike } from '../types/shop';

export const HERO_IMAGE = '/src/assets/images/hero_backpack_editorial_1798808876355.jpg';

export const STUDIO_IMAGE_PRESETS: { label: string; url: string }[] = [
  {
    label: 'Washed Black Backpack',
    url: '/src/assets/images/product_canvas_backpack_black_1798808878237.jpg',
  },
  {
    label: 'Raw Stone Backpack',
    url: '/src/assets/images/product_canvas_backpack_raw_1798808879292.jpg',
  },
  {
    label: 'Grunge Zip Hoodie',
    url: '/src/assets/images/product_grunge_hoodie_1798808879382.jpg',
  },
  {
    label: 'Y2K Star Tee',
    url: '/src/assets/images/product_y2k_tee_1798808878623.jpg',
  },
  {
    label: 'Cargo Messenger Bag',
    url: '/src/assets/images/product_cargo_tote_1798808878930.jpg',
  },
  {
    label: 'Editorial Campaign Shot',
    url: HERO_IMAGE,
  },
  {
    label: 'Typographic Card (Custom Kit)',
    url: '',
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  shopName: 'No Name Shop',
  shopKhmerName: 'ហាងគ្មានឈ្មោះ',
  abaAccountName: 'NO NAME SHOP',
  abaAccountNumber: '000 412 889',
  telegramHandle: '@nonameshop_kh',
  phone: '012 345 678',
  deliveryFee: 2,
  freeDeliveryThreshold: 45,
  announcement: "Shipping from Sa'ang, Kandal · Nationwide delivery across Cambodia",
};

export const STARTER_PRODUCTS: Product[] = [
  {
    id: 'archive-canvas-pack',
    name: 'Archive Washed Backpack',
    khmerName: 'កាតាបក្រណាត់កាំវ៉ាខ្មៅ',
    category: 'backpack',
    price: 38,
    description:
      'Heavyweight 16oz enzyme-washed canvas backpack with dual front utility pockets, matte silver zippers, and steel D-ring hardware. Includes free custom stitch tag or 3-letter monogram.',
    imageUrl: '/src/assets/images/product_canvas_backpack_black_1798808878237.jpg',
    colors: ['Washed Black', 'Charcoal', 'Slate Olive'],
    sizes: ['22L Standard', '28L Oversized'],
    tag: 'Bestseller',
    inStock: true,
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'raw-stone-utility-pack',
    name: 'Raw Stone Utility Pack',
    khmerName: 'កាតាបក្រណាត់ឆៅខ្សែខ្មៅ',
    category: 'backpack',
    price: 36,
    description:
      'Unbleached natural duck canvas paired with contrasting matte black webbing straps, quick-release parachute buckles, and twin side cargo pockets built for campus and city commutes.',
    imageUrl: '/src/assets/images/product_canvas_backpack_raw_1798808879292.jpg',
    colors: ['Raw Stone', 'Washed Black', 'Chalk Grey'],
    sizes: ['22L Standard', '28L Oversized'],
    tag: 'Custom Ready',
    inStock: true,
    featured: true,
    sortOrder: 2,
  },
  {
    id: 'static-grunge-zip-hoodie',
    name: 'Distressed Zip Hoodie',
    khmerName: 'អាវហ៊ូឌីខ្សែរ៉ូត',
    category: 'hoodie',
    price: 32,
    description:
      'Boxy drop-shoulder 480gsm cotton fleece hoodie with two-way brushed silver zipper, acid-washed seam fades, and subtle raw-edge distressing around the hood and cuffs.',
    imageUrl: '/src/assets/images/product_grunge_hoodie_1798808879382.jpg',
    colors: ['Washed Charcoal', 'Faded Black', 'Ash Grey'],
    sizes: ['M', 'L', 'XL'],
    tag: 'Limited Run',
    inStock: true,
    featured: true,
    sortOrder: 3,
  },
  {
    id: 'chrome-star-boxy-tee',
    name: 'Chrome Star Boxy Tee',
    khmerName: 'អាវយឺតផ្កាយ Y2K',
    category: 'tee',
    price: 16,
    description:
      'Vintage-washed 260gsm combed cotton tee cut wide through the chest with a thick ribbed neckline and understated metallic star screenprint on the front.',
    imageUrl: '/src/assets/images/product_y2k_tee_1798808878623.jpg',
    colors: ['Faded Black', 'Concrete Grey', 'Bone White'],
    sizes: ['S', 'M', 'L', 'XL'],
    tag: 'New Drop',
    inStock: true,
    featured: true,
    sortOrder: 4,
  },
  {
    id: 'cargo-messenger-crossbody',
    name: 'Cargo Messenger Bag',
    khmerName: 'កាបូបស្ពាយចំហៀងកាកូ',
    category: 'bag',
    price: 29,
    description:
      'Garment-washed slate-olive canvas crossbody engineered with twin gusseted flap pockets, matte tactical buckles, and a wide padded strap sized for a 14-inch laptop.',
    imageUrl: '/src/assets/images/product_cargo_tote_1798808878930.jpg',
    colors: ['Slate Olive', 'Washed Black', 'Raw Stone'],
    sizes: ['One Size'],
    tag: 'In Stock',
    inStock: true,
    featured: true,
    sortOrder: 5,
  },
  {
    id: 'custom-patch-hardware-kit',
    name: 'Custom Patch & Carabiner Set',
    khmerName: 'ឈុតតុបតែងកាតាបផ្ទាល់ខ្លួន',
    category: 'accessory',
    price: 9,
    description:
      'Customize any No Name backpack with a brushed steel carabiner, raw-edge woven monogram patch, and matte silver rivet pins. Write your initials or symbol at checkout.',
    imageUrl: '',
    colors: ['Brushed Silver', 'Matte Black'],
    sizes: ['3-Piece Kit'],
    tag: 'Add-On',
    inStock: true,
    featured: false,
    sortOrder: 6,
  },
];

export function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `$${safe.toFixed(2).replace(/\.00$/, '')}`;
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function formatTimestamp(ts?: TimestampLike | null): string {
  if (!ts) return 'Just now';
  try {
    const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts.seconds * 1000);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

export function generateOrderId(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 8999);
  const timeSuffix = String(Date.now()).slice(-2);
  return `ORD-${randomDigits}${timeSuffix}`;
}

export function getColorHex(colorName: string): string {
  const normalized = colorName.toLowerCase();
  if (normalized.includes('washed black') || normalized.includes('faded black')) return '#222222';
  if (normalized.includes('matte black') || normalized === 'black') return '#111111';
  if (normalized.includes('charcoal')) return '#3B3D40';
  if (normalized.includes('olive')) return '#5E6354';
  if (normalized.includes('raw stone') || normalized.includes('stone')) return '#C8C3B8';
  if (normalized.includes('chalk') || normalized.includes('ash')) return '#D6D6D1';
  if (normalized.includes('concrete') || normalized.includes('grey') || normalized.includes('gray')) return '#8A8D8F';
  if (normalized.includes('bone') || normalized.includes('white')) return '#F2F0EA';
  if (normalized.includes('silver')) return '#B8BCC2';
  if (normalized.includes('cobalt') || normalized.includes('blue')) return '#2B4BFF';
  return '#6B6E70';
}

export function slugifyProductId(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${cleaned || 'item'}-${suffix}`;
}

export async function compressImageToDataUrl(
  file: File,
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxSide = 880;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not prepare image preview.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.72;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 380000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 440000) {
          reject(new Error('Image is still too large after compression. Please choose a smaller screenshot.'));
          return;
        }
        resolve({ dataUrl, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function buildItemSummary(items: { name: string; quantity: number }[]): string {
  const joined = items.map((i) => `${i.name} ×${i.quantity}`).join(', ');
  return joined.length <= 238 ? joined : `${joined.slice(0, 235)}...`;
}
