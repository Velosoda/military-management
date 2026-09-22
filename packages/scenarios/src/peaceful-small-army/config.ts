export type CountrySetup = {
  id: string;
  name: string;
  controller: 'player' | 'ai';
  battalions: number;
  enlisted: number;
  officers: number;
  recruits: number;
  procurementBalanceMinor: string;
};
export type ArmyConfiguration = { countries: CountrySetup[] };

export const DEFAULT_ARMY_CONFIGURATION: ArmyConfiguration = {
  countries: [
    {
      id: 'blue',
      name: 'Blue Republic',
      controller: 'player',
      battalions: 3,
      enlisted: 600,
      officers: 40,
      recruits: 9,
      procurementBalanceMinor: '0'
    },
    {
      id: 'red',
      name: 'Red Republic',
      controller: 'ai',
      battalions: 3,
      enlisted: 600,
      officers: 40,
      recruits: 9,
      procurementBalanceMinor: '0'
    }
  ]
};

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected an object');
  return value as Record<string, unknown>;
}

/** Bounds keep a development export predictable; they are not game population limits. */
export function parseArmyConfiguration(value: unknown): ArmyConfiguration {
  const input = object(value);
  if (Object.keys(input).some((key) => key !== 'countries'))
    throw new Error('Unknown scenario configuration field');
  if (!Array.isArray(input.countries) || input.countries.length < 1 || input.countries.length > 8)
    throw new Error('Configure 1–8 countries');
  const allowed = [
    'id',
    'name',
    'controller',
    'battalions',
    'enlisted',
    'officers',
    'recruits',
    'procurementBalanceMinor'
  ];
  const countries = input.countries.map((value): CountrySetup => {
    const country = object(value);
    if (Object.keys(country).some((key) => !allowed.includes(key)))
      throw new Error('Unknown country configuration field');
    if (typeof country.id !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(country.id))
      throw new Error('Country ID must be a short lowercase identifier');
    if (
      typeof country.name !== 'string' ||
      !country.name.trim() ||
      country.name.length > 100 ||
      country.name.includes('\0')
    )
      throw new Error('Country name is required');
    if (country.controller !== 'player' && country.controller !== 'ai')
      throw new Error('Invalid country controller');
    for (const key of ['battalions', 'enlisted', 'officers', 'recruits']) {
      const count = country[key];
      const max = key === 'battalions' ? 10 : 2000;
      if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0 || count > max)
        throw new Error(`Invalid ${key} count`);
    }
    const balance = country.procurementBalanceMinor;
    if (
      typeof balance !== 'string' ||
      !/^(0|-?[1-9]\d*)$/.test(balance) ||
      BigInt(balance) < -(1n << 63n) ||
      BigInt(balance) >= 1n << 63n
    )
      throw new Error('Balance must be signed 64-bit minor units in canonical decimal text');
    return { ...country } as CountrySetup;
  });
  if (new Set(countries.map((c) => c.id)).size !== countries.length)
    throw new Error('Country IDs must be unique');
  if (countries.filter((c) => c.controller === 'player').length !== 1)
    throw new Error('Exactly one country must be player-controlled');
  if (countries.reduce((n, c) => n + c.enlisted + c.officers + c.recruits, 0) > 5000)
    throw new Error('Scenario export is limited to 5000 people');
  return { countries: countries.sort((a, b) => a.id.localeCompare(b.id, 'en')) };
}
