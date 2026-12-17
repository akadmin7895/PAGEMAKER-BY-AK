/**
 * Shared IndexedDB Project, Template & Asset Store for PageMaker by AK Studio
 */
'use strict';

window.StudioProjectStore = (() => {
  const DB_NAME = 'pagemaker_studio_db';
  const DB_VER = 1;
  let _dbPromise = null;

  function openDb() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is unavailable in this environment.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('templates')) {
          db.createObjectStore('templates', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return _dbPromise;
  }

  async function txPut(storeName, record) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function txGet(storeName, id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function txGetAll(storeName) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function txDelete(storeName, id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  return {
    async saveProject(project) {
      const now = Date.now();
      const rec = {
        ...project,
        id: project.id || ('proj_' + now + '_' + Math.random().toString(36).slice(2, 7)),
        updatedAt: now,
        createdAt: project.createdAt || now
      };
      return txPut('projects', rec);
    },

    async loadProject(id) {
      return txGet('projects', id);
    },

    async listProjects(toolId = null) {
      const all = await txGetAll('projects');
      const filtered = toolId ? all.filter(p => p.toolId === toolId) : all;
      return filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    },

    async duplicateProject(id) {
      const orig = await txGet('projects', id);
      if (!orig) throw new Error('Project not found');
      const now = Date.now();
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = 'proj_' + now + '_' + Math.random().toString(36).slice(2, 7);
      copy.name = (orig.name || 'Untitled') + ' (Copy)';
      copy.createdAt = now;
      copy.updatedAt = now;
      return txPut('projects', copy);
    },

    async deleteProject(id) {
      return txDelete('projects', id);
    },

    async saveTemplate(tpl) {
      const now = Date.now();
      const rec = {
        ...tpl,
        id: tpl.id || ('tpl_' + now + '_' + Math.random().toString(36).slice(2, 7)),
        updatedAt: now,
        createdAt: tpl.createdAt || now
      };
      return txPut('templates', rec);
    },

    async listTemplates(toolId = null) {
      const all = await txGetAll('templates');
      const filtered = toolId ? all.filter(t => t.toolId === toolId) : all;
      return filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    },

    async duplicateTemplate(id) {
      const orig = await txGet('templates', id);
      if (!orig) throw new Error('Template not found');
      const now = Date.now();
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = 'tpl_' + now + '_' + Math.random().toString(36).slice(2, 7);
      copy.name = (orig.name || 'Template') + ' (Copy)';
      copy.createdAt = now;
      copy.updatedAt = now;
      return txPut('templates', copy);
    },

    async deleteTemplate(id) {
      return txDelete('templates', id);
    },

    async saveAsset(id, blob, meta = {}) {
      return txPut('assets', { id, blob, meta, savedAt: Date.now() });
    },

    async getAsset(id) {
      return txGet('assets', id);
    }
  };
})();
