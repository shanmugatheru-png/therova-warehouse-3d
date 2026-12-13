// ============================================================================
// GERMAN 3PL / AI LOGISTICS FINANCIAL & FULL-LEASING ENGINE (EUR)
// All MHE, Racking, VAS & AutoStore calculated as Monthly Commercial Leases.
// ============================================================================
const EUR = (n) => (n < 0 ? '-€' : '€') + Math.abs(Math.round(n)).toLocaleString('en-US');

export function updateFinancialDashboard(p) {
  const { area, dims, officeArea, pallets, autoStoreBins, autoStoreOn, packers, pickers, forklifts } = p;
  const sc = area / 1500;
  const EMP = 1.21; // +21% German Lohnnebenkosten

  // 1. CLIENT ECONOMICS & CAPACITY
  const revClientMo = autoStoreOn ? 5400 : 4700;
  const varClientMo = autoStoreOn ? 1150 : 1450;
  const marginClientMo = revClientMo - varClientMo;
  const maxClients = Math.max(12, Math.round((pallets + autoStoreBins * 0.18) / 46));
  const ordHr = Math.round(packers * 40 + pickers * 24 + (autoStoreOn ? 150 * Math.sqrt(sc) : 0));

  // 2. WORKFORCE SCALING (Gross EUR * 1.21 Employer Cost)
  const mh3 = Math.max(4, forklifts + 2), pk3 = pickers, pa3 = packers;
  const vas3 = Math.max(2, Math.round(2 * Math.sqrt(sc)));
  const ld3 = Math.max(1, Math.round(sc * 0.65));
  const ai3 = Math.max(1, Math.round((autoStoreOn ? 1.5 : 1) + sc * 0.25));
  const sl3 = Math.max(1, Math.round(1 + sc * 0.35));

  // Ingolstadt, Germany Payroll Standards (Werkstudent +10.5% vs Full-Time +21% Lohnnebenkosten)
  const roles = [
    { n: 'Mitarbeiter: Forklift / LKW (€2,900/mo)', c: '#f97316', y1: Math.max(2, Math.round(mh3 * .55)), y2: Math.max(3, Math.round(mh3 * .8)), y3: mh3, g: 34800, m: 1.21 },
    { n: 'Werkstudenten: Pickers (€15/hr, 20h/wk)', c: '#3b82f6', y1: Math.max(2, Math.round(pk3 * .55)), y2: Math.max(2, Math.round(pk3 * .8)), y3: pk3, g: 15600, m: 1.105 },
    { n: 'Mitarbeiter: Packers / FBA (€2,650/mo)', c: '#22c55e', y1: Math.max(2, Math.round(pa3 * .55)), y2: Math.max(3, Math.round(pa3 * .8)), y3: pa3, g: 31800, m: 1.21 },
    { n: 'Mitarbeiter: VAS & C2C (€2,700/mo)', c: '#a855f7', y1: Math.max(1, Math.round(vas3 * .6)), y2: Math.max(2, Math.round(vas3 * .8)), y3: vas3, g: 32400, m: 1.21 },
    { n: 'Supervisors / Schichtleiter (€4,500/mo)', c: '#eab308', y1: 1, y2: Math.max(1, Math.round(ld3 * .8)), y3: ld3, g: 54000, m: 1.21 },
    { n: 'AI / WMS Automation Eng. (€5,500/mo)', c: '#06b6d4', y1: 1, y2: Math.max(1, Math.round(ai3 * .8)), y3: ai3, g: 66000, m: 1.21 },
    { n: 'B2B Sales & Admin (€4,000/mo)', c: '#ec4899', y1: 1, y2: Math.max(1, Math.round(sl3 * .8)), y3: sl3, g: 48000, m: 1.21 }
  ];
  const staff = [0, 1, 2].map(i => roles.reduce((s, r) => s + [r.y1, r.y2, r.y3][i], 0));
  const payYr = [0, 1, 2].map(i => roles.reduce((s, r) => s + [r.y1, r.y2, r.y3][i] * r.g * r.m, 0));

  // 3. MONTHLY EQUIPMENT LEASING (48–60 Mo German Commercial Lease)
  const valRacksEquip = pallets * 82 + packers * 2800 + 26000; // Racks, pack stations, baler, wrapper, hand jacks
  const valAutoStore = autoStoreOn ? (185000 + autoStoreBins * 65) : 0;

  const leaseForkliftsMo = forklifts * 620;              // Full-service electric forklift lease incl. UVV/service
  const leaseRacksMo = valRacksEquip * 0.022;            // 48-mo lease (~2.2%/mo)
  const leaseAutoStoreMo = valAutoStore * 0.0195;        // 60-mo automation lease (~1.95%/mo)
  const totalLeaseMo = leaseForkliftsMo + leaseRacksMo + leaseAutoStoreMo;

  // 4. CORE FACILITY, LEASES & HIDDEN GERMAN BILLS (MONTHLY)
  const coreBills = [
    { n: 'Warehouse Cold Rent (Kaltmiete)', b: `€8.00/m² × ${area.toLocaleString()}m²`, m: area * 8.0 },
    { n: 'Utilities & Heating (Nebenkosten)', b: `€1.85/m² (Power, Gas, Water)`, m: area * 1.85 },
    { n: 'LEASE: Forklifts (Full-Service)', b: `${forklifts} trucks × €620/mo`, m: leaseForkliftsMo },
    { n: 'LEASE: Racks, Pack, Baler & VAS', b: `48-mo lease on ${EUR(valRacksEquip)}`, m: leaseRacksMo },
    { n: 'LEASE: Swisslog / AutoStore Cube', b: autoStoreOn ? `60-mo lease on ${EUR(valAutoStore)}` : 'Disabled (OFF)', m: leaseAutoStoreMo },
    { n: 'AI / WMS / ERP Cloud & Fiber', b: 'WMS + Amazon/Shopify + Dual Fiber', m: 1650 + (autoStoreOn ? 1400 : 350) * Math.sqrt(sc) }
  ];
  const hiddenBills = [
    { n: 'BG Verkehr (Worker Accident Ins.)', w: 'Mandatory German trade association', m: staff[0] * 75 },
    { n: 'Betriebshaftpflicht & Lagerversicherung', w: 'Liability & stored client goods cover', m: 550 + area * 0.22 },
    { n: 'Steuerberater & Payroll Accounting', w: 'Monthly VAT (UStVA) & payroll', m: 650 + staff[0] * 28 },
    { n: 'UVV Inspections (Racks, Docks)', w: 'Annual DGUV/DIN EN 15635 legal check', m: 240 + 90 * Math.sqrt(sc) },
    { n: 'Brandschutz / Sprinkler / Fire Safety', w: 'Mandatory fire protection & servicing', m: 280 + area * 0.12 },
    { n: 'LUCID / VerpackG & Müll Disposal', w: 'German packaging law + baler pickup', m: 220 + area * 0.08 },
    { n: 'IHK, GEZ, Data Privacy (DSGVO)', w: 'Chamber fees & legal compliance', m: 190 + 40 * Math.sqrt(sc) }
  ];
  const coreMo = coreBills.reduce((s, x) => s + x.m, 0);
  const hidMo = hiddenBills.reduce((s, x) => s + x.m, 0);
  const fixedY1Mo = coreMo + hidMo + payYr[0] / 12;

  // 5. LOW UPFRONT STARTUP CASH (LEASE MODEL)
  const officeITSetup = officeArea * 350 + 22000;                     // Office fit-out, WMS setup, PCs
  const leaseDeposit = (valRacksEquip + valAutoStore) * 0.08;         // ~8% lease security downpayment
  const kautionAndRunway = (area * 8.0 * 3) + (fixedY1Mo * 2.5);      // 3-mo Rent Kaution + 2.5-mo Runway
  const totalCashNeeded = officeITSetup + leaseDeposit + kautionAndRunway;
  const beClients = Math.ceil(fixedY1Mo / marginClientMo);

  // 6. BASIC vs. TARGET vs. EXTREME INCOME SCENARIOS
  const scenarios = [
    { n: 'Basic (Year 1 Ramp / 45%)', c: Math.max(beClients, Math.round(maxClients * 0.45)), pay: payYr[0] },
    { n: 'Target (Year 2 Growth / 75%)', c: Math.round(maxClients * 0.75), pay: payYr[1] },
    { n: 'Extreme (Year 3 Full / 95% + VAS)', c: Math.round(maxClients * 0.95), pay: payYr[2], boost: 1.15 }
  ];
  const yrRev = [], yrOpex = [], yrEbitda = [];
  const scenRows = scenarios.map(s => {
    const mRev = s.c * revClientMo * (s.boost || 1);
    const aRev = mRev * 12;
    const aOpex = (coreMo + hidMo) * 12 + s.pay + (s.c * varClientMo * 12);
    const aNet = aRev - aOpex;
    yrRev.push(aRev); yrOpex.push(aOpex); yrEbitda.push(aNet);
    return `<tr><td><b>${s.n}</b></td><td>${s.c}</td><td>${EUR(mRev)}</td><td>${EUR(aRev)}</td><td class="${aNet >= 0 ? 'pos' : 'neg'}">${EUR(aNet)}</td></tr>`;
  }).join('');

  // 7. SVG 36-MONTH CHART
  const maxVal = Math.max(...yrRev, ...yrOpex, 100000);
  const hBar = (v) => Math.max(4, Math.round((Math.max(0, v) / maxVal) * 110));
  const chartSVG = `
    <svg viewBox="0 0 460 155" style="width:100%;height:auto;display:block">
      ${[0, 1, 2].map(i => {
        const gx = 35 + i * 145;
        const rH = hBar(yrRev[i]), oH = hBar(yrOpex[i]), eH = hBar(yrEbitda[i]);
        return `
          <rect x="${gx}" y="${125 - rH}" width="26" height="${rH}" fill="#3b82f6" rx="3"/>
          <rect x="${gx + 30}" y="${125 - oH}" width="26" height="${oH}" fill="#f59e0b" rx="3"/>
          <rect x="${gx + 60}" y="${125 - eH}" width="26" height="${eH}" fill="${yrEbitda[i] >= 0 ? '#10b981' : '#ef4444'}" rx="3"/>
          <text x="${gx + 43}" y="143" fill="#94a3b8" font-size="11" text-anchor="middle" font-weight="bold">Year ${i + 1}</text>
          <text x="${gx + 13}" y="${120 - rH}" fill="#93c5fd" font-size="8" text-anchor="middle">${Math.round(yrRev[i]/1000)}k</text>
          <text x="${gx + 73}" y="${120 - eH}" fill="#6ee7b7" font-size="8" text-anchor="middle">${Math.round(yrEbitda[i]/1000)}k</text>`;
      }).join('')}
      <line x1="15" y1="125" x2="445" y2="125" stroke="rgba(255,255,255,0.2)"/>
    </svg>
    <div style="display:flex;gap:14px;justify-content:center;font-size:10px;color:#94a3b8;margin-top:4px">
      <span><b style="color:#3b82f6">■</b> Revenue</span>
      <span><b style="color:#f59e0b">■</b> Total OPEX (incl. Leases)</span>
      <span><b style="color:#10b981">■</b> Net EBITDA</span>
    </div>`;

  const leads = [
    { s: 'Amazon FBA / FBM Sellers (DE/EU)', sv: 'FNSKU labeling, polybagging, pallet prep', pl: '25–60', od: '1,500–4,000', inv: '€4,500 – €9,500' },
    { s: 'D2C E-Commerce (Shopify/Woo)', sv: 'AutoStore pick/pack, branded inserts, returns', pl: '15–40', od: '1,200–3,500', inv: '€3,800 – €8,200' },
    { s: 'B2B Automotive & Industrial (Ingolstadt)', sv: 'Bulk pallet storage, LKW cross-docking, QC', pl: '60–180', od: '200–600', inv: '€4,200 – €11,000' },
    { s: 'Consumer Brands & Promo Agencies', sv: 'VAS stickering, display kitting, ad samples', pl: '20–50', od: '800–2,500', inv: '€3,500 – €7,500' },
    { s: 'C2C Movers & Cross-Border Importers', sv: 'Crating, container devanning, EU labeling', pl: '30–100', od: '500–2,000', inv: '€4,000 – €10,500' }
  ];

  // 8. RENDER TO DOM
  document.getElementById('live-ord').textContent = ordHr.toLocaleString();
  document.getElementById('kpi-dim').textContent = `${dims.W}×${dims.L}m`;
  document.getElementById('kpi-off').textContent = `${officeArea} m²`;
  document.getElementById('kpi-cap').textContent = autoStoreOn ? `${pallets.toLocaleString()} / ${autoStoreBins.toLocaleString()}` : `${pallets.toLocaleString()} / OFF`;
  document.getElementById('kpi-be').textContent = `${beClients} Clients`;
  document.getElementById('dash-sub').textContent = `100% LEASE MODEL • ${area.toLocaleString()} m² • Monthly Lease: ${EUR(totalLeaseMo)}/mo • Break-Even: ${beClients} Clients`;

  document.getElementById('startup-grid').innerHTML = `
    <div class="kpi"><div class="k-lbl">Monthly Equipment Lease</div><div class="k-val" style="color:#fbbf24">${EUR(totalLeaseMo)}/mo</div></div>
    <div class="kpi"><div class="k-lbl">Office, IT &amp; Lease Deposit</div><div class="k-val">${EUR(officeITSetup + leaseDeposit)}</div></div>
    <div class="kpi"><div class="k-lbl">3-Mo Kaution + Runway</div><div class="k-val">${EUR(kautionAndRunway)}</div></div>
    <div class="kpi" style="border-color:#3b82f6"><div class="k-lbl">UPFRONT CASH TO START</div><div class="k-val" style="color:#60a5fa">${EUR(totalCashNeeded)}</div></div>`;

  document.getElementById('scen-tbody').innerHTML = scenRows;
  document.getElementById('chart-svg-wrap').innerHTML = chartSVG;
  document.getElementById('hire-tbody').innerHTML = roles.map(r => `<tr><td><span class="dot" style="background:${r.c}"></span>${r.n}</td><td>${r.y1}</td><td>${r.y2}</td><td><b>${r.y3}</b></td></tr>`).join('') + `<tr style="background:rgba(255,255,255,.05)"><td><b>Total Staff</b></td><td><b>${staff[0]}</b></td><td><b>${staff[1]}</b></td><td><b>${staff[2]}</b></td></tr>`;

  document.getElementById('bills-summary').innerHTML = `<b>Monthly Lease + Facility + Hidden Bills:</b> ${EUR(coreMo + hidMo)}/mo (incl. <b>${EUR(totalLeaseMo)}/mo equipment leases</b> + ${EUR(hidMo)}/mo hidden compliance). With Year 1 Payroll (${EUR(payYr[0]/12)}/mo), total monthly burn is <b>${EUR(fixedY1Mo)}/mo</b>.`;
  document.getElementById('core-bills-tbody').innerHTML = coreBills.map(x => `<tr><td>${x.n}</td><td>${x.b}</td><td>${EUR(x.m)}</td><td>${EUR(x.m * 12)}</td></tr>`).join('');
  document.getElementById('hidden-bills-tbody').innerHTML = hiddenBills.map(x => `<tr><td><b>${x.n}</b></td><td>${x.w}</td><td>${EUR(x.m)}</td><td>${EUR(x.m * 12)}</td></tr>`).join('');

  document.getElementById('client-mix-note').innerHTML = `Under the <b>100% Lease Model</b>, you need <b>${beClients} active clients</b> to cover all rent, leases, hidden bills, and Year 1 payroll. Every extra client adds <b>+${EUR(marginClientMo)}/mo</b> profit.`;
  document.getElementById('clients-tbody').innerHTML = leads.map(l => `<tr><td><b>${l.s}</b></td><td>${l.sv}</td><td>${l.pl}</td><td>${l.od}</td><td class="pos">${l.inv}</td></tr>`).join('');
}
