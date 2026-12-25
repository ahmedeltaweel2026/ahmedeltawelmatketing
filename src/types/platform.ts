export type Language = "ar" | "en";
export type ThemeMode = "dark" | "light";
export type PlanTier = "Lite" | "Basic" | "Personal" | "Company";
export type BillingDuration = "3m" | "6m" | "1y";
export type CurrencyCode = "EGP" | "SAR" | "AED" | "USD" | "EUR";
export type PlatformChannel = "whatsapp" | "facebook" | "telegram" | "instagram";

export interface PlanPricing {
  "3m": number;
  "6m": number;
  "1y": number;
  points: {
    "3m": number;
    "6m": number;
    "1y": number;
  };
  maxBots: number;
  maxChannels: number;
  maxSensors: number;
  maxCampaignsPerMonth: number;
  featuresAr: string[];
  featuresEn: string[];
  popular?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "user" | "admin";
  businessName: string;
  phone: string;
  plan: PlanTier;
  expiresAt: string;
  points: number;
  maxBots: number;
  maxChannels: number;
  maxSensors: number;
  geminiApiKey?: string;
  openaiApiKey?: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  plan: PlanTier;
  duration: BillingDuration;
  bonusPoints: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  note?: string;
  createdAt: string;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  type: "faq" | "document" | "catalog";
  content: string;
  tags: string[];
  updatedAt: string;
}

export interface FlowStep {
  id: string;
  type: "message" | "buttons" | "collect_lead" | "ai_handover";
  content: string;
  options?: string[];
}

export interface BotFlow {
  id: string;
  name: string;
  triggerType: "keyword" | "welcome";
  keywords: string[];
  steps: FlowStep[];
  active: boolean;
  executionsCount: number;
}

export interface Bot {
  id: string;
  userId: string;
  name: string;
  description: string;
  platforms: PlatformChannel[];
  status: "active" | "paused";
  operationMode: "full_ai" | "flows_only" | "hybrid";
  aiProvider: "gemini" | "openai" | "local_ollama";
  aiModel: string;
  persona: "friendly" | "formal" | "sales";
  systemPrompt: string;
  temperature: number;
  fallbackMessage: string;
  subscribersCount: number;
  messagesHandled: number;
  knowledgeItems: KnowledgeItem[];
  flows: BotFlow[];
  createdAt: string;
}

export interface WhatsAppChannel {
  id: string;
  userId: string;
  name: string;
  phoneNumber: string;
  phoneNumberId: string;
  wabaId: string;
  accessToken: string;
  verifyToken: string;
  mode: "sandbox" | "live_meta" | "qr_baileys";
  qrSessionId?: string;
  status: "connected" | "disconnected" | "qr_pending";
  linkedBotId: string | null;
  qualityRating: "GREEN" | "YELLOW";
  dailyLimit: string;
  messagesSent: number;
}

export interface WhatsAppTemplate {
  id: string;
  userId: string;
  name: string;
  category: "MARKETING" | "UTILITY" | "AUTHENTICATION";
  language: string;
  headerText: string;
  bodyText: string;
  footerText: string;
  buttonText: string;
  buttonUrl: string;
  status: "APPROVED" | "PENDING";
}

export interface WhatsAppCampaign {
  id: string;
  userId: string;
  name: string;
  channelId: string;
  templateId: string | null;
  customMessage: string;
  recipients: string[];
  recipientsCount: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  clickedCount: number;
  failedCount: number;
  ratePerMinute: number;
  trackingUrl: string;
  status: "completed" | "running" | "scheduled";
  scheduledAt: string | null;
  isLiveDelivery?: boolean;
  createdAt: string;
}

export interface InboxMessage {
  id: string;
  sender: "contact" | "bot" | "agent";
  text: string;
  timestamp: string;
  providerMeta?: string;
}

export interface InboxConversation {
  id: string;
  userId: string;
  platform: PlatformChannel;
  channelName: string;
  channelAccountId?: string; // WhatsAppChannel.id or SocialAccount.id
  externalPeerId?: string; // Real WA JID, Meta PSID, or Telegram chat_id
  contactName: string;
  contactHandle: string;
  botAutoReply: boolean;
  linkedBotId: string | null;
  unreadCount: number;
  tags: string[];
  lastMessageAt: string;
  messages: InboxMessage[];
}

export interface SensorLog {
  id: string;
  commenterName: string;
  commentText: string;
  publicReplySent: string;
  privateDmSent: string;
  leadSaved: boolean;
  isLiveGraphAction?: boolean;
  timestamp: string;
}

export interface CommentSensor {
  id: string;
  userId: string;
  name: string;
  platform: "facebook" | "instagram";
  pageName: string;
  targetAccountId?: string; // SocialAccount.id for real Graph API comment polling/webhooks
  postTarget: "all_posts" | "specific_post";
  postTitle: string;
  specificPostId?: string;
  keywords: string[];
  matchAllComments: boolean;
  publicReplies: string[];
  privateDmReply: string;
  autoSaveLead: boolean;
  active: boolean;
  triggeredCount: number;
  leadsCaptured: number;
  processedCommentIds?: string[];
  recentLogs: SensorLog[];
}

export interface SocialAccount {
  id: string;
  userId: string;
  platform: PlatformChannel;
  mode?: "sandbox" | "live_meta" | "live_telegram";
  externalId?: string; // FB Page ID, IG Business User ID, or Telegram Bot ID
  parentPageId?: string; // Linked FB Page ID for IG Business private replies
  accessToken?: string; // Real Page Access Token or Telegram Bot Token
  lastUpdateOffset?: number; // Telegram getUpdates offset
  name: string;
  handle: string;
  followersCount: number;
  linkedBotId: string | null;
  connected: boolean;
  engagement7d: string;
}

export interface ScheduledPost {
  id: string;
  userId: string;
  platforms: ("facebook" | "instagram" | "telegram")[];
  accountNames: string[];
  targetAccountIds?: string[];
  content: string;
  hashtags: string;
  mediaType: "none" | "image" | "video";
  mediaLabel?: string;
  imageUrl?: string; // Public image URL required by IG Graph API or FB photo post
  externalPostIds?: string[];
  status: "published" | "scheduled" | "draft";
  scheduledFor: string;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface CapturedLead {
  id: string;
  userId: string;
  name: string;
  phoneOrHandle: string;
  source: string;
  platform: PlatformChannel;
  notes: string;
  createdAt: string;
}

export interface CmsFeatureCard {
  id: string;
  iconKey: "bot" | "whatsapp" | "radar" | "inbox" | "sparkles";
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}

export interface CmsAcademyCourse {
  id: string;
  titleAr: string;
  titleEn: string;
  duration: string;
  badgeAr: string;
  badgeEn: string;
  videoUrl: string;
}

export interface CmsFaqItem {
  id: string;
  qAr: string;
  qEn: string;
  aAr: string;
  aEn: string;
}

export interface PlatformSettings {
  brandNameAr: string;
  brandNameEn: string;
  taglineAr: string;
  taglineEn: string;
  heroTitleAr: string;
  heroTitleEn: string;
  heroSubtitleAr: string;
  heroSubtitleEn: string;
  footerTextAr: string;
  footerTextEn: string;
  salesWhatsapp: string;
  supportWhatsapp: string;
  contactPhone: string;
  contactEmail: string;
  youtubeUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  telegramUrl: string;
  sectionsVisibility: {
    features: boolean;
    academy: boolean;
    pricing: boolean;
    faq: boolean;
  };
  enabledModules: {
    bots: boolean;
    whatsapp: boolean;
    social: boolean;
    inbox: boolean;
  };
  featureCards: CmsFeatureCard[];
  academyCourses: CmsAcademyCourse[];
  faqItems: CmsFaqItem[];
  metaAppId?: string;
  metaAppSecret?: string;
  metaWebhookVerifyToken?: string;
  publicBaseUrl?: string;
  currencyRates: Record<CurrencyCode, number>;
  plans: Record<PlanTier, PlanPricing>;
}

export interface DatabaseSchema {
  settings: PlatformSettings;
  users: User[];
  sessions: Record<string, string>;
  coupons: Coupon[];
  bots: Bot[];
  whatsappChannels: WhatsAppChannel[];
  whatsappTemplates: WhatsAppTemplate[];
  whatsappCampaigns: WhatsAppCampaign[];
  conversations: InboxConversation[];
  sensors: CommentSensor[];
  socialAccounts: SocialAccount[];
  posts: ScheduledPost[];
  leads: CapturedLead[];
}
