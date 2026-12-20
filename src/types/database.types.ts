/**
 * Hand-written types matching `supabase/migrations/0001_init.sql`.
 * Regenerate from real DB later with:
 *   npx supabase gen types typescript --project-id <id> > src/types/database.types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Hours = Partial<
  Record<
    "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun",
    { open: string; close: string } | null
  >
>;

export type Socials = {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  /**
   * Link "Pedir avaliações" do Perfil da Empresa no Google (ex.:
   * `https://g.page/r/…/review`). Vazio = o que a Places API encontrar.
   */
  google_review?: string;
};

export type SeoMeta = {
  title?: string;
  description?: string;
  og_image?: string;
};

export type UnitRow = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  banner_url: string | null;
  hero_video_url: string | null;
  /**
   * O que abre a página da unidade: o vídeo ou a foto. `null` = automático
   * (vídeo se houver). Opcional no tipo porque a coluna só existe depois da
   * migração 0016.
   */
  hero_media?: "video" | "image" | null;
  /** Fotos da secção "Trabalhos" (migração 0016). */
  gallery?: string[] | null;
  address: string | null;
  maps_url: string | null;
  whatsapp: string | null;
  phone: string | null;
  buk_url: string | null;
  hours: Hours | null;
  socials: Socials | null;
  seo: SeoMeta | null;
  active: boolean;
  /**
   * Se esta unidade participa no cartão fidelidade. Independente de `active`:
   * a unidade pode estar no site sem estar no programa de pontos.
   */
  loyalty_active: boolean;
  created_at: string;
};

export type BarberRow = {
  id: string;
  unit_id: string;
  slug: string;
  name: string;
  photo_url: string | null;
  speciality: string | null;
  description: string | null;
  socials: Socials | null;
  buk_url: string | null;
  display_order: number;
  active: boolean;
  auth_user_id: string | null;
};

export type ProductCategoryRow = {
  id: string;
  unit_id: string;
  name: string;
  slug: string;
  display_order: number;
};

export type ProductRow = {
  id: string;
  unit_id: string;
  category_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  price_cents: number;
  compare_at_price_cents: number | null;
  stock: number;
  out_of_stock: boolean;
  featured: boolean;
  image_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  active: boolean;
};

export type ProfileRole = "super_admin" | "manager" | "barbeiro";

export type ProfileRow = {
  id: string;
  role: ProfileRole;
  unit_id: string | null;
  push_token: string | null;
  push_platform: "ios" | "android" | null;
  created_at: string;
};

export type ClientRow = {
  id: string;
  unit_id: string;
  name: string;
  /** Opcional desde 0007: quem se regista pelo Google dá email, não telefone. */
  phone: string | null;
  email: string | null;
  qr_token: string;
  public_slug: string;
  notes: string | null;
  /** Conta do cliente, criada ao entrar com o Google. */
  auth_user_id: string | null;
  claimed_at: string | null;
  /**
   * @ que o cliente indicou ao reclamar o bónus de Instagram, sem o `@`.
   * Serve para o dono poder conferir quem seguiu de facto.
   */
  instagram_handle: string | null;
  /** Quem autenticou a conta: `google` ou `email`. Null nos cadastros do staff. */
  auth_provider: string | null;
  /** Foto de perfil, quando o provider a devolve (só o Google, na prática). */
  avatar_url: string | null;
  /** Se o cliente já disse como quer ser tratado. Enquanto false, o cartão pergunta. */
  name_confirmed: boolean;
  /** Club (0019): excluído do ranking pelo admin, com motivo. Opcional até a migração correr. */
  club_excluded_at?: string | null;
  club_excluded_reason?: string | null;
  created_at: string;
};

/** Of Brothers Club (0019): o 1.º lugar de uma unidade num mês fechado. */
export type ClubCrownRow = {
  id: string;
  unit_id: string;
  /** Primeiro dia do mês, "2026-11-01". */
  month: string;
  client_id: string;
  visits: number;
  /** Pontos com que ganhou (0021). `null` nas coroas ganhas por visitas. */
  points: number | null;
  awarded_at: string;
  revoked_at: string | null;
  revoked_reason: string | null;
};

/** Meses já fechados por unidade, com ou sem vencedor (0019). */
export type ClubMonthRow = {
  unit_id: string;
  month: string;
  settled_at: string;
};

/** Linha de `club_month_points_board` (ou da antiga `club_month_board`): só o servidor a vê inteira. */
export type ClubBoardRow = {
  client_id: string;
  name: string;
  avatar_url: string | null;
  /** Pontos ganhos no mês (serviços, bónus e acertos; as trocas não descontam). */
  points: number;
  /** Dias com serviço no mês. */
  visits: number;
  reached_at: string;
  visits_year: number;
  opted_in: boolean;
  excluded: boolean;
};

export type LoyaltyServiceRow = {
  id: string;
  unit_id: string;
  name: string;
  points_value: number;
  display_order: number;
  active: boolean;
  created_at: string;
};

/**
 * Tipo de recompensa:
 *  service → um serviço do menu (corte, sobrancelha, depilação de nariz)
 *  amount  → desconto de valor fixo, em cêntimos
 *  percent → desconto percentual
 *  gift    → brinde da marca (boné, t-shirt)
 */
export type LoyaltyRewardKind = "service" | "amount" | "percent" | "gift";

export type LoyaltyRewardRow = {
  id: string;
  unit_id: string;
  name: string;
  description: string | null;
  points_cost: number;
  kind: LoyaltyRewardKind;
  /** Só para kind = "amount". Cêntimos: 1000 = 10 €. */
  value_cents: number | null;
  /** Só para kind = "percent". 10 = 10 %. */
  percent: number | null;
  active: boolean;
  created_at: string;
};

export type LoyaltyTxType = "earn" | "redeem" | "adjust" | "bonus";

/** Bónus atribuíveis uma única vez por cliente. */
export type LoyaltyBonusKind = "signup" | "instagram";

/** Pontos de bónus por unidade — editável em /admin/fidelidade/bonus (0008). */
export type LoyaltyBonusRow = {
  id: string;
  unit_id: string;
  kind: LoyaltyBonusKind;
  points: number;
  active: boolean;
  created_at: string;
};

export type LoyaltyTransactionRow = {
  id: string;
  client_id: string;
  unit_id: string;
  barber_id: string | null;
  actor_user_id: string | null;
  type: LoyaltyTxType;
  points: number;
  service_id: string | null;
  reward_id: string | null;
  bonus_kind: LoyaltyBonusKind | null;
  note: string | null;
  created_at: string;
};

export type LoyaltyCouponStatus = "active" | "used" | "expired";

export type LoyaltyCouponRow = {
  id: string;
  /** Legível em voz alta ao balcão: OB-XXXX-XXXX, sem caracteres ambíguos. */
  code: string;
  client_id: string;
  unit_id: string;
  reward_id: string | null;
  transaction_id: string | null;
  /** Cópia do que a recompensa valia ao resgatar — editá-la depois não muda o cupom. */
  reward_label: string;
  reward_kind: LoyaltyRewardKind;
  value_cents: number | null;
  percent: number | null;
  points_spent: number;
  status: LoyaltyCouponStatus;
  expires_at: string | null;
  used_at: string | null;
  used_by_user_id: string | null;
  created_at: string;
};

export type ClientUnitBalanceRow = {
  client_id: string;
  unit_id: string;
  balance: number;
};

export type EventType =
  | "page_view"
  | "booking_click"
  | "product_view"
  | "barber_view"
  | "whatsapp_checkout"
  | "add_to_cart"
  /** Clique no botão fixo que leva ao programa de pontos. */
  | "loyalty_click"
  /** Toque num número de telefone de uma unidade (0015). */
  | "phone_click"
  /** Toque no link de WhatsApp de uma unidade, fora do carrinho (0015). */
  | "whatsapp_click";

export type EventRow = {
  id: number;
  unit_id: string | null;
  type: EventType;
  ref_id: string | null;
  meta: Json | null;
  created_at: string;
};

type Insert<R> = Partial<R> & { [key: string]: unknown };

export interface Database {
  public: {
    Tables: {
      units: { Row: UnitRow; Insert: Insert<UnitRow>; Update: Partial<UnitRow>; Relationships: [] };
      barbers: { Row: BarberRow; Insert: Insert<BarberRow>; Update: Partial<BarberRow>; Relationships: [] };
      product_categories: { Row: ProductCategoryRow; Insert: Insert<ProductCategoryRow>; Update: Partial<ProductCategoryRow>; Relationships: [] };
      products: { Row: ProductRow; Insert: Insert<ProductRow>; Update: Partial<ProductRow>; Relationships: [] };
      profiles: { Row: ProfileRow; Insert: Insert<ProfileRow>; Update: Partial<ProfileRow>; Relationships: [] };
      events: { Row: EventRow; Insert: Insert<EventRow>; Update: Partial<EventRow>; Relationships: [] };
      clients: { Row: ClientRow; Insert: Insert<ClientRow>; Update: Partial<ClientRow>; Relationships: [] };
      loyalty_services: { Row: LoyaltyServiceRow; Insert: Insert<LoyaltyServiceRow>; Update: Partial<LoyaltyServiceRow>; Relationships: [] };
      loyalty_rewards: { Row: LoyaltyRewardRow; Insert: Insert<LoyaltyRewardRow>; Update: Partial<LoyaltyRewardRow>; Relationships: [] };
      loyalty_transactions: { Row: LoyaltyTransactionRow; Insert: Insert<LoyaltyTransactionRow>; Update: Partial<LoyaltyTransactionRow>; Relationships: [] };
      loyalty_coupons: { Row: LoyaltyCouponRow; Insert: Insert<LoyaltyCouponRow>; Update: Partial<LoyaltyCouponRow>; Relationships: [] };
      loyalty_bonuses: { Row: LoyaltyBonusRow; Insert: Insert<LoyaltyBonusRow>; Update: Partial<LoyaltyBonusRow>; Relationships: [] };
      club_crowns: { Row: ClubCrownRow; Insert: Insert<ClubCrownRow>; Update: Partial<ClubCrownRow>; Relationships: [] };
      club_months: { Row: ClubMonthRow; Insert: Insert<ClubMonthRow>; Update: Partial<ClubMonthRow>; Relationships: [] };
    };
    Views: {
      client_unit_balances: { Row: ClientUnitBalanceRow; Relationships: [] };
    };
    Functions: {
      loyalty_earn: {
        Args: { p_client_id: string; p_unit_id: string; p_service_id: string };
        Returns: LoyaltyTransactionRow;
      };
      loyalty_redeem: {
        Args: { p_client_id: string; p_unit_id: string; p_reward_id: string };
        Returns: LoyaltyTransactionRow;
      };
      loyalty_adjust: {
        Args: { p_client_id: string; p_unit_id: string; p_points: number; p_note: string };
        Returns: LoyaltyTransactionRow;
      };
      save_push_token: {
        Args: { p_token: string; p_platform: string | null };
        Returns: undefined;
      };
      loyalty_create_card: {
        Args: { p_unit_id: string; p_name: string | null };
        Returns: ClientRow;
      };
      loyalty_self_redeem: {
        Args: { p_reward_id: string; p_unit_id: string };
        Returns: LoyaltyCouponRow;
      };
      loyalty_grant_bonus: {
        /** `p_handle` é obrigatório no Instagram desde a 0011. */
        Args: { p_kind: string; p_unit_id: string; p_handle?: string | null };
        Returns: LoyaltyTransactionRow;
      };
      loyalty_consume_coupon: {
        Args: { p_code: string };
        Returns: LoyaltyCouponRow;
      };
      /** Telefone do próprio cliente (0014). `null` limpa o número. */
      loyalty_set_phone: {
        Args: { p_phone: string | null };
        Returns: ClientRow;
      };
      loyalty_set_display_name: {
        Args: { p_name: string };
        Returns: ClientRow;
      };
      current_client_id: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      /** Só service_role (0019). */
      club_month_board: {
        Args: { p_unit: string; p_month: string };
        Returns: ClubBoardRow[];
      };
      /** Só service_role (0021): o quadro do mês por pontos. */
      club_month_points_board: {
        Args: { p_unit: string; p_month: string };
        Returns: ClubBoardRow[];
      };
      /** Só service_role (0020). */
      club_unit_participants: {
        Args: { p_unit: string };
        Returns: { client_id: string; name: string; avatar_url: string | null; visits_year: number }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type CartItem = {
  product_id: string;
  unit_slug: string;
  name: string;
  slug: string;
  price_cents: number;
  image_url: string | null;
  quantity: number;
};
