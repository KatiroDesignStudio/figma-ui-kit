// Tests du propriétaire de chaque fichier de .uikit/ et de la fiche du chantier (fichier.json).
// Lancer : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { controlerContenu } from '../plugins/figma-ui-kit/hooks/format-uikit.mjs';
import { decider } from '../plugins/figma-ui-kit/hooks/filtre-outils.mjs';

const ecrire = (agent, relatif, valeur) => decider({
  ...(agent ? { agent_type: `figma-ui-kit:${agent}` } : {}),
  tool_name: 'Write',
  tool_input: { file_path: `/chantier/.uikit/${relatif}`, content: JSON.stringify(valeur) },
});

const PROGRESSION = { agent: 'seiri', mode: 'scan', etat: 'en_cours', resume: 'Accueil, 1/4 écrans' };
const FICHE = { lien: 'https://www.figma.com/design/abc/Mon-fichier', nom: 'Mon fichier', date: '2026-11-26', git: 'hors-git' };

// --- Propriétaire ---

test('chaque agent écrit ses propres fichiers', () => {
  assert.equal(ecrire('seiri', 'survol.json', {}), null);
  assert.equal(ecrire('seiri', 'scan/2-1.json', {}), null);
  assert.equal(ecrire('seiton', 'ids.json', {}), null);
  assert.equal(ecrire('seiso', 'ids.json', {}), null);
  assert.equal(ecrire('seiketsu', 'verification-atomes.json', {}), null);
});

test('un agent n\'écrit pas le fichier d\'un autre : le refus nomme le propriétaire', () => {
  const raison = ecrire('seiton', 'survol.json', {});
  assert.match(raison, /survol\.json/);
  assert.match(raison, /Seiri/);
  assert.match(ecrire('seiri', 'verification-kit.json', {}), /Seiketsu/);
  assert.match(ecrire('seiketsu', 'ids.json', {}), /Seiton/);
});

test('les fichiers de la conversation principale sont refusés aux agents', () => {
  assert.match(ecrire('seiri', 'fichier.json', FICHE), /conversation principale/);
  assert.match(ecrire('seiton', 'perimetre-valide.json', {}), /conversation principale/);
});

test('la conversation principale garde la main sur tous les fichiers', () => {
  assert.equal(ecrire(null, 'survol.json', {}), null);
  assert.equal(ecrire(null, 'fichier.json', FICHE), null);
});

test('la progression est écrite par l\'agent qu\'elle annonce', () => {
  assert.equal(ecrire('seiri', 'progression.json', PROGRESSION), null);
  assert.match(ecrire('seiton', 'progression.json', PROGRESSION), /seiton/);
  assert.match(ecrire('seiso', 'progression.json', { ...PROGRESSION, agent: 'seiso' }), /progression\.json/);
});

// --- Fiche du chantier ---

const fiche = (valeur) => controlerContenu('fichier.json', JSON.stringify(valeur));

test('la fiche ne note plus de chemin absolu : le dossier du chantier est celui de .uikit/', () => {
  assert.equal(fiche(FICHE), null);
  const raison = fiche({ ...FICHE, dossier: '/Users/quelquun/chantier' });
  assert.match(raison, /dossier/);
  assert.match(raison, /\.uikit/);
});

test('la fiche dit la version du plugin et le plan Figma', () => {
  const complete = { ...FICHE, versionPlugin: '0.34.0', figma: { plan: 'Professional', siege: 'Full', quota: 200, periode: 'jour' } };
  assert.equal(fiche(complete), null);
  assert.match(fiche({ ...complete, versionPlugin: 'récente' }), /versionPlugin/);
  assert.match(fiche({ ...complete, figma: { ...complete.figma, periode: 'semaine' } }), /jour, mois/);
});

test('les documents du chantier sont notés par un chemin relatif', () => {
  const documents = { diagnostic: 'diagnostic-pre-ui-kit.md', uikit: 'uikit.md', accessibilite: 'accessibilite-rgaa.md' };
  assert.equal(fiche({ ...FICHE, documents }), null);
  assert.match(fiche({ ...FICHE, documents: { ...documents, uikit: '/Users/quelquun/chantier/uikit.md' } }), /documents\.uikit/);
  assert.match(fiche({ ...FICHE, documents: { ...documents, uikit: 'C:\\chantier\\uikit.md' } }), /documents\.uikit/);
  assert.match(fiche({ ...FICHE, documents: { ...documents, uikit: '../autre/uikit.md' } }), /documents\.uikit/);
});

test('le rapport de diagnostic est noté par un chemin relatif', () => {
  const diagnostic = { date: '2026-11-26', rapport: 'diagnostic-pre-ui-kit.md', partiel: false };
  assert.equal(fiche({ ...FICHE, diagnostic }), null);
  assert.match(fiche({ ...FICHE, diagnostic: { ...diagnostic, rapport: '/Users/quelquun/diagnostic-pre-ui-kit.md' } }), /rapport/);
});
