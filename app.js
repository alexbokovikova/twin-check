const { fields, compare } = window.TwinCheck;
const form = document.querySelector('#checker');
const profiles = document.querySelector('#profiles');
const result = document.querySelector('#result');
const exampleButton = document.querySelector('#example');

const regions = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'
  .split(' ').map(code => [code, regions.of(code)])
  .sort((a, b) => a[1].localeCompare(b[1]));

const signs = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const times = ['Early morning', 'Morning', 'Afternoon', 'Evening', 'Late night'];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function field(key, label, prefix) {
  const wrapper = element('label', key === 'songs' || key === 'gift' ? 'full' : '');
  wrapper.append(element('span', '', label));
  let input;
  if (['country', 'sign', 'time'].includes(key)) {
    input = element('select');
    input.append(new Option('Choose if known', ''));
    const options = key === 'country' ? countries : (key === 'sign' ? signs : times).map(value => [value, value]);
    for (const [value, name] of options) input.append(new Option(name, value));
  } else if (key === 'songs') {
    input = element('textarea');
    input.rows = 2;
    input.maxLength = 700;
    input.placeholder = 'Song – Artist, one per line';
  } else {
    input = element('input');
    if (key === 'age' || key === 'joined') {
      input.type = 'number';
      input.inputMode = 'numeric';
      input.min = key === 'age' ? 18 : 2008;
      input.max = key === 'age' ? 120 : 2026;
      input.placeholder = key === 'age' ? 'e.g. 26' : 'e.g. 2017';
    } else {
      input.maxLength = 160;
      input.placeholder = key === 'gift' ? 'Song – Artist' : 'e.g. San Francisco';
    }
  }
  input.name = `${prefix}.${key}`;
  wrapper.append(input);
  return wrapper;
}

const listeners = [
  {
    side: 'a',
    title: 'Your Wrapped card',
    hint: 'Copy the clues Spotify gave you about your twin.',
    primary: 'card',
    secondary: 'about',
    optionalLabel: 'Your own details (optional)',
  },
  {
    side: 'b',
    title: 'Possible twin',
    hint: 'Enter what you know about the person you’re checking.',
    primary: 'about',
    secondary: 'card',
    optionalLabel: 'Their Wrapped card (optional)',
  },
];

function clueFields(side, section) {
  const inputs = element('div', 'fields');
  const extra = section === 'about'
    ? { key: 'songs', label: 'Top songs' }
    : { key: 'gift', label: 'Gift track from the twin' };
  for (const { key, label } of [...fields, extra]) inputs.append(field(key, label, `${side}.${section}`));
  return inputs;
}

for (const { side, title, hint, primary, secondary, optionalLabel } of listeners) {
  const article = element('article', `listener listener-${side}`);
  const heading = element('h3', 'listener-title');
  heading.id = `clues-${side}`;
  article.setAttribute('aria-labelledby', heading.id);
  const disc = element('span', 'disc');
  disc.setAttribute('aria-hidden', 'true');
  heading.append(disc, document.createTextNode(title));

  const optional = element('details', 'clue-panel');
  optional.append(element('summary', '', optionalLabel), clueFields(side, secondary));
  article.append(heading, element('p', 'clue-hint', hint), clueFields(side, primary), optional);
  profiles.append(article);
}

const sample = [
  {
    about: { country: 'US', city: 'Chicago', age: '28', sign: 'Libra', joined: '2015', time: 'Evening', songs: 'Simulation Swarm – Big Thief' },
    card: { country: 'PT', city: 'Lisbon', age: '26', sign: 'Pisces', joined: '2018', time: 'Late night', gift: 'Show Me How – Men I Trust' },
  },
  {
    about: { country: 'PT', city: 'Lisbon', age: '26', sign: 'Pisces', joined: '2018', time: 'Late night', songs: 'Show Me How – Men I Trust' },
    card: { country: 'US', city: 'Chicago', age: '28', sign: 'Libra', joined: '2015', time: 'Evening', gift: 'Simulation Swarm – Big Thief' },
  },
];

function getProfile(side, data) {
  return Object.fromEntries(['about', 'card'].map(section => [
    section, Object.fromEntries([...fields, { key: section === 'about' ? 'songs' : 'gift' }]
      .map(({ key }) => [key, String(data.get(`${side}.${section}.${key}`) ?? '').trim()])),
  ]));
}

const verdicts = {
  strong: ['Strong lead', 'Several clues line up in both directions. You might have found your twin.'],
  possible: ['Possible match', 'Some clues line up. If you have their Wrapped card, add it and your own details to check the other direction.'],
  sparse: ['Too few clues', 'Start with a few clues from your Wrapped card and the same details about your possible twin.'],
  conflict: ['Some clues disagree', 'Double-check the conflicting details against your Wrapped cards.'],
};

function showResult() {
  const data = new FormData(form);
  const outcome = compare(getProfile('a', data), getProfile('b', data));
  const [title, description] = verdicts[outcome.status];
  const heading = element('h2', '', title);
  heading.id = 'result-title';
  heading.tabIndex = -1;
  result.dataset.status = outcome.status;
  result.replaceChildren(element('p', 'eyebrow', 'THE CLUE CHECK'), heading, element('p', '', description));
  if (outcome.sameCountry) result.append(element('p', 'conflict-note', 'Both listeners entered the same country. Spotify pairs listeners in different countries.'));
  const breakdown = element('div', 'breakdown');
  for (const [index, checks] of outcome.directions.entries()) {
    const column = element('div');
    column.append(element('h3', '', index === 0 ? 'Your Wrapped clues about them' : 'Their Wrapped clues about you'));
    if (!checks.length) column.append(element('p', '', 'No clues to compare yet.'));
    else {
      const list = element('ul');
      for (const check of checks) list.append(element('li', check.agrees ? '' : 'conflict-note',
        check.agrees ? `✓ ${check.label}` : `× ${check.label} differs`));
      column.append(list);
    }
    breakdown.append(column);
  }
  result.append(breakdown, element('p', 'result-note', 'Based on the clues you entered. Only Spotify knows the original pairing.'));
  result.hidden = false;
  heading.focus();
}

exampleButton.addEventListener('click', () => {
  form.reset();
  for (const [index, profile] of sample.entries()) {
    for (const [section, values] of Object.entries(profile)) {
      for (const [key, value] of Object.entries(values)) {
        form.elements.namedItem(`${index === 0 ? 'a' : 'b'}.${section}.${key}`).value = value;
      }
    }
  }
  for (const panel of profiles.querySelectorAll('details')) panel.open = true;
  showResult();
});

form.addEventListener('invalid', event => {
  const panel = event.target.closest('details');
  if (panel) panel.open = true;
}, true);

form.addEventListener('submit', event => {
  event.preventDefault();
  showResult();
});

form.addEventListener('input', () => { result.hidden = true; });
form.addEventListener('reset', () => { result.hidden = true; });

const share = new URL('https://x.com/intent/tweet');
share.searchParams.set('text', 'Got a hunch about who your Spotify Wrapped Audio Twin is? Compare your clues with Twin Check 🎧');
share.searchParams.set('url', 'https://alexbokovikova.github.io/twin-check/');
document.querySelector('[data-share]').href = share.toString();
