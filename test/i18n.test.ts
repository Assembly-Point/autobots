import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// The UI's translator is plain browser JavaScript; its pure part runs here too.
const i18n = '../ui/lib/i18n.js';
const fr = '../ui/lib/i18n/fr.js';
const es = '../ui/lib/i18n/es.js';

describe('translation', () => {
  it('never mixes languages: a short pattern does not translate around a piece of an English sentence', async () => {
    const { tr, useCatalog } = await import(i18n);
    useCatalog('fr', { '{0} of {1}': '{0} sur {1}', '{0} on {1}': '{0} sur {1}', 'in {0}d': 'dans {0} j', 'Cancel': 'Annuler' });
    assert.equal(tr('3 of 4'), '3 sur 4');
    assert.equal(tr('in 2d'), 'dans 2 j');
    // The screenshot's bugs: an untranslated sentence stays whole rather than "instead sur quietly", "12 pts ahead sur pace".
    const sentence = 'A listed account that is not signed in shows as a gap instead of quietly not counting.';
    assert.equal(tr(sentence), sentence);
    assert.equal(tr('12 pts ahead of pace'), '12 pts ahead of pace');
    // A known word captured by a short pattern is still translated.
    assert.equal(tr('Cancel of Cancel'), 'Annuler sur Annuler');
  });
  it('never swaps single words inside an English sentence (a one-word pattern is weak too)', async () => {
    const { tr, useCatalog } = await import(i18n);
    useCatalog('fr', { '{0} project{1}': '{0} projet{1}', '{0} file{1}': '{0} fichier{1}', '{0} for {1}': '{0} pour {1}', 'Status': 'Statut' });
    const sentence = 'Unchecked items in this project’s task files become tasks.';
    assert.equal(tr(sentence), sentence);
    assert.equal(tr('Goals you type are planned for this project.'), 'Goals you type are planned for this project.');
    // Counts and names still go through.
    assert.equal(tr('3 projects'), '3 projets');
    assert.equal(tr('2 files'), '2 fichiers');
    assert.equal(tr('Status for notes-api'), 'Statut pour notes-api');
  });
  it('translates a known sentence with a full stop added, a tooltip line by line, and a list of names', async () => {
    const { tr, useCatalog } = await import(i18n);
    useCatalog('fr', { 'Queued tasks start': 'Les tâches démarrent', 'Project: {0}': 'Projet : {0}', 'Click to open': 'Cliquez pour ouvrir', 'Ready: {0}': 'Prêts : {0}' });
    assert.equal(tr('Queued tasks start.'), 'Les tâches démarrent.');
    assert.equal(tr('Project: demo\nClick to open'), 'Projet : demo\nCliquez pour ouvrir');
    assert.equal(tr('Ready: Claude Code, Bionic, Built-in agent'), 'Prêts : Claude Code, Bionic, Built-in agent');
    // The real catalog: an Activity line from the server translates around the task title, which stays as typed.
    const real = (await import(fr)).default;
    useCatalog('fr', real);
    assert.equal(tr('new manual task in web: Seeded task 9 for list paging'), 'nouvelle tâche (manuelle) dans web\u00a0: Seeded task 9 for list paging');
    // A line that starts with fixed text wins over a pattern that matches inside it, and the inner one still applies.
    assert.equal(tr('engine-error: api could not answer: HTTP 429, and it has stopped 9 times in a row (Fix it)'),
      'erreur du moteur\u00a0: api n’a pas pu répondre\u00a0: HTTP 429, et il s’est arrêté 9 fois de suite (Fix it)');
    // The most specific count line wins: "no task running" is not "{0} task running" with {0} = "no".
    assert.equal(tr('no task running, 4 queued'), 'aucune tâche en cours, 4 en file');
    useCatalog('fr', { 'Ready: {0}': 'Prêts : {0}' });
    // A list that is really a sentence still stays whole.
    assert.equal(tr('Ready: we checked it, and it works fine now'), 'Ready: we checked it, and it works fine now');
  });
  it('leaves text that is already translated alone when the page shows it again', async () => {
    const { tr, useCatalog } = await import(i18n);
    useCatalog('fr', { 'See the queue': 'Voir la file', '{0} file{1}': '{0} fichier{1}' });
    assert.equal(tr('See the queue'), 'Voir la file');
    assert.equal(tr('Voir la file'), 'Voir la file');
    assert.equal(tr('3 files'), '3 fichiers');
  });
  it('has French and Spanish for every string of the Subscriptions tab and its dialogs', async () => {
    const { tr, useCatalog } = await import(i18n);
    const samples = [
      'Your AI subscriptions', 'List every account you pay for, one email address per line, under its service.',
      'An account you list but have not connected shows as missing, so it never silently drops out of the totals. Connected accounts you leave out are still shown.',
      '12 pts ahead of an even pace', '3 pts behind an even pace', 'on an even pace', 'left this week', 'left this month',
      ' · the Google account signed in to the Antigravity app', 'How to connect', 'not seen yet', 'Check now',
      'On track: 60% left across 3 subscriptions, and none runs out before it resets.',
      'a@x.com (Cursor) is not added to autobots, so its usage is unknown and not in the totals.',
    ];
    for (const [id, path] of [['fr', fr], ['es', es]] as const) {
      useCatalog(id, (await import(path)).default);
      for (const s of samples) assert.notEqual(tr(s), s, `${id}: no translation for "${s}"`);
    }
  });
});

describe('times in translated sentences', () => {
  it('turn to the 24-hour clock', async () => {
    const { tr, useCatalog } = await import(i18n);
    useCatalog('fr', { 'Runs out {0}.': 'Épuisé {0}.', 'Friday': 'vendredi', '{0} at {1}': '{0} à {1}' });
    assert.equal(tr('Runs out Friday at 8:49 PM.'), 'Épuisé vendredi à 20:49.');
    assert.equal(tr('Runs out Friday at 12:05 AM.'), 'Épuisé vendredi à 0:05.');
  });
});
