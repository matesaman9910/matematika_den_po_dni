const exerciseData = (() => {
  const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
  const text = value => typeof value === 'string';
  const nonempty = value => text(value) && value.trim().length > 0;
  const imageURL = value => text(value) && /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[a-z\d+/]+={0,2}$/i.test(value);

  function validDate(day) {
    if (!text(day) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const date = new Date(day + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === day;
  }

  function openingDate(day) {
    const date = new Date(day + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() || 7));
    return date.toISOString().slice(0,10);
  }

  function validQuestion(q) {
    if (!record(q) || !nonempty(q.prompt) || (q.image !== undefined && q.image !== '' && !imageURL(q.image))) return false;
    if (q.imageAlt !== undefined && !text(q.imageAlt)) return false;
    if (q.type === 'choice') {
      return q.grid === undefined && q.parts === undefined && q.fractionLayout === undefined &&
        Array.isArray(q.options) && [3,4].includes(q.options.length) && q.options.every(nonempty) &&
        Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length &&
        (q.hotspots === undefined || (imageURL(q.image) && Array.isArray(q.hotspots) &&
          q.hotspots.length === q.options.length && q.hotspots.every(point =>
            Array.isArray(point) && point.length === 2 && point.every(n => Number.isFinite(n) && n >= 0 && n <= 100))));
    }
    if (q.type !== 'text' || q.hotspots !== undefined || !Array.isArray(q.answers) ||
        !q.answers.length || !q.answers.every(a => nonempty(a) || Number.isFinite(a))) return false;
    if (q.grid !== undefined) {
      if (!record(q.grid) || q.parts !== undefined || q.fractionLayout !== undefined) return false;
      const {rows = 10, columns = 10} = q.grid;
      return Number.isInteger(rows) && Number.isInteger(columns) && rows > 0 && columns > 0 &&
        rows * columns <= 100 && q.answers.every(a => Number.isInteger(Number(a)) && Number(a) >= 0 && Number(a) <= rows * columns);
    }
    if (q.parts !== undefined) {
      return Array.isArray(q.parts) && q.parts.length > 0 && q.parts.every(nonempty) &&
        (q.fractionLayout === undefined || q.fractionLayout === false || (q.fractionLayout === true && q.parts.length === 4)) &&
        q.answers.every(a => String(a).split('|').length === q.parts.length && String(a).split('|').every(nonempty));
    }
    return q.fractionLayout === undefined;
  }

  function validTasks(bank) {
    return record(bank) && Object.entries(bank).every(([day, task]) => validDate(day) && record(task) &&
      nonempty(task.title) && Array.isArray(task.questions) && task.questions.length > 0 && task.questions.every(validQuestion) &&
      (task.flashcards === undefined || (Array.isArray(task.flashcards) && task.flashcards.every(card =>
        record(card) && text(card.front) && text(card.back)))));
  }

  function normalize(value) {
    return String(value ?? '').trim().toLocaleLowerCase('cs').replace(/\s+/g,' ');
  }

  function numeric(value) {
    const number = normalize(value).replace(/^x\s*=\s*/,'').replace(/−/g,'-');
    const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(number);
    if (fraction) return BigInt(fraction[2]) === 0n ? null : [BigInt(fraction[1]), BigInt(fraction[2])];
    const ungrouped = number.replace(/^([+-]?\d{1,3}(?: \d{3})+)(?=[,.]|$)/, digits => digits.replace(/ /g,''));
    if (!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(ungrouped)) return null;
    const [whole, decimal = ''] = ungrouped.replace(/^[+-]/,'').split(/[.,]/);
    const sign = ungrouped.startsWith('-') ? -1n : 1n;
    return [sign * BigInt(whole + decimal), 10n ** BigInt(decimal.length)];
  }

  function sameNumber(a,b) { return Boolean(a && b && a[0] * b[1] === b[0] * a[1]); }

  function matches(expected, actual) {
    return normalize(expected) === normalize(actual) || sameNumber(numeric(expected), numeric(actual));
  }

  function isCorrect(question, value) {
    if (question.type === 'choice') return value === String(question.correct);
    if (question.grid) {
      const {rows = 10, columns = 10} = question.grid;
      const selected = new Set(String(value ?? '').split(',').filter(cell => /^\d{1,2}$/.test(cell) &&
        Number(cell) < rows * columns).map(Number));
      return question.answers.some(answer => Number(answer) === selected.size);
    }
    if (!question.parts) return question.answers.some(answer => matches(answer,value));
    const actual = String(value ?? '').split('|');
    if (actual.length !== question.parts.length) return false;
    return question.answers.some(answer => {
      const expected = String(answer).split('|');
      if (!question.fractionLayout) return expected.every((part,i) => matches(part,actual[i]));
      return sameNumber(numeric(expected[0] + '/' + expected[1]), numeric(actual[0].trim() + '/' + actual[1].trim())) &&
        matches(expected[2],actual[2]) && matches(expected[3],actual[3]);
    });
  }

  return {validDate, openingDate, validTasks, isCorrect};
})();
