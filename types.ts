export enum ProjectCategory {
  DIRECTING = 'Directing',
  AI_FILM = 'AI Film',
  PRODUCING = 'AD & Producing',
  CINEMATOGRAPHY = 'Cinematography',
  COMMERCIAL = 'Commercial'
}

export interface AwardItem {
  text: string;
  link?: string;
  suffixText?: string;
  suffixLink?: string;
  isFestival?: boolean;
  isAward?: boolean;
}

export interface CreditEntry {
  role?: string;
  names: string;
}

export interface CreditSection {
  title: string;
  groups: CreditEntry[][];
}

export interface Project {
  id: string;
  category: ProjectCategory;
  title: string;
  titleEn?: string;
  year: string;
  role: string;
  description?: string;
  posterUrl?: string;
  awards?: string;
  awardsList?: (string | AwardItem)[];
  isAI?: boolean;
  isFeature?: boolean;
  link?: string;
  synopsis?: string;
  stillPhotos?: string[];
  genre?: string;
  runtime?: string;
  aspectRatio?: string;
  videoUrl?: string;
  videoPosterUrl?: string;
  credits?: CreditSection[];
  isPublic?: boolean;
  sortOrder?: number;
  isFeaturedOnHome?: boolean;
}

export interface DirectorInfo {
  name: string;
  nameEn: string;
  title: string;
  phone: string;
  email: string;
  instagram: string;
  youtube: string;
  adPortfolio: string;
  bio: string;
  profileImageUrl: string;
}

export interface NavMenuItem {
  id: string;
  name: string;
  path: string;
  category?: ProjectCategory;
  order: number;
  visible: boolean;
}

export interface HeroConfig {
  backgroundImageUrl: string;
  backgroundFallbackUrl: string;
  subtitle: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  scrollText: string;
}

export interface HomeSectionsConfig {
  selectedWorksEyebrow: string;
  selectedWorksTitle: string;
  selectedWorksMoreText: string;
  selectedWorksButtonText: string;
  selectedWorksButtonLink: string;
  aboutBadgeText: string;
  aboutEyebrow: string;
  contactLabel: string;
  socialLabel: string;
  cvTitle: string;
  cvSubtitle: string;
  cvCategoryTitles: {
    [ProjectCategory.DIRECTING]: string;
    [ProjectCategory.COMMERCIAL]: string;
    [ProjectCategory.CINEMATOGRAPHY]: string;
    [ProjectCategory.PRODUCING]: string;
    [ProjectCategory.AI_FILM]?: string;
  };
  cvFooterQuote: string;
  adPortfolioLabel: string;
  personalChannelLabel: string;
}

export interface FooterConfig {
  brandTitle: string;
  description: string;
  contactHeading: string;
  locationText: string;
  portfoliosHeading: string;
  adPortfolioLabel: string;
  personalChannelLabel: string;
  archiveLinkLabel: string;
  archiveLinkPath: string;
  copyrightText: string;
  tagline: string;
}

export interface SiteSettings {
  siteTitle: string;
  siteDescription: string;
  brandLogoText: string;
}

export interface PortfolioData {
  director: DirectorInfo;
  hero: HeroConfig;
  homeSections: HomeSectionsConfig;
  footer: FooterConfig;
  siteSettings: SiteSettings;
  navItems: NavMenuItem[];
  projects: Project[];
}

export interface MediaAsset {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  mediaType: 'image' | 'video';
  sizeBytes: number;
  compressed?: boolean;
  createdAt: string;
  source: 'upload' | 'builtin';
}

export interface UploadLimits {
  imageMaxBytes: number | null;
  videoMaxBytes: number | null;
  imageMaxConfigured: boolean;
  videoMaxConfigured: boolean;
  chunkSizeBytes: number;
  allowedImageMimeTypes: string[];
  allowedVideoMimeTypes: string[];
  allowedImageExtensions: string[];
  allowedVideoExtensions: string[];
  availableDiskBytes: number | null;
  ffmpegAvailable: boolean;
  storageBackend?: string;
  storagePersistent?: boolean;
  isVercel?: boolean;
  storageNotice: string;
}
