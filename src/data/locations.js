export const COUNTRIES = [
  'Nigeria',
  'United Kingdom',
  'United States',
  'Canada',
  'Ghana',
  'South Africa',
  'United Arab Emirates',
];

export const NIGERIAN_STATES = [
  'FCT',
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

const INTERNATIONAL_STATES = {
  'United Kingdom': ['England', 'Scotland', 'Wales', 'Northern Ireland', 'All States / Nationwide'],
  'United States': ['New York', 'California', 'Texas', 'Georgia', 'Florida', 'Maryland', 'All States / Nationwide'],
  Canada: ['Ontario', 'British Columbia', 'Alberta', 'Quebec', 'All States / Nationwide'],
  Ghana: ['Greater Accra', 'Ashanti', 'Western', 'All States / Nationwide'],
  'South Africa': ['Gauteng', 'Western Cape', 'KwaZulu-Natal', 'All States / Nationwide'],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'All States / Nationwide'],
};

const STATE_CITIES = {
  FCT: ['Abuja'],
  Lagos: [
    'Lagos Mainland',
    'Lagos Island',
    'Ikeja',
    'Lekki',
    'Victoria Island',
    'Ajah',
    'Surulere',
    'Yaba',
    'Ikorodu',
    'Badagry',
    'Epe',
    'All Cities (State-wide)',
  ],
  Rivers: ['Port Harcourt', 'Obio-Akpor', 'Bonny', 'Eleme', 'All Cities (State-wide)'],
  Edo: ['Benin City', 'Ekpoma', 'Auchi', 'All Cities (State-wide)'],
  Oyo: ['Ibadan', 'Ogbomosho', 'Oyo Town', 'All Cities (State-wide)'],
  Kano: ['Kano Municipal', 'Nassarawa', 'Fagge', 'All Cities (State-wide)'],
};

export const ABUJA_REGIONS = [
  'All Regions (City-wide)',
  'Lugbe',
  'Wuse',
  'Maitama',
  'Garki',
  'Asokoro',
  'Central Business District',
  'Gwarinpa',
  'Jabi',
  'Utako',
  'Jahi',
  'Katampe',
  'Life Camp',
  'Lokogoma',
  'Apo',
  'Kubwa',
  'Dawaki',
  'Karu',
  'Nyanya',
  'Bwari',
  'Kuje',
  'Gwagwalada',
  'Kwali',
  'Abaji',
];

export function getStatesForCountry(country) {
  if (country === 'Nigeria') return NIGERIAN_STATES;
  return INTERNATIONAL_STATES[country] || ['All States / Nationwide'];
}

export function getCitiesForState(country, state) {
  if (country === 'Nigeria' && STATE_CITIES[state]) {
    return STATE_CITIES[state];
  }
  if (state === 'All States / Nationwide') {
    return ['All Cities (Nationwide)'];
  }
  return [`${state} Capital`, 'All Cities (State-wide)'];
}

export function getRegionsForCity(city) {
  if (city === 'Abuja') return ABUJA_REGIONS;
  return ['All Areas (City-wide)'];
}
