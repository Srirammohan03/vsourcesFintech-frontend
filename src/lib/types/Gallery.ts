export interface Gallery {
  id: number;
  title: string;
  subheading: string;
  blocks: Blocks[];
}

export interface Students {
  id: number;
  card_title: string;
  card_title1: string;
  students_images: StudentImage[];
}

export interface ManagedGalleryImage {
  id: number;
  title: string;
  description: string;
  image: string;
  groupId: number;
  displayOrder: number;
  isPublished: boolean;
  isVisible: boolean;
}

export interface GalleryCategory {
  id: number;
  name: string;
  displayOrder: number;
  isPublished?: boolean;
  isSystem?: boolean;
  _count?: { groups: number };
}

export interface GalleryGroup {
  id: number;
  name: string;
  categoryId: number;
  category: Pick<GalleryCategory, "id" | "name">;
  overlayTitle: string;
  overlaySubtitle: string;
  isVisible: boolean;
  isPublished: boolean;
  displayOrder: number;
  images: ManagedGalleryImage[];
}

export interface PublicGalleryResponse {
  categories: Pick<GalleryCategory, "id" | "name" | "displayOrder" | "isPublished">[];
  groups: GalleryGroup[];
  locations: OfficeLocation[];
}

export interface OfficeImage {
  id: number;
  title: string;
  description: string;
  image: string;
  categoryId: number;
  displayOrder: number;
  isPublished: boolean;
}

export interface OfficeImageCategory {
  id: number;
  name: string;
  locationId: number;
  displayOrder: number;
  isPublished: boolean;
  images: OfficeImage[];
}

export interface OfficeLocation {
  id: number;
  name: string;
  displayOrder: number;
  isPublished: boolean;
  categories: OfficeImageCategory[];
}

export interface Blocks {
  id: number;
  __component: string;
  title?: string;
  subheading?: string;
  view360url?: string;
  journey_images?: StudentImage[];
}

export interface Images {
  id: number;
  documentId: string;
  url: string;
  name: string;
  alternativeText?: string;
}

export interface StudentImage {
  id: number;
  name: string;
  url: string;
  formats?: ImageFormats;
}

export interface ImageFormats {
  small?: ImageFormat;
  medium?: ImageFormat;
  thumbnail?: ImageFormat;
}

export interface ImageFormat {
  url: string;
  width: number;
  height: number;
}
