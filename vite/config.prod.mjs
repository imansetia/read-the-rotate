import { defineConfig } from 'vite';
import { rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

// GRID data licence: the pro pack must never end up in a build that gets hosted.
// Local booth builds can keep it with INCLUDE_PRO_PACK=1.
const dropProPack = () => {
    let outDir;
    return {
        name: 'drop-pro-pack',
        configResolved(config) {
            outDir = resolve(config.root, config.build.outDir);
        },
        closeBundle() {
            if (process.env.INCLUDE_PRO_PACK !== '1') rmSync(join(outDir, 'packs/pro'), { recursive: true, force: true });
        }
    };
};

const phasermsg = () => {
    return {
        name: 'phasermsg',
        buildStart() {
            process.stdout.write(`Building for production...\n`);
        },
        buildEnd() {
            const line = "---------------------------------------------------------";
            const msg = `❤️❤️❤️ Tell us about your game! - games@phaser.io ❤️❤️❤️`;
            process.stdout.write(`${line}\n${msg}\n${line}\n`);
            
            process.stdout.write(`✨ Done ✨\n`);
        }
    }
}   

export default defineConfig({
    base: './',
    logLevel: 'warning',
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    phaser: ['phaser']
                }
            }
        },
        minify: 'terser',
        terserOptions: {
            compress: {
                passes: 2
            },
            mangle: true,
            format: {
                comments: false
            }
        }
    },
    server: {
        port: 8080
    },
    plugins: [
        phasermsg(),
        dropProPack()
    ]
});
