/**
 * Table of Contents Manager
 * Handles TOC sidebar interactions and navigation
 */

class TOCManager {
    constructor() {
        this.sidebar = document.getElementById('sidebar');
        this.toc = document.getElementById('toc');
        this.toggleBtn = document.getElementById('toggleSidebar');
        this.closeBtn = document.getElementById('closeSidebar');

        this.init();
    }

    init() {
        // Toggle sidebar
        if (this.toggleBtn) {
            this.toggleBtn.addEventListener('click', () => this.toggle());
        }

        // Close sidebar
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.close());
        }

        // Handle TOC link clicks
        this.setupTOCLinks();

        // Close sidebar on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.close();
            }
        });
    }

    toggle() {
        this.sidebar.classList.toggle('collapsed');
    }

    open() {
        this.sidebar.classList.remove('collapsed');
    }

    close() {
        this.sidebar.classList.add('collapsed');
    }

    setupTOCLinks() {
        // This is now handled in renderer.js
        // Keeping for reference if additional TOC functionality is needed
    }

    /**
     * Update active TOC item based on scroll position
     * Called from renderer.js
     */
    updateActiveItem(headingId) {
        // Remove active class from all links
        const links = this.toc.querySelectorAll('.toc-link');
        links.forEach(link => link.classList.remove('active'));

        // Add active class to current link
        const activeLink = this.toc.querySelector(`.toc-link[href="#${headingId}"]`);
        if (activeLink) {
            activeLink.classList.add('active');

            // Scroll the link into view if needed
            activeLink.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }
    }

    /**
     * Check if sidebar is open
     */
    isOpen() {
        return !this.sidebar.classList.contains('collapsed');
    }
}

// Export for use in app.js
window.TOCManager = TOCManager;
