const KEY = 'azeroth-editor.texture-semantic-corrections.v1';
const normalizeTexturePath = value => String(value || '').replace(/\//g, '\\').replace(/\\+/g, '\\').trim().toLowerCase();
export class TemplateCorrectionStore {
  constructor(storage = globalThis.localStorage) { this.storage = storage; }
  list(templateId, version) { try { return JSON.parse(this.storage?.getItem(KEY) || '[]').filter(x => x.templateId === templateId && x.templateVersion === version); } catch { return []; } }
  getTextureProfile(texturePath) {
    const key = normalizeTexturePath(texturePath);
    if (!key) return null;
    return this.listAll().find(item => item.scope === 'texture' && item.texturePath === key) || null;
  }
  saveTextureProfile(profile) {
    const texturePath = normalizeTexturePath(profile?.texturePath);
    if (!texturePath) return null;
    const record = {
      ...profile,
      id: `texture:${texturePath}`,
      scope: 'texture',
      texturePath,
    };
    const all = this.listAll().filter(item => item.id !== record.id);
    this.storage?.setItem(KEY, JSON.stringify([...all, record]));
    return record;
  }
  save(correction) { const all = this.listAll(); const record = { id: correction.id || `${correction.templateId}:${correction.semantic}:${Date.now()}`, scope: 'template', ...correction }; this.storage?.setItem(KEY, JSON.stringify([...all.filter(x => x.id !== record.id), record])); return record; }
  listAll() { try { return JSON.parse(this.storage?.getItem(KEY) || '[]'); } catch { return []; } }
}
