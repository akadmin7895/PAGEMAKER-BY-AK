/**
 * Central Plugin Registry for PageMaker by AK Studio
 * Tools register themselves here without coupling to the shell or other tools.
 */
'use strict';

window.ToolRegistry = (() => {
  const _tools = new Map();

  return {
    register(toolDef) {
      if (!toolDef || !toolDef.id) {
        throw new Error('Tool registration requires a unique id.');
      }
      _tools.set(toolDef.id, {
        order: 99,
        category: 'tools',
        accepts: [],
        produces: [],
        pipelineCapable: typeof toolDef.run === 'function',
        ...toolDef
      });
    },

    get(id) {
      return _tools.get(id) || null;
    },

    list() {
      return Array.from(_tools.values()).sort((a, b) => (a.order || 99) - (b.order || 99));
    },

    listPipelineTools() {
      return this.list().filter(t => t.pipelineCapable && t.id !== 'pipeline-builder');
    }
  };
})();
