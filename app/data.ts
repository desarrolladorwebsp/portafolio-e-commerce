export const categories = ["Calzado", "Audio", "Moda", "Accesorios"] as const;
export type Category = (typeof categories)[number];
export type Filter = Category | "Todos" | "Novedades" | "Ofertas";
export type Product = {
  id: number;
  name: string;
  category: Category;
  price: number;
  old?: number;
  info: string;
  sizes?: string[];
  fresh?: boolean;
};
const shoes = ["36", "37", "38", "39", "40", "41", "42", "43", "44"];
const clothes = ["XS", "S", "M", "L", "XL"];
export const products: Product[] = [
  {
    id: 0,
    name: "Zapatillas Core",
    category: "Calzado",
    price: 48990,
    old: 69990,
    info: "Malla blanca, paneles en tono marfil y una suela de gran volumen. Una silueta de inspiración noventera.",
    sizes: shoes,
  },
  {
    id: 1,
    name: "Audífonos Pulse",
    category: "Audio",
    price: 59990,
    info: "Audífonos inalámbricos de diadema con copas envolventes, almohadillas acolchadas y acabado negro mate.",
    fresh: true,
  },
  {
    id: 2,
    name: "Parka Urban",
    category: "Moda",
    price: 79990,
    old: 99990,
    info: "Parka negra acolchada de corte amplio, con cuello alto y cierre frontal. Ideal para llevar sobre un polerón.",
    sizes: clothes,
  },
  {
    id: 3,
    name: "Lentes Nova",
    category: "Accesorios",
    price: 29990,
    info: "Visor envolvente con acabado espejo en tonos naranja y rojo. Marco negro de líneas deportivas y patillas curvas.",
    fresh: true,
  },
  {
    id: 4,
    name: "Zapatillas Lila",
    category: "Calzado",
    price: 64990,
    info: "La forma de Core en tonos lavanda, con cordones al tono y una suela de relieve ondulado.",
    sizes: shoes,
    fresh: true,
  },
  {
    id: 5,
    name: "Audífonos Bloom",
    category: "Audio",
    price: 44990,
    old: 59990,
    info: "Audífonos inalámbricos en rosa pastel con diadema ajustable y almohadillas suaves que rodean la oreja.",
  },
  {
    id: 6,
    name: "Polerón Arena",
    category: "Moda",
    price: 39990,
    info: "Polerón de corte relajado en color crema con bolsillo canguro, capucha ajustable y puños acanalados.",
    sizes: clothes,
    fresh: true,
  },
  {
    id: 7,
    name: "Bolso Metro",
    category: "Accesorios",
    price: 24990,
    info: "Bolso cruzado negro de formato compacto con correa regulable y bolsillo frontal con cierre.",
  },
];
export const product = (id: number) => products.find((p) => p.id === id)!;
const pesos = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});
export const money = (price: number) => pesos.format(price);
export const photo = (p: Product) => "/images/products" + p.id + ".webp";
export const campaigns = [
  {
    image: "hero",
    id: 3,
    title: "Fuera de",
    accent: "Serie.",
    text: "Zapatillas, moda y tecnología para marcar la diferencia.",
    action: "Explorar tienda",
    filter: "Todos",
  },
  {
    image: "sound",
    id: 1,
    title: "Sube el",
    accent: "Ritmo.",
    text: "Audífonos inalámbricos para llevar tu música a todas partes.",
    action: "Explorar audio",
    filter: "Audio",
  },
  {
    image: "steps",
    id: 0,
    title: "A tu",
    accent: "Paso.",
    text: "Zapatillas de suela alta para recorrer la ciudad a tu manera.",
    action: "Ver calzado",
    filter: "Calzado",
  },
] as const;

export const studioProducts = [3, 1, 5];
