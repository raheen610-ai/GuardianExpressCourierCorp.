import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

// ---------------------------------------------------------------------------
// Tier 1 Demo-Key Quota Defense (registered at module root before map loads)
// ---------------------------------------------------------------------------
let quotaBannerTriggered = false;

function triggerQuotaBanner() {
  if (quotaBannerTriggered) return;
  quotaBannerTriggered = true;
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}

if (typeof window !== 'undefined') {
  /** @type {any} */ (window).gm_authFailure = () => {
    triggerQuotaBanner();
  };

  const origConsoleError = console.error;
  console.error = (...args) => {
    origConsoleError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      triggerQuotaBanner();
    }
  };
}

// ---------------------------------------------------------------------------
// First-Party Service Territory & Regional Hub Definitions (Western Canada)
// ---------------------------------------------------------------------------
const MAP_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const CALGARY_HQ = { lat: 51.0447, lng: -114.0719 };

/**
 * Simplified regional coverage boundaries for Western Canada courier service zones.
 * These represent Guardian Express Courier Corp's own service corridors.
 */
const COVERAGE_POLYGONS = {
  alberta: [
    { lat: 56.0, lng: -120.0 },
    { lat: 56.0, lng: -110.0 },
    { lat: 49.0, lng: -110.0 },
    { lat: 49.0, lng: -114.06 },
    { lat: 50.6, lng: -115.2 },
    { lat: 52.8, lng: -118.4 },
    { lat: 54.0, lng: -120.0 },
  ],
  bc: [
    { lat: 54.2, lng: -128.6 },
    { lat: 54.2, lng: -120.0 },
    { lat: 52.8, lng: -118.4 },
    { lat: 50.6, lng: -115.2 },
    { lat: 49.0, lng: -114.06 },
    { lat: 49.0, lng: -123.35 },
    { lat: 48.35, lng: -123.5 },
    { lat: 49.9, lng: -126.9 },
    { lat: 52.0, lng: -128.2 },
  ],
  saskatchewan: [
    { lat: 54.5, lng: -110.0 },
    { lat: 54.5, lng: -101.4 },
    { lat: 49.0, lng: -101.4 },
    { lat: 49.0, lng: -110.0 },
  ],
};

const ZONE_BOUNDS = {
  all: { north: 56.2, south: 48.2, east: -101.2, west: -125.5 },
  calgary: { north: 51.34, south: 50.76, east: -113.62, west: -114.52 },
  alberta: { north: 55.6, south: 48.9, east: -109.8, west: -119.5 },
  bc: { north: 53.6, south: 48.2, east: -114.0, west: -125.6 },
  saskatchewan: { north: 54.2, south: 48.9, east: -101.2, west: -110.2 },
};

const REGIONAL_HUBS = [
  {
    id: 'calgary-hq',
    zone: 'calgary',
    name: 'Calgary Dispatch HQ',
    region: 'Calgary Metro · Alberta',
    position: CALGARY_HQ,
    isPrimary: true,
    legalSummary: 'Primary dispatch base for Calgary courts, downtown law offices, process serving, and 2-hour rush runs.',
    medicalSummary: 'Primary cold-chain staging hub for Calgary pharmacies, hospitals, and diagnostic laboratories.',
  },
  {
    id: 'edmonton',
    zone: 'alberta',
    name: 'Edmonton Corridor Hub',
    region: 'Central & Northern Alberta',
    position: { lat: 53.5461, lng: -113.4938 },
    isPrimary: false,
    legalSummary: 'Direct-drive highway corridor serving Edmonton courts, registries, and regional legal filings.',
    medicalSummary: 'Dedicated temperature-monitored inter-city transport along the QEII highway corridor.',
  },
  {
    id: 'red-deer',
    zone: 'alberta',
    name: 'Red Deer Mid-Corridor',
    region: 'Central Alberta',
    position: { lat: 52.2681, lng: -113.8112 },
    isPrimary: false,
    legalSummary: 'Scheduled and rush process serving & document delivery between Calgary and Edmonton.',
    medicalSummary: 'Same-day clinic and pharmacy cold-chain relay point along Highway 2.',
  },
  {
    id: 'lethbridge',
    zone: 'alberta',
    name: 'Lethbridge Southern Hub',
    region: 'Southern Alberta',
    position: { lat: 49.6956, lng: -112.8451 },
    isPrimary: false,
    legalSummary: 'Dedicated regional courier and court service runs across Southern Alberta.',
    medicalSummary: 'Direct clinical specimen and specialty pharmacy deliveries to Southern Alberta facilities.',
  },
  {
    id: 'vancouver',
    zone: 'bc',
    name: 'Vancouver & Lower Mainland',
    region: 'British Columbia',
    position: { lat: 49.2827, lng: -123.1207 },
    isPrimary: false,
    legalSummary: 'Priority inter-provincial direct drive for time-sensitive legal exhibits and confidential files.',
    medicalSummary: 'Dedicated chain-of-custody medical cargo and pharmaceutical transfers to coastal BC.',
  },
  {
    id: 'kelowna',
    zone: 'bc',
    name: 'Kelowna & Okanagan',
    region: 'BC Interior',
    position: { lat: 49.888, lng: -119.496 },
    isPrimary: false,
    legalSummary: 'Trans-Canada corridor runs for BC Interior law firms and regional service requests.',
    medicalSummary: 'Insulated 2°C–8°C medical deliveries serving Okanagan clinics and pharmacies.',
  },
  {
    id: 'saskatoon',
    zone: 'saskatchewan',
    name: 'Saskatoon Hub',
    region: 'Central Saskatchewan',
    position: { lat: 52.1332, lng: -106.67 },
    isPrimary: false,
    legalSummary: 'Direct-drive inter-provincial legal freight and confidential document transport.',
    medicalSummary: 'Temperature-validated medical and laboratory corridor service into Saskatoon.',
  },
  {
    id: 'regina',
    zone: 'saskatchewan',
    name: 'Regina Hub',
    region: 'Southern Saskatchewan',
    position: { lat: 50.4452, lng: -104.6189 },
    isPrimary: false,
    legalSummary: 'Trans-Canada East corridor serving Regina courts, corporate offices, and legal counsel.',
    medicalSummary: 'Scheduled and STAT regional clinical logistics across Southern Saskatchewan.',
  },
];

const DIVISION_ZONE_CONTENT = {
  legal: {
    all: {
      kicker: 'Western Canada Network',
      title: 'Calgary HQ & Western Canada Corridors',
      meta: 'Calgary Metro · Alberta · BC · Saskatchewan',
      description:
        'Dispatched from Calgary with direct-drive reliability across Alberta, British Columbia, and Saskatchewan. Select a zone to inspect turnaround windows and standard rates.',
      tiers: [
        { label: 'Calgary Metro Legal Courier', value: '$40' },
        { label: 'Same-Day / 2-Hour Rush', value: '$60 / $95' },
        { label: 'Process Serving (1–3 Attempts)', value: '$85 – $150' },
        { label: 'Regional Inter-City (AB / BC / SK)', value: 'Direct Quote' },
      ],
      bookingNote: 'Western Canada Legal Dispatch',
      ctaLabel: 'Schedule Legal Dispatch',
    },
    calgary: {
      kicker: 'Primary Metro Zone',
      title: 'Calgary Metro Legal Zone',
      meta: '34 km Metro Radius · Courthouse & Downtown Core · GPS Verified',
      description:
        'Rapid downtown court filings, law firm runs, mobile witnessing, and sworn process serving across all Calgary quadrants and surrounding communities.',
      tiers: [
        { label: 'Legal Courier — Calgary', value: '$40' },
        { label: 'Same-Day Legal Courier', value: '$60' },
        { label: 'Rush Courier — 2 Hours', value: '$95' },
        { label: 'Court Filing & Commissioning', value: '$50 / Call' },
      ],
      bookingNote: 'Calgary Metro Legal Zone',
      ctaLabel: 'Book Calgary Legal Run',
    },
    alberta: {
      kicker: 'Provincial Corridor',
      title: 'Alberta Regional Coverage',
      meta: 'QEII & Highway 2 · Edmonton · Red Deer · Lethbridge · Banff',
      description:
        'Dedicated point-to-point vehicle dispatch with zero third-party handoffs for time-critical court filings, process serving, and original legal exhibits across Alberta.',
      tiers: [
        { label: 'Same-Day Process Serving', value: '$225' },
        { label: '24–48 Hour Rush Serving', value: '$200' },
        { label: 'Inter-City Direct Drive', value: 'Call 587-439-5001' },
        { label: 'Evening / Weekend Dispatch', value: '+$50' },
      ],
      bookingNote: 'Alberta Regional Legal Corridor',
      ctaLabel: 'Book Alberta Regional Run',
    },
    bc: {
      kicker: 'Inter-Provincial West',
      title: 'British Columbia Corridor',
      meta: 'Trans-Canada West · Vancouver · Kelowna · Okanagan · Interior',
      description:
        'Direct-drive legal logistics across the Rockies for high-value contracts, evidentiary binders, and urgent cross-border firm deliveries requiring strict chain of custody.',
      tiers: [
        { label: 'Dedicated Direct Vehicle', value: 'Custom Quote' },
        { label: 'Chain-of-Custody Sign-Off', value: 'Included' },
        { label: 'Statutory Holiday Availability', value: '+$75' },
        { label: 'Dispatch Coordination', value: '587-439-5001' },
      ],
      bookingNote: 'British Columbia Inter-Provincial Legal Corridor',
      ctaLabel: 'Request BC Legal Dispatch',
    },
    saskatchewan: {
      kicker: 'Inter-Provincial East',
      title: 'Saskatchewan Corridor',
      meta: 'Trans-Canada East · Saskatoon · Regina · Highway 1 & 7',
      description:
        'Dedicated long-distance courier service from Calgary to Saskatoon, Regina, and surrounding judicial districts with real-time dispatch confirmation.',
      tiers: [
        { label: 'Dedicated Direct Vehicle', value: 'Custom Quote' },
        { label: 'Signed Delivery Confirmation', value: 'Included' },
        { label: 'Weekend / After-Hours Option', value: '+$50' },
        { label: 'Direct Dispatch Line', value: '587-439-5001' },
      ],
      bookingNote: 'Saskatchewan Inter-Provincial Legal Corridor',
      ctaLabel: 'Request SK Legal Dispatch',
    },
  },
  medical: {
    all: {
      kicker: 'Pharmacare Network',
      title: 'Calgary Cold-Chain & Western Canada Routes',
      meta: 'Calgary Metro · Alberta · BC · Saskatchewan · 2°C–8°C Validated',
      description:
        'Discreet, HIPAA/PIPA-mindful medical and pharmacy logistics dispatched from Calgary with insulated cold-chain containment and documented chain of custody.',
      tiers: [
        { label: 'Calgary Metro Rx Delivery', value: '$25' },
        { label: 'Same-Day Specimen / Lab Run', value: '$45' },
        { label: 'STAT Emergency (Under 2 Hrs)', value: '$80' },
        { label: 'Regional Inter-City Cold-Chain', value: 'Direct Quote' },
      ],
      bookingNote: 'Western Canada Pharmacare Dispatch',
      ctaLabel: 'Schedule Clinical Run',
    },
    calgary: {
      kicker: 'Primary Clinical Zone',
      title: 'Calgary Metro Pharmacy & Hospital Zone',
      meta: '34 km Metro Radius · 2°C–8°C Cold-Chain · Direct-to-Door',
      description:
        'Scheduled pharmacy routes, clinic-to-lab specimen transport, and urgent STAT hospital deliveries across all Calgary quadrants with digital signature proof.',
      tiers: [
        { label: 'Standard Prescription Delivery', value: '$25' },
        { label: 'Same-Day Clinic / Specimen Run', value: '$45' },
        { label: 'STAT Urgent Clinical (< 2 Hrs)', value: '$80' },
        { label: 'Multi-Drop Pharmacy Route', value: 'Volume Rate' },
      ],
      bookingNote: 'Calgary Metro Clinical Zone',
      ctaLabel: 'Book Calgary Medical Run',
    },
    alberta: {
      kicker: 'Provincial Cold-Chain',
      title: 'Alberta Regional Medical Coverage',
      meta: 'QEII Corridor · Edmonton · Red Deer · Lethbridge · Rural Clinics',
      description:
        'Dedicated temperature-controlled vehicle transport between Calgary and regional Alberta hospitals, diagnostic labs, and specialty compounding pharmacies.',
      tiers: [
        { label: 'Refrigerated (2°C – 8°C) Tote', value: 'Included' },
        { label: 'Direct-Drive STAT Transfer', value: 'Custom Quote' },
        { label: 'After-Hours / Weekend Clinical', value: '+$50' },
        { label: '24/7 Dispatch Line', value: '587-439-5001' },
      ],
      bookingNote: 'Alberta Regional Clinical Corridor',
      ctaLabel: 'Book Alberta Medical Run',
    },
    bc: {
      kicker: 'Inter-Provincial West',
      title: 'British Columbia Clinical Corridor',
      meta: 'Calgary to Kelowna · Kamloops · Vancouver · Dedicated Cold-Chain',
      description:
        'Point-to-point inter-provincial transport for temperature-sensitive biologics, medical devices, and specialty pharmacy shipments with zero warehouse transfers.',
      tiers: [
        { label: 'Dedicated Refrigerated Unit', value: 'Custom Quote' },
        { label: 'Continuous Custody Log', value: 'Included' },
        { label: 'Statutory Holiday Dispatch', value: '+$75' },
        { label: 'Clinical Coordination', value: '587-439-5001' },
      ],
      bookingNote: 'British Columbia Clinical Corridor',
      ctaLabel: 'Request BC Medical Dispatch',
    },
    saskatchewan: {
      kicker: 'Inter-Provincial East',
      title: 'Saskatchewan Clinical Corridor',
      meta: 'Calgary to Saskatoon · Regina · Direct Clinic Transfers',
      description:
        'Direct-drive medical supply, diagnostic sample, and specialty pharmacy transport from Calgary into Saskatoon and Regina with monitored arrival windows.',
      tiers: [
        { label: 'Dedicated Direct Vehicle', value: 'Custom Quote' },
        { label: 'Temperature-Controlled Cargo', value: 'Included' },
        { label: 'Evening / Weekend Dispatch', value: '+$50' },
        { label: 'Direct Clinical Line', value: '587-439-5001' },
      ],
      bookingNote: 'Saskatchewan Clinical Corridor',
      ctaLabel: 'Request SK Medical Dispatch',
    },
  },
};

const THEME_CONFIG = {
  legal: {
    prefix: 'legal',
    mapElementId: 'legal-service-map',
    bookingSectionId: 'booking',
    bookingNotesId: 'legal-details',
    accentHex: '#C5A059',
    accentBorderHex: '#E2C889',
    accentInkHex: '#121212',
    calgaryStroke: '#E2C889',
    calgaryFill: '#C5A059',
    zoneColors: {
      alberta: { stroke: '#C5A059', fill: '#C5A059' },
      bc: { stroke: '#D4B475', fill: '#9F7C3F' },
      saskatchewan: { stroke: '#B8934D', fill: '#8B6B33' },
    },
  },
  medical: {
    prefix: 'pharm',
    mapElementId: 'pharm-service-map',
    bookingSectionId: 'pharm-booking',
    bookingNotesId: 'pharm-details',
    accentHex: '#003B71',
    accentBorderHex: '#2563EB',
    accentInkHex: '#FFFFFF',
    calgaryStroke: '#003B71',
    calgaryFill: '#0057A8',
    zoneColors: {
      alberta: { stroke: '#003B71', fill: '#0057A8' },
      bc: { stroke: '#004C97', fill: '#2563EB' },
      saskatchewan: { stroke: '#1D4ED8', fill: '#60A5FA' },
    },
  },
};

// ---------------------------------------------------------------------------
// Loader & Division Map Instances
// ---------------------------------------------------------------------------
let loaderConfigured = false;
let mapsLibsPromise = null;

/** @type {Record<'legal' | 'medical', any>} */
const divisionControllers = {
  legal: null,
  medical: null,
};

function getMapsApiKey() {
  return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
}

async function loadGoogleMapsLibraries() {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    throw new Error('MISSING_MAPS_API_KEY');
  }

  if (!loaderConfigured) {
    // Configure modern modular @googlemaps/js-api-loader once before importing libraries
    setOptions({
      key: apiKey,
      v: 'weekly',
      language: 'en',
      region: 'CA',
    });
    loaderConfigured = true;
  }

  if (!mapsLibsPromise) {
    mapsLibsPromise = Promise.all([
      importLibrary('maps'),
      importLibrary('marker'),
      importLibrary('core'),
    ])
      .then(([mapsLib, markerLib, coreLib]) => ({
        Map: mapsLib.Map,
        InfoWindow: mapsLib.InfoWindow,
        Polygon: mapsLib.Polygon,
        Circle: mapsLib.Circle,
        AdvancedMarkerElement: markerLib.AdvancedMarkerElement,
        ColorScheme: coreLib.ColorScheme,
        LatLngBounds: coreLib.LatLngBounds,
      }))
      .catch((err) => {
        mapsLibsPromise = null;
        throw err;
      });
  }

  return mapsLibsPromise;
}

// ---------------------------------------------------------------------------
// Safe DOM Builders (Zero innerHTML)
// ---------------------------------------------------------------------------
function createHubPinElement(hub, division, isSelected) {
  const theme = THEME_CONFIG[division];
  const wrapper = document.createElement('div');
  wrapper.className = 'flex items-center gap-1.5 select-none cursor-pointer transition-transform duration-150';
  wrapper.style.transform = isSelected ? 'scale(1.08)' : 'scale(1)';

  const badge = document.createElement('div');
  const isLegal = division === 'legal';

  if (hub.isPrimary) {
    badge.className = isLegal
      ? 'px-2.5 py-1 rounded shadow-lg border font-sans text-[11px] font-bold tracking-wide whitespace-nowrap flex items-center gap-1.5'
      : 'px-2.5 py-1 rounded shadow-lg border font-sans text-[11px] font-bold tracking-wide whitespace-nowrap flex items-center gap-1.5';
    badge.style.backgroundColor = theme.accentHex;
    badge.style.borderColor = theme.accentBorderHex;
    badge.style.color = theme.accentInkHex;
  } else {
    badge.className =
      'px-2 py-0.5 rounded shadow-md border font-sans text-[11px] font-semibold tracking-tight whitespace-nowrap flex items-center gap-1';
    badge.style.backgroundColor = isLegal ? '#18181B' : '#FFFFFF';
    badge.style.borderColor = isSelected ? theme.accentBorderHex : theme.accentHex;
    badge.style.color = isLegal ? '#F4F4F5' : '#0F172A';
  }

  const label = document.createElement('span');
  label.textContent = hub.isPrimary ? 'Calgary HQ' : hub.name.split(' ')[0];
  badge.appendChild(label);

  wrapper.appendChild(badge);
  return wrapper;
}

function createInfoWindowContent(hub, division, onBookClick) {
  const isLegal = division === 'legal';
  const container = document.createElement('div');
  container.className = 'p-1 max-w-[260px] font-sans text-gray-900';

  const region = document.createElement('div');
  region.className = 'text-[11px] font-semibold uppercase tracking-wider mb-1';
  region.style.color = isLegal ? '#9F7C3F' : '#003B71';
  region.textContent = hub.region;
  container.appendChild(region);

  const title = document.createElement('h4');
  title.className = 'text-sm font-bold text-gray-900 mb-1.5';
  title.textContent = hub.name;
  container.appendChild(title);

  const desc = document.createElement('p');
  desc.className = 'text-xs text-gray-600 leading-relaxed mb-3';
  desc.textContent = isLegal ? hub.legalSummary : hub.medicalSummary;
  container.appendChild(desc);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = isLegal
    ? 'w-full py-1.5 px-3 rounded text-xs font-bold bg-[#121212] text-[#C5A059] hover:bg-black transition-colors cursor-pointer'
    : 'w-full py-1.5 px-3 rounded text-xs font-bold bg-[#003B71] text-white hover:bg-blue-950 transition-colors cursor-pointer';
  btn.textContent = isLegal ? 'Schedule Legal Run Here' : 'Schedule Medical Run Here';
  btn.addEventListener('click', onBookClick);
  container.appendChild(btn);

  return container;
}

// ---------------------------------------------------------------------------
// Division Map Controller Factory
// ---------------------------------------------------------------------------
function createDivisionMapController(division) {
  const theme = THEME_CONFIG[division];
  const prefix = theme.prefix;

  const mapEl = document.getElementById(theme.mapElementId);
  const statusEl = document.getElementById(`${prefix}-map-status`);
  const zoneButtons = Array.from(
    document.querySelectorAll(`[data-map-division="${division}"][data-zone-select]`)
  );
  const kickerEl = document.getElementById(`${prefix}-zone-kicker`);
  const titleEl = document.getElementById(`${prefix}-zone-title`);
  const metaEl = document.getElementById(`${prefix}-zone-meta`);
  const descEl = document.getElementById(`${prefix}-zone-desc`);
  const tiersEl = document.getElementById(`${prefix}-zone-tiers`);
  const hubsListEl = document.getElementById(`${prefix}-zone-hubs`);
  const ctaBtn = document.getElementById(`${prefix}-zone-cta`);

  if (!mapEl) return null;

  let activeZone = 'all';
  let activeHubId = 'calgary-hq';
  let mapInstance = null;
  let infoWindow = null;
  let libsCache = null;
  let initialized = false;
  let initializing = false;

  /** @type {Record<string, any>} */
  const overlays = {};
  /** @type {Record<string, { marker: any, hub: any }>} */
  const markersById = {};

  function updateZoneButtonsUI() {
    const isLegal = division === 'legal';
    zoneButtons.forEach((btn) => {
      const zone = btn.getAttribute('data-zone-select');
      const isActive = zone === activeZone;
      btn.setAttribute('aria-pressed', String(isActive));

      if (isLegal) {
        btn.className = isActive
          ? 'px-3.5 py-2 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer bg-[#C5A059] text-[#121212]'
          : 'px-3.5 py-2 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer text-gray-300 hover:text-white hover:bg-[#2A2A2A]';
      } else {
        btn.className = isActive
          ? 'px-3.5 py-2 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer bg-[#003B71] text-white'
          : 'px-3.5 py-2 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer text-gray-600 hover:text-[#003B71] hover:bg-blue-50';
      }
    });
  }

  function updatePanelUI() {
    const zoneData = DIVISION_ZONE_CONTENT[division][activeZone] || DIVISION_ZONE_CONTENT[division].all;
    const isLegal = division === 'legal';

    if (kickerEl) kickerEl.textContent = zoneData.kicker;
    if (titleEl) titleEl.textContent = zoneData.title;
    if (metaEl) metaEl.textContent = zoneData.meta;
    if (descEl) descEl.textContent = zoneData.description;
    if (ctaBtn) ctaBtn.textContent = zoneData.ctaLabel;

    if (tiersEl) {
      tiersEl.textContent = '';
      zoneData.tiers.forEach((tier) => {
        const row = document.createElement('div');
        row.className = isLegal
          ? 'flex items-baseline justify-between gap-4 py-2.5 border-b border-[#2A2A2A] last:border-b-0'
          : 'flex items-baseline justify-between gap-4 py-2.5 border-b border-gray-100 last:border-b-0';

        const lbl = document.createElement('span');
        lbl.className = isLegal ? 'text-xs text-gray-300' : 'text-xs text-gray-600';
        lbl.textContent = tier.label;

        const val = document.createElement('span');
        val.className = isLegal
          ? 'text-xs font-semibold text-[#C5A059] tabular-nums whitespace-nowrap shrink-0'
          : 'text-xs font-semibold text-[#003B71] tabular-nums whitespace-nowrap shrink-0';
        val.textContent = tier.value;

        row.appendChild(lbl);
        row.appendChild(val);
        tiersEl.appendChild(row);
      });
    }

    if (hubsListEl) {
      hubsListEl.textContent = '';
      const visibleHubs =
        activeZone === 'all'
          ? REGIONAL_HUBS
          : REGIONAL_HUBS.filter((h) => h.zone === activeZone || (activeZone === 'alberta' && h.zone === 'calgary'));

      visibleHubs.forEach((hub) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isCurrent = hub.id === activeHubId;
        btn.className = isLegal
          ? `text-left px-3 py-2 rounded border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
              isCurrent
                ? 'border-[#C5A059] bg-[#C5A059]/10 text-white'
                : 'border-[#2A2A2A] bg-[#161616] text-gray-300 hover:border-[#C5A059]/60 hover:text-white'
            }`
          : `text-left px-3 py-2 rounded border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
              isCurrent
                ? 'border-[#003B71] bg-blue-50 text-[#003B71]'
                : 'border-gray-200 bg-white text-gray-700 hover:border-[#003B71]/50 hover:text-[#003B71]'
            }`;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'text-xs font-semibold truncate';
        nameSpan.textContent = hub.name;

        const subSpan = document.createElement('span');
        subSpan.className = isLegal
          ? 'text-[11px] text-gray-400 whitespace-nowrap shrink-0'
          : 'text-[11px] text-gray-500 whitespace-nowrap shrink-0';
        subSpan.textContent = hub.isPrimary ? 'HQ' : hub.zone.toUpperCase();

        btn.appendChild(nameSpan);
        btn.appendChild(subSpan);

        btn.addEventListener('click', () => {
          focusHub(hub.id);
        });

        hubsListEl.appendChild(btn);
      });
    }
  }

  function updateOverlayHighlighting() {
    if (!mapInstance) return;

    Object.entries(overlays).forEach(([zoneKey, overlay]) => {
      const isSelected = activeZone === zoneKey;
      const isAll = activeZone === 'all';

      if (zoneKey === 'calgary') {
        overlay.setOptions({
          strokeOpacity: isSelected ? 0.95 : isAll ? 0.85 : 0.45,
          strokeWeight: isSelected ? 3 : 2,
          fillOpacity: isSelected ? 0.28 : isAll ? 0.18 : 0.08,
        });
      } else {
        overlay.setOptions({
          strokeOpacity: isSelected ? 0.9 : isAll ? 0.55 : 0.25,
          strokeWeight: isSelected ? 2.5 : 1.5,
          fillOpacity: isSelected ? 0.2 : isAll ? 0.09 : 0.03,
        });
      }
    });
  }

  function fitToZone(zoneKey) {
    if (!mapInstance || !libsCache) return;
    const boundsSpec = ZONE_BOUNDS[zoneKey] || ZONE_BOUNDS.all;
    const bounds = new libsCache.LatLngBounds(
      { lat: boundsSpec.south, lng: boundsSpec.west },
      { lat: boundsSpec.north, lng: boundsSpec.east }
    );
    mapInstance.fitBounds(bounds, 36);
  }

  function jumpToBooking(contextLabel) {
    const targetSection = document.getElementById(theme.bookingSectionId);
    const notesInput = document.getElementById(theme.bookingNotesId);

    if (notesInput && 'value' in notesInput) {
      const currentVal = String(notesInput.value).trim();
      if (!currentVal) {
        notesInput.value = `Service Coverage Inquiry: ${contextLabel}`;
      }
    }

    if (targetSection) {
      targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function focusHub(hubId) {
    const hub = REGIONAL_HUBS.find((h) => h.id === hubId);
    if (!hub) return;

    activeHubId = hubId;
    activeZone = hub.zone;
    updateZoneButtonsUI();
    updatePanelUI();
    updateOverlayHighlighting();

    if (mapInstance && infoWindow && markersById[hubId]) {
      const { marker } = markersById[hubId];
      mapInstance.panTo(hub.position);
      const targetZoom = hub.isPrimary ? 10 : 7;
      if ((mapInstance.getZoom() || 5) < targetZoom) {
        mapInstance.setZoom(targetZoom);
      }

      const contentNode = createInfoWindowContent(hub, division, () => {
        infoWindow.close();
        jumpToBooking(`${hub.name} (${hub.region})`);
      });

      infoWindow.setContent(contentNode);
      infoWindow.open({ map: mapInstance, anchor: marker, shouldFocus: false });
    }
  }

  function selectZone(zoneKey, options = {}) {
    const { fitMap = true } = options;
    activeZone = ZONE_BOUNDS[zoneKey] ? zoneKey : 'all';

    if (activeZone === 'calgary' || activeZone === 'all') {
      activeHubId = 'calgary-hq';
    } else {
      const firstInZone = REGIONAL_HUBS.find((h) => h.zone === activeZone);
      if (firstInZone) activeHubId = firstInZone.id;
    }

    updateZoneButtonsUI();
    updatePanelUI();
    updateOverlayHighlighting();

    if (infoWindow) {
      infoWindow.close();
    }
    if (fitMap) {
      fitToZone(activeZone);
    }
  }

  function showStatusMessage(message, isFallback = false) {
    if (!statusEl) return;
    statusEl.classList.remove('hidden');
    statusEl.textContent = '';

    const box = document.createElement('div');
    box.className = 'text-center px-6 max-w-md';

    const title = document.createElement('p');
    title.className =
      division === 'legal'
        ? 'font-serif text-lg font-semibold text-white mb-2'
        : 'font-serif text-lg font-semibold text-gray-900 mb-2';
    title.textContent = isFallback
      ? 'Western Canada Service Coverage'
      : 'Loading Interactive Coverage Map';

    const body = document.createElement('p');
    body.className =
      division === 'legal' ? 'text-xs text-gray-400 leading-relaxed' : 'text-xs text-gray-600 leading-relaxed';
    body.textContent = message;

    box.appendChild(title);
    box.appendChild(body);
    statusEl.appendChild(box);
  }

  function hideStatusOverlay() {
    if (statusEl) {
      statusEl.classList.add('hidden');
    }
  }

  async function mountMap() {
    if (initialized || initializing) {
      if (initialized && mapInstance) {
        fitToZone(activeZone);
      }
      return;
    }

    initializing = true;
    showStatusMessage('Connecting to Google Maps for Calgary, Alberta, BC, and Saskatchewan coverage...');

    try {
      const libs = await loadGoogleMapsLibraries();
      libsCache = libs;

      mapInstance = new libs.Map(mapEl, {
        center: CALGARY_HQ,
        zoom: 5,
        mapId: 'DEMO_MAP_ID',
        colorScheme: division === 'legal' ? libs.ColorScheme.DARK : libs.ColorScheme.LIGHT,
        gestureHandling: 'cooperative',
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        internalUsageAttributionIds: [MAP_ATTRIBUTION_ID],
      });

      infoWindow = new libs.InfoWindow({ maxWidth: 280 });

      // Render provincial coverage polygons (AB, BC, SK)
      Object.entries(COVERAGE_POLYGONS).forEach(([zoneKey, coords]) => {
        const colors = theme.zoneColors[zoneKey];
        const polygon = new libs.Polygon({
          paths: coords,
          strokeColor: colors.stroke,
          strokeOpacity: 0.55,
          strokeWeight: 1.5,
          fillColor: colors.fill,
          fillOpacity: 0.09,
          geodesic: true,
          map: mapInstance,
          clickable: true,
        });

        polygon.addListener('click', () => {
          selectZone(zoneKey, { fitMap: true });
        });

        overlays[zoneKey] = polygon;
      });

      // Render Calgary Metro primary service ring (34 km radius)
      const calgaryCircle = new libs.Circle({
        center: CALGARY_HQ,
        radius: 34000,
        strokeColor: theme.calgaryStroke,
        strokeOpacity: 0.85,
        strokeWeight: 2,
        fillColor: theme.calgaryFill,
        fillOpacity: 0.18,
        map: mapInstance,
        clickable: true,
        zIndex: 5,
      });

      calgaryCircle.addListener('click', () => {
        selectZone('calgary', { fitMap: true });
      });

      overlays.calgary = calgaryCircle;

      // Render clickable AdvancedMarkerElement hub pins (no deprecated PinElement.element/glyph)
      REGIONAL_HUBS.forEach((hub) => {
        const pinNode = createHubPinElement(hub, division, hub.id === activeHubId);
        const marker = new libs.AdvancedMarkerElement({
          map: mapInstance,
          position: hub.position,
          title: `${hub.name} — ${hub.region}`,
          zIndex: hub.isPrimary ? 20 : 10,
        });
        marker.append(pinNode);

        // Use standard 'click' listener for reliable weekly channel support (CF7)
        marker.addListener('click', () => {
          focusHub(hub.id);
        });

        markersById[hub.id] = { marker, hub };
      });

      initialized = true;
      hideStatusOverlay();
      updateOverlayHighlighting();
      fitToZone(activeZone);
    } catch (err) {
      const errMsg = String(err?.message || err || '');
      if (errMsg.includes('Quota') || errMsg.includes('OVER_QUERY_LIMIT') || errMsg.includes('429')) {
        triggerQuotaBanner();
      }
      showStatusMessage(
        'Coverage includes Calgary Metro (34 km radius), Alberta, British Columbia, and Saskatchewan. Use the zone tabs beside this panel to review service tiers or call 587-439-5001.',
        true
      );
    } finally {
      initializing = false;
    }
  }

  // Bind UI controls immediately (works even before map script finishes loading)
  zoneButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const zone = btn.getAttribute('data-zone-select') || 'all';
      selectZone(zone, { fitMap: true });
    });
  });

  if (ctaBtn) {
    ctaBtn.addEventListener('click', () => {
      const zoneData = DIVISION_ZONE_CONTENT[division][activeZone] || DIVISION_ZONE_CONTENT[division].all;
      jumpToBooking(zoneData.bookingNote);
    });
  }

  // Render initial panel state immediately
  updateZoneButtonsUI();
  updatePanelUI();

  return {
    activate: () => {
      mountMap().catch(() => {});
    },
    selectZone,
  };
}

// ---------------------------------------------------------------------------
// Public Entry Points
// ---------------------------------------------------------------------------
export function initServiceMaps() {
  const quotaBanner = document.getElementById('gmp-quota-banner');
  const dismissQuotaBtn = document.getElementById('gmp-quota-dismiss');

  if (quotaBanner) {
    const showBanner = () => quotaBanner.classList.remove('hidden');
    window.addEventListener('gmp-quota-exceeded', showBanner);
    if (quotaBannerTriggered) showBanner();

    if (dismissQuotaBtn) {
      dismissQuotaBtn.addEventListener('click', () => {
        quotaBanner.classList.add('hidden');
      });
    }
  }

  divisionControllers.legal = createDivisionMapController('legal');
  divisionControllers.medical = createDivisionMapController('medical');
}

export function activateDivisionMap(division) {
  const controller = divisionControllers[division];
  if (controller) {
    controller.activate();
  }
}
