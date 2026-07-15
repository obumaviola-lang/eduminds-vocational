import { defineConfig, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';
// Teach Vite to process JSX inside plain `.js` files
function jsxInJsPlugin() {
    return {
        name: 'jsx-in-js',
        enforce: 'pre',
        async transform(code, id) {
            if (id.endsWith('.js') && !id.includes('node_modules') && /<\w[\w.:-]*[\s/>]/.test(code)) {
                return transformWithOxc(code, id.replace(/\.js$/, '.jsx'), {
                    lang: 'jsx',
                    jsx: { runtime: 'automatic' },
                });
            }
        },
    };
}
// https://vite.dev/config/
export default defineConfig({
    plugins: [jsxInJsPlugin(), react()],
    build: {
        emptyOutDir: true,
    },
});
//# sourceMappingURL=vite.config.js.map