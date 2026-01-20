/**
 * Markdown Renderer
 * Handles Markdown parsing with marked.js, code highlighting with highlight.js,
 * and math formula rendering with KaTeX.
 */

class MarkdownRenderer {
    constructor() {
        this.contentElement = document.getElementById('content');
        this.tocElement = document.getElementById('toc');
        this.currentTheme = 'light';

        this.initMarked();
        this.initHighlight();
        this.initKaTeX();
    }

    /**
     * Configure marked.js options
     */
    initMarked() {
        marked.use({
            gfm: true,
            breaks: false,
            pedantic: false,
            sanitize: false,
            smartLists: true,
            smartypants: false,
            renderer: {
                // Custom heading renderer to add IDs for TOC linking
                heading(text, level, raw, slugger) {
                    const slug = slugger.slug(raw);
                    return `<h${level} id="${slug}" class="heading-anchor">${text}</h${level}>`;
                }
            }
        });
    }

    /**
     * Configure highlight.js for code blocks
     */
    initHighlight() {
        // marked will use highlight.js via the highlight option
        marked.setOptions({
            highlight: (code, lang) => {
                if (lang && hljs.getLanguage(lang)) {
                    try {
                        return hljs.highlight(code, { language: lang }).value;
                    } catch (e) {
                        console.error('Highlight.js error:', e);
                    }
                }
                return hljs.highlightAuto(code).value;
            }
        });
    }

    /**
     * Initialize KaTeX for math formulas
     */
    initKaTeX() {
        // Configure KaTeX render options
        this.katexOptions = {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false },
                { left: '\\[', right: '\\]', display: true },
                { left: '\\(', right: '\\)', display: false }
            ],
            throwOnError: false,
            displayMode: false
        };
    }

    /**
     * Render markdown content
     * @param {string} markdown - The markdown content to render
     */
    render(markdown) {
        try {
            // Parse markdown to HTML
            const html = marked.parse(markdown);

            // Insert into content element
            this.contentElement.innerHTML = html;

            // Render math formulas with KaTeX
            this.renderMath();

            // Generate TOC
            this.generateTOC();

            // Add smooth scrolling
            this.addSmoothScrolling();

            // Dispatch event for TOC update
            window.dispatchEvent(new CustomEvent('markdown-rendered'));
        } catch (error) {
            console.error('Markdown rendering error:', error);
            this.contentElement.innerHTML = `
                <div class="error">
                    <h3>Rendering Error</h3>
                    <p>${error.message}</p>
                </div>
            `;
        }
    }

    /**
     * Render math formulas with KaTeX
     */
    renderMath() {
        renderMathInElement(this.contentElement, this.katexOptions);
    }

    /**
     * Generate table of contents from headings
     */
    generateTOC() {
        const headings = this.contentElement.querySelectorAll('h1, h2, h3, h4, h5, h6');

        if (headings.length === 0) {
            this.tocElement.innerHTML = '<p class="toc-empty">No headings found</p>';
            return;
        }

        let tocHtml = '<ul class="toc-root">';
        let lastLevel = 1;
        const stack = [tocHtml];

        headings.forEach((heading, index) => {
            const level = parseInt(heading.tagName.charAt(1));
            const text = heading.textContent;
            const slug = heading.id;
            const indentClass = `toc-level-${level}`;

            if (level > lastLevel) {
                stack.push('<ul class="' + indentClass + '">');
            } else if (level < lastLevel) {
                stack.push('</li>');
                while (level < lastLevel) {
                    stack.push('</ul></li>');
                    lastLevel--;
                }
            } else if (index > 0) {
                stack.push('</li>');
            }

            stack.push(`<li><a href="#${slug}" class="toc-link ${indentClass}" data-level="${level}">${text}</a>`);
            lastLevel = level;
        });

        // Close remaining tags
        while (stack.length > 1) {
            stack.push('</li>');
            if (stack.length > 1) {
                stack.push('</ul>');
            }
        }

        tocHtml = stack.join('');
        this.tocElement.innerHTML = tocHtml;
    }

    /**
     * Add smooth scrolling to anchor links
     */
    addSmoothScrolling() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                const href = anchor.getAttribute('href');
                if (href === '#') return;

                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });

                    // Update active TOC item
                    this.updateActiveTOC(target);

                    // Close sidebar on TOC link click (for mobile experience)
                    if (window.tocManager) {
                        window.tocManager.close();
                    }
                }
            });
        });
    }

    /**
     * Update active TOC item based on scroll position
     */
    updateActiveTOC(activeHeading) {
        // Remove active class from all links
        document.querySelectorAll('.toc-link').forEach(link => {
            link.classList.remove('active');
        });

        // Add active class to current link
        const slug = activeHeading.id;
        const activeLink = document.querySelector(`.toc-link[href="#${slug}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    /**
     * Setup scroll spy to update active TOC item while scrolling
     */
    setupScrollSpy() {
        const observerOptions = {
            root: document.querySelector('.content-wrapper'),
            rootMargin: '-20% 0px 70% 0px',
            threshold: 0
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.updateActiveTOC(entry.target);
                }
            });
        }, observerOptions);

        // Observe all headings
        const headings = this.contentElement.querySelectorAll('h1, h2, h3, h4, h5, h6');
        headings.forEach(heading => {
            observer.observe(heading);
        });
    }

    /**
     * Update code theme based on app theme
     * @param {string} theme - 'light' or 'dark'
     */
    updateCodeTheme(theme) {
        this.currentTheme = theme;
        const hljsThemeLink = document.getElementById('hljs-theme');

        // For production, you'd bundle both themes and switch the stylesheet
        // For development with CDN, we can swap the href
        const themeMap = {
            light: 'https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/github.min.css',
            dark: 'https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/github-dark.min.css'
        };

        hljsThemeLink.href = themeMap[theme] || themeMap.light;
    }

    /**
     * Re-render current content with new theme
     */
    reRender() {
        const preBlocks = this.contentElement.querySelectorAll('pre code');
        preBlocks.forEach(block => {
            const lang = block.className.match(/language-(\w+)/)?.[1] || '';
            const code = block.textContent;

            if (lang && hljs.getLanguage(lang)) {
                block.innerHTML = hljs.highlight(code, { language: lang }).value;
            } else {
                block.innerHTML = hljs.highlightAuto(code).value;
            }
        });
    }
}

// Export for use in app.js
window.MarkdownRenderer = MarkdownRenderer;
