const SIGNS = [
  ['Aries', 'fire'], ['Taurus', 'earth'], ['Gemini', 'air'], ['Cancer', 'water'],
  ['Leo', 'fire'], ['Virgo', 'earth'], ['Libra', 'air'], ['Scorpio', 'water'],
  ['Sagittarius', 'fire'], ['Capricorn', 'earth'], ['Aquarius', 'air'], ['Pisces', 'water'],
];

const ELEMENTS = {
  fire: { pigment: 'vermilion', line: 'A day for the bold mark. Start before you feel ready.' },
  earth: { pigment: 'raw-sienna', line: 'A day for texture. Stay with one small, solid thing.' },
  air: { pigment: 'naples-yellow', line: 'A day for lightness. Leave more paper than paint.' },
  water: { pigment: 'ultramarine', line: 'A day for washes. Let an edge run.' },
};

// Enough cities to place most people roughly. Latitude and longitude decide
// the rising sign; the time zone turns a clock time into a real instant,
// daylight saving included.
const PLACES = {
  atlanta: ['Atlanta', 33.75, -84.39, 'America/New_York'],
  'new-york': ['New York', 40.71, -74.01, 'America/New_York'],
  washington: ['Washington, DC', 38.91, -77.04, 'America/New_York'],
  miami: ['Miami', 25.76, -80.19, 'America/New_York'],
  chicago: ['Chicago', 41.88, -87.63, 'America/Chicago'],
  houston: ['Houston', 29.76, -95.37, 'America/Chicago'],
  dallas: ['Dallas', 32.78, -96.8, 'America/Chicago'],
  boston: ['Boston', 42.36, -71.06, 'America/New_York'],
  philadelphia: ['Philadelphia', 39.95, -75.17, 'America/New_York'],
  charlotte: ['Charlotte', 35.23, -80.84, 'America/New_York'],
  detroit: ['Detroit', 42.33, -83.05, 'America/Detroit'],
  nashville: ['Nashville', 36.16, -86.78, 'America/Chicago'],
  'new-orleans': ['New Orleans', 29.95, -90.07, 'America/Chicago'],
  minneapolis: ['Minneapolis', 44.98, -93.27, 'America/Chicago'],
  'st-louis': ['St. Louis', 38.63, -90.2, 'America/Chicago'],
  phoenix: ['Phoenix', 33.45, -112.07, 'America/Phoenix'],
  'las-vegas': ['Las Vegas', 36.17, -115.14, 'America/Los_Angeles'],
  'san-francisco': ['San Francisco', 37.77, -122.42, 'America/Los_Angeles'],
  'san-diego': ['San Diego', 32.72, -117.16, 'America/Los_Angeles'],
  portland: ['Portland, Oregon', 45.52, -122.68, 'America/Los_Angeles'],
  honolulu: ['Honolulu', 21.31, -157.86, 'Pacific/Honolulu'],
  anchorage: ['Anchorage', 61.22, -149.9, 'America/Anchorage'],
  vancouver: ['Vancouver', 49.28, -123.12, 'America/Vancouver'],
  montreal: ['Montreal', 45.5, -73.57, 'America/Toronto'],
  havana: ['Havana', 23.11, -82.37, 'America/Havana'],
  kingston: ['Kingston, Jamaica', 17.97, -76.79, 'America/Jamaica'],
  'san-juan': ['San Juan', 18.47, -66.11, 'America/Puerto_Rico'],
  bogota: ['Bogotá', 4.71, -74.07, 'America/Bogota'],
  lima: ['Lima', -12.05, -77.04, 'America/Lima'],
  'buenos-aires': ['Buenos Aires', -34.6, -58.38, 'America/Argentina/Buenos_Aires'],
  dublin: ['Dublin', 53.35, -6.26, 'Europe/Dublin'],
  madrid: ['Madrid', 40.42, -3.7, 'Europe/Madrid'],
  rome: ['Rome', 41.9, 12.5, 'Europe/Rome'],
  amsterdam: ['Amsterdam', 52.37, 4.9, 'Europe/Amsterdam'],
  stockholm: ['Stockholm', 59.33, 18.07, 'Europe/Stockholm'],
  athens: ['Athens', 37.98, 23.73, 'Europe/Athens'],
  istanbul: ['Istanbul', 41.01, 28.98, 'Europe/Istanbul'],
  moscow: ['Moscow', 55.76, 37.62, 'Europe/Moscow'],
  cairo: ['Cairo', 30.04, 31.24, 'Africa/Cairo'],
  accra: ['Accra', 5.6, -0.19, 'Africa/Accra'],
  nairobi: ['Nairobi', -1.29, 36.82, 'Africa/Nairobi'],
  'addis-ababa': ['Addis Ababa', 9.03, 38.74, 'Africa/Addis_Ababa'],
  dubai: ['Dubai', 25.2, 55.27, 'Asia/Dubai'],
  tehran: ['Tehran', 35.69, 51.39, 'Asia/Tehran'],
  karachi: ['Karachi', 24.86, 67.01, 'Asia/Karachi'],
  delhi: ['Delhi', 28.61, 77.21, 'Asia/Kolkata'],
  dhaka: ['Dhaka', 23.81, 90.41, 'Asia/Dhaka'],
  bangkok: ['Bangkok', 13.76, 100.5, 'Asia/Bangkok'],
  singapore: ['Singapore', 1.35, 103.82, 'Asia/Singapore'],
  jakarta: ['Jakarta', -6.21, 106.85, 'Asia/Jakarta'],
  manila: ['Manila', 14.6, 120.98, 'Asia/Manila'],
  'hong-kong': ['Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong'],
  beijing: ['Beijing', 39.9, 116.41, 'Asia/Shanghai'],
  shanghai: ['Shanghai', 31.23, 121.47, 'Asia/Shanghai'],
  seoul: ['Seoul', 37.57, 126.98, 'Asia/Seoul'],
  melbourne: ['Melbourne', -37.81, 144.96, 'Australia/Melbourne'],
  auckland: ['Auckland', -36.85, 174.76, 'Pacific/Auckland'],
  denver: ['Denver', 39.74, -104.99, 'America/Denver'],
  'los-angeles': ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'],
  seattle: ['Seattle', 47.61, -122.33, 'America/Los_Angeles'],
  toronto: ['Toronto', 43.65, -79.38, 'America/Toronto'],
  'mexico-city': ['Mexico City', 19.43, -99.13, 'America/Mexico_City'],
  'sao-paulo': ['São Paulo', -23.55, -46.63, 'America/Sao_Paulo'],
  london: ['London', 51.51, -0.13, 'Europe/London'],
  paris: ['Paris', 48.86, 2.35, 'Europe/Paris'],
  berlin: ['Berlin', 52.52, 13.4, 'Europe/Berlin'],
  lagos: ['Lagos', 6.52, 3.38, 'Africa/Lagos'],
  johannesburg: ['Johannesburg', -26.2, 28.05, 'Africa/Johannesburg'],
  mumbai: ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'],
  tokyo: ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'],
  sydney: ['Sydney', -33.87, 151.21, 'Australia/Sydney'],
};

function signOf(longitude) {
  const lon = ((longitude % 360) + 360) % 360;
  const [name, element] = SIGNS[Math.floor(lon / 30)];
  return { name, element, degree: Math.floor(lon % 30) };
}

function phaseName(angle) {
  const a = ((angle % 360) + 360) % 360;
  if (a < 8 || a >= 352) return 'new';
  if (a < 82) return 'waxing crescent';
  if (a < 98) return 'first quarter';
  if (a < 172) return 'waxing gibbous';
  if (a < 188) return 'full';
  if (a < 262) return 'waning gibbous';
  if (a < 278) return 'last quarter';
  return 'waning crescent';
}

function zoneOffsetMs(zone, timestamp) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(timestamp));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - Math.floor(timestamp / 1000) * 1000;
}

// The rising sign: the point of the zodiac on the eastern horizon.
function ascendant(date, latitude, longitude) {
  const centuries = Astronomy.MakeTime(date).tt / 36525;
  const tilt = ((23.4392911 - 0.0130042 * centuries) * Math.PI) / 180;
  const theta = ((((Astronomy.SiderealTime(date) * 15 + longitude) % 360) + 360) % 360) * (Math.PI / 180);
  const phi = (latitude * Math.PI) / 180;
  const value = Math.atan2(Math.cos(theta), -(Math.sin(theta) * Math.cos(tilt) + Math.tan(phi) * Math.sin(tilt)));
  return ((value * 180) / Math.PI + 360) % 360;
}

function skyReady() {
  return typeof Astronomy !== 'undefined';
}

// Birth details in, signs out. Without a birth time the Moon is worked out for
// midday and flagged when it changed sign that day. A rising sign needs both
// a time and a place, and is left out otherwise.
function birthChart(sky) {
  if (!skyReady() || !sky || !/^\d{4}-\d{2}-\d{2}$/.test(sky.date || '')) return null;
  const [y, m, d] = sky.date.split('-').map(Number);
  const hasTime = /^\d{2}:\d{2}$/.test(sky.time || '');
  const [hh, mm] = hasTime ? sky.time.split(':').map(Number) : [12, 0];
  const place = PLACES[sky.place] || null;

  let stamp = Date.UTC(y, m - 1, d, hh, mm);
  if (place) {
    try {
      const first = stamp - zoneOffsetMs(place[3], stamp);
      stamp -= zoneOffsetMs(place[3], first);
    } catch {
      // An unknown zone leaves the time as given.
    }
  }
  const at = new Date(stamp);
  if (Number.isNaN(at.getTime())) return null;

  const planet = (body) => signOf(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body[body], at, true)).elon);
  const moon = signOf(Astronomy.EclipticGeoMoon(at).lon);
  let moonOther = null;
  if (!hasTime) {
    for (const shift of [-12, 12]) {
      const other = signOf(Astronomy.EclipticGeoMoon(new Date(stamp + shift * 3600000)).lon);
      if (other.name !== moon.name) moonOther = other;
    }
  }
  return {
    sun: signOf(Astronomy.SunPosition(at).elon),
    moon,
    moonOther,
    birthPhase: phaseName(Astronomy.MoonPhase(at)),
    mercury: planet('Mercury'),
    venus: planet('Venus'),
    mars: planet('Mars'),
    rising: hasTime && place ? signOf(ascendant(at, place[1], place[2])) : null,
  };
}

// The sky for a calendar day, taken at local midday.
function skyForDay(isoDay) {
  if (!skyReady()) return null;
  const [y, m, d] = isoDay.split('-').map(Number);
  const at = new Date(y, m - 1, d, 12, 0, 0);
  const angle = Astronomy.MoonPhase(at);
  return {
    sun: signOf(Astronomy.SunPosition(at).elon),
    moon: signOf(Astronomy.EclipticGeoMoon(at).lon),
    phase: phaseName(angle),
    waxing: angle < 180,
    angle,
  };
}

// The Moon as it is lit today. 0 is new, 180 is full; the lit side is on the
// right while it waxes, as seen from the northern hemisphere.
function moonSvg(angle, size = 44) {
  const a = ((angle % 360) + 360) % 360;
  const waxing = a <= 180;
  const t = waxing ? a : 360 - a;
  const rx = (Math.abs(Math.cos((t * Math.PI) / 180)) * 20).toFixed(2);
  const lit = `M24 4A20 20 0 0 1 24 44A${rx} 20 0 0 ${t < 90 ? 0 : 1} 24 4Z`;
  return `<svg class="moon" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#2A241D" stroke="#3A332A"/><path d="${lit}" fill="#EDE4D3"${
    waxing ? '' : ' transform="translate(48 0) scale(-1 1)"'
  }/></svg>`;
}

// How today's Moon sits against the person's own chart, said as a prompt for
// making. It describes two positions and never what will happen.
const KIN = { fire: 'air', air: 'fire', earth: 'water', water: 'earth' };

function skyRelation(today, chart) {
  if (!today || !chart) return '';
  if (chart.sun.name === today.moon.name) return 'The Moon is in your Sun sign today. Work in your most familiar colour and look for what is new in it.';
  if (!chart.moonOther && chart.moon.name === today.moon.name) return 'The Moon is back in the sign it was in when you were born. Make something only you will see.';
  const mine = chart.sun.element;
  const theirs = today.moon.element;
  if (mine === theirs) return `Today’s Moon and your Sun are both in ${mine} signs. Stay with what comes easily.`;
  const a = (element) => (/^[aeiou]/.test(element) ? `an ${element}` : `a ${element}`);
  if (KIN[mine] === theirs) return `Today’s Moon is in ${a(theirs)} sign and your Sun is in ${a(mine)} sign. Let one colour carry the other.`;
  return `Today’s Moon is in ${a(theirs)} sign and your Sun is in ${a(mine)} sign. Put two colours side by side that you would not usually pair.`;
}

// Shown on Today while the lens is off, until the person hides it. It states
// where the Moon is, which is the same for everyone, and asks for nothing.

export {birthChart,skyForDay,skyRelation,PLACES};
