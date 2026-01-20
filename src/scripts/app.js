/**
 * Markdown Reader - Main Application
 * Entry point and main application logic
 */

class MarkdownReader {
    constructor() {
        this.renderer = null;
        this.tocManager = null;
        this.currentTheme = this.getSavedTheme();
        this.currentFilePath = null;

        this.init();
    }

    async init() {
        console.log('[DEBUG] App init starting');
        console.log('[DEBUG] window.__TAURI__ =', window.__TAURI__);

        // Apply saved theme
        this.applyTheme(this.currentTheme);

        // Initialize renderer
        this.renderer = new MarkdownRenderer();
        this.tocManager = new TOCManager();

        // Make tocManager globally accessible for renderer.js
        window.tocManager = this.tocManager;

        // Setup theme toggle
        this.setupThemeToggle();

        // Setup file drop handling
        this.setupFileDrop();

        // Load initial file (from command line args or default)
        await this.loadInitialFile();

        // Listen for markdown rendered events
        window.addEventListener('markdown-rendered', () => {
            this.renderer.setupScrollSpy();
        });

        // Listen for file open events (from Tauri)
        if (window.__TAURI__) {
            console.log('[DEBUG] Tauri detected, setting up file drop listeners...');
            console.log('[DEBUG] __TAURI__.event =', window.__TAURI__.event);

            // Check if event module exists
            if (!window.__TAURI__.event) {
                console.error('[DEBUG] __TAURI__.event is undefined!');
                return;
            }

            const { listen } = window.__TAURI__.event;
            console.log('[DEBUG] listen function:', typeof listen);

            // Tauri v2 uses 'tauri://drag-drop' event (not 'tauri://file-drop')
            const eventNames = ['tauri://drag-drop', 'tauri://file-drop'];
            for (const eventName of eventNames) {
                console.log('[DEBUG] Registering listener for:', eventName);
                try {
                    const unlisten = await listen(eventName, (event) => {
                        console.log('[DEBUG] Event', eventName, 'received:', event);
                        console.log('[DEBUG] Event payload:', event.payload);
                        const paths = event.payload.paths;
                        if (paths && paths.length > 0) {
                            const filePath = paths[0];
                            console.log('[DEBUG] Loading file:', filePath);
                            this.loadFile(filePath);
                        }
                    });
                    console.log('[DEBUG] Listener registered for:', eventName, '- unlisten:', typeof unlisten);
                } catch (error) {
                    console.error('[DEBUG] Failed to register', eventName, ':', error);
                }
            }
            console.log('[DEBUG] All listener registration attempts complete');
        } else {
            console.log('[DEBUG] Tauri not detected, __TAURI__ is undefined');
        }

        console.log('[DEBUG] App init complete');
    }

    /**
     * Get saved theme from localStorage
     */
    getSavedTheme() {
        const saved = localStorage.getItem('md-reader-theme');
        if (saved) return saved;

        // Check system preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
        return 'light';
    }

    /**
     * Apply theme to document
     */
    applyTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('md-reader-theme', theme);
        this.currentTheme = theme;

        // Update code highlighting theme
        if (this.renderer) {
            this.renderer.updateCodeTheme(theme);
        }
    }

    /**
     * Setup theme toggle button
     */
    setupThemeToggle() {
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
                this.applyTheme(newTheme);
            });
        }
    }

    /**
     * Setup file drop handling
     */
    setupFileDrop() {
        console.log('[DEBUG] setupFileDrop called');

        // Add drag event listeners for debugging
        document.addEventListener('dragenter', (e) => {
            console.log('[DEBUG] dragenter event:', e);
        });

        document.addEventListener('dragover', (e) => {
            console.log('[DEBUG] dragover event:', e);
        });

        document.addEventListener('drop', (e) => {
            console.log('[DEBUG] drop event:', e);
            console.log('[DEBUG] dataTransfer:', e.dataTransfer);
            console.log('[DEBUG] files:', e.dataTransfer?.files);
            console.log('[DEBUG] items:', e.dataTransfer?.items);
        });

        const contentWrapper = document.querySelector('.content-wrapper');

        // Drag enter
        document.addEventListener('dragenter', (e) => {
            e.preventDefault();
            contentWrapper?.classList.add('drag-over');
        });

        // Drag over
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        // Drag leave
        document.addEventListener('dragleave', (e) => {
            if (e.clientX === 0 && e.clientY === 0) {
                contentWrapper?.classList.remove('drag-over');
            }
        });

        // Drop
        document.addEventListener('drop', async (e) => {
            e.preventDefault();
            contentWrapper?.classList.remove('drag-over');

            const files = e.dataTransfer?.files;
            if (files && files.length > 0) {
                const file = files[0];
                console.log('[DEBUG] Dropped file:', file.name, file.path);
                if (this.isMarkdownFile(file.name)) {
                    await this.loadFileFromBrowser(file);
                }
            }
        });
    }

    /**
     * Check if file is a markdown file
     */
    isMarkdownFile(filename) {
        const ext = filename.split('.').pop()?.toLowerCase();
        return ['md', 'markdown', 'mdown', 'mkd', 'mkdn', 'mdtxt'].includes(ext);
    }

    /**
     * Load initial file (from command line args or default)
     */
    async loadInitialFile() {
        if (window.__TAURI__) {
            const { invoke } = window.__TAURI__.core;
            console.log('Running in Tauri environment');
            try {
                // Check if app was opened with a file argument
                const initialFile = await invoke('get_initial_file');
                console.log(initialFile)
                if (initialFile) {
                    await this.loadFile(initialFile);
                    return;
                }

                // Otherwise load default content
                const defaultContent = await invoke('read_markdown_file', { path: null });
                this.renderer.render(defaultContent);
            } catch (error) {
                console.error('Failed to load initial file:', error);
                this.showError('Failed to load content: ' + error);
            }
        } else {
            // Development mode - load default content
            const defaultContent = `# Welcome to Markdown Reader

A lightweight, fast Markdown document reader.

## Features

- **Fast rendering** with marked.js
- **Syntax highlighting** with highlight.js
- **Math formulas** with KaTeX
- **Table of contents** with scroll spy
- **Dark/Light themes**

## Code Example

\`\`\`rust
fn main() {
    println!("Hello, Markdown!");
}
\`\`\`

## Math Formulas

Inline math: $E = mc^2$

Block math:

\\[ \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a} \\]

## Tables

| Feature | Status |
|---------|--------|
| Markdown rendering | ✅ |
| Code highlighting | ✅ |
| Math formulas | ✅ |
| TOC navigation | ✅ |

> Open a Markdown file to get started!
`;
            this.renderer.render(defaultContent);
        }
    }

    /**
     * Load file from path (Tauri)
     */
    async loadFile(filePath) {
        if (!window.__TAURI__) {
            console.warn('File loading requires Tauri runtime');
            return;
        }

        try {
            const { invoke } = window.__TAURI__.core;
            const content = await invoke('read_markdown_file', { path: filePath });
            const fileName = await invoke('get_file_name', { path: filePath });

            this.currentFilePath = filePath;
            this.updateFileName(fileName);
            this.renderer.render(content);
        } catch (error) {
            console.error('Failed to load file:', error);
            this.showError('Failed to load file: ' + error);
        }
    }

    /**
     * Load file from browser (drag & drop in dev mode)
     */
    async loadFileFromBrowser(file) {
        try {
            const content = await file.text();
            this.currentFilePath = file.name;
            this.updateFileName(file.name);
            this.renderer.render(content);
        } catch (error) {
            console.error('Failed to load file:', error);
            this.showError('Failed to load file: ' + error);
        }
    }

    /**
     * Update file name display
     */
    updateFileName(name) {
        const fileNameEl = document.getElementById('fileName');
        if (fileNameEl) {
            fileNameEl.textContent = name;
            document.title = `${name} - Markdown Reader`;
        }
    }

    /**
     * Show error message
     */
    showError(message) {
        const contentEl = document.getElementById('content');
        if (contentEl) {
            contentEl.innerHTML = `
                <div class="error-message">
                    <h2>Error</h2>
                    <p>${message}</p>
                </div>
            `;
        }
    }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new MarkdownReader();
    });
} else {
    new MarkdownReader();
}
