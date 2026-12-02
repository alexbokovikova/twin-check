(function (exports) {
  const fields = [
    { key: 'country', label: 'Country', weight: 1 },
    { key: 'city', label: 'City', weight: 2 },
    { key: 'age', label: 'Age', weight: 2 },
    { key: 'sign', label: 'Zodiac sign', weight: 2 },
    { key: 'joined', label: 'Spotify join year', weight: 2 },
    { key: 'time', label: 'Listening time', weight: 1 },
  ];

  function normalize(value = '') {
    return value.normalize('NFKD').toLowerCase()
      .replace(/\p{M}/gu, '').replace(/[’']/g, '')
      .replace(/[\s\p{P}]+/gu, ' ').trim();
  }

  function checkDirection(from, other) {
    const checks = fields.flatMap(({ key, label, weight }) => {
      const clue = normalize(from.card[key]);
      const answer = normalize(other.about[key]);
      if (!clue || !answer) return [];
      return [{ label, weight, agrees: clue === answer }];
    });

    const gift = normalize(from.card.gift);
    if (gift && other.about.songs?.split('\n').some(song => normalize(song) === gift)) {
      checks.push({ label: 'Gift track appears in their top songs', weight: 2, agrees: true });
    }
    return checks;
  }

  function compare(a, b) {
    const directions = [checkDirection(a, b), checkDirection(b, a)];
    const sameCountry = Boolean(a.about.country && a.about.country === b.about.country);
    const conflicts = directions.flat().filter(check => !check.agrees);
    const matching = directions.map(checks => checks.filter(check => check.agrees));
    const points = matching.flat().reduce((total, check) => total + check.weight, 0);

    if (sameCountry || conflicts.length) return { status: 'conflict', directions, sameCountry };
    if (points >= 9 && matching.every(checks => checks.length >= 2)) return { status: 'strong', directions };
    if (points >= 4 && matching.some(checks => checks.length >= 2)) return { status: 'possible', directions };
    return { status: 'sparse', directions };
  }

  exports.TwinCheck = { fields, compare };
})(typeof module === 'object' ? module.exports : window);
