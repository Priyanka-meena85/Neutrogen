import { NextResponse } from 'next/server';

const DUTY_PROFILES = {
  USA: {
    country: 'United States (Newark / LA)',
    port: 'Port Newark / JFK Air',
    seaTransitDays: '22–28 Days',
    airTransitDays: '3–5 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 8.5,
    spiceDutyPct: 0,
    note: 'Most dried medicinal botanicals (HS 1211.90) & organic spices qualify for 0% MFN duty into USA; dehydrated vegetables average ~8.5%.',
  },
  EU: {
    country: 'European Union (Rotterdam / Hamburg)',
    port: 'Rotterdam / Frankfurt Air',
    seaTransitDays: '18–24 Days',
    airTransitDays: '2–4 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 12.8,
    spiceDutyPct: 0,
    note: 'Requires EU TRACES Transaction Certificate (TC) & EtO-Free declaration. HS 1211.90 botanicals enter at 0% duty.',
  },
  UK: {
    country: 'United Kingdom (Felixstowe / Heathrow)',
    port: 'Felixstowe / LHR Air',
    seaTransitDays: '20–25 Days',
    airTransitDays: '2–4 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 8.0,
    spiceDutyPct: 0,
    note: 'Developing Countries Trading Scheme (DCTS) offers preferential reduced/0% tariffs on eligible Indian botanicals.',
  },
  UAE: {
    country: 'UAE / GCC (Jebel Ali)',
    port: 'Jebel Ali / DXB Air',
    seaTransitDays: '4–7 Days',
    airTransitDays: '1–2 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 0,
    spiceDutyPct: 0,
    note: 'Under India-UAE CEPA, eligible certified agro & botanical exports enjoy 0%–5% preferential duty access with fast 5-day sea transit.',
  },
  India: {
    country: 'India Domestic (Pan-India)',
    port: 'Ex-Nashik Plant',
    seaTransitDays: '3–5 Days Road',
    airTransitDays: '1–2 Days Air',
    botanicalDutyPct: 0,
    vegetableDutyPct: 0,
    spiceDutyPct: 0,
    note: 'Standard 5% domestic GST applies; zero import customs duty.',
  },
};

export async function GET() {
  return NextResponse.json({ profiles: DUTY_PROFILES });
}
