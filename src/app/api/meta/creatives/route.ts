import { NextResponse } from 'next/server';
import { fetchAdsOverview, hasMetaCredentials } from '@/lib/meta-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Busca os anúncios de uma campanha no Meta Ads, com criativo (imagem + copy)
 * e métricas do período (gasto, CTR, CPC, checkouts/compras, ROAS).
 * GET /api/meta/creatives?campaignId=<campaign_id>[&range=last_30d]
 * ou período personalizado: &since=YYYY-MM-DD&until=YYYY-MM-DD
 *
 * Retorna: { success, ads: AdOverviewRow[], accountId }
 */
export async function GET(req: Request) {
  if (!hasMetaCredentials()) {
    return NextResponse.json(
      { success: false, error: 'Credenciais Meta ausentes no .env.local.' },
      { status: 400 }
    );
  }

  const { searchParams } = new URL(req.url);
  const campaignId = searchParams.get('campaignId');
  const range = searchParams.get('range') || 'last_30d';
  const since = searchParams.get('since');
  const until = searchParams.get('until');

  if (!campaignId) {
    return NextResponse.json(
      { success: false, error: 'Parâmetro campaignId é obrigatório.' },
      { status: 400 }
    );
  }

  try {
    const date = since && until ? { since, until } : { preset: range };
    const ads = await fetchAdsOverview(campaignId, date);
    const accountId = (process.env.META_AD_ACCOUNT_ID || '').replace(/^act_/, '');
    return NextResponse.json({ success: true, ads, accountId });
  } catch (error: any) {
    console.error('Falha ao buscar criativos:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Erro desconhecido.' },
      { status: 502 }
    );
  }
}
