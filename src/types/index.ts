export type Role = 'admin' | 'viewer';

export interface Profile {
  id: string;
  nome: string;
  role: Role;
  criado_em: string;
}

export interface MetaAdAccount {
  id: string;
  user_id: string;
  account_id: string;
  account_name: string;
  access_token: string;
  token_expires_at?: string;
  ativo: boolean;
  criado_em: string;
}

export interface Campaign {
  id: string;
  ad_account_id: string;
  meta_campaign_id: string;
  nome: string;
  status: string;
  objetivo: string;
  ativo: boolean;
  criado_em: string;
  metrics?: CampaignMetrics; // Ultima métrica associada
}

export type EscalaStatus = 'escalavel' | 'otimizar' | 'nao_escalar';

export interface CampaignMetrics {
  id: string;
  campaign_id: string;
  data: string;
  impressoes: number;
  alcance: number;
  frequencia: number;
  cliques_link: number;
  ctr: number;
  cpc: number;
  cpm: number;
  valor_gasto: number;
  landing_page_views: number;
  checkouts_iniciados: number;
  compras: number;
  valor_conversao: number;
  roas: number;
  cpa: number;
  connect_rate: number;
  conversao_lp: number;
  conversao_checkout: number;
  conversao_global: number;
  escala_status: EscalaStatus;
  criado_em: string;
}

export interface Recommendation {
  texto: string;
  prioridade: 'alta' | 'media' | 'baixa';
}

// --- Análise Profunda (quebras da Meta) -----------------------------------

export type BreakdownStatus = 'escalar' | 'otimizar' | 'pausar';

export interface BreakdownRow {
  label: string;
  id?: string; // id do conjunto (só em byAdset) — usado para ações via API
  spend: number;
  impressoes: number;
  compras: number;
  faturamento: number;
  roas: number;
  cpa: number;
  lp_views: number;
  checkouts: number;
  cliques_link: number;
  alcance: number;
  frequencia: number;
  cpm: number;
  ctr: number;
  cpc: number;
  status: BreakdownStatus;
}

export interface CampaignAnalysis {
  byAdset: BreakdownRow[];
  byPlacement: BreakdownRow[];
  byAge: BreakdownRow[];
}

// --- Visão por conjunto (painel sempre visível, sem Análise Profunda) -----

export interface AdsetOverviewRow {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  daily_budget?: string;
  spend: number;
  impressoes: number;
  compras: number;
  roas: number;
  cpa: number;
  saude: BreakdownStatus;
  alcance: number;
  frequencia: number;
  cliques_link: number;
  ctr: number;
  cpc: number;
  cpm: number;
  landing_page_views: number;
  checkouts_iniciados: number;
  valor_conversao: number;
}

// --- Visão por anúncio (galeria de Criativos filtrável por conjunto) ------

export interface AdOverviewRow {
  id: string;
  name: string;
  status: string;
  effective_status: string;
  adsetId: string;
  adsetName: string;
  title: string;
  body: string;
  imageUrl?: string;
  videoUrl?: string;
  creativeId?: string;
  impressoes: number;
  alcance: number;
  frequencia: number;
  cliques_link: number;
  cpm: number;
  landing_page_views: number;
  valor_conversao: number;
  spend: number;
  ctr: number;
  cpc: number;
  compras: number;
  checkouts_iniciados: number;
  roas: number;
  cpa: number;
  /** Reproduções via ThruPlay (15s ou completo) — usado no Hook Rate. 0 em anúncio de imagem estática. */
  video_hook_plays: number;
  /** Reproduções de 75% do vídeo — usado no Hold Rate. 0 em anúncio de imagem estática. */
  video_hold_plays: number;
}

export interface DeepLeak {
  tipo: string;
  descricao: string;
}

export interface DeepDiagnostic {
  resumo: string;
  vazamentos: DeepLeak[];
  acoes: Array<{ texto: string; prioridade: 'alta' | 'media' | 'baixa'; impacto?: string }>;
}

export interface AIDiagnostic {
  id: string;
  campaign_id: string;
  metrics_id: string;
  data: string;
  gargalo: string;
  diagnostico: string;
  recomendacoes: Recommendation[];
  prioridade: string;
  criado_em: string;
}

export interface ScaleSimulation {
  id: string;
  campaign_id?: string;
  user_id: string;
  orcamento: number;
  ctr_sim: number;
  connect_rate_sim: number;
  conversao_lp_sim: number;
  conversao_checkout_sim: number;
  ticket_medio: number;
  margem_produto: number;
  cliques_est: number;
  visitas_lp_est: number;
  checkouts_est: number;
  vendas_est: number;
  faturamento_est: number;
  cpa_est: number;
  roas_est: number;
  lucro_est: number;
  margem_lucro_est: number;
  criado_em: string;
}
