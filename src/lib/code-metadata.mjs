export const codeMetadata = {
  name: 'editorial-code',
  pre(node) {
    const meta = this.options.meta?.__raw || '';
    const title = meta.match(/title="([^"]+)"/)?.[1];
    node.properties['data-language'] = this.options.lang || 'text';
    if (title) node.properties['data-title'] = title;
    if (meta.includes('numbers')) node.properties['data-numbers'] = 'true';
    if (meta.includes('expand')) node.properties['data-expand'] = 'true';
  },
  line(node, line) {
    const meta = this.options.meta?.__raw || '';
    const list = meta.match(/\{([\d, -]+)\}/)?.[1] || '';
    const highlighted = list.split(',').some((v) => {
      const [a, b] = v.trim().split('-').map(Number);
      return line >= a && line <= (b || a);
    });
    if (highlighted) node.properties['data-highlighted'] = 'true';
  },
};
